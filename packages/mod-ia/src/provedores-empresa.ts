/**
 * Provedores de IA cadastrados pela empresa na tela (além dos do ambiente).
 *
 * - A chave de API é cifrada (AES-256-GCM) com IA_SEGREDO_CHAVES e nunca volta para a tela: só os 4 últimos
 *   caracteres. Sem esse segredo no servidor, só dá para cadastrar provedor sem chave (Vertex, modelo próprio).
 * - Provedor fora do GCP exige autorização registrada (quem, quando, por quê); plano gratuito só entra em tarefa
 *   sem dado pessoal (provedores-catalogo.ts).
 * - Toda alteração vai para a auditoria do módulo.
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { generateText } from "ai";
import { z } from "zod";
import { auditar } from "./governanca.ts";
import { type ConfigProvedor, criarModelo, type LerSegredo, type TipoProvedor } from "./provedores.ts";
import { itemCatalogo, type PoliticaDados } from "./provedores-catalogo.ts";

export interface ProvedorEmpresa {
  id: string;
  catalogo: string;
  tipo: TipoProvedor;
  nome: string;
  baseURL?: string;
  /** Vertex: projeto e região do GCP. */
  vertex?: { projeto: string; regiao: string };
  modelos: string[];
  politica: PoliticaDados;
  ativo: boolean;
  limiteMensalCentavos?: number;
  /** Cifrada; nunca sai do servidor. */
  chaveCifrada?: string;
  chaveFinal?: string;
  autorizacao?: { por: string; em: string; motivo: string };
  atualizadoPor: string;
  atualizadoEm: string;
}

export type ProvedorEmpresaPublico = Omit<ProvedorEmpresa, "chaveCifrada"> & { temChave: boolean };

const TIPO = "provedor_empresa";
/** Prefixo dos ids: nunca colide com os provedores do ambiente (proprio, vertex, claude, gemini, gpt). */
export const PREFIXO_ID = "emp-";

export const entradaProvedor = z.object({
  id: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]{2,40}$/, "Use letras minúsculas, números e hífen (2 a 40).")
    .optional(),
  catalogo: z.string().min(1).max(40),
  nome: z.string().trim().min(2).max(80),
  baseURL: z.string().trim().url().max(300).optional(),
  vertex: z
    .object({
      projeto: z
        .string()
        .trim()
        .regex(/^[a-z][a-z0-9-]{4,29}$/, "Projeto do GCP inválido."),
      regiao: z
        .string()
        .trim()
        .regex(/^[a-z0-9-]{2,30}$/, "Região inválida."),
    })
    .optional(),
  modelos: z.array(z.string().trim().min(1).max(120)).min(1).max(20),
  /** Chave nova; vazia mantém a gravada. */
  chave: z.string().trim().max(500).optional(),
  ativo: z.boolean().default(true),
  limiteMensalCentavos: z.number().int().min(0).max(100_000_000).optional(),
  /** Obrigatório quando o provedor tira o dado do GCP. */
  motivoAutorizacao: z.string().trim().max(500).optional(),
});
export type EntradaProvedor = z.infer<typeof entradaProvedor>;

/** Endereços que o servidor nunca chama (metadados da nuvem). */
export function enderecoProibido(url: string): boolean {
  try {
    const h = new URL(url).hostname.toLowerCase();
    return h === "169.254.169.254" || h === "metadata.google.internal" || h.endsWith(".internal");
  } catch {
    return true;
  }
}

class Cofre {
  private readonly chave: Buffer;
  constructor(segredo: string) {
    this.chave = createHash("sha256").update(`ia-provedores:${segredo}`).digest();
  }
  cifrar(texto: string): string {
    const iv = randomBytes(12);
    const c = createCipheriv("aes-256-gcm", this.chave, iv);
    const dado = Buffer.concat([c.update(texto, "utf8"), c.final()]);
    return ["v1", iv.toString("base64"), c.getAuthTag().toString("base64"), dado.toString("base64")].join(":");
  }
  decifrar(pacote: string): string {
    const [v, iv, tag, dado] = pacote.split(":");
    if (v !== "v1" || !iv || !tag || !dado) throw new Error("Chave gravada em formato desconhecido.");
    const d = createDecipheriv("aes-256-gcm", this.chave, Buffer.from(iv, "base64"));
    d.setAuthTag(Buffer.from(tag, "base64"));
    return Buffer.concat([d.update(Buffer.from(dado, "base64")), d.final()]).toString("utf8");
  }
}

export class ProvedoresEmpresa {
  private readonly cofre: Cofre | null;
  private readonly fetch: typeof fetch;
  private readonly agora: () => number;

  private readonly repo: RepositorioRegistros;

  constructor(
    repo: RepositorioRegistros,
    opcoes: { segredo?: string; fetch?: typeof fetch; agora?: () => number } = {},
  ) {
    this.repo = repo;
    this.cofre = opcoes.segredo && opcoes.segredo.length >= 16 ? new Cofre(opcoes.segredo) : null;
    this.fetch = opcoes.fetch ?? fetch;
    this.agora = opcoes.agora ?? Date.now;
  }

  get guardaChaves() {
    return this.cofre !== null;
  }

  private async todos(tenantId: string): Promise<ProvedorEmpresa[]> {
    try {
      return await this.repo.transacao(tenantId, (tx) => tx.listar<ProvedorEmpresa>(TIPO));
    } catch {
      return []; // tenant inválido (testes antigos) ou banco fora
    }
  }

  async listar(tenantId: string): Promise<ProvedorEmpresaPublico[]> {
    return (await this.todos(tenantId))
      .map(({ chaveCifrada, ...p }) => ({ ...p, temChave: !!chaveCifrada }))
      .sort((a, b) => a.nome.localeCompare(b.nome));
  }

  async obter(tenantId: string, id: string): Promise<ProvedorEmpresa | null> {
    return (await this.todos(tenantId)).find((p) => p.id === id) ?? null;
  }

  /** Configuração para o Cérebro. A chave é lida sob demanda pela referência "empresa:<tenant>:<id>". */
  async configs(tenantId: string): Promise<ConfigProvedor[]> {
    return (await this.todos(tenantId)).map((p) => ({
      id: p.id,
      tipo: p.tipo,
      nome: p.nome,
      segredoRef:
        p.tipo === "vertex" && p.vertex ? `${p.vertex.projeto}/${p.vertex.regiao}` : `empresa:${tenantId}:${p.id}`,
      ...(p.baseURL ? { baseURL: p.baseURL } : {}),
      ativo: p.ativo,
      ...(p.limiteMensalCentavos !== undefined ? { limiteMensalCentavos: p.limiteMensalCentavos } : {}),
    }));
  }

  async politica(tenantId: string, id: string): Promise<PoliticaDados | undefined> {
    return (await this.obter(tenantId, id))?.politica;
  }

  /** Lê a chave pela referência gravada no ConfigProvedor. */
  lerSegredo: LerSegredo = async (ref) => {
    const [, tenantId, id] = ref.split(":");
    if (!tenantId || !id) return "";
    const p = await this.obter(tenantId, id);
    if (!p?.chaveCifrada) return "";
    if (!this.cofre) throw new Error("IA_SEGREDO_CHAVES não configurado no servidor: não dá para ler a chave.");
    return this.cofre.decifrar(p.chaveCifrada);
  };

  async salvar(tenantId: string, bruto: EntradaProvedor, por: string): Promise<ProvedorEmpresaPublico> {
    const e = entradaProvedor.parse(bruto);
    const cat = itemCatalogo(e.catalogo);
    if (!cat) throw new Error("Provedor fora do catálogo.");
    const baseURL = e.baseURL ?? cat.baseURL;
    if (cat.tipo === "compativel" && !baseURL) throw new Error("Informe o endereço da API.");
    if (cat.pedeEndereco && !e.baseURL && !cat.baseURL) throw new Error("Informe o endereço do servidor.");
    if (baseURL && enderecoProibido(baseURL)) throw new Error("Endereço não permitido.");
    if (baseURL && cat.politica !== "gcp" && !baseURL.startsWith("https://"))
      throw new Error("API externa só por https.");
    if (cat.tipo === "vertex" && !e.vertex) throw new Error("Informe o projeto e a região do GCP.");
    const id = `${PREFIXO_ID}${e.id ?? e.catalogo}`;
    const atual = await this.obter(tenantId, id);
    const em = new Date(this.agora()).toISOString();
    if (cat.politica !== "gcp" && !atual?.autorizacao && (e.motivoAutorizacao ?? "").length < 10)
      throw new Error(
        "Este provedor tira o dado do GCP do grupo. Registre o motivo da autorização (mínimo de 10 caracteres).",
      );
    let chaveCifrada = atual?.chaveCifrada;
    let chaveFinal = atual?.chaveFinal;
    if (e.chave) {
      if (!this.cofre)
        throw new Error("Configure IA_SEGREDO_CHAVES no servidor (Secret Manager) antes de gravar chaves de API.");
      chaveCifrada = this.cofre.cifrar(e.chave);
      chaveFinal = e.chave.slice(-4);
    }
    if (cat.precisaChave && !chaveCifrada) throw new Error("Informe a chave de API.");
    const novo: ProvedorEmpresa = {
      id,
      catalogo: cat.chave,
      tipo: cat.tipo,
      nome: e.nome,
      ...(baseURL && cat.tipo !== "vertex" ? { baseURL } : {}),
      ...(e.vertex ? { vertex: e.vertex } : {}),
      modelos: [...new Set(e.modelos)],
      politica: cat.politica,
      ativo: e.ativo,
      ...(e.limiteMensalCentavos !== undefined ? { limiteMensalCentavos: e.limiteMensalCentavos } : {}),
      ...(chaveCifrada ? { chaveCifrada, chaveFinal } : {}),
      ...(cat.politica !== "gcp"
        ? {
            autorizacao:
              e.motivoAutorizacao && e.motivoAutorizacao.length >= 10
                ? { por, em, motivo: e.motivoAutorizacao }
                : atual!.autorizacao!,
          }
        : {}),
      atualizadoPor: por,
      atualizadoEm: em,
    };
    await this.repo.transacao(tenantId, async (tx) => {
      await tx.salvar(TIPO, id, null, novo);
      await auditar(
        tx,
        por,
        atual ? "ia.provedor.alterado" : "ia.provedor.cadastrado",
        id,
        `${novo.nome} (${cat.politica})${e.chave ? ", chave trocada" : ""}${e.motivoAutorizacao ? `: ${e.motivoAutorizacao}` : ""}`,
      );
    });
    const { chaveCifrada: _c, ...publico } = novo;
    return { ...publico, temChave: !!chaveCifrada };
  }

  async remover(tenantId: string, id: string, por: string, motivo: string) {
    if (!(await this.obter(tenantId, id))) throw new Error("Provedor não encontrado.");
    if (motivo.trim().length < 3) throw new Error("Informe o motivo.");
    await this.repo.transacao(tenantId, async (tx) => {
      await tx.remover(TIPO, id);
      await auditar(tx, por, "ia.provedor.removido", id, motivo.trim());
    });
  }

  /** Faz uma chamada mínima ao modelo para conferir chave, endereço e nome do modelo. */
  async testar(
    tenantId: string,
    id: string,
    modeloId: string,
    resolver: (p: ConfigProvedor, m: string) => Promise<import("ai").LanguageModel> = (p, m) =>
      criarModelo(p, m, this.lerSegredo),
  ): Promise<{ ok: boolean; ms: number; resposta?: string; erro?: string }> {
    const cfg = (await this.configs(tenantId)).find((c) => c.id === id);
    if (!cfg) throw new Error("Provedor não encontrado.");
    const inicio = this.agora();
    try {
      const r = await generateText({
        model: await resolver(cfg, modeloId),
        prompt: "Responda somente com a palavra: ok",
        maxOutputTokens: 16,
        maxRetries: 0,
        abortSignal: AbortSignal.timeout(20_000),
      });
      return { ok: true, ms: this.agora() - inicio, resposta: r.text.slice(0, 40) };
    } catch (e) {
      return { ok: false, ms: this.agora() - inicio, erro: (e instanceof Error ? e.message : String(e)).slice(0, 300) };
    }
  }

  /** Lista os modelos que a conta enxerga (APIs com /models). Vertex: use as sugestões do catálogo. */
  async listarModelos(tenantId: string, id: string): Promise<string[]> {
    const p = await this.obter(tenantId, id);
    if (!p) throw new Error("Provedor não encontrado.");
    const chave = p.chaveCifrada ? await this.lerSegredo(`empresa:${tenantId}:${id}`) : "";
    const pedir = async (url: string, headers: Record<string, string>) => {
      if (enderecoProibido(url)) throw new Error("Endereço não permitido.");
      const r = await this.fetch(url, { headers, signal: AbortSignal.timeout(15_000), redirect: "error" });
      if (!r.ok) throw new Error(`O provedor respondeu ${r.status}.`);
      return (await r.json()) as Record<string, unknown>;
    };
    const ids = (lista: unknown, campo: string) =>
      (Array.isArray(lista) ? lista : [])
        .map((m) => String((m as Record<string, unknown>)?.[campo] ?? ""))
        .filter(Boolean);
    switch (p.tipo) {
      case "openai":
      case "compativel": {
        const base = (p.baseURL ?? "https://api.openai.com/v1").replace(/\/$/, "");
        const j = await pedir(`${base}/models`, chave ? { Authorization: `Bearer ${chave}` } : {});
        return ids(j.data, "id").sort().slice(0, 300);
      }
      case "anthropic": {
        const j = await pedir("https://api.anthropic.com/v1/models?limit=100", {
          "x-api-key": chave,
          "anthropic-version": "2023-06-01",
        });
        return ids(j.data, "id");
      }
      case "google": {
        const j = await pedir("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", {
          "x-goog-api-key": chave,
        });
        return ids(j.models, "name").map((n) => n.replace(/^models\//, ""));
      }
      case "vertex":
        return itemCatalogo(p.catalogo)?.modelosSugeridos ?? [];
    }
  }
}

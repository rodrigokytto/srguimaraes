/**
 * Funções exclusivas da Imobiliária (segunda leva), gravadas no servidor:
 * - E1 dossiê de due diligence do imóvel: matrícula e certidões (arquivo no armazenamento de documentos, ou só
 *   metadados + SHA-256 quando não há armazenamento), leitura assistida pelo leitor de documentos da plataforma
 *   (sem leitor, preenchimento manual marcado `origem: "manual"`), checklist de certidões com validade, semáforo
 *   e relatório versionado com SHA-256 do conteúdo;
 * - E6 "Casa nova, vida nova" (pós-chave): na entrega das chaves, checklist de mudança para o cliente por link
 *   público (token guardado só como hash), lembretes de manutenção com o limite de contato do grupo e oferta
 *   da Resolve só com consentimento `compartilhamento_grupo`, abrindo a ordem pela mesma função da loja.
 *   Envio automático pelo canal oficial do grupo (WhatsApp pelo Servidor Kytto/WAHA, Cloud API da Meta como
 *   alternativa quando configurada; decisão de 17/11/2026) e rotina diária "Lembretes do pós-chave".
 *   Consentimento: o vigente no Core (Cliente 360) quando a pessoa do lead é resolvida; senão, o do lead.
 */
import { randomBytes, randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { ArmazenamentoDocumentos } from "@plataforma/mod-documentos";
import type { Imovel, Lead, RepositorioImobiliaria, SiteImobiliaria } from "@plataforma/mod-imobiliaria";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import { armazenamentoGcs } from "./documentos-gcs.ts";
import { requisitarHttpsPublico } from "./https-publico.ts";
import {
  type Certidao,
  checklistCertidoes,
  conteudoRelatorio,
  type DadosMatricula,
  type DocumentoDossie,
  decidirEnvioLembrete,
  htmlRelatorio,
  INSTRUCAO_LEITURA_CERTIDAO,
  INSTRUCAO_LEITURA_MATRICULA,
  type ItemMudanca,
  interpretarLeituraCertidao,
  interpretarLeituraMatricula,
  jsonCanonico,
  type LembreteManutencao,
  lembretesManutencao,
  montarChecklistMudanca,
  podeOferecerResolve,
  semaforoDossie,
  sha256,
  TIPOS_CERTIDAO,
  TIPOS_ONUS,
  type TipoCertidao,
} from "./imobiliaria-exclusivas-2-regras.ts";

const TIPO = {
  dossie: "imob_dossie",
  relatorio: "imob_dossie_relatorio",
  posChave: "imob_pos_chave",
  tokenPosChave: "imob_pos_chave_token",
  lembreteEnviado: "imob_pos_chave_lembrete",
  rotina: "imob_pos_chave_rotina",
};
export const NOME_ROTINA_POS_CHAVE = "Lembretes do pós-chave";
/** Contatos ativos do CRM (mesmo registro que o atendimento WhatsApp usa para o limite do grupo). */
const TIPO_CONTATO_CRM = "crm_contatos_ativos";
const LER = "imobiliaria.lead.ler";
const GRAVAR = "imobiliaria.lead.gravar";
const MIMES = ["application/pdf", "image/jpeg", "image/png"] as const;
const LIMITE_BYTES = 8 * 1024 * 1024;

class ErroHttp extends Error {
  status: number;
  extra?: Record<string, unknown>;
  constructor(status: number, m: string, extra?: Record<string, unknown>) {
    super(m);
    this.status = status;
    this.extra = extra;
  }
}

/** Leitor de documentos da plataforma (mesmo contrato do `LeitorImagem` de @plataforma/mod-ia). */
interface LeitorDocumentos {
  readonly descricao: string;
  ler(instrucao: string, dados: Uint8Array, mime: string, opcoes?: { maxTokens?: number }): Promise<string>;
}

export interface DepsExclusivas2 {
  sessao: (cabecalho?: string) => Promise<Sessao | null>;
  site: (chave: string) => Promise<SiteImobiliaria | null>;
  imobiliaria: RepositorioImobiliaria;
  registros: RepositorioRegistros;
  /** Onde os arquivos do dossiê ficam. Sem armazenamento, grava só metadados e SHA-256 (sem o conteúdo). */
  armazenamento?: ArmazenamentoDocumentos;
  /** Leitor de documentos (DOCUMENTOS_LEITOR). Sem ele, a equipe preenche os campos à mão. */
  leitorDocumentos?: LeitorDocumentos | null;
  /**
   * Consentimento `compartilhamento_grupo` do cliente do lead. Sem esta função, a oferta da Resolve não aparece.
   */
  consentimentoGrupo?: (tenantId: string, empresaId: string, lead: Lead) => Promise<boolean>;
  /**
   * Registros do CRM com os contatos ativos do grupo (`crm_contatos_ativos`). Com eles, o limite considera todos
   * os contatos do grupo e o lembrete enviado entra na mesma contagem; sem eles, conta só os lembretes daqui.
   */
  contatosCrm?: RepositorioRegistros;
  /**
   * Canal oficial do grupo para mensagem ao cliente (ver `canalWhatsappPosChave`). Sem ele, ou quando não há
   * canal para a empresa, a equipe envia por fora e registra o canal usado (ou recebe 503).
   */
  enviarLembrete?: CanalLembrete;
  /** Pessoa do Cliente 360 ligada ao lead (registro de fonte "imobiliaria"); null quando não resolvida. */
  pessoaDoLead?: (tenantId: string, empresaId: string, lead: Lead) => Promise<string | null>;
  /** Consentimento vigente no Core (`core.consentimentos.possuiBase`): a revogação registrada lá vence. */
  consentimentoCore?: (
    tenantId: string,
    empresaId: string,
    pessoaId: string,
    finalidade: FinalidadePosChave,
  ) => Promise<boolean>;
  /** Diário único de contatos do grupo (`crm.contatos`): reserva antes de enviar, confirma ou cancela depois. */
  diarioContatos?: DiarioContatosGrupo;
  /** Catálogo e abertura de ordem da Resolve: a mesma função usada pela rota pública da loja. */
  resolve?: {
    catalogo: (
      tenant: string,
      empresa: string,
      soAtivos: boolean,
    ) => Promise<{ codigo: string; nome: string; categoria: string; precoCentavos: number | null; unidade?: string }[]>;
    abrirPedido: (dados: unknown, origem: "imobiliaria", autor: string) => Promise<{ protocolo: string }>;
    site: string;
  };
  urlPublica?: string;
  agora?: () => Date;
}

export type FinalidadePosChave = "marketing_proprio" | "compartilhamento_grupo";

export interface CanalLembrete {
  /** Há canal para mandar mensagem ao cliente desta empresa? */
  disponivel: (tenantId: string, empresaId: string) => Promise<boolean>;
  /** Envia o texto ao telefone do lead. Lança erro quando o provedor não confirma o envio. */
  enviar: (
    tenantId: string,
    empresaId: string,
    lead: Pick<Lead, "telefone">,
    texto: string,
  ) => Promise<{ canal: string; idMensagem: string | null }>;
}

export interface DiarioContatosGrupo {
  reservar: (
    tenantId: string,
    pedido: { pessoaId: string; empresaId: string; chave: string; canal: string },
  ) => Promise<{ permitido: boolean; motivo?: string; liberadoEm?: Date }>;
  confirmar: (tenantId: string, chave: string) => Promise<void>;
  cancelar: (tenantId: string, chave: string) => Promise<void>;
}

interface ConfigWahaPosChave {
  url: string;
  chave: string;
  sessao: string;
}
interface ConfigMetaPosChave {
  token: string;
  numeroId: string;
  versao: string;
  /** Template de UTILIDADE aprovado na Meta, com uma variável no corpo (o texto do lembrete). */
  modelo: string;
}

/** Telefone brasileiro em dígitos com DDI 55; null quando não dá para identificar um número. */
export function telefoneWhatsapp(telefone: string): string | null {
  const d = telefone.replace(/\D/g, "");
  if (d.length === 10 || d.length === 11) return `55${d}`;
  if ((d.length === 12 || d.length === 13) && d.startsWith("55")) return d;
  return null;
}

const idWaha = (j: unknown): string | null => {
  const d = j as { id?: unknown } | null;
  const id = d?.id as { _serialized?: unknown; id?: unknown } | string | undefined;
  const v = typeof id === "string" ? id : (id?._serialized ?? id?.id);
  return typeof v === "string" && v ? v : null;
};

/**
 * Canal oficial do grupo para o cliente (decisão de 17/11/2026, ver CLAUDE.md): WhatsApp pelo Servidor Kytto
 * (WAHA) e, só se configurada explicitamente, a Cloud API da Meta como alternativa (template aprovado, porque o
 * lembrete sai fora da janela de 24 h). O número do ambiente pertence a uma empresa: `empresaDoCanal` diz qual.
 * Sem WAHA nem Meta, devolve `undefined` (a rota responde 503 e a rotina não envia nada).
 */
export function canalWhatsappPosChave(c: {
  waha: ConfigWahaPosChave | null;
  meta: ConfigMetaPosChave | null;
  empresaDoCanal: () => Promise<{ tenantId: string; empresaId: string } | null>;
  requisitar?: typeof fetch;
}): CanalLembrete | undefined {
  if (!c.waha && !c.meta) return undefined;
  const requisitar = c.requisitar ?? requisitarHttpsPublico;
  const disponivel = async (tenantId: string, empresaId: string) => {
    const dono = await c.empresaDoCanal();
    return !!dono && dono.tenantId === tenantId && dono.empresaId === empresaId;
  };
  return {
    disponivel,
    async enviar(tenantId, empresaId, lead, texto) {
      if (!(await disponivel(tenantId, empresaId)))
        throw new Error("Canal WhatsApp não configurado para esta empresa.");
      const numero = telefoneWhatsapp(lead.telefone ?? "");
      if (!numero) throw new Error("Telefone do cliente inválido para WhatsApp.");
      const falhas: string[] = [];
      if (c.waha) {
        try {
          const r = await requisitar(`${c.waha.url}/api/sendText`, {
            method: "POST",
            headers: { "content-type": "application/json", "x-api-key": c.waha.chave },
            body: JSON.stringify({ session: c.waha.sessao, chatId: `${numero}@c.us`, text: texto }),
            redirect: "error",
            signal: AbortSignal.timeout(15_000),
          });
          if (r.ok) return { canal: "whatsapp_waha", idMensagem: idWaha(await r.json().catch(() => null)) };
          falhas.push(`Servidor Kytto (WAHA) respondeu HTTP ${r.status}`);
        } catch {
          falhas.push("Servidor Kytto (WAHA) fora do ar");
        }
      }
      if (c.meta) {
        try {
          const r = await requisitar(`https://graph.facebook.com/${c.meta.versao}/${c.meta.numeroId}/messages`, {
            method: "POST",
            headers: { authorization: `Bearer ${c.meta.token}`, "content-type": "application/json" },
            body: JSON.stringify({
              messaging_product: "whatsapp",
              to: numero,
              type: "template",
              template: {
                name: c.meta.modelo,
                language: { code: "pt_BR" },
                components: [{ type: "body", parameters: [{ type: "text", text: texto.slice(0, 1000) }] }],
              },
            }),
            redirect: "error",
            signal: AbortSignal.timeout(15_000),
          });
          const j = (await r.json().catch(() => null)) as { messages?: { id?: string }[] } | null;
          const id = j?.messages?.[0]?.id;
          if (r.ok && id) return { canal: "whatsapp_meta", idMensagem: id };
          falhas.push(`Cloud API da Meta respondeu HTTP ${r.status}`);
        } catch {
          falhas.push("Cloud API da Meta fora do ar");
        }
      }
      throw new Error(`Envio não confirmado: ${falhas.join("; ")}.`);
    },
  };
}

/**
 * Canal do ambiente: WAHA_URL + WAHA_CHAVE (ou WAHA_API_KEY) + WAHA_SESSAO do Servidor Kytto; Meta só com
 * PORTAL_WHATSAPP_META_TOKEN, PORTAL_WHATSAPP_META_PHONE_ID, PORTAL_WHATSAPP_META_GRAPH_VERSION e
 * IMOB_POS_CHAVE_META_MODELO (template aprovado). Nada de endereço ou chave padrão no código.
 */
export function canalPosChaveDoAmbiente(
  env: NodeJS.ProcessEnv,
  empresaDoCanal: () => Promise<{ tenantId: string; empresaId: string } | null>,
): CanalLembrete | undefined {
  const url = (env.WAHA_URL ?? "").trim().replace(/\/+$/, "");
  const chave = (env.WAHA_CHAVE || env.WAHA_API_KEY || "").trim();
  const versao = env.PORTAL_WHATSAPP_META_GRAPH_VERSION ?? "";
  const numeroId = env.PORTAL_WHATSAPP_META_PHONE_ID ?? "";
  const meta =
    env.PORTAL_WHATSAPP_META_TOKEN &&
    /^\d+$/.test(numeroId) &&
    /^v\d+\.\d+$/.test(versao) &&
    env.IMOB_POS_CHAVE_META_MODELO
      ? { token: env.PORTAL_WHATSAPP_META_TOKEN, numeroId, versao, modelo: env.IMOB_POS_CHAVE_META_MODELO }
      : null;
  return canalWhatsappPosChave({
    waha: url && chave ? { url, chave, sessao: (env.WAHA_SESSAO ?? "").trim() || "casanova" } : null,
    meta,
    empresaDoCanal,
  });
}

/** Serviços do grupo usados pelo pós-chave, lidos do registro de serviços da plataforma (quando existem). */
export function servicosGrupoPosChave(servicos: {
  existe(nome: string): boolean;
  obter<T>(nome: string): T;
}): Pick<DepsExclusivas2, "pessoaDoLead" | "consentimentoCore" | "diarioContatos"> {
  return {
    pessoaDoLead: async (t, e, lead) =>
      servicos.existe("pessoas.referencias")
        ? servicos
            .obter<{ pessoaDaFonte(t: string, e: string, s: string, id: string): Promise<string | null> }>(
              "pessoas.referencias",
            )
            .pessoaDaFonte(t, e, "imobiliaria", lead.id)
        : null,
    consentimentoCore: async (t, e, pessoaId, finalidade) => {
      if (!servicos.existe("core.consentimentos")) throw new Error("Serviço de consentimentos indisponível.");
      return servicos
        .obter<{ possuiBase(t: string, p: string, f: string, e?: string): Promise<boolean> }>("core.consentimentos")
        .possuiBase(t, pessoaId, finalidade, e);
    },
    diarioContatos: servicos.existe("crm.contatos") ? servicos.obter<DiarioContatosGrupo>("crm.contatos") : undefined,
  };
}

/** Armazenamento do ambiente (mesmo bucket privado da central de documentos), se configurado. */
export const armazenamentoDossieDoAmbiente = (): ArmazenamentoDocumentos | undefined =>
  process.env.DOCUMENTOS_GCS ? armazenamentoGcs(process.env.DOCUMENTOS_GCS) : undefined;

type Escopo = { tenantId: string; empresaId: string; usuarioId: string; site: string };
/** Quem age no envio: a pessoa da equipe (tela) ou a rotina. */
type Alvo = { tenantId: string; empresaId: string; autor: string };
interface ExecucaoRotina {
  dia: string;
  em: string;
  estado: "em_andamento" | "concluida";
  enviados: number;
  bloqueados: number;
}
type RotinaBloqueio = { posChaveId: string; lembreteId: string; status: number; motivo: string };

interface Dossie {
  codigo: string;
  matricula: DadosMatricula | null;
  certidoes: Partial<Record<TipoCertidao, Certidao>>;
  documentos: (DocumentoDossie & { chaveArquivo: string | null })[];
  relatorios: { versao: number; sha256: string; geradoEm: string; geradoPor: string; cor: string }[];
}

interface PosChave {
  id: string;
  leadId: string;
  imovelCodigo: string;
  imovelTitulo: string;
  bairro: string;
  cidade: string;
  tipoNegocio: "venda" | "locacao";
  entregaEm: string;
  itens: ItemMudanca[];
  lembretes: (LembreteManutencao & { enviadoEm: string | null; canal: string | null })[];
  pedidosResolve: { protocolo: string; em: string }[];
  tokenHash: string;
  criadoPor: string;
  criadoEm: string;
  atualizadoEm: string;
}

const soDigitos = (s: string) => s.replace(/\D/g, "");
const mesmoTelefone = (a: string, b: string) => {
  const x = soDigitos(a);
  const y = soDigitos(b);
  return x.length >= 10 && y.length >= 10 && x.slice(-10) === y.slice(-10);
};

export async function registrarExclusivasImobiliaria2(app: FastifyInstance, deps: DepsExclusivas2) {
  const agora = deps.agora ?? (() => new Date());
  const repo = deps.registros;
  const url = deps.urlPublica ?? "https://casanova.kytto.com.br";

  const escopo = async (req: FastifyRequest, permissao: string): Promise<Escopo> => {
    const s = await deps.sessao(req.headers.authorization);
    if (!s) throw new ErroHttp(401, "Acesso restrito à equipe autorizada. Faça login na plataforma.");
    if (!s.permissoes.includes("*") && !s.permissoes.includes(permissao))
      throw new ErroHttp(403, "Seu perfil não tem permissão para esta ação.");
    const site = await deps.site(s.site);
    if (!site || site.tenantId !== s.tenantId) throw new ErroHttp(403, "Empresa da sessão não encontrada.");
    return { tenantId: s.tenantId, empresaId: site.empresaId, usuarioId: s.usuarioId, site: s.site };
  };
  const tratar = async (reply: FastifyReply, fn: () => Promise<unknown>) => {
    try {
      return await fn();
    } catch (e) {
      if (e instanceof ErroHttp) return reply.code(e.status).send({ ok: false, erro: e.message, ...e.extra });
      if (e instanceof z.ZodError)
        return reply.code(400).send({ ok: false, erro: e.issues[0]?.message ?? "Dados inválidos." });
      throw e;
    }
  };
  const rota =
    (permissao: string, fn: (e: Escopo, req: FastifyRequest, reply: FastifyReply) => Promise<unknown>) =>
    (req: FastifyRequest, reply: FastifyReply) =>
      tratar(reply, async () => fn(await escopo(req, permissao), req, reply));
  const param = (req: FastifyRequest, nome: string) => String((req.params as Record<string, string>)[nome] ?? "");

  const imovel = async (e: Escopo, codigo: string): Promise<Imovel> => {
    const i = await deps.imobiliaria.obterImovelPorChave(e.tenantId, e.empresaId, codigo);
    if (!i || i.empresaId !== e.empresaId) throw new ErroHttp(404, `Imóvel ${codigo} não encontrado no acervo.`);
    return i;
  };

  // ======================================================================== E1 — dossiê de due diligence
  const chaveDossie = (e: Escopo, codigo: string) => `${e.empresaId}:${codigo}`;
  const lerDossie = async (e: Escopo, codigo: string): Promise<Dossie> =>
    (await repo.transacao(e.tenantId, (tx) => tx.obter<Dossie>(TIPO.dossie, chaveDossie(e, codigo)))) ?? {
      codigo,
      matricula: null,
      certidoes: {},
      documentos: [],
      relatorios: [],
    };
  const salvarDossie = (e: Escopo, d: Dossie) =>
    repo.transacao(e.tenantId, (tx) => tx.salvar(TIPO.dossie, chaveDossie(e, d.codigo), e.empresaId, d));
  const visaoDossie = (d: Dossie, i: Imovel) => ({
    imovel: { codigo: i.codigo, titulo: i.titulo, bairro: i.bairro, cidade: i.cidade, status: i.status },
    semaforo: semaforoDossie(d.matricula, d.certidoes, agora()),
    matricula: d.matricula,
    checklist: checklistCertidoes(d.certidoes, agora()),
    documentos: d.documentos.map(({ chaveArquivo: _c, ...doc }) => doc),
    relatorios: [...d.relatorios].sort((a, b) => b.versao - a.versao),
  });
  const configuracao = () => ({
    leitorDocumentos: deps.leitorDocumentos ? deps.leitorDocumentos.descricao : null,
    armazenamento: deps.armazenamento?.tipo ?? "somente_metadados",
  });

  app.get(
    "/api/imobiliaria/dossies",
    rota(LER, async (e) => {
      const [imoveis, dossies] = await Promise.all([
        deps.imobiliaria.listarImoveis(e.tenantId, e.empresaId),
        repo.transacao(e.tenantId, (tx) => tx.listar<Dossie>(TIPO.dossie, e.empresaId)),
      ]);
      const porCodigo = new Map(dossies.map((d) => [d.codigo, d]));
      return {
        ok: true,
        configuracao: configuracao(),
        imoveis: imoveis
          .filter((i) => i.empresaId === e.empresaId)
          .map((i) => {
            const d = porCodigo.get(i.codigo);
            return {
              codigo: i.codigo,
              titulo: i.titulo,
              bairro: i.bairro,
              status: i.status,
              temDossie: !!d,
              documentos: d?.documentos.length ?? 0,
              semaforo: d ? semaforoDossie(d.matricula, d.certidoes, agora()).cor : null,
              ultimoRelatorio: d?.relatorios.at(-1)?.geradoEm ?? null,
            };
          }),
      };
    }),
  );

  app.get(
    "/api/imobiliaria/dossies/:codigo",
    rota(LER, async (e, req) => {
      const i = await imovel(e, param(req, "codigo"));
      return { ok: true, configuracao: configuracao(), dossie: visaoDossie(await lerDossie(e, i.codigo), i) };
    }),
  );

  app.post(
    "/api/imobiliaria/dossies/:codigo/documentos",
    rota(GRAVAR, async (e, req, reply) => {
      const b = z
        .object({
          categoria: z.enum(["matricula", "certidao"]),
          tipoCertidao: z.enum(TIPOS_CERTIDAO).optional(),
          nomeArquivo: z
            .string()
            .trim()
            .min(1)
            .max(120)
            .transform((n) => n.replace(/[^\p{L}\p{N} ._-]/gu, "_")),
          mime: z.enum(MIMES),
          arquivoBase64: z
            .string()
            .min(8)
            .max(Math.ceil((LIMITE_BYTES * 4) / 3) + 8),
          lerAutomaticamente: z.boolean().default(true),
        })
        .parse(req.body);
      if (b.categoria === "certidao" && !b.tipoCertidao && !(b.lerAutomaticamente && deps.leitorDocumentos))
        throw new ErroHttp(400, "Informe o tipo da certidão.");
      const i = await imovel(e, param(req, "codigo"));
      const bytes = new Uint8Array(Buffer.from(b.arquivoBase64, "base64"));
      if (bytes.length === 0 || bytes.length > LIMITE_BYTES) throw new ErroHttp(413, "Arquivo vazio ou acima de 8 MB.");
      // O tipo declarado tem de bater com a assinatura do arquivo (PDF, PNG ou JPEG): extensão trocada é recusada.
      const comeca = (...b: number[]) => b.every((x, i) => bytes[i] === x);
      const confere =
        b.mime === "application/pdf"
          ? comeca(0x25, 0x50, 0x44, 0x46)
          : b.mime === "image/png"
            ? comeca(0x89, 0x50, 0x4e, 0x47)
            : comeca(0xff, 0xd8, 0xff);
      if (!confere) throw new ErroHttp(415, "O conteúdo do arquivo não corresponde ao tipo informado.");
      const id = randomUUID();
      const em = agora().toISOString();
      const doc: Dossie["documentos"][number] = {
        id,
        categoria: b.categoria,
        tipoCertidao: b.tipoCertidao ?? null,
        nomeArquivo: b.nomeArquivo,
        mime: b.mime,
        bytes: bytes.length,
        sha256: sha256(bytes),
        guardado: deps.armazenamento ? deps.armazenamento.tipo : "somente_metadados",
        enviadoPor: e.usuarioId,
        enviadoEm: em,
        chaveArquivo: null,
      };
      const d = await lerDossie(e, i.codigo);
      // Leitura assistida: só com leitor configurado; falha da leitura não perde o arquivo.
      let leitura: { origem: "leitor" | "manual"; aviso: string | null } = {
        origem: "manual",
        aviso: deps.leitorDocumentos ? null : "Leitor de documentos não configurado: preencha os campos à mão.",
      };
      if (deps.leitorDocumentos && b.lerAutomaticamente) {
        try {
          if (b.categoria === "matricula") {
            const r = interpretarLeituraMatricula(
              await deps.leitorDocumentos.ler(INSTRUCAO_LEITURA_MATRICULA, bytes, b.mime, { maxTokens: 2000 }),
            );
            if (r) {
              d.matricula = {
                ...r,
                proprietarioConfere: d.matricula?.proprietarioConfere ?? null,
                origem: "leitor",
                atualizadoEm: em,
              };
              leitura = { origem: "leitor", aviso: "Campos lidos do documento: revise antes de usar." };
            } else leitura.aviso = "O leitor não devolveu campos reconhecíveis: preencha à mão.";
          } else {
            const r = interpretarLeituraCertidao(
              await deps.leitorDocumentos.ler(INSTRUCAO_LEITURA_CERTIDAO, bytes, b.mime, { maxTokens: 500 }),
            );
            const tipo = b.tipoCertidao ?? r?.tipo ?? null;
            if (r && tipo) {
              doc.tipoCertidao = tipo;
              d.certidoes[tipo] = {
                tipo,
                validaAte: r.validaAte,
                resultado: r.resultado,
                origem: "leitor",
                atualizadoEm: em,
              };
              leitura = { origem: "leitor", aviso: "Validade lida do documento: revise antes de usar." };
            } else leitura.aviso = "O leitor não identificou a certidão: informe tipo e validade à mão.";
          }
        } catch {
          leitura.aviso = "Falha na leitura assistida: preencha os campos à mão.";
        }
      }
      if (b.categoria === "certidao" && !doc.tipoCertidao) throw new ErroHttp(400, "Informe o tipo da certidão.");
      // O arquivo só vai ao bucket depois de todas as validações, para não deixar arquivo órfão.
      if (deps.armazenamento) {
        doc.chaveArquivo = `${e.empresaId}/dossie-${id}`;
        await deps.armazenamento.gravar(doc.chaveArquivo, bytes, b.mime);
      }
      d.documentos.push(doc);
      await salvarDossie(e, d);
      const { chaveArquivo: _c, ...publico } = doc;
      return reply.code(201).send({ ok: true, documento: publico, leitura, dossie: visaoDossie(d, i) });
    }),
  );

  app.get(
    "/api/imobiliaria/dossies/:codigo/documentos/:id/arquivo",
    rota(LER, async (e, req, reply) => {
      const i = await imovel(e, param(req, "codigo"));
      const doc = (await lerDossie(e, i.codigo)).documentos.find((x) => x.id === param(req, "id"));
      if (!doc) throw new ErroHttp(404, "Documento não encontrado.");
      if (!doc.chaveArquivo || !deps.armazenamento)
        throw new ErroHttp(404, "Só os metadados e o SHA-256 deste documento foram guardados (sem armazenamento).");
      const conteudo = await deps.armazenamento.ler(doc.chaveArquivo);
      if (!conteudo) throw new ErroHttp(404, "Arquivo não encontrado no armazenamento.");
      return reply
        .header("content-type", doc.mime)
        .header("content-disposition", `attachment; filename="${doc.nomeArquivo.replace(/"/g, "")}"`)
        .header("cache-control", "private, no-store")
        .send(Buffer.from(conteudo));
    }),
  );

  app.put(
    "/api/imobiliaria/dossies/:codigo/matricula",
    rota(GRAVAR, async (e, req) => {
      const b = z
        .object({
          numero: z.string().trim().min(1).max(40).nullable(),
          cartorio: z.string().trim().min(2).max(160).nullable(),
          areaM2: z.number().positive().max(100_000_000).nullable(),
          onus: z
            .array(
              z.object({
                tipo: z.enum(TIPOS_ONUS),
                descricao: z.string().trim().max(300).default(""),
                ativo: z.boolean(),
                quitado: z.boolean().default(false),
              }),
            )
            .max(30),
          proprietarioConfere: z.boolean().nullable(),
        })
        .strict()
        .parse(req.body);
      const i = await imovel(e, param(req, "codigo"));
      const d = await lerDossie(e, i.codigo);
      d.matricula = { ...b, origem: "manual", atualizadoEm: agora().toISOString() };
      await salvarDossie(e, d);
      return { ok: true, dossie: visaoDossie(d, i) };
    }),
  );

  app.put(
    "/api/imobiliaria/dossies/:codigo/certidoes/:tipo",
    rota(GRAVAR, async (e, req) => {
      const tipo = z.enum(TIPOS_CERTIDAO).parse(param(req, "tipo"));
      const b = z
        .object({
          validaAte: z
            .string()
            .regex(/^\d{4}-\d{2}-\d{2}$/, "Validade no formato AAAA-MM-DD.")
            .nullable(),
          resultado: z.enum(["negativa", "positiva", "positiva_efeito_negativa"]).nullable(),
        })
        .parse(req.body);
      const i = await imovel(e, param(req, "codigo"));
      const d = await lerDossie(e, i.codigo);
      d.certidoes[tipo] = { tipo, ...b, origem: "manual", atualizadoEm: agora().toISOString() };
      await salvarDossie(e, d);
      return { ok: true, dossie: visaoDossie(d, i) };
    }),
  );

  app.post(
    "/api/imobiliaria/dossies/:codigo/relatorio",
    rota(GRAVAR, async (e, req, reply) => {
      const i = await imovel(e, param(req, "codigo"));
      const d = await lerDossie(e, i.codigo);
      const conteudo = conteudoRelatorio(i, d.matricula, d.certidoes, d.documentos, agora());
      const hash = sha256(jsonCanonico(conteudo));
      const geradoEm = agora().toISOString();
      const versao = (d.relatorios.at(-1)?.versao ?? 0) + 1;
      const html = htmlRelatorio(conteudo, hash, geradoEm, versao);
      d.relatorios.push({ versao, sha256: hash, geradoEm, geradoPor: e.usuarioId, cor: conteudo.semaforo.cor });
      await repo.transacao(e.tenantId, async (tx) => {
        await tx.salvar(TIPO.dossie, chaveDossie(e, i.codigo), e.empresaId, d);
        await tx.salvar(TIPO.relatorio, `${e.empresaId}:${i.codigo}:${versao}`, e.empresaId, {
          versao,
          sha256: hash,
          geradoEm,
          conteudo,
          html,
        });
      });
      return reply.code(201).send({ ok: true, relatorio: { versao, sha256: hash, geradoEm, conteudo, html } });
    }),
  );

  app.get(
    "/api/imobiliaria/dossies/:codigo/relatorios/:versao",
    rota(LER, async (e, req) => {
      const i = await imovel(e, param(req, "codigo"));
      const versao = Number(param(req, "versao"));
      if (!Number.isInteger(versao) || versao < 1) throw new ErroHttp(400, "Versão inválida.");
      const r = await repo.transacao(e.tenantId, (tx) =>
        tx.obter(TIPO.relatorio, `${e.empresaId}:${i.codigo}:${versao}`),
      );
      if (!r) throw new ErroHttp(404, "Versão do relatório não encontrada.");
      return { ok: true, relatorio: r };
    }),
  );

  // ======================================================================== E6 — pós-chave
  const lead = async (e: Escopo, id: string) => {
    const l = await deps.imobiliaria.obterLead(e.tenantId, id);
    if (!l || l.empresaId !== e.empresaId) throw new ErroHttp(404, "Lead não encontrado.");
    return l;
  };
  /**
   * Consentimento vigente. Com a pessoa do lead resolvida no Cliente 360, vale o Core (revogação vence e uma
   * falha na consulta bloqueia). Sem pessoa resolvida, vale o que o lead registrou no formulário: a oferta da
   * Resolve pelo `consentimentoGrupo` e o lembrete pelo consentimento de contato.
   */
  const consentimentoVigente = async (
    tenant: string,
    empresa: string,
    l: Lead,
    finalidade: FinalidadePosChave,
  ): Promise<{ permitido: boolean; fonte: "core" | "lead"; pessoaId: string | null; motivo?: string }> => {
    let pessoaId: string | null = null;
    if (deps.pessoaDoLead) {
      try {
        pessoaId = await deps.pessoaDoLead(tenant, empresa, l);
      } catch {
        // Falha ao resolver a pessoa não pode cair no consentimento antigo do lead: uma revogação no Core venceria.
        return {
          permitido: false,
          fonte: "core",
          pessoaId: null,
          motivo: "Não foi possível conferir a pessoa no Cliente 360.",
        };
      }
    }
    if (pessoaId && deps.consentimentoCore) {
      const ok = await deps.consentimentoCore(tenant, empresa, pessoaId, finalidade).catch(() => null);
      if (ok === null)
        return {
          permitido: false,
          fonte: "core",
          pessoaId,
          motivo: "Não foi possível conferir o consentimento no Cliente 360.",
        };
      return {
        permitido: ok,
        fonte: "core",
        pessoaId,
        motivo: ok ? undefined : "Sem consentimento vigente no Cliente 360 (revogado ou nunca concedido).",
      };
    }
    if (finalidade === "compartilhamento_grupo")
      return {
        permitido: !!deps.consentimentoGrupo && podeOferecerResolve(await deps.consentimentoGrupo(tenant, empresa, l)),
        fonte: "lead",
        pessoaId,
      };
    const ok = (l as { consentimentoContato?: unknown }).consentimentoContato === true;
    return { permitido: ok, fonte: "lead", pessoaId, motivo: ok ? undefined : "O cliente não autorizou contato." };
  };
  const consentido = async (tenant: string, empresa: string, l: Lead | null) =>
    !!l && (await consentimentoVigente(tenant, empresa, l, "compartilhamento_grupo")).permitido;
  const semToken = ({ tokenHash: _t, ...p }: PosChave) => p;
  /** A Resolve só serve à imobiliária do mesmo tenant (outra empresa do mesmo grupo); fora disso, não há oferta. */
  const resolveLigada = async (tenant?: string) => {
    if (!deps.resolve) return null;
    const s = await deps.site(deps.resolve.site);
    if (!s || (tenant !== undefined && s.tenantId !== tenant)) return null;
    return { ...deps.resolve, tenantId: s.tenantId, empresaId: s.empresaId };
  };

  app.post(
    "/api/imobiliaria/pos-chave",
    rota(GRAVAR, async (e, req, reply) => {
      const b = z
        .object({
          leadId: z.string().uuid(),
          imovelCodigo: z.string().trim().min(2).max(30).optional(),
          tipoNegocio: z.enum(["venda", "locacao"]),
          entregaEm: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data da entrega no formato AAAA-MM-DD."),
          vistoriaLink: z
            .string()
            .trim()
            .url()
            .max(400)
            .refine((u) => u.startsWith("https://"), "O link da vistoria precisa ser https.")
            .optional(),
        })
        .parse(req.body);
      const l = await lead(e, b.leadId);
      const codigo = b.imovelCodigo ?? l.imovelCodigo;
      if (!codigo) throw new ErroHttp(422, "Informe o imóvel entregue (o lead não está ligado a um imóvel).");
      const i = await imovel(e, codigo);
      const token = randomBytes(24).toString("base64url");
      const em = agora().toISOString();
      const p: PosChave = {
        id: randomUUID(),
        leadId: l.id,
        imovelCodigo: i.codigo,
        imovelTitulo: i.titulo,
        bairro: i.bairro,
        cidade: i.cidade,
        tipoNegocio: b.tipoNegocio,
        entregaEm: b.entregaEm,
        itens: montarChecklistMudanca({
          entregaEm: b.entregaEm,
          tipoNegocio: b.tipoNegocio,
          vistoriaLink: b.vistoriaLink ?? null,
        }),
        lembretes: lembretesManutencao(b.entregaEm).map((x) => ({ ...x, enviadoEm: null, canal: null })),
        pedidosResolve: [],
        tokenHash: sha256(token),
        criadoPor: e.usuarioId,
        criadoEm: em,
        atualizadoEm: em,
      };
      await repo.transacao(e.tenantId, async (tx) => {
        await tx.salvar(TIPO.posChave, `${e.empresaId}:${p.id}`, e.empresaId, p);
        await tx.salvar(TIPO.tokenPosChave, p.tokenHash, e.empresaId, { posChaveId: p.id, empresaId: e.empresaId });
      });
      return reply.code(201).send({
        ok: true,
        posChave: semToken(p),
        ofertaResolve: await consentido(e.tenantId, e.empresaId, l),
        // O link aparece só aqui, uma vez; o servidor guarda apenas o hash.
        link: `${url}/casa-nova/${token}?site=${encodeURIComponent(e.site)}`,
      });
    }),
  );

  app.get(
    "/api/imobiliaria/pos-chave",
    rota(LER, async (e) => {
      const lista = await repo.transacao(e.tenantId, (tx) => tx.listar<PosChave>(TIPO.posChave, e.empresaId));
      return {
        ok: true,
        configuracao: {
          consentimento: !!deps.consentimentoGrupo,
          resolve: !!(await resolveLigada(e.tenantId)),
          contatosGrupo: !!deps.contatosCrm || !!deps.diarioContatos,
          envioAutomatico: !!deps.enviarLembrete && (await deps.enviarLembrete.disponivel(e.tenantId, e.empresaId)),
          consentimentoCore: !!deps.pessoaDoLead && !!deps.consentimentoCore,
          rotina: {
            nome: NOME_ROTINA_POS_CHAVE,
            ultimaExecucao:
              (await repo.transacao(e.tenantId, (tx) => tx.listar<ExecucaoRotina>(TIPO.rotina, e.empresaId))).sort(
                (a, b) => b.em.localeCompare(a.em),
              )[0] ?? null,
          },
        },
        checklists: lista
          .map((p) => ({
            ...semToken(p),
            feitos: p.itens.filter((x) => x.feito).length,
            total: p.itens.length,
          }))
          .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)),
      };
    }),
  );

  /** Negócios ganhos ou em proposta, ligados a um imóvel: de onde a equipe escolhe a entrega das chaves. */
  app.get(
    "/api/imobiliaria/pos-chave/candidatos",
    rota(LER, async (e) => ({
      ok: true,
      leads: (await deps.imobiliaria.listarLeads(e.tenantId, e.empresaId, { status: ["ganho", "proposta"] }))
        .filter((l) => l.empresaId === e.empresaId && l.imovelCodigo)
        .sort((a, b) => b.atualizadoEm.getTime() - a.atualizadoEm.getTime())
        .slice(0, 200)
        .map((l) => ({ id: l.id, nome: l.nome, imovelCodigo: l.imovelCodigo, status: l.status })),
    })),
  );

  /** Datas dos contatos ativos com o cliente: do CRM do grupo (todas as empresas do tenant) ou só os daqui. */
  const historicoContatos = async (e: Alvo, l: Lead): Promise<Date[]> => {
    if (deps.contatosCrm)
      return (
        await deps.contatosCrm.transacao(e.tenantId, (tx) =>
          tx.listar<{ pessoaId: string; ocorridaEm: string }>(TIPO_CONTATO_CRM),
        )
      )
        .filter((c) => c.pessoaId === l.id || mesmoTelefone(String(c.pessoaId ?? ""), l.telefone ?? ""))
        .map((c) => new Date(c.ocorridaEm));
    return (
      await repo.transacao(e.tenantId, (tx) =>
        tx.listar<{ leadId: string; em: string }>(TIPO.lembreteEnviado, e.empresaId),
      )
    )
      .filter((c) => c.leadId === l.id)
      .map((c) => new Date(c.em));
  };

  /**
   * Um envio de lembrete, da tela ou da rotina: consentimento vigente, limite do grupo (histórico + diário
   * único do CRM, quando ligado), envio pelo canal oficial e registro. Falha do canal não marca como enviado.
   */
  const enviarLembreteDe = async (
    e: Alvo,
    p: PosChave,
    lembreteId: string,
    manual: { canal?: string } | null,
  ): Promise<{ lembrete: PosChave["lembretes"][number]; origem: "automatico" | "manual"; texto: string }> => {
    const lem = p.lembretes.find((x) => x.id === lembreteId);
    if (!lem) throw new ErroHttp(404, "Lembrete não encontrado.");
    if (lem.enviadoEm) throw new ErroHttp(409, "Este lembrete já foi enviado.");
    const l = await deps.imobiliaria.obterLead(e.tenantId, p.leadId);
    if (!l || l.empresaId !== e.empresaId) throw new ErroHttp(404, "Lead não encontrado.");
    const texto = `${lem.titulo}: ${lem.texto} (${p.imovelTitulo})`;
    const automatico = !!deps.enviarLembrete && (await deps.enviarLembrete.disponivel(e.tenantId, e.empresaId));
    if (!automatico && !manual?.canal)
      throw new ErroHttp(
        503,
        "Envio automático de lembretes não configurado: envie pelo seu canal e informe qual foi usado.",
        { texto },
      );
    const consentimento = await consentimentoVigente(e.tenantId, e.empresaId, l, "marketing_proprio");
    if (!consentimento.permitido)
      throw new ErroHttp(409, consentimento.motivo ?? "Sem consentimento para o contato.", {
        bloqueio: "consentimento",
      });
    const momento = agora();
    const decisao = decidirEnvioLembrete(await historicoContatos(e, l), momento);
    if (!decisao.permitido)
      throw new ErroHttp(409, decisao.motivo ?? "Limite de contato do grupo atingido.", {
        bloqueio: "limite",
        liberadoEm: decisao.liberadoEm?.toISOString() ?? null,
      });
    const canalPedido = automatico ? "whatsapp" : (manual?.canal as string);
    const chaveDiario = `imob-pos-chave:${p.id}:${lem.id}`;
    const diario = deps.diarioContatos && consentimento.pessoaId ? deps.diarioContatos : null;
    if (diario && consentimento.pessoaId) {
      const reserva = await diario.reservar(e.tenantId, {
        pessoaId: consentimento.pessoaId,
        empresaId: e.empresaId,
        chave: chaveDiario,
        canal: canalPedido,
      });
      if (!reserva.permitido)
        throw new ErroHttp(409, reserva.motivo ?? "Limite de contato do grupo atingido.", {
          bloqueio: "limite",
          liberadoEm: reserva.liberadoEm?.toISOString() ?? null,
        });
    }
    let canal = canalPedido;
    let idMensagem: string | null = null;
    if (automatico && deps.enviarLembrete) {
      try {
        const r = await deps.enviarLembrete.enviar(e.tenantId, e.empresaId, l, texto);
        canal = r.canal;
        idMensagem = r.idMensagem;
      } catch (err) {
        if (diario) await diario.cancelar(e.tenantId, chaveDiario).catch(() => undefined);
        throw new ErroHttp(502, err instanceof Error ? err.message : "Envio não confirmado pelo canal.");
      }
    }
    if (diario) await diario.confirmar(e.tenantId, chaveDiario);
    const origem = automatico ? ("automatico" as const) : ("manual" as const);
    const em = momento.toISOString();
    lem.enviadoEm = em;
    lem.canal = canal;
    await repo.transacao(e.tenantId, async (tx) => {
      // Relê o checklist dentro da transação: o cliente pode ter marcado itens pelo link enquanto o envio corria.
      const atual = (await tx.obter<PosChave>(TIPO.posChave, `${e.empresaId}:${p.id}`, e.empresaId)) ?? p;
      const lembretes = atual.lembretes.map((x) => (x.id === lem.id ? { ...x, enviadoEm: em, canal } : x));
      await tx.salvar(TIPO.posChave, `${e.empresaId}:${p.id}`, e.empresaId, { ...atual, lembretes, atualizadoEm: em });
      await tx.salvar(TIPO.lembreteEnviado, randomUUID(), e.empresaId, {
        leadId: l.id,
        posChaveId: p.id,
        lembreteId: lem.id,
        canal,
        origem,
        idMensagem,
        consentimento: consentimento.fonte,
        autor: e.autor,
        em,
      });
    });
    if (deps.contatosCrm)
      await deps.contatosCrm.transacao(e.tenantId, (tx) =>
        tx.salvar(TIPO_CONTATO_CRM, randomUUID(), e.empresaId, {
          pessoaId: l.telefone ? soDigitos(l.telefone) : l.id,
          ocorridaEm: em,
          canal,
        }),
      );
    return { lembrete: lem, origem, texto };
  };

  app.post(
    "/api/imobiliaria/pos-chave/:id/lembretes/:lembrete/enviar",
    rota(GRAVAR, async (e, req) => {
      const b = z
        .object({ canal: z.enum(["whatsapp", "email", "telefone", "presencial"]).optional() })
        .parse(req.body ?? {});
      const p = await repo.transacao(e.tenantId, (tx) =>
        tx.obter<PosChave>(TIPO.posChave, `${e.empresaId}:${param(req, "id")}`),
      );
      if (!p) throw new ErroHttp(404, "Checklist pós-chave não encontrado.");
      const r = await enviarLembreteDe(
        { tenantId: e.tenantId, empresaId: e.empresaId, autor: e.usuarioId },
        p,
        param(req, "lembrete"),
        { canal: b.canal },
      );
      return { ok: true, ...r };
    }),
  );

  /**
   * Rotina diária "Lembretes do pós-chave": envia pelo canal oficial os lembretes vencidos e ainda não enviados,
   * no máximo um por cliente por rodada, sempre pelo mesmo caminho da tela (consentimento + limite do grupo).
   * Roda uma vez por dia por empresa (marca do dia gravada); `forcar` (tela) ignora a marca, nunca reenvia.
   */
  const rodarLembretesPosChave = async (
    tenantId: string,
    empresaId: string,
    opcoes: { autor?: string; forcar?: boolean } = {},
  ) => {
    const momento = agora();
    const dia = momento.toISOString().slice(0, 10);
    const base = { rotina: NOME_ROTINA_POS_CHAVE, dia, enviados: 0, bloqueados: [] as RotinaBloqueio[] };
    if (!deps.enviarLembrete || !(await deps.enviarLembrete.disponivel(tenantId, empresaId)))
      return { ...base, executada: false, motivo: "Canal WhatsApp do grupo não configurado para esta empresa." };
    const marca = `${empresaId}:${dia}`;
    const jaRodou = await repo.transacao(tenantId, async (tx) => {
      const anterior = await tx.obter<ExecucaoRotina>(TIPO.rotina, marca, empresaId);
      // Execução interrompida (queda no meio) não trava o dia: depois de 2 h em andamento, pode rodar de novo.
      const travada =
        anterior?.estado === "em_andamento" && momento.getTime() - new Date(anterior.em).getTime() > 2 * 3_600_000;
      if (!opcoes.forcar && anterior && !travada) return true;
      await tx.salvar(TIPO.rotina, marca, empresaId, {
        dia,
        em: momento.toISOString(),
        estado: "em_andamento",
        enviados: 0,
        bloqueados: 0,
      } satisfies ExecucaoRotina);
      return false;
    });
    if (jaRodou) return { ...base, executada: false, motivo: "A rotina já rodou hoje para esta empresa." };
    const lista = await repo.transacao(tenantId, (tx) => tx.listar<PosChave>(TIPO.posChave, empresaId));
    const alvo: Alvo = { tenantId, empresaId, autor: opcoes.autor ?? "rotina-pos-chave" };
    const porCliente = new Set<string>();
    for (const p of lista.sort((a, b) => a.entregaEm.localeCompare(b.entregaEm))) {
      if (porCliente.has(p.leadId)) continue;
      const vencido = p.lembretes
        .filter((x) => !x.enviadoEm && x.data <= dia)
        .sort((a, b) => a.data.localeCompare(b.data))[0];
      if (!vencido) continue;
      porCliente.add(p.leadId);
      try {
        await enviarLembreteDe(alvo, p, vencido.id, null);
        base.enviados++;
      } catch (err) {
        if (!(err instanceof ErroHttp)) throw err;
        base.bloqueados.push({ posChaveId: p.id, lembreteId: vencido.id, status: err.status, motivo: err.message });
      }
    }
    await repo.transacao(tenantId, (tx) =>
      tx.salvar(TIPO.rotina, marca, empresaId, {
        dia,
        em: momento.toISOString(),
        estado: "concluida",
        enviados: base.enviados,
        bloqueados: base.bloqueados.length,
      } satisfies ExecucaoRotina),
    );
    return { ...base, executada: true };
  };

  app.post(
    "/api/imobiliaria/pos-chave/lembretes/rodar",
    rota(GRAVAR, async (e) => ({
      ok: true,
      ...(await rodarLembretesPosChave(e.tenantId, e.empresaId, { autor: e.usuarioId, forcar: true })),
    })),
  );

  // ------------------------------------------------------------ link público do cliente
  const porToken = async (token: string, chaveSite: string) => {
    if (!/^[A-Za-z0-9_-]{32}$/.test(token)) throw new ErroHttp(404, "Link inválido ou expirado.");
    const h = sha256(token);
    const site = await deps.site(chaveSite);
    if (!site) throw new ErroHttp(404, "Link inválido ou expirado.");
    const ref = await repo.transacao(site.tenantId, (tx) =>
      tx.obter<{ posChaveId: string; empresaId: string }>(TIPO.tokenPosChave, h),
    );
    if (!ref) throw new ErroHttp(404, "Link inválido ou expirado.");
    const p = await repo.transacao(site.tenantId, (tx) =>
      tx.obter<PosChave>(TIPO.posChave, `${ref.empresaId}:${ref.posChaveId}`),
    );
    if (!p || p.tokenHash !== h) throw new ErroHttp(404, "Link inválido ou expirado.");
    return { p, tenant: site.tenantId, empresa: ref.empresaId };
  };
  const tokenDe = (req: FastifyRequest) => ({
    token: param(req, "token"),
    site: String((req.query as { site?: string }).site ?? "casanova"),
  });
  /** Consentimento lido na hora: revogação vale de imediato. */
  const ofertaPublica = async (tenant: string, empresa: string, p: PosChave) => {
    const l = await deps.imobiliaria.obterLead(tenant, p.leadId);
    if (!(await consentido(tenant, empresa, l && l.empresaId === empresa ? l : null))) return null;
    const r = await resolveLigada(tenant);
    if (!r) return null;
    const categorias = new Set(p.lembretes.map((x) => x.categoriaResolve.toLowerCase()));
    const catalogo = await r.catalogo(r.tenantId, r.empresaId, true);
    return {
      servicos: catalogo
        .filter((c) => categorias.has(c.categoria.toLowerCase()))
        .slice(0, 12)
        .map((c) => ({ codigo: c.codigo, nome: c.nome, categoria: c.categoria, precoCentavos: c.precoCentavos })),
    };
  };
  const visaoPublica = async (tenant: string, empresa: string, p: PosChave) => ({
    imovel: { titulo: p.imovelTitulo, bairro: p.bairro, cidade: p.cidade },
    tipoNegocio: p.tipoNegocio,
    entregaEm: p.entregaEm,
    itens: p.itens,
    lembretes: p.lembretes.map(({ enviadoEm: _e, canal: _c, ...x }) => x),
    pedidosResolve: p.pedidosResolve,
    ofertaResolve: await ofertaPublica(tenant, empresa, p),
    aviso:
      "Orientações gerais. Documentos, prazos e taxas das concessionárias são os informados nos canais oficiais de cada uma.",
  });

  app.get("/api/publico/pos-chave/:token", (req, reply) =>
    tratar(reply, async () => {
      const t = tokenDe(req);
      const { p, tenant, empresa } = await porToken(t.token, t.site);
      return { ok: true, checklist: await visaoPublica(tenant, empresa, p) };
    }),
  );

  app.post("/api/publico/pos-chave/:token/itens/:item", (req, reply) =>
    tratar(reply, async () => {
      const t = tokenDe(req);
      const { p, tenant, empresa } = await porToken(t.token, t.site);
      const b = z.object({ feito: z.boolean() }).parse(req.body);
      const item = p.itens.find((x) => x.id === param(req, "item"));
      if (!item) throw new ErroHttp(404, "Item não encontrado.");
      const em = agora().toISOString();
      item.feito = b.feito;
      item.feitoEm = b.feito ? em : null;
      p.atualizadoEm = em;
      await repo.transacao(tenant, (tx) => tx.salvar(TIPO.posChave, `${empresa}:${p.id}`, empresa, p));
      return { ok: true, checklist: await visaoPublica(tenant, empresa, p) };
    }),
  );

  app.post("/api/publico/pos-chave/:token/resolve", (req, reply) =>
    tratar(reply, async () => {
      const t = tokenDe(req);
      const { p, tenant, empresa } = await porToken(t.token, t.site);
      const oferta = await ofertaPublica(tenant, empresa, p);
      if (!oferta) throw new ErroHttp(403, "Serviços da Resolve indisponíveis para este link.");
      const r = await resolveLigada(tenant);
      if (!r) throw new ErroHttp(503, "Resolve não ligada a esta plataforma.");
      const b = z
        .object({
          nome: z.string().trim().min(2).max(120),
          telefone: z.string().trim().min(10).max(20),
          endereco: z.string().trim().min(5).max(200),
          servicos: z
            .array(z.object({ codigo: z.string().min(1).max(40), quantidade: z.number().int().min(1).max(50) }))
            .min(1)
            .max(10),
          observacao: z.string().trim().max(500).default(""),
          consentimento: z.literal(true, { message: "É preciso autorizar o contato da Resolve." }),
        })
        .parse(req.body);
      const desde = agora().getTime() - 86_400_000;
      if (p.pedidosResolve.filter((x) => new Date(x.em).getTime() > desde).length >= 3)
        throw new ErroHttp(429, "Limite de pedidos por dia neste link atingido. Tente amanhã.");
      const nomes = new Map(oferta.servicos.map((s) => [s.codigo, s.nome]));
      for (const s of b.servicos)
        if (!nomes.has(s.codigo)) throw new ErroHttp(400, `Serviço ${s.codigo} não está na oferta.`);
      // Mesma função da rota pública /api/publico/resolve/ordens: regra, protocolo e aviso à equipe ficam lá.
      const ordem = await r.abrirPedido(
        {
          site: r.site,
          nome: b.nome,
          telefone: b.telefone,
          endereco: b.endereco,
          bairro: p.bairro,
          cidade: p.cidade,
          servicos: b.servicos.map((s) => ({
            codigo: s.codigo,
            descricao: nomes.get(s.codigo),
            quantidade: s.quantidade,
          })),
          observacao: [`Pós-chave Casa Nova (${p.imovelCodigo}).`, b.observacao].filter(Boolean).join(" "),
          consentimento: true,
        },
        "imobiliaria",
        "cliente-pos-chave",
      );
      const em = agora().toISOString();
      p.pedidosResolve.push({ protocolo: ordem.protocolo, em });
      p.atualizadoEm = em;
      await repo.transacao(tenant, (tx) => tx.salvar(TIPO.posChave, `${empresa}:${p.id}`, empresa, p));
      return reply.code(201).send({ ok: true, protocolo: ordem.protocolo });
    }),
  );

  return { rodarLembretesPosChave };
}

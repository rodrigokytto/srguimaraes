/**
 * WhatsApp da Resolve pelo canal oficial do grupo (decisão de 17/11/2026: Servidor Kytto/WAHA; Meta só se
 * configurada) — itens 7 e 18 da auditoria v37.
 *
 * Orçamento express (item 7): antes, a rota escolhia itens de uma tabela fixa de 6 serviços com códigos
 * "SINAPI-" de exemplo e respondia `salvo: false`. Agora:
 * - os itens saem do catálogo gravado pela equipe (o Cérebro escolhe; sem IA, regra marcada `origem: "regra"`);
 * - o orçamento é gravado com número sequencial;
 * - o envio ao cliente vai pelo canal oficial, só com consentimento e dentro do limite de contato do grupo
 *   (4 contatos ativos em 30 dias, 48 h entre contatos; diário único `crm.contatos` quando há pessoa do
 *   Cliente 360). Sem canal, só grava e diz isso.
 *
 * Telefone nunca vai para log nem para o modelo; o histórico de contatos guarda só o hash do número.
 */
import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { Lead } from "@plataforma/mod-imobiliaria";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import {
  criarProtecao,
  type DepsProtecao,
  type EscolhaItens,
  type EscopoEquipe,
  type IaOnda33,
  type ItemTabela,
  lerEscolhaItens,
  promptOrcamento,
} from "./ia-onda33.ts";
import type { CanalLembrete, DiarioContatosGrupo } from "./imobiliaria-exclusivas-2.ts";
import { decidirEnvioLembrete } from "./imobiliaria-exclusivas-2-regras.ts";
import { ErroHttp } from "./imobiliaria-operacao-tipos.ts";
import type { ItemCatalogoResolve, OrdemResolve, ServicoResolve } from "./resolve-servidor.ts";
import { PERMISSOES_RESOLVE_EQUIPE } from "./resolve-sinapi.ts";

const TIPO = {
  orcamento: "resolve_orcamento",
  sequencia: "resolve_sequencia_orcamento",
  contato: "resolve_contato_whatsapp",
};

const PERMISSOES = [...PERMISSOES_RESOLVE_EQUIPE, "erp.catalogo.gravar"];

// =============================================================================================================
// Canal oficial e governança de contato
// =============================================================================================================

/** Canal WhatsApp da Resolve: só precisa do telefone do cliente. */
export interface CanalWhatsappResolve {
  disponivel: (tenantId: string, empresaId: string) => Promise<boolean>;
  enviar: (
    tenantId: string,
    empresaId: string,
    telefone: string,
    texto: string,
  ) => Promise<{ canal: string; idMensagem: string | null }>;
}

/** Adapta o canal oficial do grupo (`canalPosChaveDoAmbiente`) para a Resolve. */
export function canalResolveDe(canal: CanalLembrete | undefined): CanalWhatsappResolve | undefined {
  if (!canal) return undefined;
  return {
    disponivel: canal.disponivel,
    enviar: (t, e, telefone, texto) => canal.enviar(t, e, { telefone } as Lead, texto),
  };
}

export const hashTelefone = (telefone: string) =>
  createHash("sha256")
    .update(telefone.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, ""))
    .digest("hex");

export interface DepsGovernanca {
  repositorio: RepositorioRegistros;
  canal?: CanalWhatsappResolve;
  diarioContatos?: DiarioContatosGrupo;
  agora: () => Date;
}

export type ResultadoEnvio =
  | { enviado: true; canal: string; idMensagem: string | null; em: string }
  | { enviado: false; motivo: string; liberadoEm?: string | null };

/**
 * Contato ativo com o cliente: consentimento, canal da empresa, limite do grupo (histórico local + diário único
 * do CRM quando há pessoa do Cliente 360) e confirmação do provedor. Só registra o contato quando o envio foi
 * confirmado pelo canal.
 */
export async function enviarComGovernanca(
  d: DepsGovernanca,
  alvo: { tenantId: string; empresaId: string },
  p: { telefone: string; texto: string; consentimento: boolean; pessoaId: string | null; chave: string },
): Promise<ResultadoEnvio> {
  if (!p.consentimento) return { enviado: false, motivo: "Sem consentimento do cliente para o contato." };
  if (!d.canal || !(await d.canal.disponivel(alvo.tenantId, alvo.empresaId)))
    return { enviado: false, motivo: "Canal WhatsApp não configurado para esta empresa: envie pelo seu canal." };
  const agora = d.agora();
  const hash = hashTelefone(p.telefone);
  const historico = (
    await d.repositorio.transacao(alvo.tenantId, (tx) =>
      tx.listar<{ telefoneHash: string; em: string }>(TIPO.contato, alvo.empresaId),
    )
  )
    .filter((c) => c.telefoneHash === hash)
    .map((c) => new Date(c.em));
  const decisao = decidirEnvioLembrete(historico, agora);
  if (!decisao.permitido)
    return {
      enviado: false,
      motivo: decisao.motivo ?? "Limite de contato do grupo atingido.",
      liberadoEm: decisao.liberadoEm?.toISOString() ?? null,
    };
  const diario = d.diarioContatos && p.pessoaId ? d.diarioContatos : null;
  if (diario && p.pessoaId) {
    const reserva = await diario.reservar(alvo.tenantId, {
      pessoaId: p.pessoaId,
      empresaId: alvo.empresaId,
      chave: p.chave,
      canal: "whatsapp",
    });
    if (!reserva.permitido)
      return {
        enviado: false,
        motivo: reserva.motivo ?? "Limite de contato do grupo atingido.",
        liberadoEm: reserva.liberadoEm?.toISOString() ?? null,
      };
  }
  let r: { canal: string; idMensagem: string | null };
  try {
    r = await d.canal.enviar(alvo.tenantId, alvo.empresaId, p.telefone, p.texto);
  } catch (erro) {
    if (diario) await diario.cancelar(alvo.tenantId, p.chave).catch(() => undefined);
    return { enviado: false, motivo: erro instanceof Error ? erro.message : "Envio não confirmado pelo canal." };
  }
  if (diario) await diario.confirmar(alvo.tenantId, p.chave);
  const em = agora.toISOString();
  await d.repositorio.transacao(alvo.tenantId, (tx) =>
    tx.salvar(TIPO.contato, randomUUID(), alvo.empresaId, { telefoneHash: hash, em, canal: r.canal, chave: p.chave }),
  );
  return { enviado: true, canal: r.canal, idMensagem: r.idMensagem, em };
}

// =============================================================================================================
// Orçamento express com o catálogo gravado
// =============================================================================================================

export interface OrcamentoResolve {
  numero: string;
  descricao: string;
  bairro: string | null;
  protocolo: string | null;
  itens: Array<{
    codigo: string;
    nome: string;
    unidade: string;
    quantidade: number;
    precoUnitarioCentavos: number;
    totalCentavos: number;
  }>;
  totalCentavos: number;
  diagnostico: string;
  severidade: EscolhaItens["severidade"];
  perguntas: string[];
  origem: "ia" | "regra";
  motor: string;
  cliente: { nome: string; telefone: string } | null;
  pessoaId: string | null;
  consentimento: boolean;
  envio: ResultadoEnvio | null;
  criadoEm: string;
  autor: string;
}

const semAcento = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const tokens = (t: string) =>
  new Set(
    semAcento(t)
      .split(/[^a-z0-9]+/)
      .filter((p) => p.length >= 4)
      .map((p) => p.replace(/(oes|aes|es|s)$/, "")),
  );

/** Regra sem IA: itens do catálogo cujo nome ou categoria têm palavras da descrição (no máximo 3). */
export function escolherPorRegra(descricao: string, catalogo: ItemCatalogoResolve[]): EscolhaItens {
  const alvo = tokens(descricao);
  const pontuados = catalogo
    .map((i) => {
      const t = tokens(`${i.nome} ${i.categoria}`);
      let n = 0;
      for (const p of alvo) if (t.has(p)) n++;
      return { i, n };
    })
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)
    .slice(0, 3);
  return {
    itens: pontuados.map((x) => ({ codigo: x.i.codigo, quantidade: 1 })),
    diagnostico: pontuados.length
      ? "Itens do catálogo com palavras da descrição (regra, sem IA)."
      : "Nenhum serviço do catálogo corresponde à descrição.",
    severidade: "Média",
    perguntas: pontuados.length ? [] : ["Pode enviar uma foto ou descrever melhor o problema?"],
  };
}

const reais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function textoOrcamento(o: Pick<OrcamentoResolve, "numero" | "itens" | "totalCentavos" | "cliente">) {
  const nome = o.cliente?.nome.trim().split(/\s+/)[0] ?? "";
  return [
    `Resolve · Orçamento ${o.numero}`,
    `Olá${nome ? `, ${nome}` : ""}! Segue a estimativa pelo nosso catálogo:`,
    ...o.itens.map(
      (i, n) => `${n + 1}. ${i.nome} — ${i.quantidade} × ${reais(i.precoUnitarioCentavos)} = ${reais(i.totalCentavos)}`,
    ),
    `Total estimado: ${reais(o.totalCentavos)}`,
    "O valor final é confirmado na visita. Responda esta mensagem para agendar.",
  ].join("\n");
}

export interface DepsWhatsappResolve extends DepsProtecao {
  repositorio: RepositorioRegistros;
  servico: ServicoResolve;
  ia?: IaOnda33;
  canal?: CanalWhatsappResolve;
  diarioContatos?: DiarioContatosGrupo;
  agora?: () => Date;
}

const entradaOrcamento = z.object({
  descricaoPatologia: z.string().trim().min(3).max(2000),
  bairro: z.string().trim().min(2).max(80).optional(),
  /** Ordem já aberta: o cliente, a pessoa do Cliente 360 e o consentimento de atendimento vêm dela. */
  protocolo: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^RES-\d{4}-\d{6}$/)
    .optional(),
  cliente: z
    .object({
      nome: z.string().trim().min(2).max(120),
      telefone: z
        .string()
        .transform((v) => v.replace(/\D/g, ""))
        .refine((v) => v.length >= 10 && v.length <= 13, "Telefone com DDD."),
    })
    .optional(),
  /** O cliente autorizou o contato por WhatsApp (registrado pela equipe). */
  consentimento: z.boolean().default(false),
  enviar: z.boolean().default(false),
});

export class ServicoWhatsappResolve {
  private d: DepsWhatsappResolve;
  private agora: () => Date;
  constructor(d: DepsWhatsappResolve) {
    this.d = d;
    this.agora = d.agora ?? (() => new Date());
  }

  governanca(): DepsGovernanca {
    return {
      repositorio: this.d.repositorio,
      canal: this.d.canal,
      diarioContatos: this.d.diarioContatos,
      agora: this.agora,
    };
  }

  private async proximoNumero(tenant: string, empresa: string) {
    const ano = this.agora().getUTCFullYear();
    return this.d.repositorio.transacao(tenant, async (tx) => {
      const chave = `${empresa}:${ano}`;
      const atual = (await tx.obter<{ ultimo: number }>(TIPO.sequencia, chave))?.ultimo ?? 0;
      await tx.salvar(TIPO.sequencia, chave, empresa, { ultimo: atual + 1 });
      return `ORC-${ano}-${String(atual + 1).padStart(6, "0")}`;
    });
  }

  async escolher(e: { tenantId: string; empresaId: string }, descricao: string, catalogo: ItemCatalogoResolve[]) {
    const tabela: ItemTabela[] = catalogo.map((i) => ({
      codigo: i.codigo,
      descricao: i.nome,
      unidade: i.unidade,
      custoMaterialCentavos: i.precoCentavos,
      custoMaoObraCentavos: 0,
      categoria: i.categoria,
    }));
    const avisos: string[] = [];
    if (this.d.ia?.executar) {
      try {
        const r = await this.d.ia.executar({
          tenantId: e.tenantId,
          empresaId: e.empresaId,
          tarefa: "orcamento_express",
          prompt: promptOrcamento(descricao, tabela),
        });
        if (r.bloqueado) avisos.push("A moderação barrou a descrição; usei a regra.");
        else {
          const escolha = lerEscolhaItens(r.texto, tabela);
          if (escolha)
            return {
              escolha,
              origem: "ia" as const,
              motor: "Cérebro (tarefa orçamento express) escolhendo itens do catálogo",
              avisos,
            };
          avisos.push("O modelo não devolveu itens válidos; usei a regra.");
        }
      } catch {
        avisos.push("Cérebro indisponível agora; usei a regra.");
      }
    } else avisos.push("Cérebro não configurado: escolha por regra.");
    return {
      escolha: escolherPorRegra(descricao, catalogo),
      origem: "regra" as const,
      motor: "regra por palavras do catálogo (sem IA)",
      avisos,
    };
  }

  async orcar(e: EscopoEquipe, corpo: unknown) {
    const d = entradaOrcamento.parse(corpo);
    const catalogo = await this.d.servico.catalogo(e.tenantId, e.empresaId, true);
    if (catalogo.length === 0)
      throw new ErroHttp(409, "Catálogo da Resolve vazio: cadastre os serviços com preço antes de orçar.");
    let ordem: OrdemResolve | null = null;
    if (d.protocolo) {
      ordem = await this.d.servico.obter(e.tenantId, e.empresaId, d.protocolo);
      if (!ordem) throw new ErroHttp(404, "Ordem não encontrada.");
    }
    const { escolha, origem, motor, avisos } = await this.escolher(e, d.descricaoPatologia, catalogo);
    const porCodigo = new Map(catalogo.map((i) => [i.codigo, i]));
    const itens = escolha.itens.flatMap(({ codigo, quantidade }) => {
      const c = porCodigo.get(codigo);
      return c
        ? [
            {
              codigo,
              nome: c.nome,
              unidade: c.unidade,
              quantidade,
              precoUnitarioCentavos: c.precoCentavos,
              totalCentavos: c.precoCentavos * quantidade,
            },
          ]
        : [];
    });
    const cliente = ordem ? { nome: ordem.cliente.nome, telefone: ordem.cliente.telefone } : (d.cliente ?? null);
    const o: OrcamentoResolve = {
      numero: await this.proximoNumero(e.tenantId, e.empresaId),
      descricao: d.descricaoPatologia,
      bairro: d.bairro ?? ordem?.cliente.bairro ?? null,
      protocolo: ordem?.protocolo ?? null,
      itens,
      totalCentavos: itens.reduce((s, i) => s + i.totalCentavos, 0),
      diagnostico: escolha.diagnostico,
      severidade: escolha.severidade,
      perguntas: escolha.perguntas,
      origem,
      motor,
      cliente,
      pessoaId: ordem?.pessoaId ?? null,
      // O consentimento de atendimento dado na ordem vale para responder o pedido do próprio cliente.
      consentimento: ordem ? true : d.consentimento,
      envio: null,
      criadoEm: this.agora().toISOString(),
      autor: e.usuarioId,
    };
    if (d.enviar) {
      if (!cliente) throw new ErroHttp(400, "Informe o cliente (ou a ordem) para enviar o orçamento.");
      if (itens.length === 0) throw new ErroHttp(409, "Orçamento sem itens do catálogo: não há o que enviar.");
      o.envio = await enviarComGovernanca(this.governanca(), e, {
        telefone: cliente.telefone,
        texto: textoOrcamento(o),
        consentimento: o.consentimento,
        pessoaId: o.pessoaId,
        chave: `resolve-orcamento:${e.empresaId}:${o.numero}`,
      });
      if (!o.envio.enviado) avisos.push(o.envio.motivo);
    }
    await this.d.repositorio.transacao(e.tenantId, (tx) =>
      tx.salvar(TIPO.orcamento, `${e.empresaId}:${o.numero}`, e.empresaId, o),
    );
    return { orcamento: o, avisos };
  }

  async orcamentos(tenant: string, empresa: string) {
    return (
      await this.d.repositorio.transacao(tenant, (tx) => tx.listar<OrcamentoResolve>(TIPO.orcamento, empresa))
    ).sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  }
}

export function registrarWhatsappResolve(app: FastifyInstance, servico: ServicoWhatsappResolve, deps: DepsProtecao) {
  const rota = criarProtecao(deps);
  const orcar = rota(PERMISSOES, async (e, _req, reply) => {
    const { orcamento: o, avisos } = await servico.orcar(e, _req.body ?? {});
    return reply.send({
      ok: true,
      salvo: true,
      numero: o.numero,
      motor: o.motor,
      origem: o.origem,
      iaReal: o.origem === "ia",
      diagnostico: o.diagnostico,
      severidade: o.severidade,
      perguntasAoCliente: o.perguntas,
      itens: o.itens.map((i) => ({
        codigo: i.codigo,
        descricao: i.nome,
        unidade: i.unidade,
        quantidade: i.quantidade,
        precoUnitarioCentavos: i.precoUnitarioCentavos,
        totalCentavos: i.totalCentavos,
      })),
      totalCentavos: o.totalCentavos,
      envio: o.envio,
      avisos,
    });
  });
  app.post("/api/erp/resolve/ia/orcamento-express", orcar);
  app.post("/api/resolve/ia/orcamento-express", orcar);
  app.get(
    "/api/resolve/equipe/orcamentos",
    rota(PERMISSOES, async (e) => ({
      ok: true,
      orcamentos: (await servico.orcamentos(e.tenantId, e.empresaId)).map(({ cliente, ...o }) => ({
        ...o,
        cliente: cliente ? { nome: cliente.nome } : null,
      })),
    })),
  );
}

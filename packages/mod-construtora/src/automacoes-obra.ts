/**
 * Motor de automações agendadas da Construtora.
 *
 * Cada rotina varre os registros da empresa (obras, orçamentos, cronograma, diário, medições,
 * almoxarifado, compras, aprovações, recebíveis, habilitação e sincronizações) e mantém um quadro de
 * pendências idempotente: uma pendência é aberta uma única vez por chave, atualizada enquanto persiste
 * e resolvida automaticamente quando some. O motor controla intervalo, janela idempotente, modo
 * simulado (dry-run), trava contra sobreposição, tentativas com limite, circuit breaker, timeout,
 * histórico limitado por empresa e resumo de saúde.
 *
 * Tudo é gravado por tenant e empresa via RepositorioRegistros; o relógio é injetável para testes.
 */
import { createHash } from "node:crypto";
import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import { climaDasObras, type ObraParaClima, pendenciasClima, provedorClima } from "./clima-obra.ts";
import type { Cronograma, Medicao, Obra, Orcamento } from "./tipos.ts";

export const TIPOS_AUTOMACAO = {
  configuracao: "construtora_automacao_config",
  estado: "construtora_automacao_estado",
  execucao: "construtora_automacao_execucao",
  pendencia: "construtora_automacao_pendencia",
  boletim: "construtora_automacao_boletim",
} as const;

export const SEVERIDADES = ["info", "atencao", "critica"] as const;
export type Severidade = (typeof SEVERIDADES)[number];
export const STATUS_EXECUCAO = ["ok", "erro", "simulado", "ignorada", "bloqueada"] as const;
export type StatusExecucao = (typeof STATUS_EXECUCAO)[number];
export const MODOS_ROTINA = ["ativo", "simulado"] as const;
export type ModoRotina = (typeof MODOS_ROTINA)[number];
export type AreaRotina =
  | "cronograma"
  | "orcamento"
  | "medicoes"
  | "diario"
  | "suprimentos"
  | "almoxarifado"
  | "financeiro"
  | "integracoes"
  | "indicadores";

export class ErroAutomacao extends Error {
  readonly status: number;
  readonly transitorio: boolean;
  constructor(mensagem: string, status = 400, transitorio = false) {
    super(mensagem);
    this.name = "ErroAutomacao";
    this.status = status;
    this.transitorio = transitorio;
  }
}

export interface Pendencia {
  chave: string;
  titulo: string;
  detalhe: string;
  severidade: Severidade;
  obraId?: string | null;
  obraNome?: string | null;
  entidade?: string | null;
  prazoEm?: string | null;
  valorCentavos?: number | null;
}

export interface ContextoRotina {
  tenantId: string;
  empresaId: string;
  agora: Date;
  hoje: string;
  simulado: boolean;
  listar<T = Record<string, unknown>>(tipo: string): Promise<T[]>;
  obras(): Promise<Obra[]>;
  /** Grava um boletim/derivado da rotina (no-op em simulação). */
  registrar<T>(id: string, valor: T): Promise<void>;
}

export interface DefinicaoRotina {
  id: string;
  nome: string;
  area: AreaRotina;
  descricao: string;
  /** Permissão mínima para executar manualmente e para ligar/desligar. */
  permissao: string;
  /** Intervalo padrão entre execuções automáticas (minutos). */
  intervaloMin: number;
  /** Intervalo mínimo aceito em configuração. */
  intervaloMinimoMin: number;
  risco: "leitura" | "escrita";
  habilitadaPorPadrao: boolean;
  coletar: (ctx: ContextoRotina) => Promise<Pendencia[]>;
  efeito?: (ctx: ContextoRotina, pendencias: Pendencia[]) => Promise<Record<string, unknown>>;
}

export interface ConfiguracaoRotina {
  rotinaId: string;
  habilitada: boolean;
  modo: ModoRotina;
  intervaloMin: number;
  atualizadoEm: string;
  atualizadoPor: string | null;
}

export interface EstadoRotina {
  rotinaId: string;
  ultimaExecucao: string | null;
  ultimoStatus: StatusExecucao | null;
  ultimoResumo: string | null;
  proximaExecucao: string | null;
  falhasConsecutivas: number;
  breakerAbertoAte: string | null;
  ultimaJanelaId: string | null;
  totalExecucoes: number;
  totalFalhas: number;
}

export interface ExecucaoRotina {
  id: string;
  rotinaId: string;
  iniciadaEm: string;
  terminadaEm: string;
  duracaoMs: number;
  status: StatusExecucao;
  origem: "agendador" | "manual" | "api";
  ator: string | null;
  tentativas: number;
  modo: ModoRotina;
  pendencias: number;
  criticas: number;
  pendenciasAbertas: number;
  pendenciasResolvidas: number;
  resumo: string;
  erro: string | null;
}

export interface PendenciaAutomatica extends Pendencia {
  id: string;
  rotinaId: string;
  status: "aberta" | "resolvida";
  primeiraVezEm: string;
  ultimaVezEm: string;
  vezes: number;
  resolvidaEm: string | null;
}

const DIA_MS = 86_400_000;
const MIN_MS = 60_000;

export const diaIso = (d: Date) => d.toISOString().slice(0, 10);
export const lerData = (v: unknown): Date | null => {
  if (typeof v !== "string" || v.trim() === "") return null;
  const t = Date.parse(v.length === 10 ? `${v}T12:00:00Z` : v);
  return Number.isFinite(t) ? new Date(t) : null;
};
const txt = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");
const brl = (c: number) =>
  (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const reg = (r: unknown) => (r && typeof r === "object" ? (r as Record<string, unknown>) : {});
const primeiro = (r: unknown, nomes: readonly string[]): unknown => {
  const o = reg(r);
  for (const n of nomes) if (o[n] !== undefined && o[n] !== null) return o[n];
  return null;
};
const dataDe = (r: unknown, nomes: readonly string[]): Date | null => lerData(primeiro(r, nomes));
const difDias = (a: Date, b: Date) => Math.floor((b.getTime() - a.getTime()) / DIA_MS);
const FECHADOS_PEDIDO = ["recebido", "cancelado", "concluido", "faturado", "pago", "rejeitado"];
const FECHADOS_COTACAO = ["encerrada", "cancelada", "decidida", "concluida", "fechada", "aprovada", "recusada"];
const FECHADOS_APROVACAO = ["aprovado", "aprovada", "recusado", "recusada", "cancelado", "cancelada", "expirado"];

/** Id determinístico (formato UUID) a partir de textos: a mesma pendência nunca duplica. */
export const idDeterministico = (...partes: string[]) => {
  const h = createHash("sha256").update(partes.join("|")).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
};

const nomesObras = (obras: Obra[]) => new Map(obras.map((o) => [o.id, o.nome]));

const obraAtiva = (o: Obra) => o.status === "em_andamento";

// ------------------------------------------------------------------ rotinas
const rotinaDiario: DefinicaoRotina = {
  id: "diario_obra_pendente",
  nome: "Diário de obra (RDO) pendente",
  area: "diario",
  descricao: "Aponta obras em andamento sem diário há mais de um dia; acima de 3 dias vira crítica.",
  permissao: "construtora.diario",
  intervaloMin: 720,
  intervaloMinimoMin: 60,
  risco: "leitura",
  habilitadaPorPadrao: true,
  coletar: async (ctx) => {
    const obras = (await ctx.obras()).filter(obraAtiva);
    if (obras.length === 0) return [];
    const diarios = await ctx.listar("construtora_diario_obra");
    const ultimo = new Map<string, Date>();
    for (const d of diarios) {
      const obraId = txt(primeiro(d, ["obraId"]));
      const data = dataDe(d, ["data", "dataReferencia", "criadoEm"]);
      if (!obraId || !data) continue;
      const atual = ultimo.get(obraId);
      if (!atual || data > atual) ultimo.set(obraId, data);
    }
    const hoje = lerData(ctx.hoje) ?? ctx.agora;
    const out: Pendencia[] = [];
    for (const o of obras) {
      const inicio = lerData(o.inicioReal) ?? lerData(o.inicioPrevisto);
      if (!inicio || inicio > hoje) continue;
      const ref = ultimo.get(o.id);
      const base = ref ?? inicio;
      const dias = difDias(base, hoje);
      if (dias <= 1) continue;
      out.push({
        chave: o.id,
        obraId: o.id,
        obraNome: o.nome,
        titulo: ref ? `RDO atrasado: ${o.nome}` : `Obra sem RDO: ${o.nome}`,
        detalhe: ref
          ? `Último diário em ${diaIso(ref)} (${dias} dia(s) sem RDO).`
          : `Obra iniciada em ${diaIso(inicio)} sem nenhum diário registrado.`,
        severidade: dias > 3 ? "critica" : "atencao",
        prazoEm: ctx.hoje,
      });
    }
    return out;
  },
};

const rotinaMedicaoAguardando: DefinicaoRotina = {
  id: "medicao_aguardando_aprovacao",
  nome: "Medição aguardando aprovação",
  area: "medicoes",
  descricao: "Medições enviadas há mais de 7 dias sem aprovação; acima de 15 dias vira crítica.",
  permissao: "construtora.aprovar_medicao",
  intervaloMin: 1440,
  intervaloMinimoMin: 120,
  risco: "leitura",
  habilitadaPorPadrao: true,
  coletar: async (ctx) => {
    const nomes = nomesObras(await ctx.obras());
    const medicoes = await ctx.listar<Medicao>("medicao");
    const out: Pendencia[] = [];
    for (const m of medicoes) {
      if (m.status !== "enviada") continue;
      const env = lerData(m.enviadaEm) ?? lerData(m.criadaEm);
      if (!env) continue;
      const dias = difDias(env, ctx.agora);
      if (dias < 7) continue;
      out.push({
        chave: m.id,
        obraId: m.obraId,
        obraNome: nomes.get(m.obraId) ?? null,
        entidade: `Medição ${m.numero}`,
        titulo: `Medição ${m.numero} aguardando aprovação`,
        detalhe: `Enviada em ${diaIso(env)} (${dias} dias). Valor ${brl(m.valorComBdiCentavos)}.`,
        severidade: dias > 15 ? "critica" : "atencao",
        valorCentavos: m.valorComBdiCentavos,
        prazoEm: diaIso(env),
      });
    }
    return out;
  },
};

const rotinaMedicaoRascunho: DefinicaoRotina = {
  id: "medicao_rascunho_parada",
  nome: "Medição em rascunho parada",
  area: "medicoes",
  descricao: "Medições em rascunho criadas há mais de 10 dias e nunca enviadas.",
  permissao: "construtora.medir",
  intervaloMin: 1440,
  intervaloMinimoMin: 120,
  risco: "leitura",
  habilitadaPorPadrao: true,
  coletar: async (ctx) => {
    const nomes = nomesObras(await ctx.obras());
    const out: Pendencia[] = [];
    for (const m of await ctx.listar<Medicao>("medicao")) {
      if (m.status !== "rascunho") continue;
      const criada = lerData(m.criadaEm);
      if (!criada) continue;
      const dias = difDias(criada, ctx.agora);
      if (dias < 10) continue;
      out.push({
        chave: m.id,
        obraId: m.obraId,
        obraNome: nomes.get(m.obraId) ?? null,
        entidade: `Medição ${m.numero}`,
        titulo: `Medição ${m.numero} em rascunho há ${dias} dias`,
        detalhe: `Criada em ${diaIso(criada)} e ainda não enviada.`,
        severidade: "atencao",
        valorCentavos: m.valorComBdiCentavos,
      });
    }
    return out;
  },
};

const rotinaOrcamentoSemAprovacao: DefinicaoRotina = {
  id: "orcamento_sem_aprovacao",
  nome: "Orçamento sem aprovação",
  area: "orcamento",
  descricao: "Orçamentos em rascunho há mais de 7 dias sem aprovação.",
  permissao: "construtora.orcar",
  intervaloMin: 1440,
  intervaloMinimoMin: 120,
  risco: "leitura",
  habilitadaPorPadrao: true,
  coletar: async (ctx) => {
    const obras = await ctx.obras();
    const nomes = nomesObras(obras);
    const status = new Map(obras.map((o) => [o.id, o.status]));
    const out: Pendencia[] = [];
    for (const o of await ctx.listar<Orcamento>("orcamento")) {
      if (o.status !== "rascunho") continue;
      const ref = lerData(o.atualizadoEm) ?? lerData(o.criadoEm);
      if (!ref) continue;
      const dias = difDias(ref, ctx.agora);
      if (dias < 7) continue;
      const emObra = status.get(o.obraId) === "em_andamento";
      out.push({
        chave: o.id,
        obraId: o.obraId,
        obraNome: nomes.get(o.obraId) ?? null,
        entidade: `Orçamento v${o.versao}`,
        titulo: `Orçamento v${o.versao} aguardando aprovação`,
        detalhe: `Sem alteração há ${dias} dias. Custo direto ${brl(o.custoDiretoCentavos)}, venda ${brl(o.precoVendaCentavos)}.`,
        severidade: emObra ? "critica" : "atencao",
        valorCentavos: o.precoVendaCentavos,
      });
    }
    return out;
  },
};

const rotinaObraSemOrcamento: DefinicaoRotina = {
  id: "obra_sem_orcamento_aprovado",
  nome: "Obra em andamento sem orçamento aprovado",
  area: "orcamento",
  descricao: "Obras em andamento sem nenhum orçamento aprovado (controle orçamentário cego).",
  permissao: "construtora.ler",
  intervaloMin: 1440,
  intervaloMinimoMin: 120,
  risco: "leitura",
  habilitadaPorPadrao: true,
  coletar: async (ctx) => {
    const obras = (await ctx.obras()).filter(obraAtiva);
    const aprovados = new Set(
      (await ctx.listar<Orcamento>("orcamento")).filter((o) => o.status === "aprovado").map((o) => o.obraId),
    );
    return obras
      .filter((o) => !aprovados.has(o.id))
      .map((o) => ({
        chave: o.id,
        obraId: o.id,
        obraNome: o.nome,
        titulo: `Obra sem orçamento aprovado: ${o.nome}`,
        detalhe: "Compras e medições ficam sem base de comparação orçamentária.",
        severidade: "critica" as const,
      }));
  },
};

const rotinaObraSemLinhaBase: DefinicaoRotina = {
  id: "obra_sem_linha_base",
  nome: "Obra sem linha de base do cronograma",
  area: "cronograma",
  descricao: "Obras em andamento sem cronograma com linha de base (sem curva S nem caminho crítico).",
  permissao: "construtora.planejar",
  intervaloMin: 1440,
  intervaloMinimoMin: 120,
  risco: "leitura",
  habilitadaPorPadrao: true,
  coletar: async (ctx) => {
    const obras = (await ctx.obras()).filter(obraAtiva);
    const base = new Set(
      (await ctx.listar<Cronograma>("cronograma"))
        .filter((c) => c.linhaBase && (c.tarefas?.length ?? 0) > 0)
        .map((c) => c.obraId),
    );
    return obras
      .filter((o) => !base.has(o.id))
      .map((o) => ({
        chave: o.id,
        obraId: o.id,
        obraNome: o.nome,
        titulo: `Cronograma sem linha de base: ${o.nome}`,
        detalhe: "Defina tarefas e linha de base para liberar curva S, IDP/IDC e caminho crítico.",
        severidade: "atencao" as const,
      }));
  },
};

const rotinaPrazoVencido: DefinicaoRotina = {
  id: "obra_prazo_vencido",
  nome: "Prazo previsto da obra vencido",
  area: "cronograma",
  descricao: "Obras em andamento cuja data fim prevista já passou.",
  permissao: "construtora.ler",
  intervaloMin: 720,
  intervaloMinimoMin: 60,
  risco: "leitura",
  habilitadaPorPadrao: true,
  coletar: async (ctx) => {
    const hoje = lerData(ctx.hoje) ?? ctx.agora;
    const out: Pendencia[] = [];
    for (const o of (await ctx.obras()).filter(obraAtiva)) {
      const fim = lerData(o.fimPrevisto);
      if (!fim || fim >= hoje) continue;
      const dias = difDias(fim, hoje);
      out.push({
        chave: o.id,
        obraId: o.id,
        obraNome: o.nome,
        titulo: `Prazo vencido: ${o.nome}`,
        detalhe: `Fim previsto em ${diaIso(fim)} (${dias} dia(s) em atraso). Replanejar ou formalizar aditivo de prazo.`,
        severidade: "critica",
        prazoEm: diaIso(fim),
      });
    }
    return out;
  },
};

const rotinaParalisadaLonga: DefinicaoRotina = {
  id: "obra_paralisada_longa",
  nome: "Obra paralisada há mais de 30 dias",
  area: "cronograma",
  descricao: "Obras paralisadas cuja última mudança de status foi há mais de 30 dias.",
  permissao: "construtora.ler",
  intervaloMin: 1440,
  intervaloMinimoMin: 120,
  risco: "leitura",
  habilitadaPorPadrao: true,
  coletar: async (ctx) => {
    const out: Pendencia[] = [];
    for (const o of (await ctx.obras()).filter((x) => x.status === "paralisada")) {
      const mudanca = [...(o.historicoStatus ?? [])].reverse().find((h) => h.para === "paralisada");
      const ref = lerData(mudanca?.em);
      if (!ref) continue;
      const dias = difDias(ref, ctx.agora);
      if (dias < 30) continue;
      out.push({
        chave: o.id,
        obraId: o.id,
        obraNome: o.nome,
        titulo: `Obra paralisada há ${dias} dias: ${o.nome}`,
        detalhe: `Paralisada desde ${diaIso(ref)}. Revisar mobilização, equipe e custos fixos.`,
        severidade: "atencao",
      });
    }
    return out;
  },
};

const rotinaEstoqueMinimo: DefinicaoRotina = {
  id: "estoque_minimo_abaixo",
  nome: "Estoque abaixo do mínimo no almoxarifado",
  area: "almoxarifado",
  descricao: "Saldos por obra iguais ou abaixo do estoque mínimo; saldo zerado é crítico.",
  permissao: "construtora.ler",
  intervaloMin: 360,
  intervaloMinimoMin: 30,
  risco: "leitura",
  habilitadaPorPadrao: true,
  coletar: async (ctx) => {
    const nomes = nomesObras(await ctx.obras());
    const out: Pendencia[] = [];
    for (const s of await ctx.listar("almox_saldo")) {
      const minimo = primeiro(s, ["estoqueMinimo"]);
      if (typeof minimo !== "number" || minimo <= 0) continue;
      const saldo = Number(primeiro(s, ["saldo"]) ?? 0);
      if (saldo > minimo) continue;
      const custo = Number(primeiro(s, ["custoMedioCentavos"]) ?? 0);
      const obraId = txt(primeiro(s, ["obraId"]));
      const codigo = txt(primeiro(s, ["materialCodigo"]));
      out.push({
        chave: `${obraId}:${codigo}`,
        obraId,
        obraNome: nomes.get(obraId) ?? null,
        entidade: codigo,
        titulo: saldo <= 0 ? `Sem estoque: ${codigo}` : `Estoque no mínimo: ${codigo}`,
        detalhe: `Saldo ${saldo} ${txt(primeiro(s, ["unidade"]))} de mínimo ${minimo}. Programar requisição de compra.`,
        severidade: saldo <= 0 ? "critica" : "atencao",
        valorCentavos: Math.max(0, minimo - saldo) * custo,
      });
    }
    return out;
  },
};

const rotinaRecebimentoSemConferencia: DefinicaoRotina = {
  id: "recebimento_sem_conferencia",
  nome: "Recebimento de compra sem conferência 3 vias",
  area: "almoxarifado",
  descricao: "Recebimentos vinculados a pedido sem conferência pedido × recebimento × nota há mais de 2 dias.",
  permissao: "construtora.orcar",
  intervaloMin: 1440,
  intervaloMinimoMin: 120,
  risco: "leitura",
  habilitadaPorPadrao: true,
  coletar: async (ctx) => {
    const nomes = nomesObras(await ctx.obras());
    const conferidas = new Set<string>();
    for (const c of await ctx.listar("compras_conferencia_3vias")) {
      for (const v of [primeiro(c, ["recebimentoId"]), primeiro(reg(c).recebimento, ["id"])])
        if (typeof v === "string") conferidas.add(v);
    }
    const out: Pendencia[] = [];
    for (const r of await ctx.listar("almox_recebimento")) {
      const pedido = primeiro(r, ["pedidoCompraId"]);
      if (typeof pedido !== "string" || !pedido) continue;
      const id = txt(primeiro(r, ["id"]));
      if (!id || conferidas.has(id)) continue;
      const ref = dataDe(r, ["em", "data"]);
      if (!ref) continue;
      const dias = difDias(ref, ctx.agora);
      if (dias < 2) continue;
      const obraId = txt(primeiro(r, ["obraId"]));
      out.push({
        chave: id,
        obraId,
        obraNome: nomes.get(obraId) ?? null,
        entidade: `Recebimento ${txt(primeiro(r, ["numero"]))}`,
        titulo: `Conferência 3 vias pendente: recebimento ${txt(primeiro(r, ["numero"]))}`,
        detalhe: `NF ${txt(primeiro(r, ["notaFiscal"])) || "sem nota"} de ${diaIso(ref)} sem conferência (${dias} dias).`,
        severidade: "atencao",
        prazoEm: diaIso(ref),
      });
    }
    return out;
  },
};

const rotinaPedidoVencido: DefinicaoRotina = {
  id: "pedido_compra_vencido",
  nome: "Pedido de compra com entrega vencida",
  area: "suprimentos",
  descricao: "Pedidos em aberto cuja data de entrega prevista já passou.",
  permissao: "construtora.ler",
  intervaloMin: 1440,
  intervaloMinimoMin: 120,
  risco: "leitura",
  habilitadaPorPadrao: true,
  coletar: async (ctx) => {
    const hoje = lerData(ctx.hoje) ?? ctx.agora;
    const nomes = nomesObras(await ctx.obras());
    const out: Pendencia[] = [];
    for (const p of await ctx.listar("compras_pedido")) {
      const status = txt(primeiro(p, ["status", "situacao"]));
      if (FECHADOS_PEDIDO.includes(status)) continue;
      const entrega = dataDe(p, ["entregaPrevista", "dataEntrega", "previsaoEntrega", "entregaEm", "prazoEntrega"]);
      if (!entrega || entrega >= hoje) continue;
      const id = txt(primeiro(p, ["id"]));
      const obraId = txt(primeiro(p, ["obraId"]));
      const valor = Number(primeiro(p, ["totalCentavos", "valorTotalCentavos"]) ?? 0);
      out.push({
        chave: id,
        obraId,
        obraNome: nomes.get(obraId) ?? null,
        entidade: `Pedido ${txt(primeiro(p, ["numero"]))}`,
        titulo: `Pedido ${txt(primeiro(p, ["numero"]))} atrasado na entrega`,
        detalhe: `Entrega prevista em ${diaIso(entrega)}, ${difDias(entrega, hoje)} dia(s) em atraso.`,
        severidade: "atencao",
        valorCentavos: Number.isFinite(valor) ? valor : 0,
        prazoEm: diaIso(entrega),
      });
    }
    return out;
  },
};

const rotinaCotacaoExpirada: DefinicaoRotina = {
  id: "cotacao_expirada",
  nome: "Cotação com validade vencida",
  area: "suprimentos",
  descricao: "Convites/solicitações de cotação em aberto cuja validade das propostas já expirou.",
  permissao: "construtora.ler",
  intervaloMin: 1440,
  intervaloMinimoMin: 120,
  risco: "leitura",
  habilitadaPorPadrao: true,
  coletar: async (ctx) => {
    const hoje = lerData(ctx.hoje) ?? ctx.agora;
    const nomes = nomesObras(await ctx.obras());
    const out: Pendencia[] = [];
    for (const tipo of ["compras_convite", "compras_solicitacao"]) {
      for (const c of await ctx.listar(tipo)) {
        const status = txt(primeiro(c, ["status", "situacao"]));
        if (FECHADOS_COTACAO.includes(status)) continue;
        const validade = dataDe(c, ["validadeEm", "validade", "expiraEm", "prazoRespostaEm", "dataLimite"]);
        if (!validade || validade >= hoje) continue;
        const id = txt(primeiro(c, ["id"]));
        const obraId = txt(primeiro(c, ["obraId"]));
        out.push({
          chave: id,
          obraId,
          obraNome: nomes.get(obraId) ?? null,
          entidade: id,
          titulo: `Cotação expirada em ${diaIso(validade)}`,
          detalhe: `${txt(primeiro(c, ["titulo", "descricao", "numero"])) || "Cotação"} ainda em aberto após o prazo.`,
          severidade: "atencao",
          prazoEm: diaIso(validade),
        });
      }
    }
    return out;
  },
};

const rotinaAprovacaoParada: DefinicaoRotina = {
  id: "aprovacao_parada",
  nome: "Aprovação parada na central",
  area: "suprimentos",
  descricao: "Itens pendentes na central de aprovações há mais de 3 dias.",
  permissao: "construtora.aprovar_medicao",
  intervaloMin: 720,
  intervaloMinimoMin: 60,
  risco: "leitura",
  habilitadaPorPadrao: true,
  coletar: async (ctx) => {
    const out: Pendencia[] = [];
    for (const a of await ctx.listar("central_aprovacao_item")) {
      const status = txt(primeiro(a, ["status", "situacao"]));
      if (FECHADOS_APROVACAO.includes(status)) continue;
      const ref = dataDe(a, ["criadoEm", "solicitadoEm", "em"]);
      if (!ref) continue;
      const dias = difDias(ref, ctx.agora);
      if (dias < 3) continue;
      const id = txt(primeiro(a, ["id"]));
      const valor = Number(primeiro(a, ["valorCentavos", "totalCentavos"]) ?? 0);
      out.push({
        chave: id,
        obraId: txt(primeiro(a, ["obraId"])) || null,
        entidade: id,
        titulo: `Aprovação pendente há ${dias} dias`,
        detalhe: `${txt(primeiro(a, ["titulo", "assunto", "descricao"])) || "Solicitação"} aguardando decisão.`,
        severidade: dias > 7 ? "critica" : "atencao",
        valorCentavos: Number.isFinite(valor) ? valor : 0,
      });
    }
    return out;
  },
};

const rotinaRecebivelVencido: DefinicaoRotina = {
  id: "recebivel_vencido",
  nome: "Recebível de venda vencido",
  area: "financeiro",
  descricao: "Parcelas de venda de unidades em aberto com vencimento ultrapassado.",
  permissao: "construtora.vender",
  intervaloMin: 1440,
  intervaloMinimoMin: 120,
  risco: "leitura",
  habilitadaPorPadrao: true,
  coletar: async (ctx) => {
    const hoje = lerData(ctx.hoje) ?? ctx.agora;
    const nomes = nomesObras(await ctx.obras());
    const out: Pendencia[] = [];
    for (const r of await ctx.listar("recebivel")) {
      if (txt(primeiro(r, ["status"])) !== "aberto") continue;
      const venc = dataDe(r, ["vencimento", "vencimentoEm"]);
      if (!venc || venc >= hoje) continue;
      const dias = difDias(venc, hoje);
      const id = txt(primeiro(r, ["id"]));
      const obraId = txt(primeiro(r, ["obraId"]));
      const valor = Number(primeiro(r, ["valorBaseCentavos", "valorCentavos"]) ?? 0);
      out.push({
        chave: id,
        obraId,
        obraNome: nomes.get(obraId) ?? null,
        entidade: `Parcela ${txt(primeiro(r, ["numero"]))}`,
        titulo: `Parcela ${txt(primeiro(r, ["numero"]))} vencida (${txt(primeiro(r, ["tipo"]))})`,
        detalhe: `Vencimento em ${diaIso(venc)} (${dias} dias). Valor base ${brl(Number.isFinite(valor) ? valor : 0)}.`,
        severidade: dias > 5 ? "critica" : "atencao",
        valorCentavos: Number.isFinite(valor) ? valor : 0,
        prazoEm: diaIso(venc),
      });
    }
    return out;
  },
};

const rotinaCertidao: DefinicaoRotina = {
  id: "certidao_fornecedor",
  nome: "Certidão de fornecedor vencida ou vencendo",
  area: "suprimentos",
  descricao: "Habilitações de fornecedores com validade nos próximos 30 dias (vencida = crítica).",
  permissao: "construtora.ler",
  intervaloMin: 1440,
  intervaloMinimoMin: 120,
  risco: "leitura",
  habilitadaPorPadrao: true,
  coletar: async (ctx) => {
    const hoje = lerData(ctx.hoje) ?? ctx.agora;
    const out: Pendencia[] = [];
    for (const h of await ctx.listar("compras_habilitacao")) {
      const validade = dataDe(h, ["validoAte", "validade", "validadeEm", "expiraEm", "vencimento"]);
      if (!validade) continue;
      const dias = difDias(hoje, validade);
      if (dias > 30) continue;
      const id = txt(primeiro(h, ["id"]));
      const nome = txt(primeiro(h, ["fornecedorNome", "nomeFornecedor", "razaoSocial", "nome"])) || "Fornecedor";
      const doc = txt(primeiro(h, ["documento", "tipoDocumento", "tipo"])) || "Certidão";
      out.push({
        chave: id,
        entidade: id,
        titulo: dias < 0 ? `Certidão vencida: ${nome}` : `Certidão vence em ${dias} dia(s): ${nome}`,
        detalhe: `${doc} com validade em ${diaIso(validade)}.`,
        severidade: dias < 0 ? "critica" : "atencao",
        prazoEm: diaIso(validade),
      });
    }
    return out;
  },
};

const rotinaSincronizacaoErro: DefinicaoRotina = {
  id: "sincronizacao_canteiro_erro",
  nome: "Falha de sincronização canteiro × escritório",
  area: "integracoes",
  descricao: "Eventos de sincronização Ultra/Nossa Gente em erro; após 3 tentativas vira crítica.",
  permissao: "construtora.ler",
  intervaloMin: 60,
  intervaloMinimoMin: 10,
  risco: "leitura",
  habilitadaPorPadrao: true,
  coletar: async (ctx) => {
    const out: Pendencia[] = [];
    for (const e of await ctx.listar("sincronizacao_evento")) {
      const status = txt(primeiro(e, ["status", "situacao", "estado"])).toLowerCase();
      if (!["erro", "falha", "falhou", "rejeitado"].includes(status)) continue;
      const tentativas = Number(primeiro(e, ["tentativas", "tentativasErro"]) ?? 1);
      const id = txt(primeiro(e, ["id"]));
      out.push({
        chave: id,
        entidade: id,
        titulo: `Sincronização com erro: ${txt(primeiro(e, ["origem", "sistema", "fonte"])) || "evento"}`,
        detalhe: `${txt(primeiro(e, ["mensagemErro", "erro", "motivo"])) || "Evento rejeitado"} (${tentativas} tentativa(s)).`,
        severidade: tentativas >= 3 ? "critica" : "atencao",
        prazoEm: diaIso(dataDe(e, ["atualizadoEm", "criadoEm", "em"]) ?? ctx.agora),
      });
    }
    return out;
  },
};

const rotinaBoletim: DefinicaoRotina = {
  id: "boletim_executivo_semanal",
  nome: "Boletim executivo semanal",
  area: "indicadores",
  descricao:
    "Gera o boletim semanal da construtora: obras por status, prazos, medições aguardando, pendências por severidade e valor exposto.",
  permissao: "construtora.ler",
  intervaloMin: 10080,
  intervaloMinimoMin: 1440,
  risco: "escrita",
  habilitadaPorPadrao: true,
  coletar: async () => [],
  efeito: async (ctx) => {
    const obras = await ctx.obras();
    const medicoes = await ctx.listar<Medicao>("medicao");
    const pend = (await ctx.listar<PendenciaAutomatica>(TIPOS_AUTOMACAO.pendencia)).filter(
      (p) => p.status === "aberta",
    );
    const porStatus: Record<string, number> = {};
    for (const o of obras) porStatus[o.status] = (porStatus[o.status] ?? 0) + 1;
    const porSeveridade: Record<string, number> = { info: 0, atencao: 0, critica: 0 };
    for (const p of pend) porSeveridade[p.severidade] = (porSeveridade[p.severidade] ?? 0) + 1;
    const hoje = lerData(ctx.hoje) ?? ctx.agora;
    const boletim = {
      geradoEm: ctx.agora.toISOString(),
      semana: diaIso(new Date(hoje.getTime() - ((hoje.getUTCDay() + 6) % 7) * DIA_MS)),
      obras: obras.length,
      obrasPorStatus: porStatus,
      obrasPrazoVencido: obras.filter(
        (o) =>
          o.status === "em_andamento" &&
          (lerData(o.fimPrevisto)?.getTime() ?? Number.MAX_SAFE_INTEGER) < hoje.getTime(),
      ).length,
      medicoesAguardando: medicoes.filter((m) => m.status === "enviada").length,
      valorMedicoesAguardandoCentavos: medicoes
        .filter((m) => m.status === "enviada")
        .reduce((s, m) => s + m.valorComBdiCentavos, 0),
      pendencias: porSeveridade,
      valorExpostoCentavos: pend.reduce((s, p) => s + (p.valorCentavos ?? 0), 0),
    };
    await ctx.registrar(`${ctx.empresaId}:${boletim.semana}`, boletim);
    return { ...boletim };
  },
};

const rotinaArtCno: DefinicaoRotina = {
  id: "art_cno_em_dia",
  nome: "ART/CREA e inscrição CNO em dia",
  area: "cronograma",
  descricao:
    "Obra em andamento há mais de 30 dias sem inscrição CNO (Receita) e sem registro ART/CAU do responsável técnico.",
  permissao: "construtora.ler",
  intervaloMin: 1440,
  intervaloMinimoMin: 120,
  risco: "leitura",
  habilitadaPorPadrao: true,
  coletar: async (ctx) => {
    const fiscal = new Map(
      (await ctx.listar("construtora_obra_fiscal")).map((f) => [txt(primeiro(f, ["obraId"])), f] as const),
    );
    const hoje = lerData(ctx.hoje) ?? ctx.agora;
    const out: Pendencia[] = [];
    for (const o of (await ctx.obras()).filter(obraAtiva)) {
      const inicio = lerData(o.inicioReal) ?? lerData(o.inicioPrevisto);
      if (!inicio || difDias(inicio, hoje) < 30) continue;
      const f = fiscal.get(o.id);
      const cno = txt(primeiro(f ?? {}, ["cno", "cnoNumero", "inscricaoCno"]));
      const registro = txt(o.responsavelTecnico?.registro);
      if (!cno)
        out.push({
          chave: `${o.id}:cno`,
          obraId: o.id,
          obraNome: o.nome,
          titulo: `CNO pendente: ${o.nome}`,
          detalhe: "Inscrição da obra no CNO (Receita Federal) deve ocorrer até 30 dias do início.",
          severidade: "critica",
          prazoEm: diaIso(inicio),
        });
      if (registro.length < 5)
        out.push({
          chave: `${o.id}:art`,
          obraId: o.id,
          obraNome: o.nome,
          titulo: `ART/CAU incompleta: ${o.nome}`,
          detalhe: "Informe o registro profissional completo do responsável técnico (CREA/CAU).",
          severidade: "atencao",
        });
    }
    return out;
  },
};

const rotinaIndicesMensais: DefinicaoRotina = {
  id: "indices_mensais_construcao",
  nome: "Índices mensais da construção (SINAPI, CUB, INCC, IGP-M, IPCA)",
  area: "orcamento",
  descricao:
    "Confere se há atualização registrada para o mês corrente. Divulgação mensal: SINAPI (CAIXA/IBGE), CUB-MT (Sinduscon-MT), INCC-M/IGP-M (FGV), IPCA (IBGE SIDRA).",
  permissao: "construtora.orcar",
  intervaloMin: 1440,
  intervaloMinimoMin: 360,
  risco: "leitura",
  habilitadaPorPadrao: true,
  coletar: async (ctx) => {
    const mes = ctx.hoje.slice(0, 7);
    const fontes: { id: string; tipo: string; nome: string; dia: number }[] = [
      { id: "sinapi_mt", tipo: "indice_sinapi", nome: "SINAPI MT", dia: 28 },
      { id: "cub_mt", tipo: "indice_cub", nome: "CUB-MT", dia: 10 },
      { id: "incc_m", tipo: "indice_incc", nome: "INCC-M", dia: 25 },
      { id: "igp_m", tipo: "indice_igpm", nome: "IGP-M", dia: 30 },
      { id: "ipca", tipo: "indice_ipca", nome: "IPCA", dia: 15 },
    ];
    const diaDoMes = Number(ctx.hoje.slice(8, 10));
    const out: Pendencia[] = [];
    for (const f of fontes) {
      if (diaDoMes < f.dia) continue;
      const registros = await ctx.listar(f.tipo);
      const atualizado = registros.some((r) => txt(primeiro(r, ["competencia", "mes", "dataBase"])).startsWith(mes));
      if (atualizado) continue;
      out.push({
        chave: `${f.id}:${mes}`,
        entidade: f.id,
        titulo: `Atualizar ${f.nome} ${mes}`,
        detalhe: `A divulgação de ${mes} deve ter saído; registrar competência, fonte e checksum antes de reorçar.`,
        severidade: "atencao",
        prazoEm: ctx.hoje,
      });
    }
    return out;
  },
};

const rotinaChuva: DefinicaoRotina = {
  id: "chuva_prevista_obra",
  nome: "Chuva prevista nas obras (próximos 3 dias)",
  area: "cronograma",
  descricao:
    "Consulta o Open-Meteo pela cidade da obra e abre pendência quando há chuva relevante nos próximos 3 dias, com recomendação de proteção e janela de serviço.",
  permissao: "construtora.planejar",
  intervaloMin: 360,
  intervaloMinimoMin: 60,
  risco: "leitura",
  habilitadaPorPadrao: true,
  coletar: async (ctx) => {
    if (ctx.simulado) return [];
    const provedor = provedorClima();
    if (!provedor) return [];
    const obras = (await ctx.obras()).filter((o) => o.status !== "concluida" && o.status !== "entregue");
    const alvo: ObraParaClima[] = obras.map((o) => ({
      id: o.id,
      codigo: o.codigo,
      nome: o.nome,
      status: o.status,
      cidade: o.endereco.cidade,
      uf: o.endereco.uf,
    }));
    const clima = await climaDasObras(alvo, provedor);
    return pendenciasClima(clima, ctx.hoje).map((p) => ({
      chave: p.chave,
      titulo: p.titulo,
      detalhe: p.detalhe,
      severidade: p.severidade,
      obraId: p.obraId,
      obraNome: p.obraNome,
      entidade: "clima",
      prazoEm: p.prazoEm,
    }));
  },
};

export const ROTINAS: readonly DefinicaoRotina[] = [
  rotinaPrazoVencido,
  rotinaDiario,
  rotinaMedicaoAguardando,
  rotinaMedicaoRascunho,
  rotinaOrcamentoSemAprovacao,
  rotinaObraSemOrcamento,
  rotinaObraSemLinhaBase,
  rotinaParalisadaLonga,
  rotinaEstoqueMinimo,
  rotinaRecebimentoSemConferencia,
  rotinaPedidoVencido,
  rotinaCotacaoExpirada,
  rotinaAprovacaoParada,
  rotinaRecebivelVencido,
  rotinaCertidao,
  rotinaSincronizacaoErro,
  rotinaArtCno,
  rotinaChuva,
  rotinaIndicesMensais,
  rotinaBoletim,
];

export const rotinaPorId = (id: string) => ROTINAS.find((r) => r.id === id) ?? null;

// ------------------------------------------------------------------ motor
export interface OpcoesMotorAutomacoes {
  agora?: () => Date;
  tentativasMax?: number;
  falhasParaAbrirBreaker?: number;
  cooldownBreakerMs?: number;
  timeoutMs?: number;
  historicoMaximo?: number;
  /** Tempo máximo que uma execução pode ficar marcada como "em andamento" antes de ser considerada travada. */
  travaMs?: number;
  /** Gancho de teste/observabilidade chamado antes de cada tentativa; pode lançar ErroAutomacao. */
  antesDeRodar?: (rotinaId: string, tentativa: number) => Promise<void> | void;
}

export interface OpcoesExecucao {
  origem?: ExecucaoRotina["origem"];
  ator?: string | null;
  /** Execução manual ignora desabilitada, janela idempotente e breaker (mas não a trava). */
  manual?: boolean;
  modo?: ModoRotina;
}

export interface OpcoesTick {
  limiteMs?: number;
  rotinas?: readonly string[];
}

export interface ResultadoExecucao {
  executada: boolean;
  rotinaId: string;
  status: StatusExecucao;
  motivo: string | null;
  pendencias: number;
  criticas: number;
  registro: ExecucaoRotina;
}

const estadoInicial = (rotinaId: string): EstadoRotina => ({
  rotinaId,
  ultimaExecucao: null,
  ultimoStatus: null,
  ultimoResumo: null,
  proximaExecucao: null,
  falhasConsecutivas: 0,
  breakerAbertoAte: null,
  ultimaJanelaId: null,
  totalExecucoes: 0,
  totalFalhas: 0,
});

const configPadrao = (def: DefinicaoRotina, agora: Date): ConfiguracaoRotina => ({
  rotinaId: def.id,
  habilitada: def.habilitadaPorPadrao,
  modo: "ativo",
  intervaloMin: def.intervaloMin,
  atualizadoEm: agora.toISOString(),
  atualizadoPor: null,
});

export class MotorAutomacoesObra {
  private readonly agora: () => Date;
  private readonly tentativasMax: number;
  private readonly falhasBreaker: number;
  private readonly cooldown: number;
  private readonly timeoutMs: number;
  private readonly historicoMaximo: number;
  private readonly travaMs: number;
  private readonly antesDeRodar?: (rotinaId: string, tentativa: number) => Promise<void> | void;
  private readonly emAndamento = new Map<string, number>();

  constructor(
    private readonly repositorio: RepositorioRegistros,
    opcoes: OpcoesMotorAutomacoes = {},
  ) {
    this.agora = opcoes.agora ?? (() => new Date());
    this.tentativasMax = Math.max(1, opcoes.tentativasMax ?? 3);
    this.falhasBreaker = Math.max(1, opcoes.falhasParaAbrirBreaker ?? 3);
    this.cooldown = opcoes.cooldownBreakerMs ?? 30 * MIN_MS;
    this.timeoutMs = opcoes.timeoutMs ?? 20_000;
    this.historicoMaximo = Math.max(10, opcoes.historicoMaximo ?? 200);
    this.travaMs = opcoes.travaMs ?? 5 * MIN_MS;
    this.antesDeRodar = opcoes.antesDeRodar;
  }

  private tx<T>(tenant: string, fn: (tx: TransacaoRegistros) => Promise<T>) {
    return this.repositorio.transacao(tenant, fn);
  }

  async configuracao(tenant: string, empresa: string, rotinaId: string): Promise<ConfiguracaoRotina> {
    const def = rotinaPorId(rotinaId);
    if (!def) throw new ErroAutomacao("Rotina não encontrada.", 404);
    const salvo = await this.tx(tenant, (tx) =>
      tx.obter<ConfiguracaoRotina>(TIPOS_AUTOMACAO.configuracao, rotinaId, empresa),
    );
    return salvo ?? configPadrao(def, this.agora());
  }

  async estado(tenant: string, empresa: string, rotinaId: string): Promise<EstadoRotina> {
    const salvo = await this.tx(tenant, (tx) => tx.obter<EstadoRotina>(TIPOS_AUTOMACAO.estado, rotinaId, empresa));
    return salvo ?? estadoInicial(rotinaId);
  }

  async configurar(
    tenant: string,
    empresa: string,
    rotinaId: string,
    entrada: { habilitada?: boolean; modo?: ModoRotina; intervaloMin?: number },
    ator: string,
  ): Promise<ConfiguracaoRotina> {
    const def = rotinaPorId(rotinaId);
    if (!def) throw new ErroAutomacao("Rotina não encontrada.", 404);
    if (entrada.intervaloMin !== undefined && entrada.intervaloMin < def.intervaloMinimoMin)
      throw new ErroAutomacao(`Intervalo mínimo para esta rotina: ${def.intervaloMinimoMin} minutos.`);
    if (entrada.intervaloMin !== undefined && entrada.intervaloMin > 43200)
      throw new ErroAutomacao("Intervalo máximo: 43200 minutos (30 dias).");
    return this.tx(tenant, async (tx) => {
      const atual =
        (await tx.obter<ConfiguracaoRotina>(TIPOS_AUTOMACAO.configuracao, rotinaId, empresa)) ??
        configPadrao(def, this.agora());
      const novo: ConfiguracaoRotina = {
        ...atual,
        ...(entrada.habilitada !== undefined ? { habilitada: entrada.habilitada } : {}),
        ...(entrada.modo !== undefined ? { modo: entrada.modo } : {}),
        ...(entrada.intervaloMin !== undefined ? { intervaloMin: entrada.intervaloMin } : {}),
        atualizadoEm: this.agora().toISOString(),
        atualizadoPor: ator,
      };
      await tx.salvar(TIPOS_AUTOMACAO.configuracao, rotinaId, empresa, novo);
      return novo;
    });
  }

  private chave(tenant: string, empresa: string, rotinaId: string) {
    return `${tenant}:${empresa}:${rotinaId}`;
  }

  private travada(tenant: string, empresa: string, rotinaId: string, agora: Date) {
    const inicio = this.emAndamento.get(this.chave(tenant, empresa, rotinaId));
    return inicio !== undefined && agora.getTime() - inicio < this.travaMs;
  }

  /** Executa uma rotina, respeitando configuração, janela, breaker e trava. */
  async executar(
    tenant: string,
    empresa: string,
    rotinaId: string,
    opcoes: OpcoesExecucao = {},
  ): Promise<ResultadoExecucao> {
    const def = rotinaPorId(rotinaId);
    if (!def) throw new ErroAutomacao("Rotina não encontrada.", 404);
    const agora = this.agora();
    const manual = opcoes.manual === true;
    const config = await this.configuracao(tenant, empresa, rotinaId);
    const estado = await this.estado(tenant, empresa, rotinaId);
    const modo: ModoRotina = opcoes.modo ?? config.modo;
    const origem = opcoes.origem ?? (manual ? "manual" : "agendador");
    const ator = opcoes.ator ?? null;

    const ignorar = async (status: StatusExecucao, motivo: string) => {
      const registro: ExecucaoRotina = {
        id: idDeterministico("execucao", rotinaId, agora.toISOString(), motivo),
        rotinaId,
        iniciadaEm: agora.toISOString(),
        terminadaEm: agora.toISOString(),
        duracaoMs: 0,
        status,
        origem,
        ator,
        tentativas: 0,
        modo,
        pendencias: 0,
        criticas: 0,
        pendenciasAbertas: 0,
        pendenciasResolvidas: 0,
        resumo: motivo,
        erro: null,
      };
      // Ignoradas e bloqueadas não ocupam o histórico principal: ficam só no estado.
      if (status === "bloqueada") {
        await this.gravarEstado(tenant, empresa, estado, {
          ultimaExecucao: agora.toISOString(),
          ultimoStatus: status,
          ultimoResumo: motivo,
          proximaExecucao: estado.breakerAbertoAte,
        });
      }
      return { executada: false, rotinaId, status, motivo, pendencias: 0, criticas: 0, registro };
    };

    if (!config.habilitada && !manual) return ignorar("ignorada", "Rotina desabilitada para a empresa.");
    if (estado.breakerAbertoAte && Date.parse(estado.breakerAbertoAte) > agora.getTime() && !manual)
      return ignorar(
        "bloqueada",
        `Circuit breaker aberto até ${estado.breakerAbertoAte} após ${estado.falhasConsecutivas} falhas.`,
      );
    if (this.travada(tenant, empresa, rotinaId, agora))
      return ignorar("ignorada", "Execução anterior ainda em andamento.");
    const janelaId = `${rotinaId}:${Math.floor(agora.getTime() / (config.intervaloMin * MIN_MS))}`;
    if (!manual && estado.ultimaJanelaId === janelaId && estado.ultimoStatus !== "erro")
      return ignorar("ignorada", "Já executada nesta janela.");

    const chave = this.chave(tenant, empresa, rotinaId);
    this.emAndamento.set(chave, agora.getTime());
    const inicio = Date.now();
    let tentativas = 0;
    let ultimoErro: Error | null = null;
    try {
      while (tentativas < this.tentativasMax) {
        tentativas++;
        try {
          if (this.antesDeRodar) await this.comTimeout(Promise.resolve(this.antesDeRodar(rotinaId, tentativas)), def);
          const r = await this.rodar(def, tenant, empresa, agora, modo === "simulado");
          const terminada = this.agora();
          const registro: ExecucaoRotina = {
            id: idDeterministico("execucao", rotinaId, agora.toISOString(), String(tentativas), modo, origem),
            rotinaId,
            iniciadaEm: agora.toISOString(),
            terminadaEm: terminada.toISOString(),
            duracaoMs: Math.max(0, Date.now() - inicio),
            status: modo === "simulado" ? "simulado" : "ok",
            origem,
            ator,
            tentativas,
            modo,
            pendencias: r.pendencias.length,
            criticas: r.criticas,
            pendenciasAbertas: r.abertas,
            pendenciasResolvidas: r.resolvidas,
            resumo: r.resumo,
            erro: null,
          };
          await this.tx(tenant, async (tx) => {
            await tx.salvar(TIPOS_AUTOMACAO.execucao, registro.id, empresa, registro);
            await this.podarHistorico(tx, empresa);
          });
          const proxima = new Date(terminada.getTime() + config.intervaloMin * MIN_MS).toISOString();
          await this.gravarEstado(tenant, empresa, estado, {
            ultimaExecucao: terminada.toISOString(),
            ultimoStatus: registro.status,
            ultimoResumo: r.resumo,
            proximaExecucao: proxima,
            falhasConsecutivas: 0,
            breakerAbertoAte: null,
            ultimaJanelaId: modo === "ativo" ? janelaId : estado.ultimaJanelaId,
          });
          return {
            executada: true,
            rotinaId,
            status: registro.status,
            motivo: null,
            pendencias: r.pendencias.length,
            criticas: r.criticas,
            registro,
          };
        } catch (e) {
          ultimoErro = e instanceof Error ? e : new Error(String(e));
          const transitorio = e instanceof ErroAutomacao && e.transitorio;
          if (!transitorio) break;
        }
      }
      const terminada = this.agora();
      const falhas = estado.falhasConsecutivas + 1;
      const breakerAberto = falhas >= this.falhasBreaker;
      const breakerAte = breakerAberto ? new Date(terminada.getTime() + this.cooldown).toISOString() : null;
      const mensagem = ultimoErro?.message ?? "Falha desconhecida.";
      const registro: ExecucaoRotina = {
        id: idDeterministico("execucao", rotinaId, agora.toISOString(), String(tentativas), "erro", origem),
        rotinaId,
        iniciadaEm: agora.toISOString(),
        terminadaEm: terminada.toISOString(),
        duracaoMs: Math.max(0, Date.now() - inicio),
        status: "erro",
        origem,
        ator,
        tentativas,
        modo,
        pendencias: 0,
        criticas: 0,
        pendenciasAbertas: 0,
        pendenciasResolvidas: 0,
        resumo: breakerAberto ? `Falhou e abriu circuit breaker até ${breakerAte}.` : `Falhou: ${mensagem}`,
        erro: mensagem,
      };
      await this.tx(tenant, async (tx) => {
        await tx.salvar(TIPOS_AUTOMACAO.execucao, registro.id, empresa, registro);
        await this.podarHistorico(tx, empresa);
      });
      await this.gravarEstado(tenant, empresa, estado, {
        ultimaExecucao: terminada.toISOString(),
        ultimoStatus: "erro",
        ultimoResumo: registro.resumo,
        proximaExecucao: breakerAte ?? new Date(terminada.getTime() + MIN_MS).toISOString(),
        falhasConsecutivas: falhas,
        breakerAbertoAte: breakerAte,
        ultimaJanelaId: estado.ultimaJanelaId,
      });
      return { executada: true, rotinaId, status: "erro", motivo: mensagem, pendencias: 0, criticas: 0, registro };
    } finally {
      this.emAndamento.delete(chave);
    }
  }

  private async rodar(def: DefinicaoRotina, tenant: string, empresa: string, agora: Date, simulado: boolean) {
    return this.tx(tenant, async (tx) => {
      const ctx: ContextoRotina = {
        tenantId: tenant,
        empresaId: empresa,
        agora,
        hoje: diaIso(agora),
        simulado,
        listar: <T>(tipo: string) => tx.listar<T>(tipo, empresa),
        obras: async () =>
          (await tx.listar<Obra>("obra", empresa)).filter((o) => !o.empresaId || o.empresaId === empresa),
        registrar: async <T>(id: string, valor: T) => {
          if (!simulado) await tx.salvar(TIPOS_AUTOMACAO.boletim, id, empresa, valor);
        },
      };
      const pendencias = await this.comTimeout(def.coletar(ctx), def);
      const criticas = pendencias.filter((p) => p.severidade === "critica").length;
      let efeito: Record<string, unknown> = {};
      if (def.efeito) {
        const r = await this.comTimeout(def.efeito(ctx, pendencias), def);
        if (!simulado) efeito = r;
      }
      let abertas = 0;
      let resolvidas = 0;
      if (!simulado) {
        const r = await this.sincronizarPendencias(tx, empresa, def, pendencias, agora);
        abertas = r.abertas;
        resolvidas = r.resolvidas;
      }
      const resumo =
        pendencias.length === 0
          ? "Nenhuma pendência encontrada."
          : `${pendencias.length} pendência(s) (${criticas} crítica(s))` +
            (simulado ? " — simulação, nada foi gravado." : `, ${abertas} nova(s), ${resolvidas} resolvida(s).`) +
            (Object.keys(efeito).length ? " Boletim gravado." : "");
      return { pendencias, criticas, abertas, resolvidas, resumo, efeito };
    });
  }

  private async comTimeout<T>(p: Promise<T>, def: DefinicaoRotina): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        p,
        new Promise<never>((_, rej) => {
          timer = setTimeout(
            () => rej(new ErroAutomacao(`Rotina ${def.id} excedeu ${this.timeoutMs} ms.`, 504, true)),
            this.timeoutMs,
          );
        }),
      ]);
    } finally {
      if (timer) clearTimeout(timer);
      p.catch(() => undefined);
    }
  }

  /** Abre/atualiza as pendências coletadas e resolve as que deixaram de aparecer (idempotente por chave). */
  private async sincronizarPendencias(
    tx: TransacaoRegistros,
    empresa: string,
    def: DefinicaoRotina,
    pendencias: Pendencia[],
    agora: Date,
  ) {
    const todas = await tx.listar<PendenciaAutomatica>(TIPOS_AUTOMACAO.pendencia, empresa);
    const abertasAntes = new Map(
      todas.filter((p) => p.rotinaId === def.id && p.status === "aberta").map((p) => [p.id, p]),
    );
    const vistas = new Set<string>();
    let novas = 0;
    for (const p of pendencias) {
      const id = idDeterministico("pendencia", empresa, def.id, p.chave);
      if (vistas.has(id)) continue;
      vistas.add(id);
      const anterior = abertasAntes.get(id);
      const registro: PendenciaAutomatica = {
        ...p,
        id,
        rotinaId: def.id,
        status: "aberta",
        primeiraVezEm: anterior?.primeiraVezEm ?? agora.toISOString(),
        ultimaVezEm: agora.toISOString(),
        vezes: (anterior?.vezes ?? 0) + 1,
        resolvidaEm: null,
        obraId: p.obraId ?? null,
        obraNome: p.obraNome ?? null,
        entidade: p.entidade ?? null,
        prazoEm: p.prazoEm ?? null,
        valorCentavos: p.valorCentavos ?? null,
      };
      if (!anterior) novas++;
      await tx.salvar(TIPOS_AUTOMACAO.pendencia, id, empresa, registro);
    }
    let resolvidas = 0;
    for (const [id, p] of abertasAntes) {
      if (vistas.has(id)) continue;
      resolvidas++;
      await tx.salvar(TIPOS_AUTOMACAO.pendencia, id, empresa, {
        ...p,
        status: "resolvida",
        resolvidaEm: agora.toISOString(),
      });
    }
    return { abertas: novas, resolvidas };
  }

  private async gravarEstado(tenant: string, empresa: string, anterior: EstadoRotina, patch: Partial<EstadoRotina>) {
    const novo: EstadoRotina = { ...anterior, ...patch };
    novo.totalExecucoes = anterior.totalExecucoes + 1;
    if (patch.ultimoStatus !== undefined && patch.ultimoStatus !== "ignorada")
      novo.totalExecucoes = anterior.totalExecucoes + 1;
    novo.totalFalhas = anterior.totalFalhas + (patch.ultimoStatus === "erro" ? 1 : 0);
    await this.tx(tenant, (tx) => tx.salvar(TIPOS_AUTOMACAO.estado, anterior.rotinaId, empresa, novo));
  }

  private async podarHistorico(tx: TransacaoRegistros, empresa: string) {
    const todos = await tx.listar<ExecucaoRotina>(TIPOS_AUTOMACAO.execucao, empresa);
    if (todos.length <= this.historicoMaximo) return;
    todos.sort((a, b) => a.terminadaEm.localeCompare(b.terminadaEm));
    for (const antigo of todos.slice(0, todos.length - this.historicoMaximo))
      await tx.remover(TIPOS_AUTOMACAO.execucao, antigo.id, empresa);
  }

  /** Roda todas as rotinas vencidas. Usado pelo agendador em segundo plano e pelo endpoint de gatilho. */
  async tick(tenant: string, empresa: string, opcoes: OpcoesTick = {}): Promise<ResultadoExecucao[]> {
    const agora = this.agora();
    const inicio = Date.now();
    const limite = opcoes.limiteMs ?? 50_000;
    const filtro = opcoes.rotinas ? new Set(opcoes.rotinas) : null;
    const resultados: ResultadoExecucao[] = [];
    for (const def of ROTINAS) {
      if (filtro && !filtro.has(def.id)) continue;
      if (Date.now() - inicio >= limite) break;
      const config = await this.configuracao(tenant, empresa, def.id);
      if (!config.habilitada) continue;
      const estado = await this.estado(tenant, empresa, def.id);
      const proxima = estado.proximaExecucao ? Date.parse(estado.proximaExecucao) : 0;
      if (proxima > agora.getTime()) continue;
      const r = await this.executar(tenant, empresa, def.id, { origem: "agendador", ator: "agendador" });
      resultados.push(r);
    }
    return resultados;
  }

  async pendencias(
    tenant: string,
    empresa: string,
    filtro: { status?: "aberta" | "resolvida"; severidade?: Severidade; rotinaId?: string; limite?: number } = {},
  ): Promise<PendenciaAutomatica[]> {
    const todas = await this.tx(tenant, (tx) => tx.listar<PendenciaAutomatica>(TIPOS_AUTOMACAO.pendencia, empresa));
    const status = filtro.status ?? "aberta";
    const ordem: Record<Severidade, number> = { critica: 0, atencao: 1, info: 2 };
    return todas
      .filter(
        (p) =>
          p.status === status &&
          (!filtro.severidade || p.severidade === filtro.severidade) &&
          (!filtro.rotinaId || p.rotinaId === filtro.rotinaId),
      )
      .sort((a, b) => ordem[a.severidade] - ordem[b.severidade] || b.ultimaVezEm.localeCompare(a.ultimaVezEm))
      .slice(0, Math.min(Math.max(filtro.limite ?? 200, 1), 1000));
  }

  async historico(
    tenant: string,
    empresa: string,
    filtro: { rotinaId?: string; status?: StatusExecucao; limite?: number } = {},
  ): Promise<ExecucaoRotina[]> {
    const todas = await this.tx(tenant, (tx) => tx.listar<ExecucaoRotina>(TIPOS_AUTOMACAO.execucao, empresa));
    return todas
      .filter(
        (e) => (!filtro.rotinaId || e.rotinaId === filtro.rotinaId) && (!filtro.status || e.status === filtro.status),
      )
      .sort((a, b) => b.terminadaEm.localeCompare(a.terminadaEm))
      .slice(0, Math.min(Math.max(filtro.limite ?? 50, 1), 500));
  }

  async boletins(tenant: string, empresa: string, limite = 12) {
    const todos = await this.tx(tenant, (tx) => tx.listar<Record<string, unknown>>(TIPOS_AUTOMACAO.boletim, empresa));
    return todos.sort((a, b) => String(b.geradoEm).localeCompare(String(a.geradoEm))).slice(0, limite);
  }

  /** Quadro de saúde: cada rotina com configuração, estado, pendências e última execução. */
  async status(tenant: string, empresa: string) {
    const agora = this.agora();
    const configs = await this.tx(tenant, (tx) => tx.listar<ConfiguracaoRotina>(TIPOS_AUTOMACAO.configuracao, empresa));
    const estados = await this.tx(tenant, (tx) => tx.listar<EstadoRotina>(TIPOS_AUTOMACAO.estado, empresa));
    const execucoes = await this.historico(tenant, empresa, { limite: 500 });
    const pend = await this.pendencias(tenant, empresa, { limite: 1000 });
    const mapaConfig = new Map(configs.map((c) => [c.rotinaId, c]));
    const mapaEstado = new Map(estados.map((e) => [e.rotinaId, e]));
    const rotinas = ROTINAS.map((def) => {
      const config = mapaConfig.get(def.id) ?? configPadrao(def, agora);
      const estado = mapaEstado.get(def.id) ?? estadoInicial(def.id);
      const minhas = pend.filter((p) => p.rotinaId === def.id);
      const ultima = execucoes.find((e) => e.rotinaId === def.id) ?? null;
      return {
        id: def.id,
        nome: def.nome,
        area: def.area,
        descricao: def.descricao,
        permissao: def.permissao,
        risco: def.risco,
        intervaloMin: config.intervaloMin,
        intervaloMinimoMin: def.intervaloMinimoMin,
        intervaloPadraoMin: def.intervaloMin,
        habilitada: config.habilitada,
        modo: config.modo,
        atualizadoEm: config.atualizadoEm,
        atualizadoPor: config.atualizadoPor,
        estado,
        ultimaExecucao: ultima,
        pendencias: {
          total: minhas.length,
          critica: minhas.filter((p) => p.severidade === "critica").length,
          atencao: minhas.filter((p) => p.severidade === "atencao").length,
          info: minhas.filter((p) => p.severidade === "info").length,
        },
        saude: estado.breakerAbertoAte
          ? "breaker"
          : estado.ultimoStatus === "erro"
            ? "erro"
            : !estado.ultimaExecucao
              ? "nunca_executada"
              : "ok",
      };
    });
    const dia = agora.getTime() - DIA_MS;
    const recentes = execucoes.filter((e) => Date.parse(e.terminadaEm) >= dia);
    const ok24 = recentes.filter((e) => e.status === "ok" || e.status === "simulado").length;
    const err24 = recentes.filter((e) => e.status === "erro").length;
    return {
      geradoEm: agora.toISOString(),
      rotinas,
      resumo: {
        total: rotinas.length,
        habilitadas: rotinas.filter((r) => r.habilitada).length,
        simuladas: rotinas.filter((r) => r.modo === "simulado").length,
        execucoes24h: recentes.length,
        ok24h: ok24,
        erros24h: err24,
        taxaSucesso24h: ok24 + err24 === 0 ? null : Math.round((ok24 / (ok24 + err24)) * 100),
        breakersAbertos: rotinas.filter((r) => r.saude === "breaker").length,
        pendencias: {
          total: pend.length,
          critica: pend.filter((p) => p.severidade === "critica").length,
          atencao: pend.filter((p) => p.severidade === "atencao").length,
          info: pend.filter((p) => p.severidade === "info").length,
          valorExpostoCentavos: pend.reduce((s, p) => s + (p.valorCentavos ?? 0), 0),
        },
      },
      proximas: rotinas
        .filter((r) => r.habilitada && r.estado.proximaExecucao)
        .sort((a, b) => (a.estado.proximaExecucao ?? "").localeCompare(b.estado.proximaExecucao ?? ""))
        .slice(0, 10)
        .map((r) => ({ id: r.id, nome: r.nome, proximaExecucao: r.estado.proximaExecucao })),
    };
  }
}

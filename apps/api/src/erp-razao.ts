/**
 * Razão único do ERP gravado no banco, por empresa.
 *
 * Substitui as listas na memória do processo (lançamentos, contas bancárias, centros de custo, categorias e
 * linhas de extrato) que vinham preenchidas com dados de exemplo e eram iguais para todas as empresas.
 * - Toda rota exige login da equipe; gravar exige permissão financeira.
 * - Saldo da conta = saldo inicial informado + recebimentos − pagamentos baixados nela.
 * - DRE, fluxo e resumo são calculados só com os lançamentos da empresa.
 * - O extrato OFX é lido de verdade (parseOFX) e a conciliação baixa o título com a data do banco.
 * - Outros módulos (Resolve, por exemplo) lançam no razão por `lancar`, com chave única (sem duplicar).
 * - O retorno de cobrança CNAB 240 (e o 400 do Bradesco) entra como linha de extrato e concilia pelo nosso número.
 * - Toda gravação entra numa trilha de auditoria por empresa, encadeada por SHA-256 (cada evento leva o hash do
 *   anterior); `/trilha/verificar` recalcula a cadeia e aponta o primeiro evento adulterado.
 * - Lançamento entre empresas do grupo leva `empresaContraparteId`; o consolidado elimina essas operações.
 * - Criação, baixa, cancelamento e conciliação são publicados no barramento de eventos (outbox), sem dado de pessoa.
 */
import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import { dividirEmParcelas, lerRetornoCnab, parseOFX, somarMeses } from "@plataforma/mod-financeiro";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";

export type GrupoDreErp =
  | "receita_bruta"
  | "deducoes"
  | "custos_diretos"
  | "despesas_operacionais"
  | "outras_receitas"
  | "outras_despesas"
  | "impostos";

export interface AnexoErp {
  id: string;
  nome: string;
  tipo: string;
  tamanho: number;
  dataUrl?: string;
  categoria?: string;
  criadoEm: string;
}

export interface LancamentoErp {
  id: string;
  empresaId: string;
  contaBancariaId: string | null;
  tipo: "receita" | "despesa";
  categoria: string;
  descricao: string;
  valor: number;
  vencimento: string;
  competencia: string;
  status: "pendente" | "pago" | "cancelado";
  pagoEm: string | null;
  dataPagamento: string | null;
  meioPagamento: string | null;
  contraparteNome: string | null;
  /** Empresa do mesmo grupo (tenant) do outro lado da operação; o consolidado elimina esses lançamentos. */
  empresaContraparteId?: string | null;
  documentoRef: string | null;
  origem: string;
  origemId: string | null;
  /** Chave de idempotência para lançamentos automáticos (ex.: resolve:RES-2026-000001:receita). */
  chave: string | null;
  observacoes: string | null;
  numeroParcela: number | null;
  totalParcelas: number | null;
  identificadorGrupo: string | null;
  rateios: { centroCustoId: string; percentual: number; valor: number }[];
  autenticacaoBancaria: string | null;
  comprovantes: AnexoErp[];
  historico: { em: string; autor: string; texto: string }[];
  criadoEm: string;
  atualizadoEm: string;
  criadoPor: string;
}

export interface ContaBancariaErp {
  id: string;
  nome: string;
  banco: string;
  agencia: string | null;
  numeroConta: string | null;
  tipoConta: "corrente" | "poupanca" | "pagamento";
  saldoInicial: number;
  ativo: boolean;
}

export interface CentroCustoErp {
  id: string;
  codigo: string | null;
  nome: string;
  descricao: string | null;
  ativo: boolean;
}

export interface CategoriaErp {
  id: string;
  tipo: "receita" | "despesa";
  nome: string;
  grupoDre: GrupoDreErp;
  ativo: boolean;
}

export interface LinhaExtratoErp {
  id: string;
  extratoId: string;
  contaId: string;
  fitid: string;
  dataTransacao: string;
  valor: number;
  tipoTransacao: "CREDIT" | "DEBIT";
  descricaoOfx: string;
  /** Nosso número do boleto, quando a linha veio do retorno CNAB. */
  nossoNumero?: string | null;
  origemArquivo?: "ofx" | "cnab";
  statusConciliacao: "pendente" | "conciliado" | "ignorado";
  lancamentoId: string | null;
  importadoEm: string;
}

const TIPO = {
  lancamento: "erp_lancamento",
  conta: "erp_conta_bancaria",
  centro: "erp_centro_custo",
  categoria: "erp_categoria",
  extrato: "erp_extrato_linha",
  trilha: "erp_trilha",
  trilhaTopo: "erp_trilha_topo",
};

/** Evento da trilha de auditoria. Guarda o fato (ação, alvo, valor, status), nunca nome ou documento de pessoa. */
export interface EventoTrilhaErp {
  sequencia: number;
  em: string;
  autor: string;
  acao: string;
  alvoId: string;
  resumo: Record<string, string | number | boolean | null>;
  hashAnterior: string;
  hash: string;
}
const HASH_INICIAL = "0".repeat(64);
function jsonCanonico(v: unknown): string {
  if (v === null || typeof v !== "object") return JSON.stringify(v ?? null);
  if (Array.isArray(v)) return `[${v.map(jsonCanonico).join(",")}]`;
  const o = v as Record<string, unknown>;
  return `{${Object.keys(o)
    .sort()
    .filter((k) => o[k] !== undefined)
    .map((k) => `${JSON.stringify(k)}:${jsonCanonico(o[k])}`)
    .join(",")}}`;
}
export function hashEventoTrilha(e: Omit<EventoTrilhaErp, "hash">): string {
  return createHash("sha256")
    .update(`${e.hashAnterior}|${jsonCanonico(e)}`)
    .digest("hex");
}
const resumoLancamento = (l: LancamentoErp) => ({
  tipo: l.tipo,
  valor: l.valor,
  status: l.status,
  competencia: l.competencia,
  origem: l.origem,
});
/** Dados do evento de domínio: identificadores e valores, sem contraparte nem descrição (podem ter nome de pessoa). */
const dadosEvento = (l: LancamentoErp) => ({
  lancamentoId: l.id,
  empresaId: l.empresaId,
  tipo: l.tipo,
  valor: l.valor,
  competencia: l.competencia,
  vencimento: l.vencimento,
  dataPagamento: l.dataPagamento,
  origem: l.origem,
  empresaContraparteId: l.empresaContraparteId ?? null,
});

/** Plano de categorias inicial (configuração, sem valores). A empresa pode criar as suas. */
export const CATEGORIAS_INICIAIS: Array<[CategoriaErp["tipo"], string, GrupoDreErp]> = [
  ["receita", "Serviços prestados", "receita_bruta"],
  ["receita", "Venda de mercadorias", "receita_bruta"],
  ["receita", "Comissões e honorários", "receita_bruta"],
  ["receita", "Aluguéis e taxa de administração", "receita_bruta"],
  ["receita", "Rendimentos financeiros", "outras_receitas"],
  ["receita", "Outras receitas", "outras_receitas"],
  ["despesa", "Impostos sobre vendas (Simples, ISS)", "deducoes"],
  ["despesa", "Taxas de cartão e Pix", "deducoes"],
  ["despesa", "Materiais e insumos", "custos_diretos"],
  ["despesa", "Repasses a técnicos e parceiros", "custos_diretos"],
  ["despesa", "Mão de obra terceirizada", "custos_diretos"],
  ["despesa", "Salários e encargos", "despesas_operacionais"],
  ["despesa", "Aluguel, água, energia e internet", "despesas_operacionais"],
  ["despesa", "Combustível e deslocamento", "despesas_operacionais"],
  ["despesa", "Marketing e anúncios", "despesas_operacionais"],
  ["despesa", "Sistemas e licenças", "despesas_operacionais"],
  ["despesa", "Juros e tarifas bancárias", "outras_despesas"],
  ["despesa", "IRPJ e CSLL", "impostos"],
  ["despesa", "Outras despesas", "despesas_operacionais"],
  // Provisão do RET da obra (Lei 10.931/2004): tributo sobre a receita, deduz a receita bruta.
  ["despesa", "RET do patrimônio de afetação", "deducoes"],
];

export class ErroRazao extends Error {
  status: number;
  constructor(m: string, status = 400) {
    super(m);
    this.status = status;
  }
}

const reais = (v: number) => Math.round(v * 100) / 100;
const data = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data no formato AAAA-MM-DD.");
const texto = (max: number) => z.string().trim().max(max);
const MEIOS = ["dinheiro", "pix", "credito", "debito", "boleto", "transferencia", "outro"] as const;

const novoLancamento = z.object({
  tipo: z.enum(["receita", "despesa"]),
  categoria: texto(120).min(2),
  descricao: texto(300).min(2),
  valor: z.number().positive().max(1_000_000_000),
  vencimento: data,
  competencia: data.optional(),
  status: z.enum(["pendente", "pago"]).default("pendente"),
  meioPagamento: z.enum(MEIOS).optional(),
  contaBancariaId: z.string().max(80).optional(),
  contraparteNome: texto(160).optional(),
  empresaContraparteId: z.string().trim().min(1).max(80).optional(),
  documentoRef: texto(80).optional(),
  observacoes: texto(1000).optional(),
  meses: z.number().int().min(1).max(120).default(1),
  parcelarTotal: z.boolean().default(false),
  rateio: z
    .array(z.object({ centroCustoId: z.string().min(1).max(80), percentual: z.number().min(0).max(100) }))
    .max(20)
    .default([]),
});

export interface DepsRazao {
  repositorio: RepositorioRegistros;
  resolverSite: (chave: string) => Promise<{ tenantId: string; empresaId: string } | null>;
  sessao: (cabecalho?: string) => Promise<Sessao | null>;
  agora?: () => Date;
  /** Barramento de eventos (outbox). Sem ele, o razão funciona e não publica. */
  eventos?: { publicar: (tipo: string, tenantId: string, dados: unknown) => Promise<unknown> };
  /** Nome da empresa do grupo, para o consolidado. */
  nomeEmpresa?: (tenant: string, empresaId: string) => Promise<string | null>;
}

export interface LancamentoAutomatico {
  chave: string;
  tipo: "receita" | "despesa";
  categoria: string;
  descricao: string;
  valor: number;
  vencimento: string;
  status: "pendente" | "pago";
  pagoEm?: string;
  meioPagamento?: string;
  contraparteNome?: string;
  documentoRef?: string;
  empresaContraparteId?: string;
  origem: string;
  origemId: string;
  /** Centro de custo (100%) do lançamento, por exemplo o da obra. */
  centroCustoId?: string;
  /** Competência (AAAA-MM-DD) quando difere do vencimento, como na provisão de tributo do mês anterior. */
  competencia?: string;
}

export class ServicoRazao {
  private d: DepsRazao;
  private agora: () => Date;
  constructor(d: DepsRazao) {
    this.d = d;
    this.agora = d.agora ?? (() => new Date());
  }
  private iso() {
    return this.agora().toISOString();
  }

  /** Acrescenta um evento à trilha da empresa, dentro da mesma transação da gravação (serializada por tenant). */
  private async trilha(
    tx: TransacaoRegistros,
    empresa: string,
    autor: string,
    acao: string,
    alvoId: string,
    resumo: EventoTrilhaErp["resumo"],
  ) {
    const topo = await tx.obter<{ sequencia: number; hash: string }>(TIPO.trilhaTopo, empresa);
    const base = {
      sequencia: (topo?.sequencia ?? 0) + 1,
      em: this.iso(),
      autor,
      acao,
      alvoId,
      resumo,
      hashAnterior: topo?.hash ?? HASH_INICIAL,
    };
    const evento: EventoTrilhaErp = { ...base, hash: hashEventoTrilha(base) };
    await tx.salvar(TIPO.trilha, `${empresa}:${String(evento.sequencia).padStart(12, "0")}`, empresa, evento);
    await tx.salvar(TIPO.trilhaTopo, empresa, empresa, { sequencia: evento.sequencia, hash: evento.hash });
  }

  /** Publica no barramento depois de gravar. Falha ao publicar não desfaz a gravação: fica registrada no log. */
  private async publicar(tenant: string, tipo: string, l: LancamentoErp, extra: Record<string, unknown> = {}) {
    if (!this.d.eventos) return;
    try {
      await this.d.eventos.publicar(tipo, tenant, { ...dadosEvento(l), ...extra });
    } catch (e) {
      console.error(`razão: evento ${tipo} não publicado (${l.id}): ${(e as Error).message}`);
    }
  }

  private validarContraparte(empresa: string, contraparte?: string | null) {
    if (contraparte && contraparte === empresa)
      throw new ErroRazao("A empresa não é contraparte de si mesma: informe outra empresa do grupo.");
  }

  async trilhaEventos(tenant: string, empresa: string, limite = 200) {
    const eventos = await this.d.repositorio.transacao(tenant, (tx) =>
      tx.listar<EventoTrilhaErp>(TIPO.trilha, empresa),
    );
    eventos.sort((a, b) => a.sequencia - b.sequencia);
    return { total: eventos.length, eventos: eventos.slice(-Math.max(1, Math.min(limite, 1000))) };
  }

  /** Recalcula a cadeia inteira: sequência sem buraco, hash anterior igual ao do evento anterior e hash correto. */
  async verificarTrilha(tenant: string, empresa: string) {
    const [eventos, topo] = await this.d.repositorio.transacao(tenant, async (tx) => [
      await tx.listar<EventoTrilhaErp>(TIPO.trilha, empresa),
      await tx.obter<{ sequencia: number; hash: string }>(TIPO.trilhaTopo, empresa),
    ]);
    eventos.sort((a, b) => a.sequencia - b.sequencia);
    let anterior = HASH_INICIAL;
    for (const [i, e] of eventos.entries()) {
      const { hash, ...resto } = e;
      if (e.sequencia !== i + 1 || e.hashAnterior !== anterior || hashEventoTrilha(resto) !== hash)
        return { integra: false, total: eventos.length, quebraEm: e.sequencia || i + 1 };
      anterior = hash;
    }
    if ((topo?.sequencia ?? 0) !== eventos.length || (topo && topo.hash !== anterior))
      return { integra: false, total: eventos.length, quebraEm: eventos.length + 1 };
    return { integra: true, total: eventos.length, quebraEm: null, ultimoHash: anterior };
  }
  hoje() {
    // Dia local de Cuiabá (UTC-4) para vencimentos.
    return new Date(this.agora().getTime() - 4 * 3600_000).toISOString().slice(0, 10);
  }

  async lancamentos(tenant: string, empresa: string) {
    return this.d.repositorio.transacao(tenant, (tx) => tx.listar<LancamentoErp>(TIPO.lancamento, empresa));
  }

  async listar(tenant: string, empresa: string, q: Record<string, string | undefined>) {
    let l = await this.lancamentos(tenant, empresa);
    if (q.tipo && q.tipo !== "todos") l = l.filter((x) => x.tipo === q.tipo);
    if (q.status && q.status !== "todos") l = l.filter((x) => x.status === q.status);
    if (q.contaBancariaId) l = l.filter((x) => x.contaBancariaId === q.contaBancariaId);
    if (q.categoria) l = l.filter((x) => x.categoria === q.categoria);
    if (q.inicio) l = l.filter((x) => x.vencimento >= String(q.inicio));
    if (q.fim) l = l.filter((x) => x.vencimento <= String(q.fim));
    if (q.busca) {
      const b = q.busca.toLowerCase();
      l = l.filter((x) =>
        [x.descricao, x.contraparteNome ?? "", x.categoria, x.documentoRef ?? ""].some((t) =>
          t.toLowerCase().includes(b),
        ),
      );
    }
    return l.sort((a, b) => a.vencimento.localeCompare(b.vencimento) || a.criadoEm.localeCompare(b.criadoEm));
  }

  async criar(tenant: string, empresa: string, autor: string, corpo: unknown) {
    const d = novoLancamento.parse(corpo);
    this.validarContraparte(empresa, d.empresaContraparteId);
    if (d.rateio.length) {
      const soma = d.rateio.reduce((s, r) => s + r.percentual, 0);
      if (Math.abs(soma - 100) > 0.01) throw new ErroRazao("O rateio precisa somar 100%.");
    }
    if (d.contaBancariaId) await this.contaExistente(tenant, empresa, d.contaBancariaId);
    const parcelas = dividirEmParcelas(d.valor, d.meses, d.vencimento, d.parcelarTotal);
    const grupo = parcelas.length > 1 ? `grp-${randomUUID()}` : null;
    const agora = this.iso();
    const novos: LancamentoErp[] = parcelas.map((p) => ({
      id: `lan-${randomUUID()}`,
      empresaId: empresa,
      contaBancariaId: d.contaBancariaId ?? null,
      tipo: d.tipo,
      categoria: d.categoria,
      descricao: parcelas.length > 1 ? `${d.descricao} (${p.parcela}/${parcelas.length})` : d.descricao,
      valor: reais(p.valor),
      vencimento: p.vencimento,
      competencia: parcelas.length > 1 ? `${p.vencimento.slice(0, 7)}-01` : (d.competencia ?? d.vencimento),
      status: d.status,
      pagoEm: d.status === "pago" ? agora : null,
      dataPagamento: d.status === "pago" ? this.hoje() : null,
      meioPagamento: d.meioPagamento ?? null,
      contraparteNome: d.contraparteNome || null,
      empresaContraparteId: d.empresaContraparteId ?? null,
      documentoRef: d.documentoRef || null,
      origem: "manual",
      origemId: null,
      chave: null,
      observacoes: d.observacoes || null,
      numeroParcela: parcelas.length > 1 ? p.parcela : null,
      totalParcelas: parcelas.length > 1 ? parcelas.length : null,
      identificadorGrupo: grupo,
      rateios: d.rateio.map((r) => ({ ...r, valor: reais((p.valor * r.percentual) / 100) })),
      autenticacaoBancaria: null,
      comprovantes: [],
      historico: [{ em: agora, autor, texto: "Lançamento criado." }],
      criadoEm: agora,
      atualizadoEm: agora,
      criadoPor: autor,
    }));
    await this.d.repositorio.transacao(tenant, async (tx) => {
      for (const n of novos) {
        await tx.salvar(TIPO.lancamento, `${empresa}:${n.id}`, empresa, n);
        await this.trilha(tx, empresa, autor, "lancamento.criado", n.id, resumoLancamento(n));
      }
    });
    for (const n of novos) {
      await this.publicar(tenant, "financeiro.lancamento.criado", n);
      if (n.status === "pago") await this.publicar(tenant, "financeiro.lancamento.baixado", n);
    }
    return novos;
  }

  /** Lançamento vindo de outro módulo: mesma chave não duplica; se já existe, atualiza status e baixa. */
  async lancar(tenant: string, empresa: string, a: LancamentoAutomatico) {
    const d = z
      .object({
        chave: z.string().min(3).max(160),
        tipo: z.enum(["receita", "despesa"]),
        categoria: texto(120).min(2),
        descricao: texto(300).min(2),
        valor: z.number().positive(),
        vencimento: data,
        status: z.enum(["pendente", "pago"]),
        pagoEm: z.string().optional(),
        meioPagamento: z.string().max(30).optional(),
        contraparteNome: texto(160).optional(),
        documentoRef: texto(80).optional(),
        origem: z.string().min(2).max(40),
        origemId: z.string().min(1).max(120),
        centroCustoId: z.string().min(1).max(80).optional(),
        competencia: data.optional(),
        empresaContraparteId: z.string().trim().min(1).max(80).optional(),
      })
      .parse(a);
    this.validarContraparte(empresa, d.empresaContraparteId);
    const id = `auto-${Buffer.from(d.chave).toString("base64url").slice(0, 100)}`;
    const r = await this.d.repositorio.transacao(tenant, async (tx) => {
      const existente = await tx.obter<LancamentoErp>(TIPO.lancamento, `${empresa}:${id}`);
      const agora = this.iso();
      const base: LancamentoErp = existente ?? {
        id,
        empresaId: empresa,
        contaBancariaId: null,
        tipo: d.tipo,
        categoria: d.categoria,
        descricao: d.descricao,
        valor: reais(d.valor),
        vencimento: d.vencimento,
        competencia: d.competencia ?? d.vencimento,
        status: "pendente",
        pagoEm: null,
        dataPagamento: null,
        meioPagamento: null,
        contraparteNome: d.contraparteNome ?? null,
        empresaContraparteId: d.empresaContraparteId ?? null,
        documentoRef: d.documentoRef ?? null,
        origem: d.origem,
        origemId: d.origemId,
        chave: d.chave,
        observacoes: null,
        numeroParcela: null,
        totalParcelas: null,
        identificadorGrupo: null,
        rateios: [],
        autenticacaoBancaria: null,
        comprovantes: [],
        historico: [{ em: agora, autor: d.origem, texto: "Lançado automaticamente." }],
        criadoEm: agora,
        atualizadoEm: agora,
        criadoPor: d.origem,
      };
      if (existente?.status === "pago" || existente?.status === "cancelado")
        return { l: existente, criado: false, baixado: false };
      base.valor = reais(d.valor);
      if (d.centroCustoId) base.rateios = [{ centroCustoId: d.centroCustoId, percentual: 100, valor: base.valor }];
      if (d.status === "pago") {
        base.status = "pago";
        base.pagoEm = d.pagoEm ?? agora;
        base.dataPagamento = (d.pagoEm ?? agora).slice(0, 10);
        base.meioPagamento = d.meioPagamento ?? base.meioPagamento;
        base.historico.push({ em: agora, autor: d.origem, texto: "Baixa automática." });
      }
      base.atualizadoEm = agora;
      await tx.salvar(TIPO.lancamento, `${empresa}:${id}`, empresa, base);
      await this.trilha(
        tx,
        empresa,
        d.origem,
        existente ? "lancamento.automatico.atualizado" : "lancamento.automatico.criado",
        id,
        resumoLancamento(base),
      );
      return { l: base, criado: !existente, baixado: base.status === "pago" };
    });
    if (r.criado) await this.publicar(tenant, "financeiro.lancamento.criado", r.l);
    if (r.baixado) await this.publicar(tenant, "financeiro.lancamento.baixado", r.l);
    return r.l;
  }

  /** Lançamentos (não cancelados) com rateio no centro de custo, com a parte do centro em `valorCentro`. */
  async lancamentosDoCentro(tenant: string, empresa: string, centroCustoId: string) {
    return (await this.lancamentos(tenant, empresa))
      .filter((l) => l.status !== "cancelado" && l.rateios.some((r) => r.centroCustoId === centroCustoId))
      .map((l) => ({
        ...l,
        valorCentro: reais(l.rateios.filter((r) => r.centroCustoId === centroCustoId).reduce((s, r) => s + r.valor, 0)),
      }))
      .sort((a, b) => a.vencimento.localeCompare(b.vencimento) || a.criadoEm.localeCompare(b.criadoEm));
  }

  private async alterar(
    tenant: string,
    empresa: string,
    id: string,
    autor: string,
    fn: (l: LancamentoErp) => string | void,
    acao = "lancamento.alterado",
  ) {
    return this.d.repositorio.transacao(tenant, async (tx) => {
      const l = await tx.obter<LancamentoErp>(TIPO.lancamento, `${empresa}:${id}`);
      if (!l) throw new ErroRazao("Lançamento não encontrado.", 404);
      const nota = fn(l);
      l.atualizadoEm = this.iso();
      if (nota) l.historico.push({ em: l.atualizadoEm, autor, texto: nota });
      await tx.salvar(TIPO.lancamento, `${empresa}:${id}`, empresa, l);
      await this.trilha(tx, empresa, autor, acao, id, resumoLancamento(l));
      return l;
    });
  }

  async mudarStatus(tenant: string, empresa: string, autor: string, id: string, corpo: unknown) {
    const d = z
      .object({
        status: z.enum(["pago", "pendente", "cancelado"]),
        dataPagamento: z.string().optional(),
        autenticacaoBancaria: texto(120).optional(),
        meioPagamento: z.enum(MEIOS).optional(),
        contaBancariaId: z.string().max(80).optional(),
        observacao: texto(500).optional(),
      })
      .parse(corpo);
    if (d.contaBancariaId) await this.contaExistente(tenant, empresa, d.contaBancariaId);
    let antes: LancamentoErp["status"] | null = null;
    const alterado = await this.alterar(
      tenant,
      empresa,
      id,
      autor,
      (l) => {
        antes = l.status;
        if (l.status === "cancelado" && d.status !== "cancelado")
          throw new ErroRazao("Lançamento cancelado não volta: crie outro.", 409);
        if (l.status === "pago" && d.status === "cancelado")
          throw new ErroRazao("Título pago não é cancelado: estorne a baixa primeiro (status pendente).", 409);
        l.status = d.status;
        if (d.status === "pago") {
          const dia = (d.dataPagamento ?? this.hoje()).slice(0, 10);
          if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) throw new ErroRazao("Data de pagamento inválida.");
          l.dataPagamento = dia;
          l.pagoEm = d.dataPagamento && d.dataPagamento.length > 10 ? d.dataPagamento : `${dia}T12:00:00.000Z`;
          if (d.meioPagamento) l.meioPagamento = d.meioPagamento;
          if (d.contaBancariaId) l.contaBancariaId = d.contaBancariaId;
          if (d.autenticacaoBancaria) l.autenticacaoBancaria = d.autenticacaoBancaria;
        } else {
          l.pagoEm = null;
          l.dataPagamento = null;
        }
        if (d.observacao) l.observacoes = [l.observacoes, d.observacao].filter(Boolean).join("\n");
        return d.status === "pago"
          ? `Baixado em ${l.dataPagamento}.`
          : d.status === "pendente"
            ? "Baixa estornada."
            : "Cancelado.";
      },
      "lancamento.status",
    );
    if (antes !== d.status) {
      if (d.status === "pago") await this.publicar(tenant, "financeiro.lancamento.baixado", alterado);
      if (d.status === "cancelado") await this.publicar(tenant, "financeiro.lancamento.cancelado", alterado);
    }
    return alterado;
  }

  async editar(tenant: string, empresa: string, autor: string, id: string, corpo: unknown) {
    const d = z
      .object({
        descricao: texto(300).min(2).optional(),
        valor: z.number().positive().max(1_000_000_000).optional(),
        vencimento: data.optional(),
        competencia: data.optional(),
        categoria: texto(120).min(2).optional(),
        contraparteNome: texto(160).optional(),
        empresaContraparteId: z.string().trim().max(80).optional(),
        documentoRef: texto(80).optional(),
        observacoes: texto(1000).optional(),
        contaBancariaId: z.string().max(80).optional(),
        meioPagamento: z.enum(MEIOS).optional(),
        tipo: z.enum(["receita", "despesa"]).optional(),
      })
      .parse(corpo ?? {});
    this.validarContraparte(empresa, d.empresaContraparteId);
    if (d.contaBancariaId) await this.contaExistente(tenant, empresa, d.contaBancariaId);
    const editado = await this.alterar(
      tenant,
      empresa,
      id,
      autor,
      (l) => {
        if (l.status === "pago" && (d.valor !== undefined || d.tipo !== undefined))
          throw new ErroRazao("Título pago: estorne a baixa antes de mudar valor ou tipo.", 409);
        Object.assign(l, Object.fromEntries(Object.entries(d).filter(([, v]) => v !== undefined)));
        if (d.empresaContraparteId !== undefined) l.empresaContraparteId = d.empresaContraparteId || null;
        if (d.valor !== undefined) l.valor = reais(d.valor);
        return "Lançamento editado.";
      },
      "lancamento.editado",
    );
    await this.publicar(tenant, "financeiro.lancamento.alterado", editado);
    return editado;
  }

  async excluir(tenant: string, empresa: string, id: string, autor = "sistema") {
    const excluido = await this.d.repositorio.transacao(tenant, async (tx) => {
      const l = await tx.obter<LancamentoErp>(TIPO.lancamento, `${empresa}:${id}`);
      if (!l) throw new ErroRazao("Lançamento não encontrado.", 404);
      if (l.status === "pago") throw new ErroRazao("Título pago não é excluído: estorne a baixa antes.", 409);
      if (l.origem !== "manual") throw new ErroRazao("Lançamento automático: cancele em vez de excluir.", 409);
      await tx.remover(TIPO.lancamento, `${empresa}:${id}`);
      await this.trilha(tx, empresa, autor, "lancamento.excluido", id, resumoLancamento(l));
      return l;
    });
    // Para quem consome o barramento, título pendente excluído deixa de existir: mesmo efeito do cancelamento.
    await this.publicar(tenant, "financeiro.lancamento.cancelado", excluido, { excluido: true });
  }

  async anexar(tenant: string, empresa: string, autor: string, id: string, corpo: unknown) {
    const a = z
      .object({
        anexo: z.object({
          id: z.string().max(80).optional(),
          nome: texto(200).min(1),
          tipo: texto(100).default("application/octet-stream"),
          tamanho: z.number().int().min(0).max(5_000_000),
          dataUrl: z
            .string()
            .max(7_000_000)
            .regex(/^data:[\w.+/-]+;base64,/, "Arquivo inválido.")
            .optional(),
          categoria: texto(40).optional(),
        }),
      })
      .parse(corpo).anexo;
    const l = await this.alterar(
      tenant,
      empresa,
      id,
      autor,
      (x) => {
        if (x.comprovantes.length >= 10) throw new ErroRazao("Limite de 10 anexos por lançamento.");
        x.comprovantes.push({ ...a, id: a.id ?? `anx-${randomUUID()}`, criadoEm: this.iso() });
        return `Anexo ${a.nome} incluído.`;
      },
      "lancamento.anexo.incluido",
    );
    return l.comprovantes;
  }

  async removerAnexo(tenant: string, empresa: string, autor: string, id: string, anexoId: string) {
    const l = await this.alterar(
      tenant,
      empresa,
      id,
      autor,
      (x) => {
        const i = x.comprovantes.findIndex((c) => c.id === anexoId);
        if (i < 0) throw new ErroRazao("Anexo não encontrado.", 404);
        const [c] = x.comprovantes.splice(i, 1);
        return `Anexo ${c?.nome ?? ""} removido.`;
      },
      "lancamento.anexo.removido",
    );
    return l.comprovantes;
  }

  async movimentar(tenant: string, empresa: string, autor: string, id: string, corpo: unknown) {
    const b = z
      .object({
        acao: z.enum(["transferir_conta", "prorrogar_vencimento", "reclassificar", "desdobrar"]),
        novaContaBancariaId: z.string().max(80).optional(),
        novoVencimento: data.optional(),
        justificativa: texto(300).optional(),
        novaCategoria: texto(120).optional(),
        novoCentroCustoId: z.string().max(80).optional(),
        parcelas: z.number().int().min(2).max(12).optional(),
      })
      .parse(corpo ?? {});
    if (b.acao === "transferir_conta") {
      if (!b.novaContaBancariaId) throw new ErroRazao("Informe a conta.");
      await this.contaExistente(tenant, empresa, b.novaContaBancariaId);
      const l = await this.alterar(
        tenant,
        empresa,
        id,
        autor,
        (x) => {
          x.contaBancariaId = b.novaContaBancariaId ?? null;
          return "Conta bancária alterada.";
        },
        "lancamento.conta",
      );
      return { ok: true, mensagem: "Título movido para a nova conta.", lancamento: l };
    }
    if (b.acao === "prorrogar_vencimento") {
      if (!b.novoVencimento) throw new ErroRazao("Informe o novo vencimento.");
      const l = await this.alterar(
        tenant,
        empresa,
        id,
        autor,
        (x) => {
          if (x.status !== "pendente") throw new ErroRazao("Só título pendente é prorrogado.", 409);
          const antes = x.vencimento;
          x.vencimento = b.novoVencimento ?? x.vencimento;
          return `Vencimento de ${antes} para ${x.vencimento}: ${b.justificativa || "sem justificativa"}.`;
        },
        "lancamento.prorrogado",
      );
      return { ok: true, mensagem: `Vencimento prorrogado para ${l.vencimento}.`, lancamento: l };
    }
    if (b.acao === "reclassificar") {
      const l = await this.alterar(
        tenant,
        empresa,
        id,
        autor,
        (x) => {
          if (b.novaCategoria) x.categoria = b.novaCategoria;
          if (b.novoCentroCustoId)
            x.rateios = [{ centroCustoId: b.novoCentroCustoId, percentual: 100, valor: x.valor }];
          return `Reclassificado para ${x.categoria}.`;
        },
        "lancamento.reclassificado",
      );
      return { ok: true, mensagem: `Classificação atualizada para ${l.categoria}.`, lancamento: l };
    }
    // desdobrar
    const n = b.parcelas ?? 2;
    return this.d.repositorio.transacao(tenant, async (tx) => {
      const l = await tx.obter<LancamentoErp>(TIPO.lancamento, `${empresa}:${id}`);
      if (!l) throw new ErroRazao("Lançamento não encontrado.", 404);
      if (l.status !== "pendente") throw new ErroRazao("Só título pendente é desdobrado.", 409);
      const partes = dividirEmParcelas(l.valor, n, l.vencimento, true);
      const grupo = l.identificadorGrupo ?? `grp-${randomUUID()}`;
      const agora = this.iso();
      const base = l.descricao.replace(/ \(\d+\/\d+\)$/, "");
      const novos: LancamentoErp[] = [];
      for (const p of partes) {
        const alvo: LancamentoErp =
          p.parcela === 1
            ? l
            : {
                ...structuredClone(l),
                id: `lan-${randomUUID()}`,
                comprovantes: [],
                historico: [],
                criadoEm: agora,
              };
        alvo.valor = reais(p.valor);
        alvo.vencimento = p.vencimento;
        alvo.descricao = `${base} (${p.parcela}/${n})`;
        alvo.numeroParcela = p.parcela;
        alvo.totalParcelas = n;
        alvo.identificadorGrupo = grupo;
        alvo.atualizadoEm = agora;
        alvo.historico.push({ em: agora, autor, texto: `Desdobrado em ${n} parcelas.` });
        await tx.salvar(TIPO.lancamento, `${empresa}:${alvo.id}`, empresa, alvo);
        await this.trilha(tx, empresa, autor, "lancamento.desdobrado", alvo.id, resumoLancamento(alvo));
        if (p.parcela > 1) novos.push(alvo);
      }
      return {
        ok: true,
        mensagem: `Título desdobrado em ${n} parcelas.`,
        lancamentoAtualizado: l,
        novosLancamentos: novos,
      };
    });
  }

  // ----- cadastros -----
  private async contaExistente(tenant: string, empresa: string, id: string) {
    const c = await this.d.repositorio.transacao(tenant, (tx) =>
      tx.obter<ContaBancariaErp>(TIPO.conta, `${empresa}:${id}`),
    );
    if (!c) throw new ErroRazao("Conta bancária não encontrada.", 404);
    return c;
  }

  async contas(tenant: string, empresa: string) {
    const [contas, lancs] = await this.d.repositorio.transacao(tenant, async (tx) => [
      await tx.listar<ContaBancariaErp>(TIPO.conta, empresa),
      await tx.listar<LancamentoErp>(TIPO.lancamento, empresa),
    ]);
    return contas
      .map((c) => {
        const mov = lancs
          .filter((l) => l.status === "pago" && l.contaBancariaId === c.id)
          .reduce((s, l) => s + (l.tipo === "receita" ? l.valor : -l.valor), 0);
        return { ...c, saldoAtual: reais(c.saldoInicial + mov) };
      })
      .sort((a, b) => a.nome.localeCompare(b.nome));
  }

  async salvarConta(tenant: string, empresa: string, corpo: unknown, autor = "sistema") {
    const d = z
      .object({
        id: z.string().max(80).optional(),
        nome: texto(80).min(2),
        banco: texto(80).min(2),
        agencia: texto(20).nullable().optional(),
        numeroConta: texto(30).nullable().optional(),
        tipoConta: z.enum(["corrente", "poupanca", "pagamento"]).default("corrente"),
        saldoInicial: z.number().min(-1_000_000_000).max(1_000_000_000).default(0),
        ativo: z.boolean().default(true),
      })
      .parse(corpo);
    const c: ContaBancariaErp = {
      id: d.id ?? `cta-${randomUUID()}`,
      nome: d.nome,
      banco: d.banco,
      agencia: d.agencia ?? null,
      numeroConta: d.numeroConta ?? null,
      tipoConta: d.tipoConta,
      saldoInicial: reais(d.saldoInicial),
      ativo: d.ativo,
    };
    await this.d.repositorio.transacao(tenant, async (tx) => {
      await tx.salvar(TIPO.conta, `${empresa}:${c.id}`, empresa, c);
      await this.trilha(tx, empresa, autor, "cadastro.conta", c.id, { saldoInicial: c.saldoInicial, ativo: c.ativo });
    });
    return { ...c, saldoAtual: c.saldoInicial };
  }

  async centros(tenant: string, empresa: string) {
    return (await this.d.repositorio.transacao(tenant, (tx) => tx.listar<CentroCustoErp>(TIPO.centro, empresa))).sort(
      (a, b) => (a.codigo ?? a.nome).localeCompare(b.codigo ?? b.nome),
    );
  }
  async salvarCentro(tenant: string, empresa: string, corpo: unknown, autor = "sistema") {
    const d = z
      .object({
        id: z.string().max(80).optional(),
        codigo: texto(20).nullable().optional(),
        nome: texto(120).min(2),
        descricao: texto(300).nullable().optional(),
        ativo: z.boolean().default(true),
      })
      .parse(corpo);
    const c: CentroCustoErp = {
      id: d.id ?? `cc-${randomUUID()}`,
      codigo: d.codigo ?? null,
      nome: d.nome,
      descricao: d.descricao ?? null,
      ativo: d.ativo,
    };
    await this.d.repositorio.transacao(tenant, async (tx) => {
      await tx.salvar(TIPO.centro, `${empresa}:${c.id}`, empresa, c);
      await this.trilha(tx, empresa, autor, "cadastro.centro_custo", c.id, { ativo: c.ativo });
    });
    return c;
  }

  async categorias(tenant: string, empresa: string): Promise<CategoriaErp[]> {
    const salvas = await this.d.repositorio.transacao(tenant, (tx) => tx.listar<CategoriaErp>(TIPO.categoria, empresa));
    if (salvas.length) return salvas.sort((a, b) => a.tipo.localeCompare(b.tipo) || a.nome.localeCompare(b.nome));
    return CATEGORIAS_INICIAIS.map(([tipo, nome, grupoDre], i) => ({
      id: `cat-inicial-${i + 1}`,
      tipo,
      nome,
      grupoDre,
      ativo: true,
    }));
  }
  async salvarCategoria(tenant: string, empresa: string, corpo: unknown, autor = "sistema") {
    const d = z
      .object({
        id: z.string().max(80).optional(),
        tipo: z.enum(["receita", "despesa"]),
        nome: texto(120).min(2),
        grupoDre: z.enum([
          "receita_bruta",
          "deducoes",
          "custos_diretos",
          "despesas_operacionais",
          "outras_receitas",
          "outras_despesas",
          "impostos",
        ]),
        ativo: z.boolean().default(true),
      })
      .parse(corpo);
    return this.d.repositorio.transacao(tenant, async (tx) => {
      // Na primeira categoria própria, grava o plano inicial para não perder as demais.
      if (!(await tx.listar<CategoriaErp>(TIPO.categoria, empresa)).length)
        for (const [i, [tipo, nome, grupoDre]] of CATEGORIAS_INICIAIS.entries())
          await tx.salvar(TIPO.categoria, `${empresa}:cat-inicial-${i + 1}`, empresa, {
            id: `cat-inicial-${i + 1}`,
            tipo,
            nome,
            grupoDre,
            ativo: true,
          });
      const c: CategoriaErp = { ...d, id: d.id ?? `cat-${randomUUID()}` };
      await tx.salvar(TIPO.categoria, `${empresa}:${c.id}`, empresa, c);
      await this.trilha(tx, empresa, autor, "cadastro.categoria", c.id, { tipo: c.tipo, grupoDre: c.grupoDre });
      return c;
    });
  }

  // ----- relatórios -----
  async dre(tenant: string, empresa: string, mesAno: string, regime: "competencia" | "caixa" = "competencia") {
    if (!/^\d{4}-\d{2}$/.test(mesAno)) throw new ErroRazao("Mês no formato AAAA-MM.");
    const [lancs, cats] = await Promise.all([this.lancamentos(tenant, empresa), this.categorias(tenant, empresa)]);
    return calcularDreErp(lancs, cats, mesAno, regime);
  }

  async fluxo(tenant: string, empresa: string, meses = 6) {
    const lancs = await this.lancamentos(tenant, empresa);
    const atual = this.hoje().slice(0, 7);
    const chaves = Array.from({ length: meses }, (_, i) => somarMeses(`${atual}-01`, i - (meses - 1)).slice(0, 7));
    return chaves.map((mes) => {
      let receitas = 0;
      let despesas = 0;
      for (const l of lancs) {
        if (l.status !== "pago" || !l.dataPagamento?.startsWith(mes)) continue;
        if (l.tipo === "receita") receitas += l.valor;
        else despesas += l.valor;
      }
      return { mes, receitas: reais(receitas), despesas: reais(despesas), saldo: reais(receitas - despesas) };
    });
  }

  async resumo(tenant: string, empresa: string) {
    const [lancs, contas] = await Promise.all([this.lancamentos(tenant, empresa), this.contas(tenant, empresa)]);
    const mes = this.hoje().slice(0, 7);
    let receitasMes = 0;
    let despesasMes = 0;
    let aPagarPendente = 0;
    let aReceberPendente = 0;
    let receberMes = 0;
    let pagarMes = 0;
    for (const l of lancs) {
      if (l.status === "pago" && l.dataPagamento?.startsWith(mes)) {
        if (l.tipo === "receita") receitasMes += l.valor;
        else despesasMes += l.valor;
      }
      if (l.status === "pendente") {
        if (l.tipo === "receita") aReceberPendente += l.valor;
        else aPagarPendente += l.valor;
        if (l.vencimento.startsWith(mes)) {
          if (l.tipo === "receita") receberMes += l.valor;
          else pagarMes += l.valor;
        }
      }
    }
    return {
      receitasMes: reais(receitasMes),
      despesasMes: reais(despesasMes),
      saldoRealizadoMes: reais(receitasMes - despesasMes),
      aPagarPendente: reais(aPagarPendente),
      aReceberPendente: reais(aReceberPendente),
      saldoProjetadoMes: reais(receitasMes - despesasMes + receberMes - pagarMes),
      totalLancamentos: lancs.length,
      contasAtivas: contas.filter((c) => c.ativo).length,
      saldoEmContas: reais(contas.filter((c) => c.ativo).reduce((s, c) => s + c.saldoAtual, 0)),
    };
  }

  /**
   * Consolidação das empresas do mesmo grupo (tenant). Por empresa, o DRE do mês é o da própria empresa. No total,
   * saem os lançamentos entre empresas do grupo (`empresaContraparteId`): receita de uma com despesa da outra, mesma
   * competência e mesmo valor, formam um par eliminado; o lado sem par também sai do total e fica apontado para
   * acerto.
   */
  async consolidado(tenant: string, mesAno: string, nomes: (empresaId: string) => string | Promise<string>) {
    if (!/^\d{4}-\d{2}$/.test(mesAno)) throw new ErroRazao("Mês no formato AAAA-MM.");
    const todos = await this.d.repositorio.transacao(tenant, (tx) => tx.listar<LancamentoErp>(TIPO.lancamento));
    const porEmpresa = new Map<string, LancamentoErp[]>();
    for (const l of todos) porEmpresa.set(l.empresaId, [...(porEmpresa.get(l.empresaId) ?? []), l]);
    const grupo = new Set(porEmpresa.keys());
    const doMes = (l: LancamentoErp) => l.status !== "cancelado" && l.competencia.slice(0, 7) === mesAno;
    const interno = (l: LancamentoErp) => !!l.empresaContraparteId && grupo.has(l.empresaContraparteId);
    const nome = new Map<string, string>();
    for (const id of grupo) nome.set(id, await nomes(id));

    // Pares receita (empresa X, contraparte Y) × despesa (empresa Y, contraparte X), mesma competência e valor.
    const internos = todos.filter((l) => doMes(l) && interno(l));
    const usados = new Set<string>();
    let pares = 0;
    for (const r of internos.filter((l) => l.tipo === "receita")) {
      const d = internos.find(
        (x) =>
          !usados.has(x.id) &&
          x.tipo === "despesa" &&
          x.empresaId === r.empresaContraparteId &&
          x.empresaContraparteId === r.empresaId &&
          Math.abs(x.valor - r.valor) <= 0.01,
      );
      if (d) {
        usados.add(r.id).add(d.id);
        pares++;
      }
    }
    const semPar = internos
      .filter((l) => !usados.has(l.id))
      .map((l) => ({
        lancamentoId: l.id,
        empresaId: l.empresaId,
        empresa: nome.get(l.empresaId) ?? l.empresaId,
        contraparte: nome.get(l.empresaContraparteId ?? "") ?? l.empresaContraparteId,
        tipo: l.tipo,
        valor: l.valor,
      }));

    const empresas = await Promise.all(
      [...porEmpresa].map(async ([empresaId, lancs]) => {
        const cats = await this.categorias(tenant, empresaId);
        return {
          empresaId,
          empresa: nome.get(empresaId) ?? empresaId,
          dre: calcularDreErp(lancs, cats, mesAno, "competencia"),
          dreSemGrupo: calcularDreErp(
            lancs.filter((l) => !interno(l)),
            cats,
            mesAno,
            "competencia",
          ),
        };
      }),
    );
    const soma = (k: keyof DreErp) =>
      reais(
        empresas.reduce((s, e) => s + (typeof e.dreSemGrupo[k] === "number" ? (e.dreSemGrupo[k] as number) : 0), 0),
      );
    const somaTipo = (t: LancamentoErp["tipo"]) =>
      reais(internos.filter((l) => l.tipo === t).reduce((s, l) => s + l.valor, 0));
    return {
      mesAno,
      empresas: empresas.map(({ dreSemGrupo: _, ...e }) => e).sort((a, b) => a.empresa.localeCompare(b.empresa)),
      total: {
        faturamentoBruto: soma("faturamentoBruto"),
        receitaLiquida: soma("receitaLiquida"),
        ebitda: soma("ebitda"),
        lucroLiquido: soma("lucroLiquido"),
      },
      eliminacoes: {
        pares,
        valorEliminado: somaTipo("receita"),
        receitasEliminadas: somaTipo("receita"),
        despesasEliminadas: somaTipo("despesa"),
        semPar,
      },
      observacao:
        'Total do grupo sem as operações entre empresas do grupo (lançamentos com empresa contraparte). Lançamento entre empresas sem o par do outro lado também sai do total e aparece em "sem par" para acerto.',
    };
  }

  // ----- conciliação -----
  async importarOfx(tenant: string, empresa: string, corpo: unknown, autor = "sistema") {
    const d = z
      .object({ contaId: z.string().min(1).max(80), conteudo: z.string().min(20).max(5_000_000) })
      .parse(corpo);
    await this.contaExistente(tenant, empresa, d.contaId);
    const extrato = parseOFX(d.conteudo);
    if (!extrato.transacoes.length) throw new ErroRazao("Nenhuma transação encontrada no arquivo OFX.");
    const extratoId = `ext-${extrato.sha256.slice(0, 16)}`;
    const agora = this.iso();
    return this.d.repositorio.transacao(tenant, async (tx) => {
      let importadas = 0;
      let ignoradas = 0;
      for (const t of extrato.transacoes) {
        const id = `${d.contaId}:${t.fitid}`;
        if (await tx.obter<LinhaExtratoErp>(TIPO.extrato, `${empresa}:${id}`)) {
          ignoradas++;
          continue;
        }
        const linha: LinhaExtratoErp = {
          id,
          extratoId,
          contaId: d.contaId,
          fitid: t.fitid,
          dataTransacao: t.data,
          valor: t.tipo === "DEBIT" ? -Math.abs(t.valor) : Math.abs(t.valor),
          tipoTransacao: t.tipo,
          descricaoOfx: t.descricao.slice(0, 200),
          origemArquivo: "ofx",
          statusConciliacao: "pendente",
          lancamentoId: null,
          importadoEm: agora,
        };
        await tx.salvar(TIPO.extrato, `${empresa}:${id}`, empresa, linha);
        importadas++;
      }
      await this.trilha(tx, empresa, autor, "extrato.importado", extratoId, {
        arquivo: "ofx",
        sha256: extrato.sha256,
        importadas,
        ignoradas,
      });
      return { ok: true, importadas, ignoradas, extratoId };
    });
  }

  /**
   * Retorno de cobrança do banco (CNAB 240, ou 400 do Bradesco). Só as ocorrências de liquidação viram linha de
   * extrato (crédito na data de crédito, pelo valor creditado); a baixa continua pela conciliação.
   */
  async importarRetornoCnab(tenant: string, empresa: string, corpo: unknown, autor = "sistema") {
    const d = z
      .object({ contaId: z.string().min(1).max(80), conteudo: z.string().min(20).max(20_000_000) })
      .parse(corpo);
    await this.contaExistente(tenant, empresa, d.contaId);
    let retorno: ReturnType<typeof lerRetornoCnab>;
    try {
      retorno = lerRetornoCnab(d.conteudo);
    } catch (e) {
      throw new ErroRazao((e as Error).message);
    }
    const extratoId = `cnab-${retorno.sha256.slice(0, 16)}`;
    const agora = this.iso();
    return this.d.repositorio.transacao(tenant, async (tx) => {
      let importadas = 0;
      let ignoradas = 0;
      let semLiquidacao = 0;
      for (const t of retorno.titulos) {
        if (!t.liquidacao || !t.nossoNumero) {
          semLiquidacao++;
          continue;
        }
        const dia = t.dataCredito ?? t.dataOcorrencia;
        const fitid = `CNAB:${t.nossoNumero}:${t.ocorrencia}:${dia ?? ""}`;
        const id = `${d.contaId}:${fitid}`;
        if (await tx.obter<LinhaExtratoErp>(TIPO.extrato, `${empresa}:${id}`)) {
          ignoradas++;
          continue;
        }
        const valorLinha = reais(t.valorCreditado || t.valorPago);
        if (!dia || valorLinha <= 0) {
          semLiquidacao++;
          continue;
        }
        const linha: LinhaExtratoErp = {
          id,
          extratoId,
          contaId: d.contaId,
          fitid,
          dataTransacao: dia,
          valor: valorLinha,
          tipoTransacao: "CREDIT",
          descricaoOfx: `Liquidação de boleto, nosso número ${t.nossoNumero}`,
          nossoNumero: t.nossoNumero,
          origemArquivo: "cnab",
          statusConciliacao: "pendente",
          lancamentoId: null,
          importadoEm: agora,
        };
        await tx.salvar(TIPO.extrato, `${empresa}:${id}`, empresa, linha);
        importadas++;
      }
      await this.trilha(tx, empresa, autor, "extrato.importado", extratoId, {
        arquivo: `cnab${retorno.formato}`,
        banco: retorno.banco,
        sha256: retorno.sha256,
        importadas,
        ignoradas,
        semLiquidacao,
      });
      return {
        ok: true,
        formato: retorno.formato,
        banco: retorno.banco,
        importadas,
        ignoradas,
        semLiquidacao,
        extratoId,
      };
    });
  }

  async linhasExtrato(tenant: string, empresa: string, q: { contaId?: string; status?: string }) {
    const [linhas, lancs] = await this.d.repositorio.transacao(tenant, async (tx) => [
      await tx.listar<LinhaExtratoErp>(TIPO.extrato, empresa),
      await tx.listar<LancamentoErp>(TIPO.lancamento, empresa),
    ]);
    const pendentes = lancs.filter((l) => l.status === "pendente");
    const usados = new Set<string>();
    return linhas
      .filter(
        (l) =>
          (!q.contaId || l.contaId === q.contaId) &&
          (!q.status || q.status === "todos" || l.statusConciliacao === q.status),
      )
      .sort((a, b) => b.dataTransacao.localeCompare(a.dataTransacao))
      .map((l) => {
        if (l.statusConciliacao !== "pendente")
          return { ...l, scoreConfianca: null, sugestaoLancamentoId: null, sugestaoDescricao: null };
        const s = sugerir(l, pendentes, usados);
        if (s) usados.add(s.lancamento.id);
        return {
          ...l,
          scoreConfianca: s?.score ?? null,
          sugestaoLancamentoId: s?.lancamento.id ?? null,
          sugestaoDescricao: s
            ? `${s.lancamento.descricao} (R$ ${s.lancamento.valor.toFixed(2).replace(".", ",")})`
            : null,
        };
      });
  }

  async conciliar(tenant: string, empresa: string, autor: string, linhaId: string, corpo: unknown) {
    const d = z.object({ lancamentoId: z.string().min(1).max(200) }).parse(corpo);
    const r = await this.d.repositorio.transacao(tenant, async (tx) => {
      const linha = await tx.obter<LinhaExtratoErp>(TIPO.extrato, `${empresa}:${linhaId}`);
      if (!linha) throw new ErroRazao("Linha do extrato não encontrada.", 404);
      if (linha.statusConciliacao !== "pendente") throw new ErroRazao("Linha já conciliada.", 409);
      const l = await tx.obter<LancamentoErp>(TIPO.lancamento, `${empresa}:${d.lancamentoId}`);
      if (!l) throw new ErroRazao("Lançamento não encontrado.", 404);
      const tipoOk = (linha.tipoTransacao === "CREDIT") === (l.tipo === "receita");
      if (!tipoOk) throw new ErroRazao("Crédito concilia com receita e débito com despesa.");
      if (Math.abs(Math.abs(linha.valor) - l.valor) > 0.01)
        throw new ErroRazao("Valor do extrato diferente do lançamento: ajuste o lançamento antes.");
      const agora = this.iso();
      const baixou = l.status !== "pago";
      if (baixou) {
        l.status = "pago";
        l.dataPagamento = linha.dataTransacao;
        l.pagoEm = `${linha.dataTransacao}T12:00:00.000Z`;
      }
      l.contaBancariaId = linha.contaId;
      l.autenticacaoBancaria = linha.nossoNumero ? `CNAB ${linha.nossoNumero}` : `OFX ${linha.fitid}`;
      l.atualizadoEm = agora;
      l.historico.push({ em: agora, autor, texto: `Conciliado com o extrato (${linha.fitid}).` });
      linha.statusConciliacao = "conciliado";
      linha.lancamentoId = l.id;
      await tx.salvar(TIPO.lancamento, `${empresa}:${l.id}`, empresa, l);
      await tx.salvar(TIPO.extrato, `${empresa}:${linhaId}`, empresa, linha);
      await this.trilha(tx, empresa, autor, "conciliacao.efetuada", l.id, {
        ...resumoLancamento(l),
        linhaExtrato: linha.id,
        arquivo: linha.origemArquivo ?? "ofx",
      });
      return { l, baixou, linha };
    });
    if (r.baixou) await this.publicar(tenant, "financeiro.lancamento.baixado", r.l);
    await this.publicar(tenant, "financeiro.conciliacao.efetuada", r.l, { linhaExtratoId: r.linha.id });
    return { ok: true };
  }

  async ignorarLinha(tenant: string, empresa: string, linhaId: string, autor = "sistema") {
    return this.d.repositorio.transacao(tenant, async (tx) => {
      const linha = await tx.obter<LinhaExtratoErp>(TIPO.extrato, `${empresa}:${linhaId}`);
      if (!linha) throw new ErroRazao("Linha do extrato não encontrada.", 404);
      linha.statusConciliacao = "ignorado";
      await tx.salvar(TIPO.extrato, `${empresa}:${linhaId}`, empresa, linha);
      await this.trilha(tx, empresa, autor, "extrato.linha.ignorada", linhaId, { valor: linha.valor });
      return { ok: true };
    });
  }
}

function sugerir(linha: LinhaExtratoErp, pendentes: LancamentoErp[], usados: Set<string>) {
  const tipo = linha.tipoTransacao === "CREDIT" ? "receita" : "despesa";
  let melhor: { lancamento: LancamentoErp; score: number } | null = null;
  for (const l of pendentes) {
    if (usados.has(l.id) || l.tipo !== tipo || Math.abs(l.valor - Math.abs(linha.valor)) > 0.01) continue;
    // Retorno CNAB: o nosso número igual ao documento do título é a prova mais forte (qualquer data).
    if (linha.nossoNumero && l.documentoRef && l.documentoRef.trim() === linha.nossoNumero) {
      melhor = { lancamento: l, score: 100 };
      break;
    }
    const dias = Math.abs((Date.parse(linha.dataTransacao) - Date.parse(l.vencimento)) / 86_400_000);
    if (dias > 5) continue;
    let score = dias === 0 ? 90 : 80;
    const desc = linha.descricaoOfx.toLowerCase();
    if (l.contraparteNome && desc.includes(l.contraparteNome.toLowerCase().split(" ")[0] ?? "")) score += 10;
    if (!melhor || score > melhor.score) melhor = { lancamento: l, score: Math.min(score, 100) };
  }
  return melhor;
}

export interface DreErp {
  periodo: { inicio: string; fim: string };
  regime: "competencia" | "caixa";
  faturamentoBruto: number;
  deducoes: number;
  receitaLiquida: number;
  custosDiretos: number;
  lucroBruto: number;
  margemBrutaPct: number;
  despesasOperacionais: number;
  ebitda: number;
  margemEbitdaPct: number;
  resultadoFinanceiro: number;
  outrasReceitasDespesas: number;
  impostos: number;
  lucroLiquido: number;
  margemLiquidaPct: number;
  detalhes: { categoria: string; grupoDre: string; total: number }[];
}

export function calcularDreErp(
  lancs: LancamentoErp[],
  cats: CategoriaErp[],
  mesAno: string,
  regime: "competencia" | "caixa",
): DreErp {
  const grupoDe = new Map(cats.map((c) => [c.nome, c.grupoDre]));
  const inicio = `${mesAno}-01`;
  const fim = `${somarMeses(inicio, 1).slice(0, 7)}-01`;
  const g: Record<GrupoDreErp, number> = {
    receita_bruta: 0,
    deducoes: 0,
    custos_diretos: 0,
    despesas_operacionais: 0,
    outras_receitas: 0,
    outras_despesas: 0,
    impostos: 0,
  };
  const det = new Map<string, { categoria: string; grupoDre: string; total: number }>();
  for (const l of lancs) {
    if (l.status === "cancelado") continue;
    if (regime === "caixa" && l.status !== "pago") continue;
    const ref = regime === "caixa" ? (l.dataPagamento ?? "") : l.competencia;
    if (ref < inicio || ref >= fim) continue;
    const grupo = grupoDe.get(l.categoria) ?? (l.tipo === "receita" ? "receita_bruta" : "despesas_operacionais");
    g[grupo] += l.valor;
    const k = `${grupo}|${l.categoria}`;
    const item = det.get(k) ?? { categoria: l.categoria, grupoDre: grupo, total: 0 };
    item.total = reais(item.total + l.valor);
    det.set(k, item);
  }
  const receitaLiquida = g.receita_bruta - g.deducoes;
  const lucroBruto = receitaLiquida - g.custos_diretos;
  const ebitda = lucroBruto - g.despesas_operacionais;
  const resultadoFinanceiro = g.outras_receitas - g.outras_despesas;
  const lucroLiquido = ebitda + resultadoFinanceiro - g.impostos;
  const pct = (v: number) => (receitaLiquida > 0 ? Math.round((v / receitaLiquida) * 1000) / 10 : 0);
  return {
    periodo: { inicio, fim: somarMeses(fim, 0) },
    regime,
    faturamentoBruto: reais(g.receita_bruta),
    deducoes: reais(g.deducoes),
    receitaLiquida: reais(receitaLiquida),
    custosDiretos: reais(g.custos_diretos),
    lucroBruto: reais(lucroBruto),
    margemBrutaPct: pct(lucroBruto),
    despesasOperacionais: reais(g.despesas_operacionais),
    ebitda: reais(ebitda),
    margemEbitdaPct: pct(ebitda),
    resultadoFinanceiro: reais(resultadoFinanceiro),
    outrasReceitasDespesas: reais(-g.impostos),
    impostos: reais(g.impostos),
    lucroLiquido: reais(lucroLiquido),
    margemLiquidaPct: pct(lucroLiquido),
    detalhes: [...det.values()].sort((a, b) => b.total - a.total),
  };
}

const LER = ["*", "portal.financeiro", "financeiro.ler", "financeiro.operar", "financeiro.admin", "acesso.gerenciar"];
const GRAVAR = ["*", "portal.financeiro", "financeiro.operar", "financeiro.admin", "acesso.gerenciar"];
/** O consolidado mostra os números de todas as empresas do grupo: só quem fecha ou administra o financeiro. */
const CONSOLIDAR = ["*", "financeiro.fechar", "financeiro.admin", "acesso.gerenciar"];

export async function registrarRazaoErp(app: FastifyInstance, deps: DepsRazao) {
  const servico = new ServicoRazao(deps);
  type Ctx = { tenant: string; empresa: string; autor: string };
  const contexto = async (
    req: FastifyRequest,
    reply: FastifyReply,
    gravar: boolean | "consolidar",
  ): Promise<Ctx | null> => {
    const s = await deps.sessao(req.headers.authorization);
    if (!s) {
      reply.code(401).send({ erro: "Entre no painel da equipe.", error: "Entre no painel da equipe." });
      return null;
    }
    const lista = gravar === "consolidar" ? CONSOLIDAR : gravar ? GRAVAR : LER;
    if (!s.permissoes.some((p) => lista.includes(p))) {
      const m =
        gravar === "consolidar"
          ? "Sem permissão para ver o consolidado do grupo (fechamento ou administração do financeiro)."
          : gravar
            ? "Sem permissão para lançar no financeiro."
            : "Sem permissão para ver o financeiro.";
      reply.code(403).send({ erro: m, error: m });
      return null;
    }
    const e = await deps.resolverSite(s.site);
    if (!e) {
      reply.code(404).send({ erro: "Empresa não encontrada.", error: "Empresa não encontrada." });
      return null;
    }
    return { tenant: e.tenantId, empresa: e.empresaId, autor: s.usuarioId };
  };
  const rota =
    (gravar: boolean | "consolidar", fn: (c: Ctx, req: FastifyRequest, reply: FastifyReply) => Promise<unknown>) =>
    async (req: FastifyRequest, reply: FastifyReply) => {
      const c = await contexto(req, reply, gravar);
      if (!c) return;
      try {
        return await fn(c, req, reply);
      } catch (e) {
        if (e instanceof ErroRazao) return reply.code(e.status).send({ erro: e.message, error: e.message });
        if (e instanceof z.ZodError) {
          const m = e.issues[0]?.message ?? "Dados inválidos.";
          return reply.code(400).send({ erro: m, error: m });
        }
        throw e;
      }
    };
  const id = (req: FastifyRequest) => String((req.params as { id: string }).id);
  const P = "/api/admin/razao";

  app.get(
    `${P}/lancamentos`,
    rota(false, (c, req) => servico.listar(c.tenant, c.empresa, req.query as Record<string, string>)),
  );
  app.post(
    `${P}/lancamentos`,
    rota(true, async (c, req, reply) =>
      reply.code(201).send({ ok: true, lancamentos: await servico.criar(c.tenant, c.empresa, c.autor, req.body) }),
    ),
  );
  app.patch(
    `${P}/lancamentos/:id/status`,
    rota(true, async (c, req) => ({
      ok: true,
      lancamento: await servico.mudarStatus(c.tenant, c.empresa, c.autor, id(req), req.body),
    })),
  );
  app.put(
    `${P}/lancamentos/:id`,
    rota(true, async (c, req) => ({
      ok: true,
      lancamento: await servico.editar(c.tenant, c.empresa, c.autor, id(req), req.body),
      mensagem: "Lançamento atualizado.",
    })),
  );
  app.delete(
    `${P}/lancamentos/:id`,
    rota(true, async (c, req) => {
      await servico.excluir(c.tenant, c.empresa, id(req), c.autor);
      return { ok: true };
    }),
  );
  app.post(
    `${P}/lancamentos/:id/anexos`,
    { bodyLimit: 8 * 1024 * 1024 },
    rota(true, async (c, req) => ({
      ok: true,
      comprovantes: await servico.anexar(c.tenant, c.empresa, c.autor, id(req), req.body),
    })),
  );
  app.delete(
    `${P}/lancamentos/:id/anexos/:anexoId`,
    rota(true, async (c, req) => ({
      ok: true,
      mensagem: "Anexo excluído.",
      comprovantes: await servico.removerAnexo(
        c.tenant,
        c.empresa,
        c.autor,
        id(req),
        String((req.params as { anexoId: string }).anexoId),
      ),
    })),
  );
  app.post(
    `${P}/lancamentos/:id/movimentar`,
    rota(true, (c, req) => servico.movimentar(c.tenant, c.empresa, c.autor, id(req), req.body)),
  );

  app.get(
    `${P}/dre`,
    rota(false, (c, req) => {
      const q = req.query as { mesAno?: string; regime?: string };
      return servico.dre(
        c.tenant,
        c.empresa,
        q.mesAno || servico.hoje().slice(0, 7),
        q.regime === "caixa" ? "caixa" : "competencia",
      );
    }),
  );
  app.get(
    `${P}/fluxo`,
    rota(false, (c) => servico.fluxo(c.tenant, c.empresa)),
  );
  app.get(
    `${P}/resumo`,
    rota(false, (c) => servico.resumo(c.tenant, c.empresa)),
  );
  app.get(
    `${P}/consolidado`,
    rota("consolidar", (c, req) =>
      servico.consolidado(
        c.tenant,
        (req.query as { mesAno?: string }).mesAno || servico.hoje().slice(0, 7),
        async (e) =>
          (deps.nomeEmpresa ? await deps.nomeEmpresa(c.tenant, e).catch(() => null) : null) ??
          (e === c.empresa ? "Esta empresa" : `Empresa ${e.slice(0, 8)}`),
      ),
    ),
  );
  app.get(
    `${P}/trilha`,
    rota(false, (c, req) =>
      servico.trilhaEventos(c.tenant, c.empresa, Number((req.query as { limite?: string }).limite) || 200),
    ),
  );
  app.get(
    `${P}/trilha/verificar`,
    rota(false, (c) => servico.verificarTrilha(c.tenant, c.empresa)),
  );

  app.get(
    `${P}/contas-bancarias`,
    rota(false, (c) => servico.contas(c.tenant, c.empresa)),
  );
  app.post(
    `${P}/contas-bancarias`,
    rota(true, async (c, req, reply) =>
      reply.code(201).send(await servico.salvarConta(c.tenant, c.empresa, req.body, c.autor)),
    ),
  );
  app.get(
    `${P}/centros-custo`,
    rota(false, (c) => servico.centros(c.tenant, c.empresa)),
  );
  app.post(
    `${P}/centros-custo`,
    rota(true, async (c, req, reply) =>
      reply.code(201).send(await servico.salvarCentro(c.tenant, c.empresa, req.body, c.autor)),
    ),
  );
  app.get(
    `${P}/categorias`,
    rota(false, (c) => servico.categorias(c.tenant, c.empresa)),
  );
  app.post(
    `${P}/categorias`,
    rota(true, async (c, req, reply) =>
      reply.code(201).send(await servico.salvarCategoria(c.tenant, c.empresa, req.body, c.autor)),
    ),
  );

  app.post(
    `${P}/conciliacao/upload-ofx`,
    { bodyLimit: 6 * 1024 * 1024 },
    rota(true, (c, req) => servico.importarOfx(c.tenant, c.empresa, req.body, c.autor)),
  );
  app.post(
    `${P}/conciliacao/upload-cnab`,
    // Retorno CNAB com muitos títulos: ~500 bytes por título no 240 (segmentos T e U).
    { bodyLimit: 24 * 1024 * 1024 },
    rota(true, (c, req) => servico.importarRetornoCnab(c.tenant, c.empresa, req.body, c.autor)),
  );
  app.get(
    `${P}/conciliacao/linhas`,
    rota(false, (c, req) =>
      servico.linhasExtrato(c.tenant, c.empresa, req.query as { contaId?: string; status?: string }),
    ),
  );
  app.post(
    `${P}/conciliacao/linhas/:id/conciliar`,
    rota(true, (c, req) => servico.conciliar(c.tenant, c.empresa, c.autor, id(req), req.body)),
  );
  app.post(
    `${P}/conciliacao/linhas/:id/ignorar`,
    rota(true, (c, req) => servico.ignorarLinha(c.tenant, c.empresa, id(req), c.autor)),
  );
  return servico;
}

/**
 * Razão único do ERP gravado no banco, por empresa.
 *
 * Substitui as listas na memória do processo (lançamentos, contas bancárias, centros de custo, categorias e
 * linhas de extrato) que vinham preenchidas com dados de exemplo e eram iguais para todas as empresas.
 * - Toda rota exige login da equipe; gravar exige permissão financeira.
 * - Saldo da conta = saldo inicial informado + recebimentos − pagamentos baixados nela.
 * - DRE, fluxo e resumo são calculados só com os lançamentos da empresa.
 * - O extrato OFX é lido de verdade (parseOFX) e a conciliação baixa o título com a data do banco.
 * - O retorno de cobrança CNAB 240/400 (FEBRABAN) vira linhas a conciliar, com sugestão por nosso número, documento,
 *   valor e data; quem baixa é a equipe, conferindo a sugestão.
 * - Outros módulos (Resolve, por exemplo) lançam no razão por `lancar`, com chave única (sem duplicar).
 */
import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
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
  /**
   * Empresa do mesmo grupo (tenant) do outro lado da operação. Lançamento marcado é intercompany e sai da
   * consolidação (eliminação).
   */
  contraparteGrupoEmpresaId?: string | null;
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
  statusConciliacao: "pendente" | "conciliado" | "ignorado";
  lancamentoId: string | null;
  importadoEm: string;
  /** Arquivo de origem (sem o campo, a linha veio de OFX). */
  origemArquivo?: "ofx" | "cnab240" | "cnab400";
  /** Retorno CNAB: identificação do título para casar com o razão. */
  nossoNumero?: string | null;
  numeroDocumento?: string | null;
  codigoOcorrencia?: string | null;
}

const TIPO = {
  lancamento: "erp_lancamento",
  conta: "erp_conta_bancaria",
  centro: "erp_centro_custo",
  categoria: "erp_categoria",
  extrato: "erp_extrato_linha",
};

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
  contraparteGrupoEmpresaId: z.string().trim().min(1).max(120).nullable().optional(),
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
  /** Empresas do grupo no cadastro do Core: a contraparte intercompany tem de estar aqui. */
  empresasDoGrupo?: (tenant: string) => Promise<string[]>;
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
  origem: string;
  origemId: string;
  /** Centro de custo (100%) do lançamento, por exemplo o da obra. */
  centroCustoId?: string;
  /** Competência (AAAA-MM-DD) quando difere do vencimento, como na provisão de tributo do mês anterior. */
  competencia?: string;
}

/** Id determinístico de lançamento automático a partir da chave idempotente (mesma chave, mesmo id). */
export function idLancamentoAutomatico(chave: string): string {
  return `auto-${Buffer.from(chave).toString("base64url").slice(0, 100)}`;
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
  hoje() {
    // Dia local de Cuiabá (UTC-4) para vencimentos.
    return new Date(this.agora().getTime() - 4 * 3600_000).toISOString().slice(0, 10);
  }

  async lancamentos(tenant: string, empresa: string) {
    return this.d.repositorio.transacao(tenant, (tx) => tx.listar<LancamentoErp>(TIPO.lancamento, empresa));
  }

  async obter(tenant: string, empresa: string, id: string) {
    const l = await this.d.repositorio.transacao(tenant, (tx) =>
      tx.obter<LancamentoErp>(TIPO.lancamento, `${empresa}:${id}`),
    );
    if (!l) throw new ErroRazao("Lançamento não encontrado.", 404);
    return l;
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
    if (d.rateio.length) {
      const soma = d.rateio.reduce((s, r) => s + r.percentual, 0);
      if (Math.abs(soma - 100) > 0.01) throw new ErroRazao("O rateio precisa somar 100%.");
    }
    if (d.contaBancariaId) await this.contaExistente(tenant, empresa, d.contaBancariaId);
    await this.validarContraparte(tenant, empresa, d.contraparteGrupoEmpresaId);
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
      contraparteGrupoEmpresaId: d.contraparteGrupoEmpresaId ?? null,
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
      for (const n of novos) await tx.salvar(TIPO.lancamento, `${empresa}:${n.id}`, empresa, n);
    });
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
      })
      .parse(a);
    const id = idLancamentoAutomatico(d.chave);
    return this.d.repositorio.transacao(tenant, async (tx) => {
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
      if (existente?.status === "pago" || existente?.status === "cancelado") return existente;
      // Pendente: o módulo de origem é a fonte da verdade dos dados do título (edição de valor, vencimento, descrição).
      base.valor = reais(d.valor);
      base.vencimento = d.vencimento;
      base.competencia = d.competencia ?? d.vencimento;
      base.categoria = d.categoria;
      base.descricao = d.descricao;
      base.contraparteNome = d.contraparteNome ?? base.contraparteNome;
      base.documentoRef = d.documentoRef ?? base.documentoRef;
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
      return base;
    });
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
    fn: (l: LancamentoErp) => string | undefined,
  ) {
    return this.d.repositorio.transacao(tenant, async (tx) => {
      const l = await tx.obter<LancamentoErp>(TIPO.lancamento, `${empresa}:${id}`);
      if (!l) throw new ErroRazao("Lançamento não encontrado.", 404);
      const nota = fn(l);
      l.atualizadoEm = this.iso();
      if (nota) l.historico.push({ em: l.atualizadoEm, autor, texto: nota });
      await tx.salvar(TIPO.lancamento, `${empresa}:${id}`, empresa, l);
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
    return this.alterar(tenant, empresa, id, autor, (l) => {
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
    });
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
        contraparteGrupoEmpresaId: z.string().trim().min(1).max(120).nullable().optional(),
        documentoRef: texto(80).optional(),
        observacoes: texto(1000).optional(),
        contaBancariaId: z.string().max(80).optional(),
        meioPagamento: z.enum(MEIOS).optional(),
        tipo: z.enum(["receita", "despesa"]).optional(),
      })
      .parse(corpo ?? {});
    await this.validarContraparte(tenant, empresa, d.contraparteGrupoEmpresaId);
    if (d.contaBancariaId) await this.contaExistente(tenant, empresa, d.contaBancariaId);
    return this.alterar(tenant, empresa, id, autor, (l) => {
      if (l.status === "pago" && (d.valor !== undefined || d.tipo !== undefined))
        throw new ErroRazao("Título pago: estorne a baixa antes de mudar valor ou tipo.", 409);
      Object.assign(l, Object.fromEntries(Object.entries(d).filter(([, v]) => v !== undefined)));
      if (d.valor !== undefined) l.valor = reais(d.valor);
      return "Lançamento editado.";
    });
  }

  async excluir(tenant: string, empresa: string, id: string) {
    await this.d.repositorio.transacao(tenant, async (tx) => {
      const l = await tx.obter<LancamentoErp>(TIPO.lancamento, `${empresa}:${id}`);
      if (!l) throw new ErroRazao("Lançamento não encontrado.", 404);
      if (l.status === "pago") throw new ErroRazao("Título pago não é excluído: estorne a baixa antes.", 409);
      if (l.origem !== "manual") throw new ErroRazao("Lançamento automático: cancele em vez de excluir.", 409);
      await tx.remover(TIPO.lancamento, `${empresa}:${id}`);
    });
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
    const l = await this.alterar(tenant, empresa, id, autor, (x) => {
      if (x.comprovantes.length >= 10) throw new ErroRazao("Limite de 10 anexos por lançamento.");
      x.comprovantes.push({ ...a, id: a.id ?? `anx-${randomUUID()}`, criadoEm: this.iso() });
      return `Anexo ${a.nome} incluído.`;
    });
    return l.comprovantes;
  }

  async removerAnexo(tenant: string, empresa: string, autor: string, id: string, anexoId: string) {
    const l = await this.alterar(tenant, empresa, id, autor, (x) => {
      const i = x.comprovantes.findIndex((c) => c.id === anexoId);
      if (i < 0) throw new ErroRazao("Anexo não encontrado.", 404);
      const [c] = x.comprovantes.splice(i, 1);
      return `Anexo ${c?.nome ?? ""} removido.`;
    });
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
      const l = await this.alterar(tenant, empresa, id, autor, (x) => {
        x.contaBancariaId = b.novaContaBancariaId ?? null;
        return "Conta bancária alterada.";
      });
      return { ok: true, mensagem: "Título movido para a nova conta.", lancamento: l };
    }
    if (b.acao === "prorrogar_vencimento") {
      if (!b.novoVencimento) throw new ErroRazao("Informe o novo vencimento.");
      const l = await this.alterar(tenant, empresa, id, autor, (x) => {
        if (x.status !== "pendente") throw new ErroRazao("Só título pendente é prorrogado.", 409);
        const antes = x.vencimento;
        x.vencimento = b.novoVencimento ?? x.vencimento;
        return `Vencimento de ${antes} para ${x.vencimento}: ${b.justificativa || "sem justificativa"}.`;
      });
      return { ok: true, mensagem: `Vencimento prorrogado para ${l.vencimento}.`, lancamento: l };
    }
    if (b.acao === "reclassificar") {
      const l = await this.alterar(tenant, empresa, id, autor, (x) => {
        if (b.novaCategoria) x.categoria = b.novaCategoria;
        if (b.novoCentroCustoId) x.rateios = [{ centroCustoId: b.novoCentroCustoId, percentual: 100, valor: x.valor }];
        return `Reclassificado para ${x.categoria}.`;
      });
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
  // Intercompany só contra empresa do mesmo grupo (cadastro do Core). Sem cadastro, não arrisca: 503.
  private async validarContraparte(tenant: string, empresa: string, contraparte?: string | null) {
    if (!contraparte) return;
    if (contraparte === empresa) throw new ErroRazao("A contraparte do grupo precisa ser outra empresa.");
    if (!this.d.empresasDoGrupo) return;
    let empresas: string[];
    try {
      empresas = await this.d.empresasDoGrupo(tenant);
    } catch {
      throw new ErroRazao("Cadastro de empresas indisponível: tente de novo em instantes.", 503);
    }
    if (!empresas.includes(contraparte))
      throw new ErroRazao("A empresa contraparte não é do grupo (confira o cadastro de empresas).");
  }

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

  async salvarConta(tenant: string, empresa: string, corpo: unknown) {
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
    await this.d.repositorio.transacao(tenant, (tx) => tx.salvar(TIPO.conta, `${empresa}:${c.id}`, empresa, c));
    return { ...c, saldoAtual: c.saldoInicial };
  }

  async centros(tenant: string, empresa: string) {
    return (await this.d.repositorio.transacao(tenant, (tx) => tx.listar<CentroCustoErp>(TIPO.centro, empresa))).sort(
      (a, b) => (a.codigo ?? a.nome).localeCompare(b.codigo ?? b.nome),
    );
  }
  async salvarCentro(tenant: string, empresa: string, corpo: unknown) {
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
    await this.d.repositorio.transacao(tenant, (tx) => tx.salvar(TIPO.centro, `${empresa}:${c.id}`, empresa, c));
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
  async salvarCategoria(tenant: string, empresa: string, corpo: unknown) {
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
   * Consolidação das empresas do mesmo grupo (tenant): DRE do mês por empresa, eliminações intercompany e total
   * consolidado. Intercompany = lançamento com `contraparteGrupoEmpresaId`; ele sai do consolidado dos dois lados, e
   * a diferença entre o que A registrou contra B e o que B registrou contra A aparece como divergência.
   */
  async consolidado(tenant: string, mesAno: string, nomes: (empresaId: string) => string) {
    if (!/^\d{4}-\d{2}$/.test(mesAno)) throw new ErroRazao("Mês no formato AAAA-MM.");
    const todos = await this.d.repositorio.transacao(tenant, (tx) => tx.listar<LancamentoErp>(TIPO.lancamento));
    const inicio = `${mesAno}-01`;
    const fim = `${somarMeses(inicio, 1).slice(0, 7)}-01`;
    const noMes = (l: LancamentoErp) => l.status !== "cancelado" && l.competencia >= inicio && l.competencia < fim;
    const ehIntercompany = (l: LancamentoErp) =>
      !!l.contraparteGrupoEmpresaId && l.contraparteGrupoEmpresaId !== l.empresaId;
    const porEmpresa = new Map<string, LancamentoErp[]>();
    for (const l of todos) porEmpresa.set(l.empresaId, [...(porEmpresa.get(l.empresaId) ?? []), l]);
    const empresas = await Promise.all(
      [...porEmpresa].map(async ([empresaId, lancs]) => {
        const cats = await this.categorias(tenant, empresaId);
        const dre = calcularDreErp(lancs, cats, mesAno, "competencia");
        const dreSemIntercompany = calcularDreErp(
          lancs.filter((l) => !ehIntercompany(l)),
          cats,
          mesAno,
          "competencia",
        );
        return { empresaId, empresa: nomes(empresaId), dre, dreSemIntercompany };
      }),
    );
    // Eliminações por par (receita de A contra B × despesa de B contra A).
    const pares = new Map<string, { receitaDe: string; despesaDe: string; receitas: number; despesas: number }>();
    for (const l of todos) {
      if (!noMes(l) || !ehIntercompany(l)) continue;
      const outra = l.contraparteGrupoEmpresaId as string;
      const [receitaDe, despesaDe] = l.tipo === "receita" ? [l.empresaId, outra] : [outra, l.empresaId];
      const k = `${receitaDe}>${despesaDe}`;
      const p = pares.get(k) ?? { receitaDe, despesaDe, receitas: 0, despesas: 0 };
      if (l.tipo === "receita") p.receitas += l.valor;
      else p.despesas += l.valor;
      pares.set(k, p);
    }
    const eliminacoes = [...pares.values()].map((p) => ({
      receitaDe: p.receitaDe,
      receitaDeNome: nomes(p.receitaDe),
      despesaDe: p.despesaDe,
      despesaDeNome: nomes(p.despesaDe),
      receitaEliminada: reais(p.receitas),
      despesaEliminada: reais(p.despesas),
      divergencia: reais(p.receitas - p.despesas),
    }));
    const soma = (k: keyof DreErp, campo: "dre" | "dreSemIntercompany") =>
      reais(empresas.reduce((s, e) => s + (typeof e[campo][k] === "number" ? (e[campo][k] as number) : 0), 0));
    const totais = (campo: "dre" | "dreSemIntercompany") => ({
      faturamentoBruto: soma("faturamentoBruto", campo),
      receitaLiquida: soma("receitaLiquida", campo),
      ebitda: soma("ebitda", campo),
      lucroLiquido: soma("lucroLiquido", campo),
    });
    return {
      mesAno,
      empresas: empresas.map(({ dreSemIntercompany: _, ...e }) => e).sort((a, b) => a.empresa.localeCompare(b.empresa)),
      totalSemEliminacao: totais("dre"),
      eliminacoes,
      total: totais("dreSemIntercompany"),
      observacao:
        "Consolidado com eliminação dos lançamentos marcados com contraparte do grupo. Divergência diferente de zero: as duas empresas registraram valores diferentes para a mesma operação; confira antes de fechar.",
    };
  }

  /**
   * Balancete consolidado do mês por categoria (regime de competência): coluna por empresa, eliminações
   * intercompany e consolidado; mais o saldo das contas bancárias de cada empresa. Tudo calculado do razão.
   */
  async balanceteConsolidado(tenant: string, mesAno: string, nomes: (empresaId: string) => string) {
    if (!/^\d{4}-\d{2}$/.test(mesAno)) throw new ErroRazao("Mês no formato AAAA-MM.");
    const todos = await this.d.repositorio.transacao(tenant, (tx) => tx.listar<LancamentoErp>(TIPO.lancamento));
    const inicio = `${mesAno}-01`;
    const fim = `${somarMeses(inicio, 1).slice(0, 7)}-01`;
    const empresas = [...new Set(todos.map((l) => l.empresaId))].sort();
    const grupoPorEmpresa = new Map<string, Map<string, GrupoDreErp>>();
    for (const e of empresas)
      grupoPorEmpresa.set(e, new Map((await this.categorias(tenant, e)).map((c) => [c.nome, c.grupoDre])));
    type Linha = {
      grupoDre: GrupoDreErp;
      categoria: string;
      natureza: "credora" | "devedora";
      porEmpresa: Record<string, number>;
      soma: number;
      eliminacao: number;
      consolidado: number;
    };
    const linhas = new Map<string, Linha>();
    for (const l of todos) {
      if (l.status === "cancelado" || l.competencia < inicio || l.competencia >= fim) continue;
      const grupo =
        grupoPorEmpresa.get(l.empresaId)?.get(l.categoria) ??
        (l.tipo === "receita" ? "receita_bruta" : "despesas_operacionais");
      const k = `${grupo}|${l.categoria}|${l.tipo}`;
      const linha = linhas.get(k) ?? {
        grupoDre: grupo,
        categoria: l.categoria,
        natureza: l.tipo === "receita" ? "credora" : "devedora",
        porEmpresa: Object.fromEntries(empresas.map((e) => [e, 0])),
        soma: 0,
        eliminacao: 0,
        consolidado: 0,
      };
      linha.porEmpresa[l.empresaId] = reais((linha.porEmpresa[l.empresaId] ?? 0) + l.valor);
      linha.soma = reais(linha.soma + l.valor);
      if (l.contraparteGrupoEmpresaId && l.contraparteGrupoEmpresaId !== l.empresaId)
        linha.eliminacao = reais(linha.eliminacao + l.valor);
      linha.consolidado = reais(linha.soma - linha.eliminacao);
      linhas.set(k, linha);
    }
    const disponibilidades = await Promise.all(
      empresas.map(async (e) => ({
        empresaId: e,
        empresa: nomes(e),
        saldoContas: reais((await this.contas(tenant, e)).filter((c) => c.ativo).reduce((s, c) => s + c.saldoAtual, 0)),
      })),
    );
    const ordem: GrupoDreErp[] = [
      "receita_bruta",
      "deducoes",
      "custos_diretos",
      "despesas_operacionais",
      "outras_receitas",
      "outras_despesas",
      "impostos",
    ];
    const lista = [...linhas.values()].sort(
      (a, b) => ordem.indexOf(a.grupoDre) - ordem.indexOf(b.grupoDre) || a.categoria.localeCompare(b.categoria),
    );
    const totalNatureza = (n: "credora" | "devedora", k: "soma" | "eliminacao" | "consolidado") =>
      reais(lista.filter((l) => l.natureza === n).reduce((s, l) => s + l[k], 0));
    return {
      mesAno,
      empresas: empresas.map((e) => ({ empresaId: e, empresa: nomes(e) })),
      linhas: lista,
      totais: {
        credoras: {
          soma: totalNatureza("credora", "soma"),
          eliminacao: totalNatureza("credora", "eliminacao"),
          consolidado: totalNatureza("credora", "consolidado"),
        },
        devedoras: {
          soma: totalNatureza("devedora", "soma"),
          eliminacao: totalNatureza("devedora", "eliminacao"),
          consolidado: totalNatureza("devedora", "consolidado"),
        },
      },
      disponibilidades,
    };
  }

  // ----- conciliação -----
  async importarOfx(tenant: string, empresa: string, corpo: unknown) {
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
          statusConciliacao: "pendente",
          lancamentoId: null,
          importadoEm: agora,
        };
        await tx.salvar(TIPO.extrato, `${empresa}:${id}`, empresa, linha);
        importadas++;
      }
      return { ok: true, importadas, ignoradas, extratoId };
    });
  }

  /**
   * Retorno de cobrança CNAB 240/400: cada liquidação vira uma linha a conciliar (crédito do valor pago). Nada é
   * baixado aqui: a equipe confere a sugestão (nosso número, documento, valor e data) e concilia.
   */
  async importarCnab(tenant: string, empresa: string, corpo: unknown) {
    const d = z
      .object({ contaId: z.string().min(1).max(80), conteudo: z.string().min(20).max(5_000_000) })
      .parse(corpo);
    await this.contaExistente(tenant, empresa, d.contaId);
    let retorno: ReturnType<typeof lerRetornoCnab>;
    try {
      retorno = lerRetornoCnab(d.conteudo);
    } catch (e) {
      throw new ErroRazao(e instanceof Error ? e.message : "Retorno CNAB inválido.");
    }
    const liquidacoes = retorno.titulos.filter((t) => t.liquidacao && t.valorPago > 0);
    if (!retorno.titulos.length) throw new ErroRazao("Nenhum título encontrado no retorno CNAB.");
    const extratoId = `cnab-${retorno.banco}-${retorno.dataGeracao ?? "sem-data"}`;
    const agora = this.iso();
    return this.d.repositorio.transacao(tenant, async (tx) => {
      let importadas = 0;
      let ignoradas = 0;
      for (const t of liquidacoes) {
        const ident = (t.nossoNumero || t.numeroDocumento).replace(/[^\w-]/g, "").slice(0, 40);
        const dia = t.dataCredito ?? t.dataOcorrencia ?? retorno.dataGeracao ?? this.hoje();
        const fitid = `CNAB-${ident}-${t.codigoOcorrencia}-${dia.replace(/-/g, "")}`;
        const id = `${d.contaId}:${fitid}`;
        if (await tx.obter<LinhaExtratoErp>(TIPO.extrato, `${empresa}:${id}`)) {
          ignoradas++;
          continue;
        }
        const linha: LinhaExtratoErp = {
          id,
          extratoId,
          contaId: d.contaId,
          fitid,
          dataTransacao: dia,
          valor: reais(t.valorPago),
          tipoTransacao: "CREDIT",
          descricaoOfx:
            `Retorno ${retorno.layout.toUpperCase()} ${t.codigoOcorrencia} ${t.descricaoOcorrencia} · nosso número ${t.nossoNumero || "-"} · doc ${t.numeroDocumento || "-"}`.slice(
              0,
              200,
            ),
          statusConciliacao: "pendente",
          lancamentoId: null,
          importadoEm: agora,
          origemArquivo: retorno.layout,
          nossoNumero: t.nossoNumero || null,
          numeroDocumento: t.numeroDocumento || null,
          codigoOcorrencia: t.codigoOcorrencia,
        };
        await tx.salvar(TIPO.extrato, `${empresa}:${id}`, empresa, linha);
        importadas++;
      }
      return {
        ok: true,
        layout: retorno.layout,
        banco: retorno.banco,
        importadas,
        ignoradas,
        outrasOcorrencias: retorno.titulos.length - liquidacoes.length,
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
          return {
            ...l,
            scoreConfianca: null,
            sugestaoLancamentoId: null,
            sugestaoDescricao: null,
            motivoSugestao: null,
          };
        const s = sugerir(l, pendentes, usados);
        if (s) usados.add(s.lancamento.id);
        return {
          ...l,
          scoreConfianca: s?.score ?? null,
          motivoSugestao: s?.motivo ?? null,
          sugestaoLancamentoId: s?.lancamento.id ?? null,
          sugestaoDescricao: s
            ? `${s.lancamento.descricao} (R$ ${s.lancamento.valor.toFixed(2).replace(".", ",")})`
            : null,
        };
      });
  }

  async conciliar(tenant: string, empresa: string, autor: string, linhaId: string, corpo: unknown) {
    const d = z.object({ lancamentoId: z.string().min(1).max(200) }).parse(corpo);
    return this.d.repositorio.transacao(tenant, async (tx) => {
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
      if (l.status !== "pago") {
        l.status = "pago";
        l.dataPagamento = linha.dataTransacao;
        l.pagoEm = `${linha.dataTransacao}T12:00:00.000Z`;
      }
      l.contaBancariaId = linha.contaId;
      l.autenticacaoBancaria = `${linha.origemArquivo?.startsWith("cnab") ? "CNAB" : "OFX"} ${linha.fitid}`;
      l.atualizadoEm = agora;
      l.historico.push({ em: agora, autor, texto: `Conciliado com o extrato (${linha.fitid}).` });
      linha.statusConciliacao = "conciliado";
      linha.lancamentoId = l.id;
      await tx.salvar(TIPO.lancamento, `${empresa}:${l.id}`, empresa, l);
      await tx.salvar(TIPO.extrato, `${empresa}:${linhaId}`, empresa, linha);
      return { ok: true };
    });
  }

  async ignorarLinha(tenant: string, empresa: string, linhaId: string) {
    return this.d.repositorio.transacao(tenant, async (tx) => {
      const linha = await tx.obter<LinhaExtratoErp>(TIPO.extrato, `${empresa}:${linhaId}`);
      if (!linha) throw new ErroRazao("Linha do extrato não encontrada.", 404);
      linha.statusConciliacao = "ignorado";
      await tx.salvar(TIPO.extrato, `${empresa}:${linhaId}`, empresa, linha);
      return { ok: true };
    });
  }
}

const identificador = (v: string | null | undefined) => (v ?? "").replace(/\D/g, "").replace(/^0+/, "");

function sugerir(linha: LinhaExtratoErp, pendentes: LancamentoErp[], usados: Set<string>) {
  const tipo = linha.tipoTransacao === "CREDIT" ? "receita" : "despesa";
  // Retorno CNAB: o nosso número (ou o documento) identifica o título; o valor confirma.
  if (linha.nossoNumero || linha.numeroDocumento) {
    const nn = identificador(linha.nossoNumero);
    const doc = (linha.numeroDocumento ?? "").trim();
    const porTitulo = pendentes.find(
      (l) =>
        !usados.has(l.id) &&
        l.tipo === tipo &&
        ((nn && identificador(l.documentoRef) === nn) ||
          (doc && (l.documentoRef === doc || l.id === doc || l.chave === doc))),
    );
    if (porTitulo) {
      const valorConfere = Math.abs(porTitulo.valor - Math.abs(linha.valor)) <= 0.01;
      return {
        lancamento: porTitulo,
        score: valorConfere ? 100 : 60,
        motivo: valorConfere
          ? "Nosso número/documento e valor conferem."
          : "Nosso número/documento confere, mas o valor pago é diferente (juros, desconto ou pagamento parcial): ajuste o lançamento antes de conciliar.",
      };
    }
  }
  let melhor: { lancamento: LancamentoErp; score: number; motivo: string } | null = null;
  for (const l of pendentes) {
    if (usados.has(l.id) || l.tipo !== tipo || Math.abs(l.valor - Math.abs(linha.valor)) > 0.01) continue;
    const dias = Math.abs((Date.parse(linha.dataTransacao) - Date.parse(l.vencimento)) / 86_400_000);
    if (dias > 5) continue;
    let score = dias === 0 ? 90 : 80;
    const desc = linha.descricaoOfx.toLowerCase();
    if (l.contraparteNome && desc.includes(l.contraparteNome.toLowerCase().split(" ")[0] ?? "")) score += 10;
    if (!melhor || score > melhor.score)
      melhor = { lancamento: l, score: Math.min(score, 100), motivo: "Valor igual e data próxima do vencimento." };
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
/** Visão do grupo (todas as empresas do tenant): administração financeira. */
const ADMIN_GRUPO = ["*", "financeiro.admin", "acesso.gerenciar"];

export type CtxRazao = { tenant: string; empresa: string; autor: string; permissoes: string[] };

/**
 * Embrulho das rotas do financeiro: 401 sem sessão, 403 sem permissão (leitura ou gravação), 404 sem empresa, e
 * erros de validação como 400. Usado pelo razão e pelas rotas que gravam nele (cobrança, conta digital, painel).
 */
export function criarRotaFinanceiro(deps: Pick<DepsRazao, "sessao" | "resolverSite">) {
  const contexto = async (req: FastifyRequest, reply: FastifyReply, gravar: boolean): Promise<CtxRazao | null> => {
    const s = await deps.sessao(req.headers.authorization);
    if (!s) {
      reply.code(401).send({ erro: "Entre no painel da equipe.", error: "Entre no painel da equipe." });
      return null;
    }
    const lista = gravar ? GRAVAR : LER;
    if (!s.permissoes.some((p) => lista.includes(p))) {
      const m = gravar ? "Sem permissão para lançar no financeiro." : "Sem permissão para ver o financeiro.";
      reply.code(403).send({ erro: m, error: m });
      return null;
    }
    const e = await deps.resolverSite(s.site);
    if (!e) {
      reply.code(404).send({ erro: "Empresa não encontrada.", error: "Empresa não encontrada." });
      return null;
    }
    return { tenant: e.tenantId, empresa: e.empresaId, autor: s.usuarioId, permissoes: s.permissoes };
  };
  return (gravar: boolean, fn: (c: CtxRazao, req: FastifyRequest, reply: FastifyReply) => Promise<unknown>) =>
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
}

export async function registrarRazaoErp(app: FastifyInstance, deps: DepsRazao) {
  const servico = new ServicoRazao(deps);
  const rota = criarRotaFinanceiro(deps);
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
      await servico.excluir(c.tenant, c.empresa, id(req));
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
  // Consolidar o grupo lê o razão de todas as empresas do tenant: só a administração financeira.
  const negarConsolidado = (c: CtxRazao, reply: FastifyReply) => {
    if (c.permissoes.some((p) => ADMIN_GRUPO.includes(p))) return false;
    const m = "Só a administração financeira consolida o grupo.";
    reply.code(403).send({ erro: m, error: m });
    return true;
  };
  app.get(
    `${P}/consolidado`,
    rota(false, async (c, req, reply) => {
      if (negarConsolidado(c, reply)) return;
      return servico.consolidado(
        c.tenant,
        (req.query as { mesAno?: string }).mesAno || servico.hoje().slice(0, 7),
        (e) => (e === c.empresa ? "Esta empresa" : e),
      );
    }),
  );

  app.get(
    `${P}/balancete-consolidado`,
    rota(false, async (c, req, reply) => {
      if (negarConsolidado(c, reply)) return;
      return servico.balanceteConsolidado(
        c.tenant,
        (req.query as { mesAno?: string }).mesAno || servico.hoje().slice(0, 7),
        (e) => (e === c.empresa ? "Esta empresa" : e),
      );
    }),
  );
  app.get(
    `${P}/contas-bancarias`,
    rota(false, (c) => servico.contas(c.tenant, c.empresa)),
  );
  app.post(
    `${P}/contas-bancarias`,
    rota(true, async (c, req, reply) => reply.code(201).send(await servico.salvarConta(c.tenant, c.empresa, req.body))),
  );
  app.get(
    `${P}/centros-custo`,
    rota(false, (c) => servico.centros(c.tenant, c.empresa)),
  );
  app.post(
    `${P}/centros-custo`,
    rota(true, async (c, req, reply) =>
      reply.code(201).send(await servico.salvarCentro(c.tenant, c.empresa, req.body)),
    ),
  );
  app.get(
    `${P}/categorias`,
    rota(false, (c) => servico.categorias(c.tenant, c.empresa)),
  );
  app.post(
    `${P}/categorias`,
    rota(true, async (c, req, reply) =>
      reply.code(201).send(await servico.salvarCategoria(c.tenant, c.empresa, req.body)),
    ),
  );

  app.post(
    `${P}/conciliacao/upload-ofx`,
    { bodyLimit: 6 * 1024 * 1024 },
    rota(true, (c, req) => servico.importarOfx(c.tenant, c.empresa, req.body)),
  );
  app.post(
    `${P}/conciliacao/upload-cnab`,
    { bodyLimit: 6 * 1024 * 1024 },
    rota(true, (c, req) => servico.importarCnab(c.tenant, c.empresa, req.body)),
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
    rota(true, (c, req) => servico.ignorarLinha(c.tenant, c.empresa, id(req))),
  );
  return servico;
}

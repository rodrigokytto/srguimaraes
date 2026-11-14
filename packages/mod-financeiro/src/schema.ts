import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgSchema,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const financeiro = pgSchema("financeiro");

export const tipoLancamento = financeiro.enum("tipo_lancamento", ["receita", "despesa"]);
export const statusLancamento = financeiro.enum("status_lancamento", ["pendente", "pago", "cancelado"]);
export const naturezaLancamento = financeiro.enum("natureza_lancamento", ["avulso", "pagar", "receber"]);
export const grupoDre = financeiro.enum("grupo_dre", [
  "receita_bruta",
  "deducao",
  "cmv",
  "operacional",
  "pessoal",
  "financeiro",
  "impostos",
  "investimento",
  "outros",
]);
export const contraparteTipo = financeiro.enum("contraparte_tipo", ["cliente", "fornecedor", "funcionario", "outro"]);
export const statusExtratoLinha = financeiro.enum("status_extrato_linha", ["pendente", "conciliado", "ignorado"]);
export const statusMalote = financeiro.enum("status_malote", ["aberto", "em_custodia", "depositado", "conferido"]);

/** Contas bancárias da empresa (Itaú, Sicredi, Caixa, Inter, etc.) */
export const contasBancarias = financeiro.table(
  "fin_contas_bancarias",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").notNull(),
    empresaId: uuid("empresa_id").notNull(),
    lojaId: uuid("loja_id"),
    nome: text("nome").notNull(),
    banco: text("banco"), // Código COMPE (001, 104, 237, 341, 748, etc.)
    agencia: text("agencia"),
    conta: text("conta"),
    pixChave: text("pix_chave"),
    ativo: boolean("ativo").notNull().default(true),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("idx_fin_contas_tenant_emp").on(t.tenantId, t.empresaId),
    uniqueIndex("uq_fin_conta_banco").on(t.tenantId, t.empresaId, t.banco, t.agencia, t.conta),
  ],
);

/** Centros de custo e apropriação (Obras, Matriz, Unidades, Óticas) */
export const centrosCusto = financeiro.table(
  "fin_centros_custo",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").notNull(),
    empresaId: uuid("empresa_id").notNull(),
    codigo: text("codigo").notNull(), // Ex.: 'OBRA-RESIDENCIAL-01', 'LOJA-CENTRO'
    nome: text("nome").notNull(),
    ativo: boolean("ativo").notNull().default(true),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("idx_fin_centros_tenant_emp").on(t.tenantId, t.empresaId),
    uniqueIndex("uq_fin_centro_codigo").on(t.tenantId, t.empresaId, t.codigo),
  ],
);

/** Categorias do plano de contas e agrupamento DRE */
export const categorias = financeiro.table(
  "fin_categorias",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").notNull(),
    empresaId: uuid("empresa_id").notNull(),
    tipo: tipoLancamento("tipo").notNull(),
    nome: text("nome").notNull(),
    grupoDre: grupoDre("grupo_dre").notNull().default("operacional"),
    ativo: boolean("ativo").notNull().default(true),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("idx_fin_cat_tenant_emp").on(t.tenantId, t.empresaId),
    uniqueIndex("uq_fin_categoria").on(t.tenantId, t.empresaId, t.tipo, t.nome),
  ],
);

/** Razão Único / Livro-Caixa e Contas a Pagar/Receber */
export const lancamentos = financeiro.table(
  "fin_lancamentos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").notNull(),
    empresaId: uuid("empresa_id").notNull(),
    lojaId: uuid("loja_id"),
    tipo: tipoLancamento("tipo").notNull(),
    categoria: text("categoria").notNull().default("Outros"),
    centroCustoId: uuid("centro_custo_id").references(() => centrosCusto.id),
    descricao: text("descricao").notNull(),
    valor: numeric("valor", { precision: 14, scale: 2 }).notNull(),
    dataCompetencia: date("data_competencia").notNull(),
    vencimento: date("vencimento").notNull(),
    status: statusLancamento("status").notNull().default("pendente"),
    pagoEm: timestamp("pago_em", { withTimezone: true }),
    meioPagamento: text("meio_pagamento"), // dinheiro, pix, credito, debito, boleto, transferencia, outro
    natureza: naturezaLancamento("natureza").notNull().default("avulso"),
    contraparteTipo: contraparteTipo("contraparte_tipo"),
    contraparteId: uuid("contraparte_id"),
    contraparteNome: text("contraparte_nome"),
    origem: text("origem").notNull().default("manual"), // manual, pdv, loja_online, locacao_aluguel, contrato_obra, otica_os, compra_nfe, estorno
    origemId: text("origem_id"),
    chave: text("chave").notNull(), // unicidade por empresa para evitar reprocessamento duplicado
    automatico: boolean("automatico").notNull().default(false),
    serieId: uuid("serie_id"),
    parcela: smallint("parcela"),
    parcelas: smallint("parcelas"),
    documento: text("documento"),
    observacao: text("observacao"),
    estornoDe: uuid("estorno_de"),
    contaBancariaId: uuid("conta_bancaria_id").references(() => contasBancarias.id),
    criadoPor: text("criado_por"),
    canceladoEm: timestamp("cancelado_em", { withTimezone: true }),
    canceladoPor: text("cancelado_por"),
    motivoCancelamento: text("motivo_cancelamento"),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("idx_fin_lanc_emp_venc").on(t.tenantId, t.empresaId, t.vencimento),
    index("idx_fin_lanc_emp_comp").on(t.tenantId, t.empresaId, t.dataCompetencia),
    index("idx_fin_lanc_status").on(t.tenantId, t.empresaId, t.status),
    index("idx_fin_lanc_serie").on(t.tenantId, t.empresaId, t.serieId),
    uniqueIndex("uq_fin_lanc_chave").on(t.tenantId, t.empresaId, t.chave),
  ],
);

/** Rateio entre múltiplos centros de custo por lançamento */
export const rateios = financeiro.table(
  "fin_rateios",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").notNull(),
    lancamentoId: uuid("lancamento_id")
      .notNull()
      .references(() => lancamentos.id, { onDelete: "cascade" }),
    empresaId: uuid("empresa_id").notNull(),
    centroCustoId: uuid("centro_custo_id")
      .notNull()
      .references(() => centrosCusto.id, { onDelete: "cascade" }),
    percentual: numeric("percentual", { precision: 5, scale: 2 }).notNull(),
    valor: numeric("valor", { precision: 14, scale: 2 }).notNull(),
  },
  (t) => [
    index("idx_fin_rateios_lanc").on(t.tenantId, t.lancamentoId),
    uniqueIndex("uq_fin_rateio_lanc_centro").on(t.tenantId, t.lancamentoId, t.centroCustoId),
  ],
);

/** Fechamento do dia (fotografia consolidada de turnos e caixas) */
export const fechamentos = financeiro.table(
  "fin_fechamentos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").notNull(),
    empresaId: uuid("empresa_id").notNull(),
    lojaId: uuid("loja_id"),
    data: date("data").notNull(),
    totais: jsonb("totais").notNull(),
    responsavel: text("responsavel").notNull(),
    observacao: text("observacao"),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("uq_fin_fechamento_dia").on(t.tenantId, t.empresaId, t.lojaId, t.data)],
);

/** Extratos bancários importados (OFX / CSV) */
export const extratos = financeiro.table(
  "fin_extratos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").notNull(),
    empresaId: uuid("empresa_id").notNull(),
    contaId: uuid("conta_id")
      .notNull()
      .references(() => contasBancarias.id, { onDelete: "cascade" }),
    arquivo: text("arquivo"),
    sha256: text("sha256").notNull(),
    inicio: date("inicio"),
    fim: date("fim"),
    saldoFinal: numeric("saldo_final", { precision: 14, scale: 2 }),
    linhas: integer("linhas").notNull().default(0),
    novas: integer("novas").notNull().default(0),
    importadoPor: text("importado_por"),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("idx_fin_extratos_conta").on(t.tenantId, t.contaId),
    uniqueIndex("uq_fin_extrato_sha").on(t.tenantId, t.contaId, t.sha256),
  ],
);

/** Linhas do extrato bancário com conciliação ao Razão */
export const extratoLinhas = financeiro.table(
  "fin_extrato_linhas",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").notNull(),
    empresaId: uuid("empresa_id").notNull(),
    contaId: uuid("conta_id")
      .notNull()
      .references(() => contasBancarias.id, { onDelete: "cascade" }),
    extratoId: uuid("extrato_id").references(() => extratos.id, { onDelete: "cascade" }),
    fitid: text("fitid").notNull(), // Identificador imutável fornecido pelo banco no OFX
    data: date("data").notNull(),
    valor: numeric("valor", { precision: 14, scale: 2 }).notNull(),
    tipo: text("tipo").notNull(), // DEBIT | CREDIT
    descricao: text("descricao").notNull().default(""),
    documento: text("documento"),
    status: statusExtratoLinha("status").notNull().default("pendente"),
    lancamentoId: uuid("lancamento_id").references(() => lancamentos.id),
    regra: text("regra"),
    conciliadoPor: text("conciliado_por"),
    conciliadoEm: timestamp("conciliado_em", { withTimezone: true }),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("idx_fin_linhas_pend").on(t.tenantId, t.empresaId, t.status, t.data),
    uniqueIndex("uq_fin_linha_fitid").on(t.tenantId, t.contaId, t.fitid),
    uniqueIndex("uq_fin_linha_lanc").on(t.tenantId, t.lancamentoId),
  ],
);

/** Terminais TEF e Maquininhas de Cartão (InfinitePay, Stone, etc.) */
export const terminaisTef = financeiro.table(
  "tef_terminais",
  {
    id: text("id").primaryKey(),
    tenantId: uuid("tenant_id").notNull(),
    empresaId: uuid("empresa_id").notNull(),
    lojaId: uuid("loja_id"),
    nome: text("nome").notNull(),
    modelo: text("modelo").notNull(),
    serialNumber: text("serial_number").notNull(),
    adquirenteId: text("adquirente_id").notNull(), // infinitepay, stone, cielo, pagbank
    merchantId: text("merchant_id"),
    status: text("status").notNull().default("ativo"),
    taxaMdrDebito: numeric("taxa_mdr_debito", { precision: 5, scale: 2 }).default("1.19"),
    taxaMdrCredito: numeric("taxa_mdr_credito", { precision: 5, scale: 2 }).default("2.49"),
    ativo: boolean("ativo").notNull().default(true),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("uq_tef_emp_serial").on(t.tenantId, t.empresaId, t.serialNumber)],
);

/** Tesouraria física, cofre e custódia de malotes */
export const malotesTesouraria = financeiro.table(
  "tesouraria_malotes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").notNull(),
    empresaId: uuid("empresa_id").notNull(),
    lojaId: uuid("loja_id"),
    numeroLacre: text("numero_lacre").notNull(),
    transportadora: text("transportadora").notNull().default("BRINKS"),
    valorCedulas: numeric("valor_cedulas", { precision: 14, scale: 2 }).notNull().default("0.00"),
    valorMoedas: numeric("valor_moedas", { precision: 14, scale: 2 }).notNull().default("0.00"),
    valorTotal: numeric("valor_total", { precision: 14, scale: 2 }).notNull(),
    responsavel: text("responsavel").notNull(),
    status: statusMalote("status").notNull().default("aberto"),
    depositadoEm: timestamp("depositado_em", { withTimezone: true }),
    contaBancariaId: uuid("conta_bancaria_id").references(() => contasBancarias.id),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_tesouraria_emp_status").on(t.tenantId, t.empresaId, t.status)],
);

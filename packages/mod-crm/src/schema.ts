import { boolean, index, jsonb, numeric, pgSchema, real, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const crm = pgSchema("crm");

/** Funil por empresa do grupo (ex.: venda de imóveis, locação, venda na planta, ótica). */
export const funis = crm.table("funil", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull(),
  empresaId: uuid("empresa_id").notNull(),
  nome: text("nome").notNull(),
  entradaSite: boolean("entrada_site").notNull().default(false),
  /** Lista ordenada de etapas: [{ chave, nome, tipo: "aberta" | "ganha" | "perdida" }] */
  etapas: jsonb("etapas").notNull(),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
});

export const origemOportunidade = crm.enum("origem_oportunidade", [
  "whatsapp",
  "portal",
  "site",
  "indicacao",
  "loja",
  "cross_sell",
  "agente",
  "carteira",
]);

export const oportunidades = crm.table(
  "oportunidade",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").notNull(),
    empresaId: uuid("empresa_id").notNull(),
    funilId: uuid("funil_id")
      .notNull()
      .references(() => funis.id),
    etapa: text("etapa").notNull(),
    pessoaId: uuid("pessoa_id").notNull(),
    pedidoId: uuid("pedido_id"),
    titulo: text("titulo").notNull(),
    origem: origemOportunidade("origem").notNull(),
    /** Referência ao item de interesse no módulo dono (imóvel, unidade, produto). */
    itemRef: text("item_ref"),
    valorEstimado: numeric("valor_estimado", { precision: 14, scale: 2 }),
    /** Preenchidos pelo motor de próxima melhor ação — nunca pelo LLM. */
    scorePropensao: real("score_propensao"),
    momentoIdealEm: timestamp("momento_ideal_em", { withTimezone: true }),
    proximaAcao: text("proxima_acao"),
    proximaAcaoEm: timestamp("proxima_acao_em", { withTimezone: true }),
    responsavelId: uuid("responsavel_id"),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("oportunidade_pessoa").on(t.tenantId, t.pessoaId),
    index("oportunidade_proxima_acao").on(t.proximaAcaoEm),
  ],
);

export const tipoAtividade = crm.enum("tipo_atividade", [
  "mensagem_whatsapp",
  "ligacao",
  "visita",
  "email",
  "reuniao",
  "proposta",
  "nota",
]);

export const reservasContato = crm.table("contato_reserva", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull(),
  pessoaId: uuid("pessoa_id").notNull(),
  empresaId: uuid("empresa_id").notNull(),
  chave: text("chave").notNull(),
  canal: text("canal").notNull(),
  estado: text("estado").notNull().$type<"reservado" | "confirmado" | "cancelado">(),
  ocorridaEm: timestamp("ocorrida_em", { withTimezone: true }).notNull().defaultNow(),
  atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
});

/** Histórico de contatos — também alimenta o limite de contatos por cliente (fadiga). */
export const atividades = crm.table(
  "atividade",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").notNull(),
    pessoaId: uuid("pessoa_id").notNull(),
    oportunidadeId: uuid("oportunidade_id"),
    empresaId: uuid("empresa_id").notNull(),
    tipo: tipoAtividade("tipo").notNull(),
    /** true quando a empresa iniciou o contato (conta para o limite); false quando o cliente procurou. */
    ativa: boolean("ativa").notNull().default(true),
    resumo: text("resumo"),
    autor: text("autor").notNull(),
    ocorridaEm: timestamp("ocorrida_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("atividade_pessoa_data").on(t.tenantId, t.pessoaId, t.ocorridaEm)],
);

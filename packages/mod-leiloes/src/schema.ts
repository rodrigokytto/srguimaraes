import { boolean, char, integer, jsonb, numeric, pgSchema, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const leiloes = pgSchema("leiloes");

export const oportunidades = leiloes.table("oportunidade", {
  id: uuid("id").primaryKey(),
  tenantId: uuid("tenant_id").notNull(),
  fonte: text("fonte").notNull(),
  codigoFonte: text("codigo_fonte").notNull(),
  uf: char("uf", { length: 2 }).notNull(),
  cidade: text("cidade").notNull(),
  ativo: boolean("ativo").notNull(),
  preco: numeric("preco", { precision: 14, scale: 2 }).notNull(),
  dados: jsonb("dados").notNull(),
  atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull(),
});

export const buscasSalvas = leiloes.table("busca_salva", {
  id: uuid("id").primaryKey(),
  tenantId: uuid("tenant_id").notNull(),
  nome: text("nome").notNull(),
  filtros: jsonb("filtros").notNull(),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull(),
  criadoPor: text("criado_por").notNull(),
  ultimaVerificacao: timestamp("ultima_verificacao", { withTimezone: true }),
  escopo: text("escopo").notNull(),
});

export const acompanhamentos = leiloes.table("acompanhamento", {
  id: uuid("id").primaryKey(),
  tenantId: uuid("tenant_id").notNull(),
  oportunidadeId: uuid("oportunidade_id").notNull(),
  situacao: text("situacao").notNull(),
  checklist: jsonb("checklist").notNull(),
  parametros: jsonb("parametros").notNull(),
  nota: text("nota").notNull(),
  atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull(),
  atualizadoPor: text("atualizado_por").notNull(),
  responsavel: text("responsavel"),
  anotacoes: jsonb("anotacoes").notNull(),
  motivoDescarte: text("motivo_descarte"),
});

export const importacoes = leiloes.table("importacao", {
  id: uuid("id").primaryKey(),
  tenantId: uuid("tenant_id").notNull(),
  fonte: text("fonte").notNull(),
  inicio: timestamp("inicio", { withTimezone: true }).notNull(),
  fim: timestamp("fim", { withTimezone: true }).notNull(),
  lidos: integer("lidos").notNull(),
  novos: integer("novos").notNull(),
  atualizados: integer("atualizados").notNull(),
  baixaramPreco: integer("baixaram_preco").notNull(),
  sairam: integer("sairam").notNull(),
  erros: jsonb("erros").notNull(),
  dataGeracaoFonte: text("data_geracao_fonte"),
  rotulo: text("rotulo"),
  hash: text("hash"),
  voltaram: integer("voltaram").notNull(),
});

export const auditoria = leiloes.table("auditoria", {
  id: uuid("id").primaryKey(),
  tenantId: uuid("tenant_id").notNull(),
  oportunidadeId: uuid("oportunidade_id").notNull(),
  em: timestamp("em", { withTimezone: true }).notNull(),
  ator: text("ator").notNull(),
  acao: text("acao").notNull(),
  detalhe: text("detalhe").notNull(),
});

export const fontesExternas = leiloes.table("fonte_externa", {
  id: uuid("id").primaryKey(),
  tenantId: uuid("tenant_id").notNull(),
  nome: text("nome").notNull(),
  origem: text("origem").notNull(),
  url: text("url").notNull(),
  formato: text("formato").notNull(),
  ativa: boolean("ativa").notNull(),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull(),
  ultimaColeta: timestamp("ultima_coleta", { withTimezone: true }),
  ultimoResultado: text("ultimo_resultado"),
});

import { jsonb, pgSchema, text, timestamp, uuid } from "drizzle-orm/pg-core";

/** Cada módulo tem seu próprio schema no Postgres. */
export const core = pgSchema("core");

export const tipoEmpresa = core.enum("tipo_empresa", [
  "imobiliaria",
  "otica",
  "empreiteira",
  "construtora",
  "loteadora",
  "varejo",
  "servicos",
  "agro",
  "holding",
  "outra",
]);

export const tenants = core.table("tenants", {
  id: uuid("id").primaryKey().defaultRandom(),
  nome: text("nome").notNull(),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
});

/** Empresas do grupo dentro de um tenant (ex.: a imobiliária, cada ótica, a construtora). */
export const empresas = core.table("empresas", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id),
  tipo: tipoEmpresa("tipo").notNull(),
  razaoSocial: text("razao_social").notNull(),
  nomeFantasia: text("nome_fantasia"),
  cnpj: text("cnpj").notNull(),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
});

export const finalidadeTratamento = core.enum("finalidade_tratamento", [
  "atendimento",
  "marketing_proprio",
  "compartilhamento_grupo",
  "analise_credito",
  "open_finance",
  "lembrete_saude_visual",
  "perfil_consumo",
]);

export const baseLegal = core.enum("base_legal", [
  "consentimento",
  "execucao_contrato",
  "legitimo_interesse",
  "obrigacao_legal",
  "protecao_credito",
]);

/**
 * Registro de consentimentos e bases legais por pessoa e finalidade (LGPD).
 * Nunca é apagado: revogação preenche `revogadoEm`, mantendo a prova.
 */
export const consentimentos = core.table("consentimentos", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull(),
  pessoaId: uuid("pessoa_id").notNull(),
  empresaId: uuid("empresa_id"),
  finalidade: finalidadeTratamento("finalidade").notNull(),
  baseLegal: baseLegal("base_legal").notNull(),
  canal: text("canal").notNull(),
  textoApresentado: text("texto_apresentado").notNull(),
  concedidoEm: timestamp("concedido_em", { withTimezone: true }).notNull().defaultNow(),
  revogadoEm: timestamp("revogado_em", { withTimezone: true }),
});

/** Trilha de auditoria — inclui toda ação executada por agente de IA. */
export const auditoria = core.table("auditoria", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull(),
  ator: text("ator").notNull(),
  tipoAtor: text("tipo_ator").notNull(),
  acao: text("acao").notNull(),
  alvo: text("alvo"),
  detalhes: jsonb("detalhes"),
  ocorridoEm: timestamp("ocorrido_em", { withTimezone: true }).notNull().defaultNow(),
});

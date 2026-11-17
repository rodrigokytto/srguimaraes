import { date, index, pgSchema, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

export const pessoasSchema = pgSchema("pessoas");

export const tipoPessoa = pessoasSchema.enum("tipo_pessoa", ["PF", "PJ"]);

/**
 * Cadastro único de pessoas do grupo. Guarda só dados cadastrais e comerciais.
 * Dados de saúde (ex.: receita oftalmológica) ficam isolados no módulo da ótica
 * e nunca entram aqui — LGPD art. 11, §4º.
 */
export const pessoas = pessoasSchema.table(
  "pessoa",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").notNull(),
    tipo: tipoPessoa("tipo").notNull(),
    nome: text("nome").notNull(),
    documento: text("documento"),
    nascimento: date("nascimento"),
    /** Preenchido pela unificação (Splink): registros da mesma pessoa compartilham o id_global. */
    idGlobal: uuid("id_global"),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("pessoa_documento_unico").on(t.tenantId, t.documento), index("pessoa_id_global").on(t.idGlobal)],
);

export const tipoContato = pessoasSchema.enum("tipo_contato", ["whatsapp", "celular", "fixo", "email"]);

export const contatos = pessoasSchema.table(
  "contato",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").notNull(),
    pessoaId: uuid("pessoa_id")
      .notNull()
      .references(() => pessoas.id),
    tipo: tipoContato("tipo").notNull(),
    valor: text("valor").notNull(),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("contato_valor").on(t.tenantId, t.valor)],
);

export const papelVinculo = pessoasSchema.enum("papel_vinculo", [
  "cliente",
  "fornecedor",
  "proprietario",
  "inquilino",
  "fiador",
  "comprador_unidade",
  "corretor_parceiro",
  "empreiteiro",
]);

/** Relação da pessoa com cada empresa do grupo — é daqui que nasce a visão 360. */
export const vinculos = pessoasSchema.table(
  "vinculo",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").notNull(),
    pessoaId: uuid("pessoa_id")
      .notNull()
      .references(() => pessoas.id),
    empresaId: uuid("empresa_id").notNull(),
    papel: papelVinculo("papel").notNull(),
    desde: timestamp("desde", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("vinculo_unico").on(t.pessoaId, t.empresaId, t.papel)],
);

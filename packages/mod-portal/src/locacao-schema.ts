import {
  bigint,
  date,
  doublePrecision,
  integer,
  jsonb,
  pgSchema,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import type { ContratoLocacao } from "./locacao-cadastro.ts";

const portal = pgSchema("portal");
export const contratosLocacao = portal.table(
  "locacao_contrato",
  {
    tenantId: uuid("tenant_id").notNull(),
    empresaId: uuid("empresa_id").notNull(),
    id: uuid("id").notNull(),
    revisao: integer("revisao").notNull(),
    estado: text("estado").notNull(),
    referencia: text("referencia").notNull(),
    imovelId: uuid("imovel_id"),
    inicio: date("inicio"),
    fim: date("fim"),
    valorAluguelCentavos: bigint("valor_aluguel_centavos", { mode: "number" }),
    diaVencimento: integer("dia_vencimento"),
    indice: text("indice"),
    mesReajuste: integer("mes_reajuste"),
    garantiaTipo: text("garantia_tipo"),
    taxaAdmTipo: text("taxa_adm_tipo"),
    taxaAdmValor: bigint("taxa_adm_valor", { mode: "number" }),
    taxaPrimeiraLocacaoCentavos: bigint("taxa_primeira_locacao_centavos", { mode: "number" }),
    multaRescisaoMeses: doublePrecision("multa_rescisao_meses"),
    criadoPor: text("criado_por").notNull(),
    criadoEm: timestamp("criado_em", { withTimezone: true, mode: "string" }).notNull(),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true, mode: "string" }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.tenantId, t.empresaId, t.id] })],
);
export const partesLocacao = portal.table(
  "locacao_parte",
  {
    tenantId: uuid("tenant_id").notNull(),
    empresaId: uuid("empresa_id").notNull(),
    contratoId: uuid("contrato_id").notNull(),
    pessoaId: uuid("pessoa_id").notNull(),
    papel: text("papel").notNull(),
    percentualRepasse: integer("percentual_repasse"),
    ordem: integer("ordem").notNull(),
  },
  (t) => [primaryKey({ columns: [t.tenantId, t.empresaId, t.contratoId, t.pessoaId, t.papel] })],
);
export const eventosLocacao = portal.table(
  "locacao_evento",
  {
    tenantId: uuid("tenant_id").notNull(),
    empresaId: uuid("empresa_id").notNull(),
    id: uuid("id").notNull(),
    contratoId: uuid("contrato_id"),
    acao: text("acao").notNull(),
    ator: text("ator").notNull(),
    em: timestamp("em", { withTimezone: true, mode: "string" }).notNull(),
    antes: jsonb("antes").$type<ContratoLocacao>(),
    depois: jsonb("depois").$type<ContratoLocacao>(),
  },
  (t) => [primaryKey({ columns: [t.tenantId, t.empresaId, t.id] })],
);

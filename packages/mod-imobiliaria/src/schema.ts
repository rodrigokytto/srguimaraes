import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgSchema,
  primaryKey,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  vector,
} from "drizzle-orm/pg-core";

export const imobiliaria = pgSchema("imobiliaria");

/**
 * Sites das imobiliárias (marca, contatos, domínios). Tabela de roteamento,
 * lida sem tenant para descobrir de quem é o domínio — por isso sem RLS e sem dado pessoal.
 */
export const sites = imobiliaria.table("site", {
  chave: text("chave").primaryKey(),
  tenantId: uuid("tenant_id").notNull(),
  empresaId: uuid("empresa_id").notNull(),
  hosts: text("hosts").array().notNull().default([]),
  /** SiteImobiliaria sem chave/tenant/empresa/hosts. */
  config: jsonb("config").notNull(),
  atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Colunas do imóvel anteriores à migração 0007 (sem IA). Função porque cada tabela precisa de colunas próprias:
 * o repositório usa a mesma tabela sem as colunas de IA quando o banco ainda não recebeu a 0007.
 */
export const colunasImovelBase = () => ({
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull(),
  empresaId: uuid("empresa_id").notNull(),
  codigo: text("codigo").notNull(),
  slug: text("slug").notNull(),
  status: text("status").notNull().default("rascunho"),
  tipo: text("tipo").notNull(),
  finalidades: text("finalidades").array().notNull(),
  titulo: text("titulo").notNull(),
  descricao: text("descricao").notNull().default(""),
  bairro: text("bairro").notNull(),
  cidade: text("cidade").notNull(),
  uf: text("uf").notNull(),
  nomeCondominio: text("nome_condominio"),
  enderecoPrivado: text("endereco_privado"),
  latitude: real("latitude"),
  longitude: real("longitude"),
  precoVenda: numeric("preco_venda", { precision: 14, scale: 2 }),
  precoAluguel: numeric("preco_aluguel", { precision: 12, scale: 2 }),
  valorCondominio: numeric("valor_condominio", { precision: 12, scale: 2 }),
  iptuAnual: numeric("iptu_anual", { precision: 12, scale: 2 }),
  quartos: integer("quartos").notNull().default(0),
  suites: integer("suites").notNull().default(0),
  banheiros: integer("banheiros").notNull().default(0),
  vagas: integer("vagas").notNull().default(0),
  areaConstruida: real("area_construida"),
  areaTerreno: real("area_terreno"),
  caracteristicas: text("caracteristicas").array().notNull().default([]),
  fotos: jsonb("fotos").notNull().default([]),
  videoUrl: text("video_url"),
  videos: jsonb("videos").notNull().default([]),
  fichaDetalhada: jsonb("ficha_detalhada"),
  tourUrl: text("tour_url"),
  destaque: boolean("destaque").notNull().default(false),
  aceitaFinanciamento: boolean("aceita_financiamento").notNull().default(false),
  aceitaPermuta: boolean("aceita_permuta").notNull().default(false),
  mcmv: boolean("mcmv").notNull().default(false),
  proprietarioPessoaId: uuid("proprietario_pessoa_id"),
  corretorId: text("corretor_id"),
  visualizacoes: integer("visualizacoes").notNull().default(0),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
  publicadoEm: timestamp("publicado_em", { withTimezone: true }),
});

export const imoveis = imobiliaria.table(
  "imovel",
  {
    ...colunasImovelBase(),
    analiseFotos: jsonb("analise_fotos"),
    embedding: vector("embedding", { dimensions: 1024 }),
    embeddingVersao: text("embedding_versao"),
  },
  (t) => [
    uniqueIndex("imovel_codigo_un").on(t.tenantId, t.empresaId, t.codigo),
    uniqueIndex("imovel_slug_un").on(t.tenantId, t.empresaId, t.slug),
    index("imovel_status_idx").on(t.tenantId, t.empresaId, t.status),
  ],
);

export const sequenciais = imobiliaria.table(
  "sequencial",
  {
    tenantId: uuid("tenant_id").notNull(),
    empresaId: uuid("empresa_id").notNull(),
    valor: integer("valor").notNull(),
  },
  (t) => [primaryKey({ columns: [t.tenantId, t.empresaId] })],
);

/** Pedidos vindos do site, WhatsApp e portais: visita, proposta, encomenda, anúncio, contato. */
export const leads = imobiliaria.table(
  "lead",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    protocolo: text("protocolo").notNull(),
    tenantId: uuid("tenant_id").notNull(),
    empresaId: uuid("empresa_id").notNull(),
    tipo: text("tipo").notNull(),
    status: text("status").notNull().default("novo"),
    imovelId: uuid("imovel_id").references(() => imoveis.id),
    imovelCodigo: text("imovel_codigo"),
    nome: text("nome").notNull(),
    telefone: text("telefone").notNull(),
    email: text("email"),
    mensagem: text("mensagem"),
    visita: jsonb("visita"),
    proposta: jsonb("proposta"),
    encomenda: jsonb("encomenda"),
    anuncio: jsonb("anuncio"),
    consentimentoContato: boolean("consentimento_contato").notNull(),
    consentimentoGrupo: boolean("consentimento_grupo").notNull().default(false),
    origem: text("origem").notNull(),
    utm: jsonb("utm"),
    responsavelId: text("responsavel_id"),
    observacoesInternas: text("observacoes_internas"),
    proximaAcao: jsonb("proxima_acao"),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("lead_empresa_idx").on(t.tenantId, t.empresaId, t.criadoEm),
    index("lead_telefone_idx").on(t.tenantId, t.telefone),
  ],
);

/** Buscas feitas no site: só texto e filtros, sem dado pessoal. Retenção de 180 dias. */
export const buscas = imobiliaria.table(
  "busca",
  {
    id: uuid("id").primaryKey(),
    tenantId: uuid("tenant_id").notNull(),
    empresaId: uuid("empresa_id").notNull(),
    texto: text("texto"),
    filtros: jsonb("filtros").notNull(),
    total: integer("total").notNull(),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("busca_empresa_idx").on(t.tenantId, t.empresaId, t.criadoEm)],
);

/** Sugestões dos agentes (texto, preço, resposta, encomenda, tarefa), aprovadas ou recusadas por uma pessoa. */
export const sugestoes = imobiliaria.table(
  "sugestao_agente",
  {
    id: uuid("id").primaryKey(),
    tenantId: uuid("tenant_id").notNull(),
    empresaId: uuid("empresa_id").notNull(),
    agente: text("agente").notNull(),
    tipo: text("tipo").notNull(),
    chave: text("chave").notNull(),
    imovelId: uuid("imovel_id"),
    imovelCodigo: text("imovel_codigo"),
    leadId: uuid("lead_id"),
    titulo: text("titulo").notNull(),
    detalhe: text("detalhe").notNull(),
    proposta: jsonb("proposta").notNull(),
    origem: text("origem").notNull(),
    status: text("status").notNull(),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
    decididoEm: timestamp("decidido_em", { withTimezone: true }),
    decididoPor: text("decidido_por"),
  },
  (t) => [index("sugestao_empresa_idx").on(t.tenantId, t.empresaId, t.status, t.criadoEm)],
);

export const execucoesAgente = imobiliaria.table(
  "execucao_agente",
  {
    id: uuid("id").primaryKey(),
    tenantId: uuid("tenant_id").notNull(),
    empresaId: uuid("empresa_id").notNull(),
    agente: text("agente").notNull(),
    inicio: timestamp("inicio", { withTimezone: true }).notNull(),
    fim: timestamp("fim", { withTimezone: true }).notNull(),
    novas: integer("novas").notNull(),
    resumo: text("resumo").notNull(),
    erro: text("erro"),
  },
  (t) => [index("execucao_empresa_idx").on(t.tenantId, t.empresaId, t.inicio)],
);

export const configAgentes = imobiliaria.table(
  "config_agentes",
  {
    tenantId: uuid("tenant_id").notNull(),
    empresaId: uuid("empresa_id").notNull(),
    config: jsonb("config").notNull(),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.tenantId, t.empresaId] })],
);

/** Trilha de auditoria: pedidos do titular (LGPD) e ações automáticas dos agentes. Sem dado pessoal em claro. */
export const auditoria = imobiliaria.table(
  "auditoria",
  {
    id: uuid("id").primaryKey(),
    tenantId: uuid("tenant_id").notNull(),
    empresaId: uuid("empresa_id").notNull(),
    acao: text("acao").notNull(),
    alvo: text("alvo").notNull(),
    detalhe: text("detalhe").notNull(),
    usuario: text("usuario").notNull(),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("auditoria_empresa_idx").on(t.tenantId, t.empresaId, t.criadoEm)],
);

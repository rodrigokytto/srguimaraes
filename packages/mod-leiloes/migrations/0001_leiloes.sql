-- Radar de leilões: oportunidades de fontes oficiais (lista diária da Caixa) e planilhas de leiloeiros.
-- Dado público de imóvel, sem dado pessoal. Uma linha por imóvel e fonte; o detalhe fica em "dados" (jsonb).

create schema if not exists leiloes;

create table if not exists leiloes.oportunidade (
  id uuid primary key,
  tenant_id uuid not null,
  fonte text not null check (fonte in ('caixa', 'judicial', 'banco', 'extrajudicial', 'manual')),
  codigo_fonte text not null,
  uf char(2) not null,
  cidade text not null,
  ativo boolean not null default true,
  preco numeric(14, 2) not null,
  dados jsonb not null,
  atualizado_em timestamptz not null default now()
);
create unique index if not exists oportunidade_fonte_codigo_uq on leiloes.oportunidade (tenant_id, fonte, codigo_fonte);
create index if not exists oportunidade_local_idx on leiloes.oportunidade (tenant_id, uf, cidade) where ativo;

create table if not exists leiloes.busca_salva (
  id uuid primary key,
  tenant_id uuid not null,
  nome text not null,
  filtros jsonb not null,
  criado_em timestamptz not null default now(),
  criado_por text not null,
  ultima_verificacao timestamptz
);

create table if not exists leiloes.acompanhamento (
  id uuid primary key,
  tenant_id uuid not null,
  oportunidade_id uuid not null references leiloes.oportunidade (id) on delete cascade,
  situacao text not null check (situacao in ('acompanhando', 'em_analise', 'oferecido', 'proposta', 'arrematado', 'descartado')),
  checklist jsonb not null default '{}',
  parametros jsonb not null default '{}',
  nota text not null default '',
  atualizado_em timestamptz not null default now(),
  atualizado_por text not null
);
create unique index if not exists acompanhamento_oportunidade_uq on leiloes.acompanhamento (tenant_id, oportunidade_id);

create table if not exists leiloes.importacao (
  id uuid primary key,
  tenant_id uuid not null,
  fonte text not null,
  inicio timestamptz not null,
  fim timestamptz not null,
  lidos integer not null,
  novos integer not null,
  atualizados integer not null,
  baixaram_preco integer not null,
  sairam integer not null,
  erros jsonb not null default '[]',
  data_geracao_fonte text
);
create index if not exists importacao_tenant_idx on leiloes.importacao (tenant_id, inicio desc);

alter table leiloes.oportunidade enable row level security;
alter table leiloes.oportunidade force row level security;
create policy isolamento_tenant on leiloes.oportunidade
  using (tenant_id = current_setting('app.tenant_id', true)::uuid)
  with check (tenant_id = current_setting('app.tenant_id', true)::uuid);

alter table leiloes.busca_salva enable row level security;
alter table leiloes.busca_salva force row level security;
create policy isolamento_tenant on leiloes.busca_salva
  using (tenant_id = current_setting('app.tenant_id', true)::uuid)
  with check (tenant_id = current_setting('app.tenant_id', true)::uuid);

alter table leiloes.acompanhamento enable row level security;
alter table leiloes.acompanhamento force row level security;
create policy isolamento_tenant on leiloes.acompanhamento
  using (tenant_id = current_setting('app.tenant_id', true)::uuid)
  with check (tenant_id = current_setting('app.tenant_id', true)::uuid);

alter table leiloes.importacao enable row level security;
alter table leiloes.importacao force row level security;
create policy isolamento_tenant on leiloes.importacao
  using (tenant_id = current_setting('app.tenant_id', true)::uuid)
  with check (tenant_id = current_setting('app.tenant_id', true)::uuid);

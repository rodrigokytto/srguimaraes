-- Inteligência do site e agentes da imobiliária: buscas, sugestões, execuções e liga/desliga.

create table if not exists imobiliaria.busca (
  id uuid primary key,
  tenant_id uuid not null,
  empresa_id uuid not null,
  texto text check (texto is null or length(texto) <= 200),
  filtros jsonb not null,
  total integer not null,
  criado_em timestamptz not null default now()
);
create index if not exists busca_empresa_idx on imobiliaria.busca (tenant_id, empresa_id, criado_em);

create table if not exists imobiliaria.sugestao_agente (
  id uuid primary key,
  tenant_id uuid not null,
  empresa_id uuid not null,
  agente text not null,
  tipo text not null,
  chave text not null,
  imovel_id uuid references imobiliaria.imovel(id) on delete cascade,
  imovel_codigo text,
  lead_id uuid references imobiliaria.lead(id) on delete cascade,
  titulo text not null,
  detalhe text not null,
  proposta jsonb not null,
  origem text not null,
  status text not null check (status in ('pendente', 'aprovada', 'recusada')),
  criado_em timestamptz not null default now(),
  decidido_em timestamptz,
  decidido_por text
);
create index if not exists sugestao_empresa_idx on imobiliaria.sugestao_agente (tenant_id, empresa_id, status, criado_em);

create table if not exists imobiliaria.execucao_agente (
  id uuid primary key,
  tenant_id uuid not null,
  empresa_id uuid not null,
  agente text not null,
  inicio timestamptz not null,
  fim timestamptz not null,
  novas integer not null,
  resumo text not null,
  erro text
);
create index if not exists execucao_empresa_idx on imobiliaria.execucao_agente (tenant_id, empresa_id, inicio);

create table if not exists imobiliaria.config_agentes (
  tenant_id uuid not null,
  empresa_id uuid not null,
  config jsonb not null,
  atualizado_em timestamptz not null default now(),
  primary key (tenant_id, empresa_id)
);

alter table imobiliaria.busca enable row level security;
alter table imobiliaria.busca force row level security;
create policy isolamento_tenant on imobiliaria.busca
  using (tenant_id = current_setting('app.tenant_id', true)::uuid)
  with check (tenant_id = current_setting('app.tenant_id', true)::uuid);

alter table imobiliaria.sugestao_agente enable row level security;
alter table imobiliaria.sugestao_agente force row level security;
create policy isolamento_tenant on imobiliaria.sugestao_agente
  using (tenant_id = current_setting('app.tenant_id', true)::uuid)
  with check (tenant_id = current_setting('app.tenant_id', true)::uuid);

alter table imobiliaria.execucao_agente enable row level security;
alter table imobiliaria.execucao_agente force row level security;
create policy isolamento_tenant on imobiliaria.execucao_agente
  using (tenant_id = current_setting('app.tenant_id', true)::uuid)
  with check (tenant_id = current_setting('app.tenant_id', true)::uuid);

alter table imobiliaria.config_agentes enable row level security;
alter table imobiliaria.config_agentes force row level security;
create policy isolamento_tenant on imobiliaria.config_agentes
  using (tenant_id = current_setting('app.tenant_id', true)::uuid)
  with check (tenant_id = current_setting('app.tenant_id', true)::uuid);

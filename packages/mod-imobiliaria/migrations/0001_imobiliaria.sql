-- Módulo imobiliária: sites, imóveis, sequencial de códigos e pedidos.
create schema if not exists imobiliaria;

-- Roteamento de domínio → empresa. Lida sem tenant (site público), por isso sem RLS e sem dado pessoal.
create table if not exists imobiliaria.site (
  chave text primary key,
  tenant_id uuid not null,
  empresa_id uuid not null,
  hosts text[] not null default '{}',
  config jsonb not null,
  atualizado_em timestamptz not null default now()
);
create index if not exists site_hosts_idx on imobiliaria.site using gin (hosts);

create table if not exists imobiliaria.imovel (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  empresa_id uuid not null,
  codigo text not null,
  slug text not null,
  status text not null default 'rascunho'
    check (status in ('rascunho','publicado','reservado','vendido','alugado','inativo')),
  tipo text not null,
  finalidades text[] not null,
  titulo text not null,
  descricao text not null default '',
  bairro text not null,
  cidade text not null,
  uf char(2) not null,
  nome_condominio text,
  endereco_privado text,
  latitude real,
  longitude real,
  preco_venda numeric(14,2),
  preco_aluguel numeric(12,2),
  valor_condominio numeric(12,2),
  iptu_anual numeric(12,2),
  quartos integer not null default 0,
  suites integer not null default 0,
  banheiros integer not null default 0,
  vagas integer not null default 0,
  area_construida real,
  area_terreno real,
  caracteristicas text[] not null default '{}',
  fotos jsonb not null default '[]',
  video_url text,
  tour_url text,
  destaque boolean not null default false,
  aceita_financiamento boolean not null default false,
  aceita_permuta boolean not null default false,
  mcmv boolean not null default false,
  proprietario_pessoa_id uuid,
  corretor_id text,
  visualizacoes integer not null default 0,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  publicado_em timestamptz
);
create unique index if not exists imovel_codigo_un on imobiliaria.imovel (tenant_id, empresa_id, codigo);
create unique index if not exists imovel_slug_un on imobiliaria.imovel (tenant_id, empresa_id, slug);
create index if not exists imovel_status_idx on imobiliaria.imovel (tenant_id, empresa_id, status);

create table if not exists imobiliaria.sequencial (
  tenant_id uuid not null,
  empresa_id uuid not null,
  valor integer not null,
  primary key (tenant_id, empresa_id)
);

create table if not exists imobiliaria.lead (
  id uuid primary key default gen_random_uuid(),
  protocolo text not null,
  tenant_id uuid not null,
  empresa_id uuid not null,
  tipo text not null check (tipo in ('interesse','visita','proposta','encomenda','anunciar','contato','simulacao')),
  status text not null default 'novo'
    check (status in ('novo','em_atendimento','visita_agendada','proposta','ganho','perdido')),
  imovel_id uuid references imobiliaria.imovel(id),
  imovel_codigo text,
  nome text not null,
  telefone text not null,
  email text,
  mensagem text,
  visita jsonb,
  proposta jsonb,
  encomenda jsonb,
  anuncio jsonb,
  consentimento_contato boolean not null check (consentimento_contato),
  consentimento_grupo boolean not null default false,
  origem text not null,
  utm jsonb,
  responsavel_id text,
  observacoes_internas text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists lead_empresa_idx on imobiliaria.lead (tenant_id, empresa_id, criado_em);
create index if not exists lead_telefone_idx on imobiliaria.lead (tenant_id, telefone);

-- Isolamento por tenant (ver politicaRlsTenant em @plataforma/db).
alter table imobiliaria.imovel enable row level security;
alter table imobiliaria.imovel force row level security;
create policy isolamento_tenant on imobiliaria.imovel
  using (tenant_id = current_setting('app.tenant_id', true)::uuid)
  with check (tenant_id = current_setting('app.tenant_id', true)::uuid);

alter table imobiliaria.sequencial enable row level security;
alter table imobiliaria.sequencial force row level security;
create policy isolamento_tenant on imobiliaria.sequencial
  using (tenant_id = current_setting('app.tenant_id', true)::uuid)
  with check (tenant_id = current_setting('app.tenant_id', true)::uuid);

alter table imobiliaria.lead enable row level security;
alter table imobiliaria.lead force row level security;
create policy isolamento_tenant on imobiliaria.lead
  using (tenant_id = current_setting('app.tenant_id', true)::uuid)
  with check (tenant_id = current_setting('app.tenant_id', true)::uuid);

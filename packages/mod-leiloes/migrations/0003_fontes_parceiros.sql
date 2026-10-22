-- Feeds de leiloeiros e bancos conveniados e o nome do feed em cada importação.
alter table leiloes.oportunidade drop constraint if exists oportunidade_fonte_check;
alter table leiloes.oportunidade
  add constraint oportunidade_fonte_check
  check (fonte in ('caixa', 'uniao', 'parceiro', 'judicial', 'banco', 'extrajudicial', 'manual'));

alter table leiloes.importacao add column if not exists rotulo text;

create table if not exists leiloes.fonte_externa (
  id uuid primary key,
  tenant_id uuid not null,
  nome text not null,
  origem text not null check (origem in ('judicial', 'extrajudicial', 'banco', 'parceiro')),
  url text not null,
  formato text not null check (formato in ('csv', 'json')),
  ativa boolean not null default true,
  criado_em timestamptz not null default now(),
  ultima_coleta timestamptz,
  ultimo_resultado text
);

alter table leiloes.fonte_externa enable row level security;
alter table leiloes.fonte_externa force row level security;
create policy isolamento_tenant on leiloes.fonte_externa
  using (tenant_id = current_setting('app.tenant_id', true)::uuid)
  with check (tenant_id = current_setting('app.tenant_id', true)::uuid);

-- Radar unificado: a análise humana do antigo radar de oportunidades (fila com regras, checklist com
-- responsável, anotações e trilha de auditoria) passa a valer para todas as fontes do radar.

alter table leiloes.acompanhamento add column if not exists responsavel text;
alter table leiloes.acompanhamento add column if not exists anotacoes jsonb not null default '[]';
alter table leiloes.acompanhamento add column if not exists motivo_descarte text;

-- Busca salva pessoal (só quem criou vê os alertas) ou da equipe.
alter table leiloes.busca_salva add column if not exists escopo text not null default 'equipe'
  check (escopo in ('equipe', 'pessoal'));

-- Lote: impressão digital do arquivo (SHA-256) e itens que voltaram à lista.
alter table leiloes.importacao add column if not exists hash text;
alter table leiloes.importacao add column if not exists voltaram integer not null default 0;

-- Trilha de auditoria da análise: só inclusão, sem dado pessoal.
create table if not exists leiloes.auditoria (
  id uuid primary key,
  tenant_id uuid not null,
  oportunidade_id uuid not null,
  em timestamptz not null default now(),
  ator text not null,
  acao text not null,
  detalhe text not null
);
create index if not exists auditoria_oportunidade_idx on leiloes.auditoria (tenant_id, oportunidade_id, em desc);

alter table leiloes.auditoria enable row level security;
alter table leiloes.auditoria force row level security;
create policy isolamento_tenant on leiloes.auditoria
  using (tenant_id = current_setting('app.tenant_id', true)::uuid)
  with check (tenant_id = current_setting('app.tenant_id', true)::uuid);

-- Trilha de auditoria: pedidos do titular (LGPD art. 18) e ações automáticas dos agentes.
-- Sem dado pessoal em claro: o alvo é um pseudônimo (hash) ou um código interno.

create table if not exists imobiliaria.auditoria (
  id uuid primary key,
  tenant_id uuid not null,
  empresa_id uuid not null,
  acao text not null,
  alvo text not null,
  detalhe text not null,
  usuario text not null,
  criado_em timestamptz not null default now()
);
create index if not exists auditoria_empresa_idx on imobiliaria.auditoria (tenant_id, empresa_id, criado_em);

alter table imobiliaria.auditoria enable row level security;
alter table imobiliaria.auditoria force row level security;
create policy isolamento_tenant on imobiliaria.auditoria
  using (tenant_id = current_setting('app.tenant_id', true)::uuid)
  with check (tenant_id = current_setting('app.tenant_id', true)::uuid);

-- O tipo "alerta" (Guardião PLD/COAF) entra no check de status já existente; nada a mudar em sugestao_agente.

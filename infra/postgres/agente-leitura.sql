-- Papel somente leitura para o MCP de banco (MCP Toolbox for Databases) usado pelos agentes de código.
-- Uso local: psql "postgres://plataforma:plataforma@localhost:5432/plataforma" -f infra/postgres/agente-leitura.sql
-- BYPASSRLS só no banco local de desenvolvimento (dados fictícios). Em homologação ou produção: sem BYPASSRLS
-- e com senha forte guardada no Secret Manager.
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'agente_leitura') then
    create role agente_leitura login password 'agente_leitura' bypassrls;
  end if;
end $$;

alter role agente_leitura set default_transaction_read_only = on;
grant pg_read_all_data to agente_leitura;

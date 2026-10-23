CREATE SCHEMA IF NOT EXISTS crm;
CREATE TABLE IF NOT EXISTS crm.registro (
 tenant_id uuid NOT NULL,
 tipo text NOT NULL,
 id text NOT NULL,
 empresa_id uuid,
 payload jsonb NOT NULL,
 atualizado_em timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (tenant_id, tipo, id)
);
CREATE INDEX IF NOT EXISTS registro_empresa ON crm.registro (tenant_id, empresa_id, tipo);
ALTER TABLE crm.registro ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm.registro FORCE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON crm.registro
 USING (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
 WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid);
CREATE POLICY barreira_tenant ON crm.registro AS RESTRICTIVE
 USING (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
 WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid);

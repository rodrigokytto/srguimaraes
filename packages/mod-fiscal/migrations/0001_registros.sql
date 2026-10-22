CREATE SCHEMA IF NOT EXISTS fiscal;
CREATE TABLE IF NOT EXISTS fiscal.registro (
 tenant_id uuid NOT NULL,
 tipo text NOT NULL,
 id text NOT NULL,
 empresa_id uuid,
 payload jsonb NOT NULL,
 atualizado_em timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (tenant_id, tipo, id)
);
CREATE INDEX IF NOT EXISTS registro_empresa ON fiscal.registro (tenant_id, empresa_id, tipo);
ALTER TABLE fiscal.registro ENABLE ROW LEVEL SECURITY;
ALTER TABLE fiscal.registro FORCE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON fiscal.registro
 USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
 WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);

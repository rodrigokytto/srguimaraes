-- Módulo ia (Cérebro e IA): rotas por tenant, versões de instrução, avaliações, aprovações,
-- decisões de moderação, benchmarks e agregados diários de uso. RLS por tenant.
CREATE SCHEMA IF NOT EXISTS ia;
CREATE TABLE IF NOT EXISTS ia.registro (
 tenant_id uuid NOT NULL,
 tipo text NOT NULL,
 id text NOT NULL,
 empresa_id uuid,
 payload jsonb NOT NULL,
 atualizado_em timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (tenant_id, tipo, id)
);
CREATE INDEX IF NOT EXISTS registro_empresa ON ia.registro (tenant_id, empresa_id, tipo);
ALTER TABLE ia.registro ENABLE ROW LEVEL SECURITY;
ALTER TABLE ia.registro FORCE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON ia.registro
 USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
 WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);

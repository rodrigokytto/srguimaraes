-- Mesa de crédito: schema próprio, RLS por tenant. Dossiês, consultas (resumo), pareceres, decisões,
-- pedidos aos bancos e regras de alçada. Documentos ficam no schema documentos; aqui só os ids.
CREATE SCHEMA IF NOT EXISTS credito;

CREATE TABLE IF NOT EXISTS credito.registro (
 tenant_id uuid NOT NULL,
 tipo text NOT NULL,
 id text NOT NULL,
 empresa_id uuid,
 payload jsonb NOT NULL,
 atualizado_em timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (tenant_id, tipo, id)
);
CREATE INDEX IF NOT EXISTS registro_empresa ON credito.registro (tenant_id, empresa_id, tipo);
ALTER TABLE credito.registro ENABLE ROW LEVEL SECURITY;
ALTER TABLE credito.registro FORCE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON credito.registro
 USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
 WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);

CREATE TABLE crm.fechamento (
 tenant_id uuid NOT NULL, oportunidade_id uuid NOT NULL REFERENCES crm.oportunidade(id),
 empresa_id uuid NOT NULL, contrato_id uuid NOT NULL, autor text NOT NULL, criado_em timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(tenant_id,oportunidade_id), UNIQUE(tenant_id,empresa_id,contrato_id)
);
ALTER TABLE crm.fechamento ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm.fechamento FORCE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON crm.fechamento USING(tenant_id=nullif(current_setting('app.tenant_id',true),'')::uuid)
 WITH CHECK(tenant_id=nullif(current_setting('app.tenant_id',true),'')::uuid);
CREATE POLICY barreira_tenant ON crm.fechamento AS RESTRICTIVE USING(tenant_id=nullif(current_setting('app.tenant_id',true),'')::uuid)
 WITH CHECK(tenant_id=nullif(current_setting('app.tenant_id',true),'')::uuid);

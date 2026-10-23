CREATE TABLE imobiliaria.evento_pedido (
 tenant_id uuid NOT NULL, id text NOT NULL, empresa_id uuid NOT NULL,
 evento jsonb NOT NULL, entregue boolean NOT NULL DEFAULT false,
 PRIMARY KEY(tenant_id,id)
);
ALTER TABLE imobiliaria.evento_pedido ENABLE ROW LEVEL SECURITY;
ALTER TABLE imobiliaria.evento_pedido FORCE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON imobiliaria.evento_pedido
 USING(tenant_id=nullif(current_setting('app.tenant_id',true),'')::uuid)
 WITH CHECK(tenant_id=nullif(current_setting('app.tenant_id',true),'')::uuid);
CREATE POLICY barreira_tenant ON imobiliaria.evento_pedido AS RESTRICTIVE
 USING(tenant_id=nullif(current_setting('app.tenant_id',true),'')::uuid)
 WITH CHECK(tenant_id=nullif(current_setting('app.tenant_id',true),'')::uuid);

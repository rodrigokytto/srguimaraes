ALTER TABLE crm.funil ADD COLUMN entrada_site boolean NOT NULL DEFAULT false;
CREATE UNIQUE INDEX funil_entrada_site ON crm.funil(tenant_id, empresa_id) WHERE entrada_site;
ALTER TABLE crm.oportunidade ADD COLUMN pedido_id uuid;
CREATE UNIQUE INDEX oportunidade_pedido ON crm.oportunidade(tenant_id, empresa_id, pedido_id);

CREATE TABLE crm.contato_reserva (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL, pessoa_id uuid NOT NULL,
 empresa_id uuid NOT NULL, chave text NOT NULL, canal text NOT NULL,
 estado text NOT NULL CHECK(estado IN ('reservado','confirmado','cancelado')),
 ocorrida_em timestamptz NOT NULL DEFAULT now(), atualizado_em timestamptz NOT NULL DEFAULT now(),
 UNIQUE(tenant_id,chave)
);
CREATE INDEX contato_reserva_pessoa ON crm.contato_reserva(tenant_id,pessoa_id,ocorrida_em);
ALTER TABLE crm.contato_reserva ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm.contato_reserva FORCE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON crm.contato_reserva
 USING(tenant_id=nullif(current_setting('app.tenant_id',true),'')::uuid)
 WITH CHECK(tenant_id=nullif(current_setting('app.tenant_id',true),'')::uuid);
CREATE POLICY barreira_tenant ON crm.contato_reserva AS RESTRICTIVE
 USING(tenant_id=nullif(current_setting('app.tenant_id',true),'')::uuid)
 WITH CHECK(tenant_id=nullif(current_setting('app.tenant_id',true),'')::uuid);

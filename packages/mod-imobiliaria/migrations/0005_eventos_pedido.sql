-- Outbox do pedido do site: o pedido e a intenção de evento gravam na mesma transação.
-- Fila por ordem de chegada, reserva com prazo (vários reprocessadores sem entrega dupla),
-- recuo após falha e limite de tentativas. Ao entregar, nome, telefone e e-mail saem deste envelope
-- (a cópia no outbox geral do barramento segue a retenção de lá).
CREATE TABLE imobiliaria.evento_pedido (
 tenant_id uuid NOT NULL, id text NOT NULL, empresa_id uuid NOT NULL,
 evento jsonb NOT NULL, entregue boolean NOT NULL DEFAULT false,
 criado_em timestamptz NOT NULL DEFAULT clock_timestamp(),
 tentativas integer NOT NULL DEFAULT 0,
 proxima_tentativa_em timestamptz NOT NULL DEFAULT clock_timestamp(),
 ultimo_erro text,
 entregue_em timestamptz,
 PRIMARY KEY(tenant_id,id)
);
CREATE INDEX evento_pedido_pendente ON imobiliaria.evento_pedido(tenant_id, proxima_tentativa_em) WHERE NOT entregue;
ALTER TABLE imobiliaria.evento_pedido ENABLE ROW LEVEL SECURITY;
ALTER TABLE imobiliaria.evento_pedido FORCE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON imobiliaria.evento_pedido
 USING(tenant_id=nullif(current_setting('app.tenant_id',true),'')::uuid)
 WITH CHECK(tenant_id=nullif(current_setting('app.tenant_id',true),'')::uuid);
CREATE POLICY barreira_tenant ON imobiliaria.evento_pedido AS RESTRICTIVE
 USING(tenant_id=nullif(current_setting('app.tenant_id',true),'')::uuid)
 WITH CHECK(tenant_id=nullif(current_setting('app.tenant_id',true),'')::uuid);

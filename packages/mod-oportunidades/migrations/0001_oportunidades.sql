-- Radar de oportunidades: schema próprio, RLS por tenant (mesma política de politicaRlsTenant).
-- Campos de filtro ficam em colunas; o restante do item, o histórico e a análise humana em jsonb.
CREATE SCHEMA IF NOT EXISTS oportunidades;

CREATE TABLE IF NOT EXISTS oportunidades.oportunidade (
 tenant_id uuid NOT NULL,
 empresa_id uuid NOT NULL,
 id uuid NOT NULL,
 fonte text NOT NULL,
 chave text NOT NULL,
 uf char(2) NOT NULL,
 cidade text NOT NULL,
 situacao_lista text NOT NULL CHECK (situacao_lista IN ('na_lista', 'saiu_da_lista')),
 status text NOT NULL CHECK (status IN ('nova', 'em_analise', 'descartada', 'proposta', 'arrematada')),
 payload jsonb NOT NULL,
 atualizado_em timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (tenant_id, empresa_id, id),
 -- Chave natural por fonte: reimportar a mesma lista não duplica.
 UNIQUE (tenant_id, empresa_id, fonte, chave)
);
CREATE INDEX IF NOT EXISTS oportunidade_filtro ON oportunidades.oportunidade (tenant_id, empresa_id, uf, cidade, status);

CREATE TABLE IF NOT EXISTS oportunidades.lote_importacao (
 tenant_id uuid NOT NULL,
 empresa_id uuid NOT NULL,
 id uuid NOT NULL,
 fonte text NOT NULL,
 importado_em timestamptz NOT NULL,
 payload jsonb NOT NULL,
 PRIMARY KEY (tenant_id, empresa_id, id)
);

CREATE TABLE IF NOT EXISTS oportunidades.criterio (
 tenant_id uuid NOT NULL,
 empresa_id uuid NOT NULL,
 id uuid NOT NULL,
 usuario_id text NOT NULL,
 payload jsonb NOT NULL,
 PRIMARY KEY (tenant_id, empresa_id, id)
);
CREATE INDEX IF NOT EXISTS criterio_usuario ON oportunidades.criterio (tenant_id, empresa_id, usuario_id);

-- Trilha de auditoria: só inclusão. O papel da aplicação não precisa de UPDATE/DELETE aqui.
CREATE TABLE IF NOT EXISTS oportunidades.auditoria (
 tenant_id uuid NOT NULL,
 empresa_id uuid NOT NULL,
 id uuid NOT NULL,
 oportunidade_id uuid,
 em timestamptz NOT NULL,
 payload jsonb NOT NULL,
 PRIMARY KEY (tenant_id, empresa_id, id)
);
CREATE INDEX IF NOT EXISTS auditoria_oportunidade ON oportunidades.auditoria (tenant_id, empresa_id, oportunidade_id, em);

ALTER TABLE oportunidades.oportunidade ENABLE ROW LEVEL SECURITY;
ALTER TABLE oportunidades.oportunidade FORCE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON oportunidades.oportunidade
 USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
 WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);

ALTER TABLE oportunidades.lote_importacao ENABLE ROW LEVEL SECURITY;
ALTER TABLE oportunidades.lote_importacao FORCE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON oportunidades.lote_importacao
 USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
 WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);

ALTER TABLE oportunidades.criterio ENABLE ROW LEVEL SECURITY;
ALTER TABLE oportunidades.criterio FORCE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON oportunidades.criterio
 USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
 WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);

ALTER TABLE oportunidades.auditoria ENABLE ROW LEVEL SECURITY;
ALTER TABLE oportunidades.auditoria FORCE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON oportunidades.auditoria
 USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
 WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);

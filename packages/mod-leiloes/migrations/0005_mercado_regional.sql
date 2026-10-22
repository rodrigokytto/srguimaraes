CREATE SCHEMA IF NOT EXISTS leiloes;
CREATE TABLE IF NOT EXISTS leiloes.registro (
 tenant_id uuid NOT NULL,
 tipo text NOT NULL,
 id text NOT NULL,
 empresa_id uuid,
 payload jsonb NOT NULL,
 atualizado_em timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (tenant_id, tipo, id)
);
CREATE INDEX IF NOT EXISTS registro_empresa ON leiloes.registro (tenant_id, empresa_id, tipo);
ALTER TABLE leiloes.registro ENABLE ROW LEVEL SECURITY;
ALTER TABLE leiloes.registro FORCE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON leiloes.registro
 USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
 WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);

-- Compatibilidade com a coleta regional já publicada. Não remove nem reescreve a origem.
INSERT INTO leiloes.registro (tenant_id,tipo,id,empresa_id,payload,atualizado_em)
SELECT tenant_id,tipo,id,empresa_id,payload,atualizado_em FROM integracoes.registro
WHERE tipo IN ('radar_anuncio','radar_execucao','radar_importacao','radar_grafo')
ON CONFLICT (tenant_id,tipo,id) DO NOTHING;

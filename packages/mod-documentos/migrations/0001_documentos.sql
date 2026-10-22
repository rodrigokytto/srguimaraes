-- Módulo documentos: schema próprio, RLS por tenant.
-- Só metadados, campos extraídos, revisão, trilha e retenção. O arquivo fica no armazenamento privado
-- (Cloud Storage sem acesso público), nunca nesta tabela.
CREATE SCHEMA IF NOT EXISTS documentos;

CREATE TABLE IF NOT EXISTS documentos.registro (
 tenant_id uuid NOT NULL,
 tipo text NOT NULL,
 id text NOT NULL,
 empresa_id uuid,
 payload jsonb NOT NULL,
 atualizado_em timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (tenant_id, tipo, id),
 -- Receita e laudo são dado de saúde: ficam na ótica, nunca aqui.
 CONSTRAINT registro_sem_saude CHECK (NOT (payload ->> 'tipo' IN ('receita', 'receita_oftalmologica', 'laudo_medico')))
);
CREATE INDEX IF NOT EXISTS registro_empresa ON documentos.registro (tenant_id, empresa_id, tipo);
ALTER TABLE documentos.registro ENABLE ROW LEVEL SECURITY;
ALTER TABLE documentos.registro FORCE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON documentos.registro
 USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
 WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);

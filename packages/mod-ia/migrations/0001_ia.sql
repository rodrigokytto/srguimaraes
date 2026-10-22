-- Cérebro e IA: chamadas, agregados diários, rastros, instruções, avaliações, arena, moderação e caixa de aprovação.
-- Registro genérico por tipo (mesmo desenho de automacao.registro), isolado por tenant com RLS.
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
CREATE INDEX IF NOT EXISTS registro_tipo_data ON ia.registro (tenant_id, tipo, atualizado_em);
ALTER TABLE ia.registro ENABLE ROW LEVEL SECURITY;
ALTER TABLE ia.registro FORCE ROW LEVEL SECURITY;
-- A tabela pode já existir com esta mesma política (versão anterior do Cérebro em produção):
-- só cria a política quando ela ainda não existe, sem duplicar nem afrouxar o isolamento.
DO $$
BEGIN
 IF NOT EXISTS (
  SELECT 1 FROM pg_policies WHERE schemaname = 'ia' AND tablename = 'registro' AND policyname = 'isolamento_tenant'
 ) THEN
  CREATE POLICY isolamento_tenant ON ia.registro
   USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
   WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);
 END IF;
END $$;

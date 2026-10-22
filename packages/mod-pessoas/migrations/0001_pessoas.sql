-- Módulo pessoas: as tabelas do cadastro original (src/schema.ts), que ainda não tinham migration.
CREATE SCHEMA IF NOT EXISTS pessoas;

DO $$ BEGIN
 CREATE TYPE pessoas.tipo_pessoa AS ENUM ('PF', 'PJ');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
 CREATE TYPE pessoas.tipo_contato AS ENUM ('whatsapp', 'celular', 'fixo', 'email');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
 CREATE TYPE pessoas.papel_vinculo AS ENUM ('cliente', 'fornecedor', 'proprietario', 'inquilino', 'fiador', 'comprador_unidade', 'corretor_parceiro', 'empreiteiro');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Dados de saúde (receita oftalmológica) nunca entram neste schema: ficam isolados no schema otica.
CREATE TABLE IF NOT EXISTS pessoas.pessoa (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 tenant_id uuid NOT NULL,
 tipo pessoas.tipo_pessoa NOT NULL,
 nome text NOT NULL,
 documento text,
 nascimento date,
 id_global uuid,
 criado_em timestamptz NOT NULL DEFAULT now(),
 atualizado_em timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS pessoa_documento_unico ON pessoas.pessoa (tenant_id, documento);
CREATE INDEX IF NOT EXISTS pessoa_id_global ON pessoas.pessoa (id_global);
ALTER TABLE pessoas.pessoa ENABLE ROW LEVEL SECURITY;
ALTER TABLE pessoas.pessoa FORCE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON pessoas.pessoa
 USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
 WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);

CREATE TABLE IF NOT EXISTS pessoas.contato (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 tenant_id uuid NOT NULL,
 pessoa_id uuid NOT NULL REFERENCES pessoas.pessoa (id),
 tipo pessoas.tipo_contato NOT NULL,
 valor text NOT NULL,
 criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS contato_valor ON pessoas.contato (tenant_id, valor);
ALTER TABLE pessoas.contato ENABLE ROW LEVEL SECURITY;
ALTER TABLE pessoas.contato FORCE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON pessoas.contato
 USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
 WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);

CREATE TABLE IF NOT EXISTS pessoas.vinculo (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 tenant_id uuid NOT NULL,
 pessoa_id uuid NOT NULL REFERENCES pessoas.pessoa (id),
 empresa_id uuid NOT NULL,
 papel pessoas.papel_vinculo NOT NULL,
 desde timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS vinculo_unico ON pessoas.vinculo (pessoa_id, empresa_id, papel);
ALTER TABLE pessoas.vinculo ENABLE ROW LEVEL SECURITY;
ALTER TABLE pessoas.vinculo FORCE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON pessoas.vinculo
 USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
 WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);

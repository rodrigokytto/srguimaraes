CREATE SCHEMA IF NOT EXISTS pessoas;
DO $$ BEGIN CREATE TYPE pessoas.tipo_pessoa AS ENUM ('PF','PJ'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE pessoas.tipo_contato AS ENUM ('whatsapp','celular','fixo','email'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE pessoas.papel_vinculo AS ENUM ('cliente','fornecedor','proprietario','inquilino','fiador','comprador_unidade','corretor_parceiro','empreiteiro'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE TABLE IF NOT EXISTS pessoas.pessoa(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),tenant_id uuid NOT NULL,tipo pessoas.tipo_pessoa NOT NULL,nome text NOT NULL,documento text,nascimento date,id_global uuid,criado_em timestamptz NOT NULL DEFAULT now(),atualizado_em timestamptz NOT NULL DEFAULT now(),UNIQUE(tenant_id,id));
CREATE UNIQUE INDEX IF NOT EXISTS pessoa_documento_unico ON pessoas.pessoa(tenant_id,documento);
CREATE INDEX IF NOT EXISTS pessoa_id_global ON pessoas.pessoa(id_global);
CREATE TABLE IF NOT EXISTS pessoas.contato(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),tenant_id uuid NOT NULL,pessoa_id uuid NOT NULL REFERENCES pessoas.pessoa(id),tipo pessoas.tipo_contato NOT NULL,valor text NOT NULL,criado_em timestamptz NOT NULL DEFAULT now(),FOREIGN KEY(tenant_id,pessoa_id) REFERENCES pessoas.pessoa(tenant_id,id));
CREATE INDEX IF NOT EXISTS contato_valor ON pessoas.contato(tenant_id,valor);
CREATE TABLE IF NOT EXISTS pessoas.vinculo(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),tenant_id uuid NOT NULL,pessoa_id uuid NOT NULL REFERENCES pessoas.pessoa(id),empresa_id uuid NOT NULL,papel pessoas.papel_vinculo NOT NULL,desde timestamptz NOT NULL DEFAULT now(),FOREIGN KEY(tenant_id,pessoa_id) REFERENCES pessoas.pessoa(tenant_id,id));
CREATE UNIQUE INDEX IF NOT EXISTS vinculo_unico ON pessoas.vinculo(pessoa_id,empresa_id,papel);
DO $$ DECLARE tabela text; BEGIN FOREACH tabela IN ARRAY ARRAY['pessoa','contato','vinculo'] LOOP
 EXECUTE format('ALTER TABLE pessoas.%I ENABLE ROW LEVEL SECURITY',tabela);
 EXECUTE format('ALTER TABLE pessoas.%I FORCE ROW LEVEL SECURITY',tabela);
 BEGIN
 EXECUTE format('CREATE POLICY isolamento_tenant ON pessoas.%I USING(tenant_id=nullif(current_setting(''app.tenant_id'',true),'''')::uuid) WITH CHECK(tenant_id=nullif(current_setting(''app.tenant_id'',true),'''')::uuid)',tabela);
 EXCEPTION WHEN duplicate_object THEN NULL; END;
 BEGIN
 EXECUTE format('CREATE POLICY barreira_tenant ON pessoas.%I AS RESTRICTIVE USING(tenant_id=nullif(current_setting(''app.tenant_id'',true),'''')::uuid) WITH CHECK(tenant_id=nullif(current_setting(''app.tenant_id'',true),'''')::uuid)',tabela);
 EXCEPTION WHEN duplicate_object THEN NULL; END;
END LOOP; END $$;

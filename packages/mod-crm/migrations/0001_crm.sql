CREATE SCHEMA IF NOT EXISTS crm;
DO $$ BEGIN CREATE TYPE crm.origem_oportunidade AS ENUM ('whatsapp','portal','site','indicacao','loja','cross_sell','agente','carteira'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE crm.tipo_atividade AS ENUM ('mensagem_whatsapp','ligacao','visita','email','reuniao','proposta','nota'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE TABLE IF NOT EXISTS crm.funil(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),tenant_id uuid NOT NULL,empresa_id uuid NOT NULL,nome text NOT NULL,etapas jsonb NOT NULL,criado_em timestamptz NOT NULL DEFAULT now(),UNIQUE(tenant_id,id));
CREATE TABLE IF NOT EXISTS crm.oportunidade(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),tenant_id uuid NOT NULL,empresa_id uuid NOT NULL,funil_id uuid NOT NULL REFERENCES crm.funil(id),etapa text NOT NULL,pessoa_id uuid NOT NULL,titulo text NOT NULL,origem crm.origem_oportunidade NOT NULL,item_ref text,valor_estimado numeric(14,2),score_propensao real,momento_ideal_em timestamptz,proxima_acao text,proxima_acao_em timestamptz,responsavel_id uuid,criado_em timestamptz NOT NULL DEFAULT now(),atualizado_em timestamptz NOT NULL DEFAULT now(),FOREIGN KEY(tenant_id,funil_id) REFERENCES crm.funil(tenant_id,id));
CREATE INDEX IF NOT EXISTS oportunidade_pessoa ON crm.oportunidade(tenant_id,pessoa_id);
CREATE INDEX IF NOT EXISTS oportunidade_proxima_acao ON crm.oportunidade(proxima_acao_em);
CREATE TABLE IF NOT EXISTS crm.atividade(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),tenant_id uuid NOT NULL,pessoa_id uuid NOT NULL,oportunidade_id uuid,empresa_id uuid NOT NULL,tipo crm.tipo_atividade NOT NULL,ativa boolean NOT NULL DEFAULT true,resumo text,autor text NOT NULL,ocorrida_em timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS atividade_pessoa_data ON crm.atividade(tenant_id,pessoa_id,ocorrida_em);
DO $$ DECLARE tabela text; BEGIN FOREACH tabela IN ARRAY ARRAY['funil','oportunidade','atividade'] LOOP
 EXECUTE format('ALTER TABLE crm.%I ENABLE ROW LEVEL SECURITY',tabela);
 EXECUTE format('ALTER TABLE crm.%I FORCE ROW LEVEL SECURITY',tabela);
 EXECUTE format('CREATE POLICY isolamento_tenant ON crm.%I USING(tenant_id=nullif(current_setting(''app.tenant_id'',true),'''')::uuid) WITH CHECK(tenant_id=nullif(current_setting(''app.tenant_id'',true),'''')::uuid)',tabela);
 EXECUTE format('CREATE POLICY barreira_tenant ON crm.%I AS RESTRICTIVE USING(tenant_id=nullif(current_setting(''app.tenant_id'',true),'''')::uuid) WITH CHECK(tenant_id=nullif(current_setting(''app.tenant_id'',true),'''')::uuid)',tabela);
END LOOP; END $$;

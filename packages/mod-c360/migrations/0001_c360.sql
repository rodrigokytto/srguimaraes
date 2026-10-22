-- Cliente 360 do grupo: schema próprio, RLS por tenant em todas as tabelas.
-- Receita oftalmológica (dado de saúde) nunca entra aqui: fica isolada no schema otica.
CREATE SCHEMA IF NOT EXISTS c360;

-- Tabelas de histórico são só de inserção: julgamentos, eventos de unificação, linha do tempo e consentimentos.
CREATE OR REPLACE FUNCTION c360.somente_insercao() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'c360.%: histórico só aceita inserção', TG_TABLE_NAME;
END;
$$;

-- Pessoa do grupo. O id nunca é reaproveitado: quem é unificada fica com status 'unificada' e aponta o destino.
CREATE TABLE IF NOT EXISTS c360.pessoa (
 tenant_id uuid NOT NULL,
 id uuid NOT NULL,
 status text NOT NULL CHECK (status IN ('ativa', 'unificada', 'aposentada')),
 unificada_em uuid,
 -- Campos consolidados, cada um com a origem (registro, empresa, sistema, tipo de fonte, data).
 consolidado jsonb NOT NULL,
 qualidade smallint NOT NULL CHECK (qualidade BETWEEN 0 AND 100),
 criada_em timestamptz NOT NULL,
 atualizada_em timestamptz NOT NULL,
 PRIMARY KEY (tenant_id, id),
 CONSTRAINT pessoa_unificada_tem_destino CHECK ((status = 'unificada') = (unificada_em IS NOT NULL))
);

-- Cadastro bruto de cada sistema de cada empresa, com as chaves normalizadas usadas na unificação.
CREATE TABLE IF NOT EXISTS c360.registro_fonte (
 tenant_id uuid NOT NULL,
 id uuid NOT NULL,
 empresa_id uuid NOT NULL,
 sistema text NOT NULL,
 id_externo text NOT NULL,
 tipo_fonte text NOT NULL CHECK (tipo_fonte IN ('cadastro_verificado', 'contrato', 'venda', 'importacao', 'lead_site', 'visitante')),
 nome text NOT NULL,
 documento text,
 nascimento date,
 emails text[] NOT NULL DEFAULT '{}',
 telefones text[] NOT NULL DEFAULT '{}',
 endereco text,
 chaves jsonb NOT NULL,
 chave_documento text GENERATED ALWAYS AS (chaves ->> 'documento') STORED,
 chave_fonetica text GENERATED ALWAYS AS (chaves ->> 'fonetica') STORED,
 pessoa_id uuid,
 recebido_em timestamptz NOT NULL,
 atualizado_em timestamptz NOT NULL,
 PRIMARY KEY (tenant_id, id),
 UNIQUE (tenant_id, empresa_id, sistema, id_externo),
 FOREIGN KEY (tenant_id, pessoa_id) REFERENCES c360.pessoa (tenant_id, id)
);
CREATE INDEX IF NOT EXISTS registro_pessoa ON c360.registro_fonte (tenant_id, pessoa_id);
CREATE INDEX IF NOT EXISTS registro_documento ON c360.registro_fonte (tenant_id, chave_documento);
CREATE INDEX IF NOT EXISTS registro_fonetica ON c360.registro_fonte (tenant_id, chave_fonetica text_pattern_ops);

-- Identidades de cada registro (documento, e-mail, telefone) com força e verificação.
CREATE TABLE IF NOT EXISTS c360.identidade (
 tenant_id uuid NOT NULL,
 registro_id uuid NOT NULL,
 tipo text NOT NULL CHECK (tipo IN ('documento', 'email', 'telefone')),
 valor text NOT NULL,
 forca text NOT NULL CHECK (forca IN ('forte', 'media', 'fraca')),
 verificada boolean NOT NULL DEFAULT false,
 PRIMARY KEY (tenant_id, registro_id, tipo, valor),
 FOREIGN KEY (tenant_id, registro_id) REFERENCES c360.registro_fonte (tenant_id, id)
);
CREATE INDEX IF NOT EXISTS identidade_valor ON c360.identidade (tenant_id, tipo, valor);

-- Papel do registro em cada empresa (cliente da ótica, locatário, proprietário, fiador, comprador…).
CREATE TABLE IF NOT EXISTS c360.vinculo_empresa (
 tenant_id uuid NOT NULL,
 registro_id uuid NOT NULL,
 empresa_id uuid NOT NULL,
 papel text NOT NULL,
 desde timestamptz NOT NULL,
 PRIMARY KEY (tenant_id, registro_id, papel),
 FOREIGN KEY (tenant_id, registro_id) REFERENCES c360.registro_fonte (tenant_id, id)
);

-- Julgamentos par a par (mesma / não é / incerto). Só inserção: o último humano vale.
CREATE TABLE IF NOT EXISTS c360.julgamento_par (
 tenant_id uuid NOT NULL,
 id uuid NOT NULL,
 registro_a uuid NOT NULL,
 registro_b uuid NOT NULL,
 decisao text NOT NULL CHECK (decisao IN ('mesma', 'nao_e', 'incerto')),
 origem text NOT NULL CHECK (origem IN ('regra', 'modelo', 'splink', 'humano')),
 probabilidade numeric(4, 3),
 motivo text NOT NULL,
 autor text NOT NULL,
 em timestamptz NOT NULL,
 PRIMARY KEY (tenant_id, id),
 CONSTRAINT julgamento_par_ordenado CHECK (registro_a < registro_b)
);
CREATE INDEX IF NOT EXISTS julgamento_par_par ON c360.julgamento_par (tenant_id, registro_a, registro_b, em);

-- Unir, separar e reatribuir: trilha de cada mudança de pessoa, base do "desfazer".
CREATE TABLE IF NOT EXISTS c360.evento_unificacao (
 tenant_id uuid NOT NULL,
 id uuid NOT NULL,
 tipo text NOT NULL CHECK (tipo IN ('unir', 'separar', 'reatribuir')),
 pessoa_id uuid NOT NULL,
 pessoas_anteriores uuid[] NOT NULL,
 registros uuid[] NOT NULL,
 julgamentos uuid[] NOT NULL,
 motivo text NOT NULL,
 autor text NOT NULL,
 em timestamptz NOT NULL,
 PRIMARY KEY (tenant_id, id)
);
CREATE INDEX IF NOT EXISTS evento_unificacao_pessoa ON c360.evento_unificacao (tenant_id, pessoa_id, em);
CREATE INDEX IF NOT EXISTS evento_unificacao_anteriores ON c360.evento_unificacao USING gin (pessoas_anteriores);

-- Linha do tempo (contrato identify/track/alias), presa ao registro de origem: segue o registro
-- quando pessoas se unem ou se separam. Particionada por mês; a partição padrão recebe o que
-- ainda não tem mês criado (em produção, um job do pg_cron cria as partições mensais).
CREATE TABLE IF NOT EXISTS c360.evento (
 tenant_id uuid NOT NULL,
 id uuid NOT NULL,
 registro_id uuid NOT NULL,
 empresa_id uuid NOT NULL,
 contrato text NOT NULL CHECK (contrato IN ('identify', 'track', 'alias')),
 tipo text NOT NULL,
 titulo text NOT NULL,
 propriedades jsonb NOT NULL DEFAULT '{}',
 valor_centavos bigint,
 em timestamptz NOT NULL,
 PRIMARY KEY (tenant_id, id, em),
 -- A receita nunca vira evento: nem pelo tipo, nem por campos no primeiro nível das propriedades.
 CONSTRAINT evento_sem_receita CHECK (
  tipo !~* '(receita|grau|prescri)'
  AND NOT (propriedades ?| ARRAY['receita', 'olho_direito', 'olho_esquerdo', 'esferico', 'cilindrico', 'eixo', 'adicao', 'dnp', 'grau'])
 )
) PARTITION BY RANGE (em);
CREATE TABLE IF NOT EXISTS c360.evento_padrao PARTITION OF c360.evento DEFAULT;
CREATE INDEX IF NOT EXISTS evento_registro ON c360.evento (tenant_id, registro_id, em DESC);

-- Consentimento por finalidade, empresa e canal, com recibo (ISO/IEC TS 27560, W3C DPV). Só inserção:
-- revogar é um novo registro. Nunca é herdado entre empresas numa unificação.
CREATE TABLE IF NOT EXISTS c360.consentimento (
 tenant_id uuid NOT NULL,
 id uuid NOT NULL,
 registro_id uuid NOT NULL,
 empresa_id uuid NOT NULL,
 finalidade text NOT NULL,
 canal text NOT NULL,
 status text NOT NULL CHECK (status IN ('concedido', 'revogado')),
 recibo jsonb NOT NULL,
 em timestamptz NOT NULL,
 PRIMARY KEY (tenant_id, id),
 FOREIGN KEY (tenant_id, registro_id) REFERENCES c360.registro_fonte (tenant_id, id)
);
CREATE INDEX IF NOT EXISTS consentimento_registro ON c360.consentimento (tenant_id, registro_id, empresa_id, finalidade, canal, em);

-- Família e relações (cônjuge na escritura, dependentes, fiador, sócio), presas aos registros.
CREATE TABLE IF NOT EXISTS c360.relacionamento (
 tenant_id uuid NOT NULL,
 id uuid NOT NULL,
 registro_origem uuid NOT NULL,
 registro_destino uuid NOT NULL,
 tipo text NOT NULL CHECK (tipo IN ('conjuge', 'dependente', 'fiador_de', 'socio')),
 fonte text NOT NULL,
 em timestamptz NOT NULL,
 PRIMARY KEY (tenant_id, id),
 CONSTRAINT relacionamento_distinto CHECK (registro_origem <> registro_destino)
);

-- Segmentos com regra em JsonLogic.
CREATE TABLE IF NOT EXISTS c360.segmento (
 tenant_id uuid NOT NULL,
 id uuid NOT NULL,
 nome text NOT NULL,
 descricao text NOT NULL DEFAULT '',
 regra jsonb NOT NULL,
 autor text NOT NULL,
 atualizado_em timestamptz NOT NULL,
 PRIMARY KEY (tenant_id, id)
);

-- Scores e próximas ações, sempre com três motivos legíveis.
CREATE TABLE IF NOT EXISTS c360.score (
 tenant_id uuid NOT NULL,
 pessoa_id uuid NOT NULL,
 tipo text NOT NULL,
 valor numeric NOT NULL,
 rotulo text NOT NULL,
 motivos text[] NOT NULL CHECK (cardinality(motivos) = 3),
 calculado_em timestamptz NOT NULL,
 PRIMARY KEY (tenant_id, pessoa_id, tipo)
);

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['pessoa', 'registro_fonte', 'identidade', 'vinculo_empresa', 'julgamento_par',
    'evento_unificacao', 'evento', 'evento_padrao', 'consentimento', 'relacionamento', 'segmento', 'score'] LOOP
    EXECUTE format('ALTER TABLE c360.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE c360.%I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS isolamento_tenant ON c360.%I', t);
    EXECUTE format($p$CREATE POLICY isolamento_tenant ON c360.%I
      USING (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
      WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)$p$, t);
  END LOOP;
  FOREACH t IN ARRAY ARRAY['julgamento_par', 'evento_unificacao', 'evento', 'consentimento'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS somente_insercao ON c360.%I', t);
    EXECUTE format('CREATE TRIGGER somente_insercao BEFORE UPDATE OR DELETE ON c360.%I
      FOR EACH ROW EXECUTE FUNCTION c360.somente_insercao()', t);
  END LOOP;
END $$;

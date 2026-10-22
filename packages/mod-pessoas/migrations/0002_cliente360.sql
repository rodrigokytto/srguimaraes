-- Cliente 360 do grupo (docs/CLIENTE-360.md). Todas as tabelas com tenant_id e RLS por tenant.
-- Receita oftalmológica e qualquer dado de saúde ficam FORA deste schema (barreiras abaixo).

-- Pessoa consolidada: id estável, nunca reaproveitado; cada campo guarda a origem (campos).
ALTER TABLE pessoas.pessoa ADD COLUMN IF NOT EXISTS nome_normalizado text NOT NULL DEFAULT '';
ALTER TABLE pessoas.pessoa ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'ativa'
 CHECK (status IN ('ativa', 'fundida', 'anonimizada'));
ALTER TABLE pessoas.pessoa ADD COLUMN IF NOT EXISTS fundida_em uuid;
ALTER TABLE pessoas.pessoa ADD COLUMN IF NOT EXISTS campos jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE pessoas.pessoa ADD COLUMN IF NOT EXISTS qualidade integer NOT NULL DEFAULT 0;
-- Documento divergente entre cadastros é pendência, não erro: o índice deixa de ser único.
DROP INDEX IF EXISTS pessoas.pessoa_documento_unico;
CREATE INDEX IF NOT EXISTS pessoa_documento ON pessoas.pessoa (tenant_id, documento);
CREATE INDEX IF NOT EXISTS pessoa_nome_normalizado ON pessoas.pessoa (tenant_id, nome_normalizado);

-- Pessoa fundida não volta a ser usada: o id fica só como redirecionamento (fundida_em).
CREATE OR REPLACE FUNCTION pessoas.manter_fundida() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF OLD.status = 'fundida' AND NEW.status <> 'fundida' THEN
  RAISE EXCEPTION 'Pessoa fundida não pode ser reativada (id nunca é reaproveitado).';
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS pessoa_manter_fundida ON pessoas.pessoa;
CREATE TRIGGER pessoa_manter_fundida BEFORE UPDATE ON pessoas.pessoa FOR EACH ROW EXECUTE FUNCTION pessoas.manter_fundida();

-- Linhas que são prova (julgamentos, consentimentos, auditoria) nunca mudam nem somem.
CREATE OR REPLACE FUNCTION pessoas.somente_acrescentar() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 RAISE EXCEPTION 'A tabela %.% só aceita novas linhas.', TG_TABLE_SCHEMA, TG_TABLE_NAME;
END $$;

-- Cadastro bruto de cada sistema de cada empresa, com as chaves normalizadas para a unificação.
CREATE TABLE IF NOT EXISTS pessoas.registro_fonte (
 id uuid PRIMARY KEY,
 tenant_id uuid NOT NULL,
 pessoa_id uuid REFERENCES pessoas.pessoa (id),
 empresa_id uuid NOT NULL,
 empresa_tipo text NOT NULL CHECK (empresa_tipo IN ('imobiliaria', 'otica', 'construtora', 'outra')),
 empresa_nome text NOT NULL,
 sistema text NOT NULL,
 id_externo text NOT NULL,
 tipo text NOT NULL CHECK (tipo IN ('PF', 'PJ')),
 nome text NOT NULL,
 nome_normalizado text NOT NULL,
 chave_fonetica text NOT NULL,
 chave_bloco text NOT NULL,
 documento text,
 nascimento text CHECK (nascimento IS NULL OR nascimento ~ '^\d{4}-\d{2}-\d{2}$'),
 emails jsonb NOT NULL DEFAULT '[]'::jsonb,
 telefones jsonb NOT NULL DEFAULT '[]'::jsonb,
 endereco jsonb,
 chave_endereco text,
 recebido_em timestamptz NOT NULL DEFAULT now(),
 atualizado_em timestamptz NOT NULL DEFAULT now(),
 anonimizado_em timestamptz,
 UNIQUE (tenant_id, empresa_id, sistema, id_externo)
);
CREATE INDEX IF NOT EXISTS registro_fonte_pessoa ON pessoas.registro_fonte (tenant_id, pessoa_id);
CREATE INDEX IF NOT EXISTS registro_fonte_bloco ON pessoas.registro_fonte (tenant_id, chave_bloco);
CREATE INDEX IF NOT EXISTS registro_fonte_endereco ON pessoas.registro_fonte (tenant_id, chave_endereco);
CREATE INDEX IF NOT EXISTS registro_fonte_documento ON pessoas.registro_fonte (tenant_id, documento);

-- Identidades (CPF/CNPJ, e-mail, telefone) com força e verificação, sempre presas ao cadastro de origem.
CREATE TABLE IF NOT EXISTS pessoas.identidade (
 id uuid PRIMARY KEY,
 tenant_id uuid NOT NULL,
 registro_id uuid NOT NULL REFERENCES pessoas.registro_fonte (id),
 tipo text NOT NULL CHECK (tipo IN ('cpf', 'cnpj', 'email', 'telefone')),
 valor text NOT NULL,
 forca text NOT NULL CHECK (forca IN ('forte', 'media', 'fraca')),
 verificada boolean NOT NULL DEFAULT false,
 descartavel boolean NOT NULL DEFAULT false,
 criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS identidade_valor ON pessoas.identidade (tenant_id, tipo, valor);
CREATE INDEX IF NOT EXISTS identidade_registro ON pessoas.identidade (tenant_id, registro_id);

-- Papel da pessoa em cada empresa do grupo.
CREATE TABLE IF NOT EXISTS pessoas.vinculo_empresa (
 id uuid PRIMARY KEY,
 tenant_id uuid NOT NULL,
 registro_id uuid NOT NULL REFERENCES pessoas.registro_fonte (id),
 empresa_id uuid NOT NULL,
 papel text NOT NULL CHECK (papel IN ('cliente_otica', 'locatario', 'proprietario', 'fiador', 'comprador', 'cliente_construtora', 'cliente', 'fornecedor')),
 desde timestamptz NOT NULL DEFAULT now(),
 ate timestamptz,
 UNIQUE (tenant_id, registro_id, empresa_id, papel)
);

-- Julgamentos par a par (mesma / não é / incerto) por regra, modelo ou pessoa da equipe.
CREATE TABLE IF NOT EXISTS pessoas.julgamento_par (
 id uuid PRIMARY KEY,
 tenant_id uuid NOT NULL,
 registro_a uuid NOT NULL REFERENCES pessoas.registro_fonte (id),
 registro_b uuid NOT NULL REFERENCES pessoas.registro_fonte (id),
 decisao text NOT NULL CHECK (decisao IN ('mesma', 'nao_e', 'incerto')),
 origem text NOT NULL CHECK (origem IN ('regra', 'modelo', 'humano')),
 autor text NOT NULL,
 motivo text NOT NULL,
 pontuacao real,
 detalhes jsonb NOT NULL DEFAULT '[]'::jsonb,
 criado_em timestamptz NOT NULL DEFAULT now(),
 CHECK (registro_a < registro_b)
);
CREATE INDEX IF NOT EXISTS julgamento_a ON pessoas.julgamento_par (tenant_id, registro_a);
CREATE INDEX IF NOT EXISTS julgamento_b ON pessoas.julgamento_par (tenant_id, registro_b);

-- Histórico de unir/separar/reatribuir, com o que mudou de dono (base do "desfazer").
CREATE TABLE IF NOT EXISTS pessoas.evento_unificacao (
 id uuid PRIMARY KEY,
 tenant_id uuid NOT NULL,
 tipo text NOT NULL CHECK (tipo IN ('unir', 'separar', 'reatribuir', 'anonimizar', 'desfazer')),
 pessoa_origem uuid,
 pessoa_destino uuid,
 registros jsonb NOT NULL DEFAULT '[]'::jsonb,
 restantes jsonb NOT NULL DEFAULT '[]'::jsonb,
 autor text NOT NULL,
 motivo text NOT NULL,
 julgamento_id uuid,
 desfaz_id uuid,
 contagens jsonb NOT NULL DEFAULT '{}'::jsonb,
 criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS evento_unificacao_origem ON pessoas.evento_unificacao (tenant_id, pessoa_origem);
CREATE INDEX IF NOT EXISTS evento_unificacao_destino ON pessoas.evento_unificacao (tenant_id, pessoa_destino);

-- Linha do tempo append-only (padrão message-db): o evento fica no cadastro de origem e acompanha
-- o cadastro quando ele é unido ou separado. Lista fechada de tipos e barreira contra texto de saúde.
CREATE TABLE IF NOT EXISTS pessoas.evento (
 id uuid PRIMARY KEY,
 tenant_id uuid NOT NULL,
 registro_id uuid NOT NULL REFERENCES pessoas.registro_fonte (id),
 empresa_id uuid NOT NULL,
 tipo text NOT NULL CHECK (tipo IN ('cadastro', 'compra', 'devolucao', 'pagamento', 'locacao_inicio', 'locacao_fim', 'visita', 'proposta', 'pedido_site', 'atendimento', 'contato_ativo', 'contato_recebido', 'os_entregue', 'obra_entrega')),
 ocorrido_em timestamptz NOT NULL,
 valor_centavos bigint,
 canal text,
 referencia text,
 resumo text CHECK (resumo IS NULL OR resumo !~* '(receita|dioptria|diagn[oó]stic|oftalm|laudo|miopia|astigmat|hipermetrop|presbiop|catarata|glaucoma)'),
 chave text,
 recebido_em timestamptz NOT NULL DEFAULT now(),
 UNIQUE (tenant_id, chave)
);
CREATE INDEX IF NOT EXISTS evento_registro ON pessoas.evento (tenant_id, registro_id, ocorrido_em);
-- Só o resumo pode ser apagado (anonimização); o resto do evento é imutável e nunca é removido.
CREATE OR REPLACE FUNCTION pessoas.evento_imutavel() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP = 'DELETE' THEN RAISE EXCEPTION 'Evento da linha do tempo não pode ser removido.'; END IF;
 IF NEW.resumo IS NOT NULL OR (to_jsonb(NEW) - 'resumo') <> (to_jsonb(OLD) - 'resumo') THEN
  RAISE EXCEPTION 'Evento da linha do tempo é imutável (só o resumo pode ser apagado na anonimização).';
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS evento_imutavel ON pessoas.evento;
CREATE TRIGGER evento_imutavel BEFORE UPDATE OR DELETE ON pessoas.evento FOR EACH ROW EXECUTE FUNCTION pessoas.evento_imutavel();

-- Consentimento por cadastro e empresa: nunca herdado entre empresas; histórico só cresce.
CREATE TABLE IF NOT EXISTS pessoas.consentimento (
 id uuid PRIMARY KEY,
 tenant_id uuid NOT NULL,
 registro_id uuid NOT NULL REFERENCES pessoas.registro_fonte (id),
 empresa_id uuid NOT NULL,
 finalidade text NOT NULL CHECK (finalidade IN ('atendimento', 'marketing_proprio', 'compartilhamento_grupo', 'analise_credito')),
 situacao text NOT NULL CHECK (situacao IN ('concedido', 'negado', 'revogado')),
 base_legal text NOT NULL,
 canal text NOT NULL,
 autor text NOT NULL,
 em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS consentimento_registro ON pessoas.consentimento (tenant_id, registro_id);

-- Segmentos em JsonLogic.
CREATE TABLE IF NOT EXISTS pessoas.segmento (
 id uuid PRIMARY KEY,
 tenant_id uuid NOT NULL,
 nome text NOT NULL,
 descricao text NOT NULL DEFAULT '',
 regra jsonb NOT NULL,
 ativo boolean NOT NULL DEFAULT true,
 autor text NOT NULL,
 atualizado_em timestamptz NOT NULL DEFAULT now()
);

-- Scores com motivos (RFM, propensões, churn), recalculados em lote (ver docs: job noturno pg_cron).
CREATE TABLE IF NOT EXISTS pessoas.score (
 tenant_id uuid NOT NULL,
 pessoa_id uuid NOT NULL,
 tipo text NOT NULL CHECK (tipo IN ('rfm', 'recompra_otica', 'compra_locacao', 'risco_churn')),
 escopo text NOT NULL,
 valor real NOT NULL,
 faixa text NOT NULL,
 motivos jsonb NOT NULL,
 detalhes jsonb NOT NULL DEFAULT '{}'::jsonb,
 calculado_em timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (tenant_id, pessoa_id, tipo, escopo)
);

-- Auditoria de quem abriu, exportou ou anonimizou o perfil.
CREATE TABLE IF NOT EXISTS pessoas.acesso_perfil (
 id uuid PRIMARY KEY,
 tenant_id uuid NOT NULL,
 pessoa_id uuid NOT NULL,
 autor text NOT NULL,
 acao text NOT NULL CHECK (acao IN ('abrir', 'exportar', 'anonimizar', 'ferramenta_agente')),
 completo boolean NOT NULL DEFAULT false,
 em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS acesso_perfil_pessoa ON pessoas.acesso_perfil (tenant_id, pessoa_id, em);

DO $$
DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['registro_fonte', 'identidade', 'vinculo_empresa', 'julgamento_par', 'evento_unificacao', 'evento', 'consentimento', 'segmento', 'score', 'acesso_perfil'] LOOP
  EXECUTE format('ALTER TABLE pessoas.%I ENABLE ROW LEVEL SECURITY', t);
  EXECUTE format('ALTER TABLE pessoas.%I FORCE ROW LEVEL SECURITY', t);
  EXECUTE format('DROP POLICY IF EXISTS isolamento_tenant ON pessoas.%I', t);
  EXECUTE format($p$CREATE POLICY isolamento_tenant ON pessoas.%I
   USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
   WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid)$p$, t);
 END LOOP;
 FOREACH t IN ARRAY ARRAY['julgamento_par', 'evento_unificacao', 'consentimento', 'acesso_perfil'] LOOP
  EXECUTE format('DROP TRIGGER IF EXISTS somente_acrescentar ON pessoas.%I', t);
  EXECUTE format('CREATE TRIGGER somente_acrescentar BEFORE UPDATE OR DELETE ON pessoas.%I FOR EACH ROW EXECUTE FUNCTION pessoas.somente_acrescentar()', t);
 END LOOP;
END $$;

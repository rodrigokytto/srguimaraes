-- Módulo construtora: schema próprio, RLS por tenant em todas as tabelas.
CREATE SCHEMA IF NOT EXISTS construtora;

-- Registros operacionais (obras, orçamentos, cronogramas, diários, medições, compras, unidades,
-- propostas, recebíveis e índices INCC), no mesmo formato dos demais módulos.
CREATE TABLE IF NOT EXISTS construtora.registro (
 tenant_id uuid NOT NULL,
 tipo text NOT NULL,
 id text NOT NULL,
 empresa_id uuid,
 payload jsonb NOT NULL,
 atualizado_em timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (tenant_id, tipo, id)
);
CREATE INDEX IF NOT EXISTS registro_empresa ON construtora.registro (tenant_id, empresa_id, tipo);
ALTER TABLE construtora.registro ENABLE ROW LEVEL SECURITY;
ALTER TABLE construtora.registro FORCE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON construtora.registro
 USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
 WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);

-- Catálogo de referência SINAPI importado por UF, mês e regime de desoneração.
-- Tabela própria: milhares de linhas por referência, consultadas por código e descrição.
CREATE TABLE IF NOT EXISTS construtora.sinapi_item (
 tenant_id uuid NOT NULL,
 uf char(2) NOT NULL,
 mes char(7) NOT NULL,
 desoneracao text NOT NULL CHECK (desoneracao IN ('desonerado', 'nao_desonerado')),
 codigo text NOT NULL,
 tipo text NOT NULL CHECK (tipo IN ('insumo', 'composicao')),
 descricao text NOT NULL,
 unidade text NOT NULL,
 preco_centavos bigint NOT NULL CHECK (preco_centavos >= 0),
 importado_em timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (tenant_id, uf, mes, desoneracao, codigo),
 CONSTRAINT sinapi_mes CHECK (mes ~ '^\d{4}-(0[1-9]|1[0-2])$')
);
CREATE INDEX IF NOT EXISTS sinapi_item_descricao ON construtora.sinapi_item (tenant_id, uf, mes, desoneracao, lower(descricao));
ALTER TABLE construtora.sinapi_item ENABLE ROW LEVEL SECURITY;
ALTER TABLE construtora.sinapi_item FORCE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON construtora.sinapi_item
 USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
 WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);

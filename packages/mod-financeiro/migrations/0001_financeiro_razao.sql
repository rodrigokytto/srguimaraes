-- 0001_financeiro_razao.sql: Estrutura do ERP Financeiro, Razão Único, Conciliação e Tesouraria
CREATE SCHEMA IF NOT EXISTS financeiro;

DO $$ BEGIN CREATE TYPE financeiro.tipo_lancamento AS ENUM ('receita', 'despesa'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE financeiro.status_lancamento AS ENUM ('pendente', 'pago', 'cancelado'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE financeiro.natureza_lancamento AS ENUM ('avulso', 'pagar', 'receber'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE financeiro.grupo_dre AS ENUM ('receita_bruta', 'deducao', 'cmv', 'operacional', 'pessoal', 'financeiro', 'impostos', 'investimento', 'outros'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE financeiro.contraparte_tipo AS ENUM ('cliente', 'fornecedor', 'funcionario', 'outro'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE financeiro.status_extrato_linha AS ENUM ('pendente', 'conciliado', 'ignorado'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE financeiro.status_malote AS ENUM ('aberto', 'em_custodia', 'depositado', 'conferido'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 1. Contas Bancárias
CREATE TABLE IF NOT EXISTS financeiro.fin_contas_bancarias (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  empresa_id uuid NOT NULL,
  loja_id uuid,
  nome text NOT NULL,
  banco text,
  agencia text,
  conta text,
  pix_chave text,
  ativo boolean NOT NULL DEFAULT true,
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_fin_contas_tenant_emp ON financeiro.fin_contas_bancarias (tenant_id, empresa_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_fin_conta_banco ON financeiro.fin_contas_bancarias (tenant_id, empresa_id, COALESCE(banco, ''), COALESCE(agencia, ''), COALESCE(conta, ''));

-- 2. Centros de Custo
CREATE TABLE IF NOT EXISTS financeiro.fin_centros_custo (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  empresa_id uuid NOT NULL,
  codigo text NOT NULL,
  nome text NOT NULL,
  ativo boolean NOT NULL DEFAULT true,
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_fin_centros_tenant_emp ON financeiro.fin_centros_custo (tenant_id, empresa_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_fin_centro_codigo ON financeiro.fin_centros_custo (tenant_id, empresa_id, codigo);

-- 3. Categorias Contábeis / DRE
CREATE TABLE IF NOT EXISTS financeiro.fin_categorias (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  empresa_id uuid NOT NULL,
  tipo financeiro.tipo_lancamento NOT NULL,
  nome text NOT NULL,
  grupo_dre financeiro.grupo_dre NOT NULL DEFAULT 'operacional',
  ativo boolean NOT NULL DEFAULT true,
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_fin_cat_tenant_emp ON financeiro.fin_categorias (tenant_id, empresa_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_fin_categoria ON financeiro.fin_categorias (tenant_id, empresa_id, tipo, nome);

-- 4. Razão Único / Lançamentos
CREATE TABLE IF NOT EXISTS financeiro.fin_lancamentos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  empresa_id uuid NOT NULL,
  loja_id uuid,
  tipo financeiro.tipo_lancamento NOT NULL,
  categoria text NOT NULL DEFAULT 'Outros',
  centro_custo_id uuid REFERENCES financeiro.fin_centros_custo(id),
  descricao text NOT NULL,
  valor numeric(14,2) NOT NULL CHECK (valor > 0),
  data_competencia date NOT NULL,
  vencimento date NOT NULL,
  status financeiro.status_lancamento NOT NULL DEFAULT 'pendente',
  pago_em timestamptz,
  meio_pagamento text,
  natureza financeiro.natureza_lancamento NOT NULL DEFAULT 'avulso',
  contraparte_tipo financeiro.contraparte_tipo,
  contraparte_id uuid,
  contraparte_nome text,
  origem text NOT NULL DEFAULT 'manual',
  origem_id text,
  chave text NOT NULL,
  automatico boolean NOT NULL DEFAULT false,
  serie_id uuid,
  parcela smallint,
  parcelas smallint,
  documento text,
  observacao text,
  estorno_de uuid,
  conta_bancaria_id uuid REFERENCES financeiro.fin_contas_bancarias(id),
  criado_por text,
  cancelado_em timestamptz,
  cancelado_por text,
  motivo_cancelamento text,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_fin_lanc_emp_venc ON financeiro.fin_lancamentos (tenant_id, empresa_id, vencimento);
CREATE INDEX IF NOT EXISTS idx_fin_lanc_emp_comp ON financeiro.fin_lancamentos (tenant_id, empresa_id, data_competencia);
CREATE INDEX IF NOT EXISTS idx_fin_lanc_status ON financeiro.fin_lancamentos (tenant_id, empresa_id, status);
CREATE INDEX IF NOT EXISTS idx_fin_lanc_serie ON financeiro.fin_lancamentos (tenant_id, empresa_id, serie_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_fin_lanc_chave ON financeiro.fin_lancamentos (tenant_id, empresa_id, chave);

-- 5. Rateios
CREATE TABLE IF NOT EXISTS financeiro.fin_rateios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  lancamento_id uuid NOT NULL REFERENCES financeiro.fin_lancamentos(id) ON DELETE CASCADE,
  empresa_id uuid NOT NULL,
  centro_custo_id uuid NOT NULL REFERENCES financeiro.fin_centros_custo(id) ON DELETE CASCADE,
  percentual numeric(5,2) NOT NULL,
  valor numeric(14,2) NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_fin_rateios_lanc ON financeiro.fin_rateios (tenant_id, lancamento_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_fin_rateio_lanc_centro ON financeiro.fin_rateios (tenant_id, lancamento_id, centro_custo_id);

-- 6. Fechamentos Diários
CREATE TABLE IF NOT EXISTS financeiro.fin_fechamentos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  empresa_id uuid NOT NULL,
  loja_id uuid,
  data date NOT NULL,
  totais jsonb NOT NULL,
  responsavel text NOT NULL,
  observacao text,
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_fin_fechamento_dia ON financeiro.fin_fechamentos (tenant_id, empresa_id, COALESCE(loja_id, '00000000-0000-0000-0000-000000000000'::uuid), data);

-- 7. Extratos Bancários
CREATE TABLE IF NOT EXISTS financeiro.fin_extratos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  empresa_id uuid NOT NULL,
  conta_id uuid NOT NULL REFERENCES financeiro.fin_contas_bancarias(id) ON DELETE CASCADE,
  arquivo text,
  sha256 char(64) NOT NULL,
  inicio date,
  fim date,
  saldo_final numeric(14,2),
  linhas integer NOT NULL DEFAULT 0,
  novas integer NOT NULL DEFAULT 0,
  importado_por text,
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_fin_extratos_conta ON financeiro.fin_extratos (tenant_id, conta_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_fin_extrato_sha ON financeiro.fin_extratos (tenant_id, conta_id, sha256);

-- 8. Linhas de Extrato Bancário
CREATE TABLE IF NOT EXISTS financeiro.fin_extrato_linhas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  empresa_id uuid NOT NULL,
  conta_id uuid NOT NULL REFERENCES financeiro.fin_contas_bancarias(id) ON DELETE CASCADE,
  extrato_id uuid REFERENCES financeiro.fin_extratos(id) ON DELETE CASCADE,
  fitid text NOT NULL,
  data date NOT NULL,
  valor numeric(14,2) NOT NULL,
  tipo text NOT NULL,
  descricao text NOT NULL DEFAULT '',
  documento text,
  status financeiro.status_extrato_linha NOT NULL DEFAULT 'pendente',
  lancamento_id uuid REFERENCES financeiro.fin_lancamentos(id),
  regra text,
  conciliado_por text,
  conciliado_em timestamptz,
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_fin_linhas_pend ON financeiro.fin_extrato_linhas (tenant_id, empresa_id, status, data);
CREATE UNIQUE INDEX IF NOT EXISTS uq_fin_linha_fitid ON financeiro.fin_extrato_linhas (tenant_id, conta_id, fitid);
CREATE UNIQUE INDEX IF NOT EXISTS uq_fin_linha_lanc ON financeiro.fin_extrato_linhas (tenant_id, lancamento_id) WHERE lancamento_id IS NOT NULL;

-- 9. Terminais TEF
CREATE TABLE IF NOT EXISTS financeiro.tef_terminais (
  id text PRIMARY KEY,
  tenant_id uuid NOT NULL,
  empresa_id uuid NOT NULL,
  loja_id uuid,
  nome text NOT NULL,
  modelo text NOT NULL,
  serial_number text NOT NULL,
  adquirente_id text NOT NULL,
  merchant_id text,
  status text NOT NULL DEFAULT 'ativo',
  taxa_mdr_debito numeric(5,2) DEFAULT 1.19,
  taxa_mdr_credito numeric(5,2) DEFAULT 2.49,
  ativo boolean NOT NULL DEFAULT true,
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_tef_emp_serial ON financeiro.tef_terminais (tenant_id, empresa_id, serial_number);

-- 10. Malotes Tesouraria
CREATE TABLE IF NOT EXISTS financeiro.tesouraria_malotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  empresa_id uuid NOT NULL,
  loja_id uuid,
  numero_lacre text NOT NULL,
  transportadora text NOT NULL DEFAULT 'BRINKS',
  valor_cedulas numeric(14,2) NOT NULL DEFAULT 0.00,
  valor_moedas numeric(14,2) NOT NULL DEFAULT 0.00,
  valor_total numeric(14,2) NOT NULL,
  responsavel text NOT NULL,
  status financeiro.status_malote NOT NULL DEFAULT 'aberto',
  depositado_em timestamptz,
  conta_bancaria_id uuid REFERENCES financeiro.fin_contas_bancarias(id),
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_tesouraria_emp_status ON financeiro.tesouraria_malotes (tenant_id, empresa_id, status);

-- Habilitação e Políticas RLS (Row Level Security) em TODAS as tabelas
DO $$ DECLARE tabela text; BEGIN FOREACH tabela IN ARRAY ARRAY[
  'fin_contas_bancarias', 'fin_centros_custo', 'fin_categorias', 'fin_lancamentos',
  'fin_rateios', 'fin_fechamentos', 'fin_extratos', 'fin_extrato_linhas',
  'tef_terminais', 'tesouraria_malotes'
] LOOP
  EXECUTE format('ALTER TABLE financeiro.%I ENABLE ROW LEVEL SECURITY', tabela);
  EXECUTE format('ALTER TABLE financeiro.%I FORCE ROW LEVEL SECURITY', tabela);
  EXECUTE format('CREATE POLICY isolamento_tenant ON financeiro.%I USING (tenant_id = nullif(current_setting(''app.tenant_id'', true), '''')::uuid) WITH CHECK (tenant_id = nullif(current_setting(''app.tenant_id'', true), '''')::uuid)', tabela);
  EXECUTE format('CREATE POLICY barreira_tenant ON financeiro.%I AS RESTRICTIVE USING (tenant_id = nullif(current_setting(''app.tenant_id'', true), '''')::uuid) WITH CHECK (tenant_id = nullif(current_setting(''app.tenant_id'', true), '''')::uuid)', tabela);
END LOOP; END $$;

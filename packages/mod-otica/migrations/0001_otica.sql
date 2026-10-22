-- Módulo ótica: schema próprio, RLS por tenant em todas as tabelas.
CREATE SCHEMA IF NOT EXISTS otica;

-- Registros operacionais (lojas, catálogo, saldos, movimentos, vendas e OS), no mesmo formato dos demais módulos.
CREATE TABLE IF NOT EXISTS otica.registro (
 tenant_id uuid NOT NULL,
 tipo text NOT NULL,
 id text NOT NULL,
 empresa_id uuid,
 payload jsonb NOT NULL,
 atualizado_em timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (tenant_id, tipo, id),
 -- A receita nunca entra no registro genérico: tem tabela própria.
 CONSTRAINT registro_sem_receita CHECK (tipo NOT LIKE 'receita%')
);
CREATE INDEX IF NOT EXISTS registro_empresa ON otica.registro (tenant_id, empresa_id, tipo);
ALTER TABLE otica.registro ENABLE ROW LEVEL SECURITY;
ALTER TABLE otica.registro FORCE ROW LEVEL SECURITY;
-- Reaplicação dentro da transação de migration: mantém a mesma política RLS.
DROP POLICY IF EXISTS isolamento_tenant ON otica.registro;
CREATE POLICY isolamento_tenant ON otica.registro
 USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
 WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);

-- Receita oftalmológica: dado de saúde (LGPD art. 11). Isolada, sem payload genérico,
-- acessada só pelo módulo ótica com permissão específica e auditoria de cada acesso.
CREATE TABLE IF NOT EXISTS otica.receita (
 tenant_id uuid NOT NULL,
 id uuid NOT NULL,
 empresa_id uuid NOT NULL,
 pessoa_id uuid NOT NULL,
 loja_id uuid NOT NULL,
 data_exame date NOT NULL,
 validade date NOT NULL,
 profissional_nome text NOT NULL,
 profissional_registro text NOT NULL,
 olho_direito jsonb NOT NULL,
 olho_esquerdo jsonb NOT NULL,
 observacao text,
 autor text NOT NULL,
 criada_em timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (tenant_id, id),
 CONSTRAINT receita_validade CHECK (validade > data_exame)
);
CREATE INDEX IF NOT EXISTS receita_pessoa ON otica.receita (tenant_id, empresa_id, pessoa_id);
ALTER TABLE otica.receita ENABLE ROW LEVEL SECURITY;
ALTER TABLE otica.receita FORCE ROW LEVEL SECURITY;
-- Reaplicação dentro da transação de migration: mantém a mesma política RLS.
DROP POLICY IF EXISTS isolamento_tenant ON otica.receita;
CREATE POLICY isolamento_tenant ON otica.receita
 USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
 WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);

-- Trilha de cada leitura e gravação de receita (quem, quando, de qual pessoa). Sem valores da receita.
CREATE TABLE IF NOT EXISTS otica.receita_acesso (
 tenant_id uuid NOT NULL,
 id uuid NOT NULL,
 empresa_id uuid NOT NULL,
 receita_id uuid,
 pessoa_id uuid NOT NULL,
 acao text NOT NULL CHECK (acao IN ('ler', 'gravar')),
 autor text NOT NULL,
 em timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (tenant_id, id)
);
CREATE INDEX IF NOT EXISTS receita_acesso_pessoa ON otica.receita_acesso (tenant_id, empresa_id, pessoa_id, em);
ALTER TABLE otica.receita_acesso ENABLE ROW LEVEL SECURITY;
ALTER TABLE otica.receita_acesso FORCE ROW LEVEL SECURITY;
-- Reaplicação dentro da transação de migration: mantém a mesma política RLS.
DROP POLICY IF EXISTS isolamento_tenant ON otica.receita_acesso;
CREATE POLICY isolamento_tenant ON otica.receita_acesso
 USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
 WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);

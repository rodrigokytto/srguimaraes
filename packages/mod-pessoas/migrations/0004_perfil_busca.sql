-- Perfil de busca do Cliente 360: o que o cliente procura, dito por ele ao atendimento.
-- Cada gravação é uma versão (quem, quando, o quê). O titular pode pedir para apagar todas: por isso a tabela
-- não é só-acrescenta. Renda, documento e contato não entram aqui.
CREATE TABLE IF NOT EXISTS pessoas.perfil_busca (
 id uuid PRIMARY KEY,
 tenant_id uuid NOT NULL,
 pessoa_id uuid NOT NULL,
 empresa_id uuid NOT NULL,
 criterios jsonb NOT NULL,
 autor text NOT NULL,
 criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS perfil_busca_pessoa ON pessoas.perfil_busca (tenant_id, pessoa_id, criado_em);

ALTER TABLE pessoas.perfil_busca ENABLE ROW LEVEL SECURITY;
ALTER TABLE pessoas.perfil_busca FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS isolamento_tenant ON pessoas.perfil_busca;
CREATE POLICY isolamento_tenant ON pessoas.perfil_busca
 USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
 WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);

-- Trilha de acessos: gravar e apagar o perfil de busca têm ação própria (antes ficavam como "abrir").
ALTER TABLE pessoas.acesso_perfil DROP CONSTRAINT IF EXISTS acesso_perfil_acao_check;
ALTER TABLE pessoas.acesso_perfil
  ADD CONSTRAINT acesso_perfil_acao_check
  CHECK (acao IN (
    'abrir', 'exportar', 'exportar_lista', 'anonimizar', 'ferramenta_agente',
    'perfil_busca_gravar', 'perfil_busca_apagar'
  )) NOT VALID;
ALTER TABLE pessoas.acesso_perfil VALIDATE CONSTRAINT acesso_perfil_acao_check;

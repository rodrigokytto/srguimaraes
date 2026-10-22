-- Módulo canais (atendimento WhatsApp pela Cloud API oficial da Meta): schema próprio, RLS por tenant.
-- Segredos (token de acesso, app secret, token de verificação) NUNCA ficam aqui: o canal guarda só o
-- nome da variável de ambiente / Secret Manager que contém o token.
CREATE SCHEMA IF NOT EXISTS canais;

-- Registros do atendimento (canais, templates, conversas, mensagens, fila de saída, auditoria de leitura),
-- no mesmo formato dos demais módulos.
CREATE TABLE IF NOT EXISTS canais.registro (
 tenant_id uuid NOT NULL,
 tipo text NOT NULL,
 id text NOT NULL,
 empresa_id uuid,
 payload jsonb NOT NULL,
 atualizado_em timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (tenant_id, tipo, id),
 -- Receita oftalmológica não tem registro próprio aqui: se o cliente mandar, fica só dentro da conversa.
 CONSTRAINT registro_sem_receita CHECK (tipo NOT LIKE 'receita%')
);
CREATE INDEX IF NOT EXISTS registro_empresa ON canais.registro (tenant_id, empresa_id, tipo);
ALTER TABLE canais.registro ENABLE ROW LEVEL SECURITY;
ALTER TABLE canais.registro FORCE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON canais.registro
 USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
 WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);

-- Roteamento do webhook: a Meta informa só o phone_number_id; esta tabela diz de qual tenant é o número.
-- Não guarda dado pessoal nem segredo. Gravação só pelo próprio tenant; leitura também pelo webhook,
-- que marca a transação com app.canais_roteamento = 'webhook' (e só consulta o número recebido).
-- nullif: na transação do webhook não há tenant fixado, e '' não converte para uuid.
CREATE TABLE IF NOT EXISTS canais.roteamento (
 phone_number_id text PRIMARY KEY,
 tenant_id uuid NOT NULL,
 canal_id uuid NOT NULL,
 atualizado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS roteamento_tenant ON canais.roteamento (tenant_id);
ALTER TABLE canais.roteamento ENABLE ROW LEVEL SECURITY;
ALTER TABLE canais.roteamento FORCE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON canais.roteamento
 USING (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
 WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid);
CREATE POLICY leitura_webhook ON canais.roteamento FOR SELECT
 USING (current_setting('app.canais_roteamento', true) = 'webhook');

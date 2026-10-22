-- Autorizações antigas sem empresa não são ampliadas a outra empresa.
ALTER TABLE core.consentimentos ADD COLUMN IF NOT EXISTS empresa_id uuid;
CREATE INDEX IF NOT EXISTS consentimento_escopo ON core.consentimentos(tenant_id,pessoa_id,empresa_id,finalidade);

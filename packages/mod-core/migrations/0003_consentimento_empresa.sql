ALTER TABLE core.consentimentos ADD COLUMN empresa_id uuid;
CREATE INDEX consentimento_pessoa_empresa ON core.consentimentos(tenant_id,pessoa_id,empresa_id,finalidade);

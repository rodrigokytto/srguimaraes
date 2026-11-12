-- Índices aditivos: preservam todos os registros e anexos.
-- Limite de espera evita bloquear gravações durante uma publicação concorrida.
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';
CREATE INDEX IF NOT EXISTS historico_propostas_convite_data
ON construtora.registro (tenant_id, empresa_id, ((payload->>'conviteId') COLLATE "C"), ((payload->>'recebidaEm') COLLATE "C") DESC, id COLLATE "C" DESC)
WHERE tipo = 'compras_proposta_versao';
CREATE INDEX IF NOT EXISTS historico_correcoes_convite_data
ON construtora.registro (tenant_id, empresa_id, ((payload->>'conviteId') COLLATE "C"), ((payload->>'em') COLLATE "C") DESC, id COLLATE "C" DESC)
WHERE tipo = 'compras_correcao';

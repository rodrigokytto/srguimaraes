-- Cliente 360: exportação da lista (trilha de acessos) e índices da lista e do painel.
-- Idempotente: pode rodar de novo sem efeito.

-- Nova ação na trilha de acessos: cada pessoa incluída numa exportação da lista fica registrada.
ALTER TABLE pessoas.acesso_perfil DROP CONSTRAINT IF EXISTS acesso_perfil_acao_check;
ALTER TABLE pessoas.acesso_perfil
  ADD CONSTRAINT acesso_perfil_acao_check
  CHECK (acao IN ('abrir', 'exportar', 'exportar_lista', 'anonimizar', 'ferramenta_agente')) NOT VALID;
-- A trilha cresce sempre: NOT VALID evita varrer a tabela sob bloqueio exclusivo; a validação roda depois
-- com bloqueio leve, sem parar gravações.
ALTER TABLE pessoas.acesso_perfil VALIDATE CONSTRAINT acesso_perfil_acao_check;

-- Lista ordenada por nome, qualidade ou atualização, sempre dentro do tenant e do status.
CREATE INDEX IF NOT EXISTS pessoa_status_nome ON pessoas.pessoa (tenant_id, status, nome);
CREATE INDEX IF NOT EXISTS pessoa_status_qualidade ON pessoas.pessoa (tenant_id, status, qualidade);
-- Filtro por empresa: existe cadastro da pessoa naquele tipo de empresa.
CREATE INDEX IF NOT EXISTS registro_fonte_pessoa_tipo ON pessoas.registro_fonte (tenant_id, pessoa_id, empresa_tipo);
-- Filtro e ranking por score gravado.
CREATE INDEX IF NOT EXISTS score_tipo_valor ON pessoas.score (tenant_id, tipo, escopo, valor DESC);

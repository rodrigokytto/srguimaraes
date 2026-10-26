CREATE INDEX IF NOT EXISTS registro_documental_texto ON ia.registro
 USING GIN (to_tsvector('portuguese',coalesce(payload->>'busca','')))
 WHERE tipo='trecho_documental';

-- Migração 0007: Suporte aditivo a fotos com IA (sharp + visão) e busca vetorial pgvector
CREATE EXTENSION IF NOT EXISTS vector;

ALTER TABLE imobiliaria.imovel ADD COLUMN IF NOT EXISTS analise_fotos jsonb;
ALTER TABLE imobiliaria.imovel ADD COLUMN IF NOT EXISTS embedding vector(1024);
ALTER TABLE imobiliaria.imovel ADD COLUMN IF NOT EXISTS embedding_versao text;

CREATE INDEX IF NOT EXISTS imovel_embedding_hnsw_idx
  ON imobiliaria.imovel
  USING hnsw (embedding vector_cosine_ops);

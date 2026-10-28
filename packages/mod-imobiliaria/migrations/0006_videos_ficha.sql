-- Migração aditiva: preserva fotos, links legados e imóveis existentes.
ALTER TABLE imobiliaria.imovel ADD COLUMN IF NOT EXISTS videos jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE imobiliaria.imovel ADD COLUMN IF NOT EXISTS ficha_detalhada jsonb;

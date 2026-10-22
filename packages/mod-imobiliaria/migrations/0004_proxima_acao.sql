-- Campo opcional na tabela já protegida por RLS; não altera os pedidos existentes.
ALTER TABLE imobiliaria.lead ADD COLUMN IF NOT EXISTS proxima_acao jsonb;

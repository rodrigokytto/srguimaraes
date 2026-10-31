-- Papéis de colaborador do grupo (ativo e desligado) no vínculo com a empresa (spec 033).
-- O nome da restrição é o gerado pelo CHECK em linha da 0002.
ALTER TABLE pessoas.vinculo_empresa DROP CONSTRAINT IF EXISTS vinculo_empresa_papel_check;
ALTER TABLE pessoas.vinculo_empresa ADD CONSTRAINT vinculo_empresa_papel_check CHECK (
  papel IN (
    'cliente_otica', 'locatario', 'proprietario', 'fiador', 'comprador', 'cliente_construtora', 'cliente',
    'fornecedor', 'colaborador', 'ex_colaborador'
  )
);

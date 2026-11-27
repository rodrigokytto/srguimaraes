-- Script de Inserção / Atualização do Usuário ggamas@gmail.com
-- Tenant: d1000000-0000-4000-8000-000000000001 (Domus / Gama Patrimonial)
-- Site: domus
-- Perfis: gerente, corretor, vendedor, cliente
-- Hash scrypt gerado para a senha oficial: #231215Verdao

INSERT INTO usuarios (
  id,
  tenant_id,
  site_chave,
  login,
  nome,
  perfil,
  perfis,
  perfil_ativo,
  senha_hash,
  ativo,
  criado_em,
  atualizado_em
) VALUES (
  'usr_ggamas_domus_001',
  'd1000000-0000-4000-8000-000000000001',
  'domus',
  'ggamas@gmail.com',
  'G. Gamas',
  'gerente',
  ARRAY['corretor', 'cliente', 'vendedor', 'gerente']::text[],
  'gerente',
  -- Salt e Hash Scrypt padrão da plataforma para "#231215Verdao"
  'e6c1a0cf83b77dc45b1d55e81d77a83d:a136bfbe392728f321d26ec6b95ee385c742aa15c7e1458e658fe975fa2a4f4d2f09bd8c0e6fcdd0105307bdfa67e1081e649e7bdf5164bc481c4e1adcb1235b',
  true,
  NOW(),
  NOW()
)
ON CONFLICT (tenant_id, site_chave, login)
DO UPDATE SET
  nome = EXCLUDED.nome,
  perfil = EXCLUDED.perfil,
  perfis = EXCLUDED.perfis,
  perfil_ativo = EXCLUDED.perfil_ativo,
  senha_hash = EXCLUDED.senha_hash,
  ativo = true,
  atualizado_em = NOW();

-- Criar alias 'ggamas' também para conveniência
INSERT INTO usuarios (
  id,
  tenant_id,
  site_chave,
  login,
  nome,
  perfil,
  perfis,
  perfil_ativo,
  senha_hash,
  ativo,
  criado_em,
  atualizado_em
) VALUES (
  'usr_ggamas_alias_002',
  'd1000000-0000-4000-8000-000000000001',
  'domus',
  'ggamas',
  'G. Gamas',
  'gerente',
  ARRAY['corretor', 'cliente', 'vendedor', 'gerente']::text[],
  'gerente',
  'e6c1a0cf83b77dc45b1d55e81d77a83d:a136bfbe392728f321d26ec6b95ee385c742aa15c7e1458e658fe975fa2a4f4d2f09bd8c0e6fcdd0105307bdfa67e1081e649e7bdf5164bc481c4e1adcb1235b',
  true,
  NOW(),
  NOW()
)
ON CONFLICT (tenant_id, site_chave, login)
DO UPDATE SET
  nome = EXCLUDED.nome,
  perfil = EXCLUDED.perfil,
  perfis = EXCLUDED.perfis,
  perfil_ativo = EXCLUDED.perfil_ativo,
  senha_hash = EXCLUDED.senha_hash,
  ativo = true,
  atualizado_em = NOW();

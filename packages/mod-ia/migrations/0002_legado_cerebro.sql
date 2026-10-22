-- Bases que já tinham a versão anterior do Cérebro (outra implementação no mesmo schema `ia`, migration
-- ia/0001_registros.sql) guardam registros com os mesmos nomes de tipo, mas em outro formato. Eles são
-- preservados e renomeados para `legado_<tipo>`, para que esta versão não tente lê-los.
-- Só são tocadas linhas anteriores à chegada desta versão (ia/0001_ia.sql). Em base nova nada muda.
-- A tabela tem RLS forçado: o dono (papel de migração) só enxerga todas as linhas sem o FORCE, que volta
-- na mesma transação.
ALTER TABLE ia.registro NO FORCE ROW LEVEL SECURITY;
UPDATE ia.registro r
   SET tipo = 'legado_' || r.tipo
 WHERE r.tipo IN (
     'aprovacao', 'bateria', 'benchmark', 'caso', 'conjunto', 'duelo', 'elo', 'experimento', 'garak',
     'instrucao', 'instrucao_ambiente', 'limite', 'moderacao', 'moderacao_dia', 'preco', 'rota',
     'rota_historico', 'uso_dia'
   )
   AND EXISTS (SELECT 1 FROM public.migracao_aplicada WHERE nome = 'ia/0001_registros.sql')
   AND r.atualizado_em < (SELECT aplicada_em FROM public.migracao_aplicada WHERE nome = 'ia/0001_ia.sql');
ALTER TABLE ia.registro FORCE ROW LEVEL SECURITY;

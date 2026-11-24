-- Migração PR-0: Remoção de técnicos semeados TEC-001..TEC-004 do Resolve
-- Se tiverem ordem vinculada, marca ativo: false. Se não tiverem ordem vinculada, remove do banco.
DO $$
BEGIN
  -- 1. Marcar inativo para técnicos semeados que possuam ordem vinculada
  UPDATE dados.registro
  SET payload = jsonb_set(payload, '{ativo}', 'false'::jsonb),
      atualizado_em = now()
  WHERE tipo = 'resolve_tecnico'
    AND (id LIKE '%:TEC-001' OR id LIKE '%:TEC-002' OR id LIKE '%:TEC-003' OR id LIKE '%:TEC-004')
    AND EXISTS (
      SELECT 1 FROM dados.registro o
      WHERE o.tipo = 'resolve_ordem'
        AND (o.payload->'agendamento'->>'tecnicoId' = split_part(dados.registro.id, ':', 2)
          OR o.payload->'agendamento'->>'tecnicoId' = dados.registro.id)
    );

  -- 2. Deletar técnicos semeados que não possuem nenhuma ordem vinculada
  DELETE FROM dados.registro
  WHERE tipo = 'resolve_tecnico'
    AND (id LIKE '%:TEC-001' OR id LIKE '%:TEC-002' OR id LIKE '%:TEC-003' OR id LIKE '%:TEC-004')
    AND NOT EXISTS (
      SELECT 1 FROM dados.registro o
      WHERE o.tipo = 'resolve_ordem'
        AND (o.payload->'agendamento'->>'tecnicoId' = split_part(dados.registro.id, ':', 2)
          OR o.payload->'agendamento'->>'tecnicoId' = dados.registro.id)
    );
END $$;

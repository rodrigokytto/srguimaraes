-- A conta de migração do Cloud SQL respeita FORCE RLS. Copiar apenas o tenant Casa Nova conhecido.
-- A 0005 já aplicada permanece byte a byte; origem e dados existentes não são reescritos.
DO $$
BEGIN
 PERFORM set_config('app.tenant_id','00000000-0000-4000-8000-000000000001',true);
 INSERT INTO leiloes.registro (tenant_id,tipo,id,empresa_id,payload,atualizado_em)
 SELECT tenant_id,tipo,id,empresa_id,payload,atualizado_em FROM integracoes.registro
 WHERE tenant_id='00000000-0000-4000-8000-000000000001'
   AND tipo IN ('radar_anuncio','radar_execucao','radar_importacao','radar_grafo')
 ON CONFLICT (tenant_id,tipo,id) DO NOTHING;
 IF EXISTS (
  SELECT 1 FROM integracoes.registro i
  WHERE i.tenant_id='00000000-0000-4000-8000-000000000001'
   AND i.tipo IN ('radar_anuncio','radar_execucao','radar_importacao','radar_grafo')
   AND NOT EXISTS (SELECT 1 FROM leiloes.registro l WHERE (l.tenant_id,l.tipo,l.id)=(i.tenant_id,i.tipo,i.id))
 ) THEN RAISE EXCEPTION 'Cópia do mercado não foi concluída para o tenant autorizado'; END IF;
END $$;

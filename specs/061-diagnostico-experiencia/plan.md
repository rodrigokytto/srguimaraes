# Plano

Corrigir a superfície pública e os contratos já existentes. Sem migrations, provedor pago, nova permissão ou mudança de produção nesta branch. Não mesclar o próprio PR.

- UI: BuscaNatural, Busca, Detalhe, CartaoImovel, Simulador, Painel/Entrar, FormularioPedido, AvisoLgpd; mapa público isolado com Leaflet existente.
- Domínio: entender aceita filtros-base; a mesma função calcula prévia e resultados. Indicador próprio preserva isolamento por empresa/tenant/cidade e exclui status não ativo.
- Qualidade: funções puras para custos, coordenadas e conflito de área; nenhuma alteração automática no acervo.
- Verificação: Vitest, E2E com API real e dados fictícios locais, teclado e viewport; pnpm verificar, lint, knip e suite de produção. Evidências fora de Git quando contiverem registros reais.
- Publicação futura: imagem imutável, backup novo, candidata zero tráfego, login privado, validação, revisão exata/etag e conferência principal. Conferir novamente coordenação e revisão atual antes de tocar GCP.


Atualização autorizada em 31/10/2026: o responsável pediu validar e colocar em produção. A publicação concluída e sua reversão estão em `docs/operacao/liberacao-diagnostico-20261031.md`; permanecem as restrições de migrations, permissões e merge pelo agente.

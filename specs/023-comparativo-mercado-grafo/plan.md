# Plano técnico — 023

- `mod-leiloes/src/mercado.ts`: `anuncioMercado` ganha campos opcionais `quartos`, `suites`, `banheiros`,
  `vagas`, `condominioMensal`, `iptuAnual` e `anunciadoDesde`. Registros antigos continuam válidos. A coleta
  diária grava o índice do dia (`radar_indice`, mediana e quartis do m² por cidade, bairro, tipo e operação).
- `mod-leiloes/src/comparativo.ts` (puro): semelhança explicada, comparáveis, estatística (mediana e quartis),
  posição, comparativo de imóvel, de bairro e da região, insights.
- `mod-leiloes/src/custos-proprietario.ts` (puro): ITBI (LC 22/1996 de Tangará, art. 37), emolumentos MT 2026
  (Provimento TJMT/CGJ 80/2025, Tabela A item 07 e Tabela C item 27), parcela Price, custo mensal, custo de
  reposição. Constantes com fonte e vigência num só lugar.
- `mod-leiloes/src/fontes/sinapi-ibge.ts`: SIDRA tabela 2296 (custo médio m², MT), parte `sinapi` do radar diário.
- `mod-leiloes`: rota `leiloes.mercado.comparar` (permissão `integracoes.ler`), usando o radar, o acervo atual
  (`anunciosProprios`), as taxas do BCB e o SINAPI em cache.
- `apps/api`: KCF e OLX passam a ler dormitórios, banheiros, vagas e IPTU quando o cartão mostra; o acervo leva
  as especificações; coletor `leiloes_sinapi` na Central.
- Tela: `ComparativoMercado.tsx`, aberto pelo grafo.

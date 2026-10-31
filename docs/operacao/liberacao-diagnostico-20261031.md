# Publicação do diagnóstico de experiência — 31/10/2026

Publicação solicitada explicitamente pelo responsável após a entrega do PR #89. Fonte da imagem e do CI completo: `a034577e4a89bf202f282558da279fc3b82c0b85`.

- Revisão promovida: `casanova-teste-experiencia-a034577e`, 100% do tráfego.
- Digest: `sha256:9e916697ac82e2cfbb628bc9d5f3eb47a3e92598a775e8cc9904aa7e4e589bbf`.
- Cloud Build: `bf1850b7-ae58-4dca-8b95-adbdd522cc3a`, aprovado; SBOM com 86 componentes e zero vulnerabilidades altas/críticas corrigíveis no recorte configurado.
- Backup novo: `1793474032880`, concluído na mesma instância `casanova-pg` antes da promoção.
- Reversão: `casanova-teste-cadastros-7f4dfd0b`, digest `sha256:45453cc398fe38f2f94e10eefe4c09ad8eb1fe4c56a7d96914e8c6424231bb6e`.
- Operação da promoção por revisão exata e etag: `a60f79f2-f464-42c3-b0d5-72ef9cd8a4d7`.

## O que foi conferido

Os sete jobs remotos passaram antes da promoção. `pnpm verificar` concluiu 40 tarefas, arquitetura sem violações e licenças de 20 workspaces. A regressão local com PostgreSQL real teve 142 aprovados/oito ignorados da suíte. A suite específica final teve 35 aprovados/um caso não aplicável no desktop, incluindo 834/900/901 px.

A candidata inicial `experiencia-586b65e1` foi reprovada por divergência entre limite do JS (760 px) e CSS (900 px), corrigida em a034577. Ela nunca recebeu tráfego principal. A candidata final e o domínio principal passaram em público e privado nos quatro formatos: computador, Android, tablet Android e iPad/WebKit. Isso não certifica aparelhos físicos ou conformidade WCAG formal.

A conferência inicial pós-promoção encerrou antes da inicialização em uma tentativa; nova sessão abriu a entrada em 1.945 ms sem erros de rede. Houve repetição isolada do iPad e repetição integral final aprovada. As tentativas e capturas foram preservadas na entrega privada; não foram retiradas verificações.

Foram preservados 7.363 pessoas, 8.047 cadastros, os 15 módulos ativos e todas as tags anteriores. Nenhuma migration, recarga de pessoas, permissão ou configuração de integração foi alterada. A homologação bloqueou buscas de teste e envios de leads; visitas normais à ficha pública podem incrementar seu contador de visualizações.

Robots e sitemap responderam 200 no domínio principal, sem bloqueio total de indexação e com 363 URLs somente em nossacasa.kytto.com.br. Não é garantia de indexação por buscadores.

## Limites dos dados

O catálogo possui 355 anúncios, sem condomínio/IPTU/coordenadas públicas preenchidos, e quatro diferenças de área para conferência. A interface explicita ausência e origem, sem inventar custo, localização, venda efetiva ou disponibilidade. O modo mapa preserva a lista quando não há coordenadas. Os indicadores próprios não representam todo o mercado.

## Reversão operacional

Com a coordenação de um único publicador e se a produção ainda for esta revisão, usar o script `scripts/promover-revisao-exata.mjs` com origem `casanova-teste-experiencia-a034577e` e destino `casanova-teste-cadastros-7f4dfd0b`. Conferir primeiro o estado real; nunca forçar o etag nem restaurar o banco para reverter apenas a aplicação.

O recibo sem dados pessoais está em `liberacao-diagnostico-20261031.json`. Manifesto completo, saídas e capturas ficam em `entregas/diagnostico-producao-20261031/`, fora da imagem/Git. O commit documental posterior não modifica o aplicativo publicado. O PR #89 permanece aberto para revisão humana, sem merge pelo agente.

Os commits posteriores da main 61cfed6/f9b1daa/be46d70 não estão nesta imagem; a correção respectiva do PR #90 é uma publicação posterior coordenada. Sua construção isolada foi adiantada sem alterar serviço, banco ou tráfego.

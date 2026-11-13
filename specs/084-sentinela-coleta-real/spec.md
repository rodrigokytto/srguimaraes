# Sentinela ligado à coleta real

Objetivo: executar a coleta existente com autorização e mostrar alertas rastreáveis de primeira observação e mudança de preço, preservando Estúdio, PDF e aprovação de compras.

- Consulta é somente leitura; coleta usa `integracoes.verificar`, respeita empresa, tenant, fonte habilitada e limite diário existente.
- Novidade significa primeira observação após a carga inicial conhecida da fonte, não imóvel recém-construído ou disponibilidade confirmada.
- Variação exige duas observações com mesma operação, tipo, área e base de área. Datas futuras, preços ausentes, acervo próprio e leilões não geram alertas.
- IDs determinísticos; filtro por período, fonte e evento; paginação de 25 alertas. Reconsultar não duplica eventos.
- Fonte, URL original, data anterior/atual e valores são visíveis. Estado da coleta por fonte e cobertura parcial/falha são explicitados, sem falso sucesso.
- Alertas ficam no painel; nenhum envio externo ou compra automática.

Plano: testar motor determinístico e isolamento; expor consulta protegida; ligar painel e coleta existente; validar navegador, candidata e produção mantendo a revisão ativa como base.

Aceite: carga inicial sem alertas novos, mudança real com evidências, reconsulta idempotente, contexto alterado sem alerta de preço, falha sem dados inventados, filtros/paginação, coleta real autorizada e Estúdio preservado.

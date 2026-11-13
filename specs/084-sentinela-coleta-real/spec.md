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

## Integração após publicação concorrente

A revisão 9a4a40d9 entrou em produção durante o CI e substituiu a base anterior. A entrega integrada preserva crédito, boletos, portal e Estúdio dessa revisão e reaplica os originais das propostas. A branch principal foi conciliada sem descartar as mudanças de navegação e contratos de exportação de crédito.

A comparação identificou regressão de autenticação: credencial embutida e preparação forçada de segundo fator. O fluxo seguro previamente publicado foi restaurado, mantendo senha real, sessão, recuperação e gerenciamento autenticado de segundo fator. Não há criação automática de administrador nem alteração de senhas cadastradas. Teste novo comprova que senha primária sozinha não substitui um fator já ativo.

O detalhe de Mercado também voltou a usar catálogo alternativo e números fixos na revisão concorrente. Esse arquivo foi restaurado para a versão validada sem dados inventados; o teste de bairro sem ofertas voltou a passar. A expansão visual removida não pode ser republicada até usar campos e indicadores com origem verificável.

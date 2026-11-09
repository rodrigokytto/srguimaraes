# Implementação

Reusar a fila autorizada das fichas e a lista de pedidos da imobiliária. As duas fontes mantêm seus próprios estados de carregamento e erro. A busca de nomes só complementa os rótulos das ações. Evitar a análise de compatibilidade do acervo ao consultar a agenda.

O checkout local do agro-open em 847d718b mostrou navegação semanal em Agenda.jsx, recuperação limitada de leitura em agenda-read.js e uma fila com chave de idempotência em offline-queue.js. Aplicamos navegação e recuperação com os componentes da Casa Nova. A fila do ERP atende comandas e guarda o corpo no navegador. Para a captação, a proteção existente continua em rascunhos cifrados e o Service Worker guarda somente recursos estáticos.

O teste de aceitação usa um pedido fictício do servidor local, provoca falha na busca de nomes e confere navegação, visita e retorno da conexão em Android, tablet Android, iPad e iPhone.

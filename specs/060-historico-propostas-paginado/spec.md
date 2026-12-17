# Histórico de propostas da Guimarães em grandes volumes

Consulta protegida por empresa e convite, filtrada no banco e com paginação por cursor estável, sem OFFSET nem contagem integral. Filtros de período, versão e presença de anexos; correções com filtro de estado. Páginas independentes de versões e correções, limite padrão 20 e máximo 50. Ordenação por data e identificador, decrescente. Cursor vinculado à empresa, convite e filtros. Todas as versões e anexos persistidos permanecem intactos.

Plano: testes de memória e PostgreSQL real para paginação, empate, isolamento e filtros; índices compostos de vínculo/data; contrato retrocompatível para chamadas sem filtros; interface com filtros, anterior/próxima e estados vazios/erro; testes de regressão, ensaio de volume sintético e candidata antes de produção. Não alterar aprovação, envio nem pedido.

Aceite: nenhuma consulta do histórico carrega os registros integrais da empresa; cada lista retorna no máximo limite+1 registros do banco; navegação não duplica itens quando há nova versão; anexos antigos continuam acessíveis; nomes visíveis usam Guimarães.

## Validação de dependências

O carregador `servicos-gcp-integrados.ts` importa `@google-cloud/storage` dinamicamente por variável. A dependência permanece declarada e coberta pelo teste de upload; a configuração do Knip registra essa utilização para evitar classificá-la como sem uso. Não há alteração no carregador nem no armazenamento de anexos.

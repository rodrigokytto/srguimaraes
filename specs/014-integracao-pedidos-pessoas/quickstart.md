# Validação local

1. `pnpm install --frozen-lockfile`
2. `pnpm --filter @plataforma/mod-pessoas test`
3. `pnpm --filter @plataforma/api exec vitest run src/pedidos-pessoas.test.ts`
4. `pnpm verificar`

Esperado: um pedido cria registro e atendimento; três entregas do evento não duplicam; a notificação derivada contém somente IDs/contexto; tenant distinto não acessa os dados.

Para homologação persistente, executar testes com Postgres real quando Docker estiver disponível. Não usar pedidos reais ou ambiente publicado nesses ensaios.

# Validação
1. Instalar dependências com lockfile.
2. Teste focado: `pnpm --filter @plataforma/api exec vitest run src/operacao-comercial.test.ts`.
3. Testes Canais/Core/CRM conforme arquivos alterados.
4. `pnpm verificar` e `pnpm lint`.
5. Homologar migrations em banco local descartável antes de aplicação autorizada. PostgreSQL externo e múltiplas réplicas exigem Docker/infra disponível.

Aceite: pedido/replay, permissão e isolamento; revogação C360 bloqueia consumidor Core; cota combinada reserva uma vaga concorrente e respeita quatro contatos em 30 dias; resultado incerto não libera nova abordagem.

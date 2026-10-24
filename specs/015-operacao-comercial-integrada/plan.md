# Plano de implementação

## Resumo e contexto
TypeScript, Drizzle 0.44, tRPC e PostgreSQL existentes. Sem nova biblioteca de produção. CRM mantém suas tabelas relacionais e ganha fábrica para isolamento das instâncias nos testes. Core consulta decisões do C360 via serviço declarado, sem dependência circular. Canais usa serviço CRM para reservar/confirmar contato antes/depois da chamada à Meta.

## Constituição
Um schema por módulo; acessos com comTenant; novas tabelas com RLS permissiva e restritiva. Sem consulta cruzada a tabelas. Eventos derivados somente IDs. Testes antes e pnpm verificar ao final. Nenhum provedor IA adicionado. Sem alterações GCP/deploy/.env. Context7 indisponível na sessão; documentação oficial Drizzle consultada antes do código de transações: https://orm.drizzle.team/docs/transactions.

## Estrutura e fases
1. `mod-crm/migrations/0002_operacao_comercial.sql`: chave de pedido em oportunidade, funil de entrada identificável, tabela de reserva global com RLS.
2. `mod-crm/src/operacao.ts`: ingestão idempotente e contatos sob lock transacional; factory no index.
3. `mod-pessoas/src/cliente360.ts` e `modulo.ts`: serviço de identidade/decisões públicas internas, resolve aliases e minimiza dados.
4. `mod-core/src/consentimentos.ts` e index: decisão normalizada e consulta central, empresa opcional no contrato/registro com migration aditiva.
5. `mod-canais/src/atendimento.ts` e index: reserva no despacho, confirmação e reconciliação, falha fechada sem serviço.
6. `apps/api/src/operacao-comercial.test.ts`: PGlite com RLS, testes de módulos reais, concorrência e consentimento cruzado.
7. Gate, lint, revisão de migração e documentação operacional.

## Transações
Advisory lock por tenant/pessoa para contatos; por empresa para ingestão. Restrições únicas são segunda barreira de idempotência. Não há chamada externa Meta dentro da transação. Reserva pendente/resultado incerto bloqueia novas reservas até conciliação. Mesmo envio revalida regras antes do despacho. Histórico CRM anterior participa da decisão, sem assumir ausência de contato.

## Riscos
Identidades fundidas requerem reunir aliases antes da reserva; mudança concorrente de identidade não é transação distribuída. Registrar limite na documentação. Histórico Canais anterior precisa reconciliação conservadora na consulta. Ausência de PostgreSQL externo limita prova de concorrência entre réplicas. Não simular garantia exactly-once de efeitos externos.

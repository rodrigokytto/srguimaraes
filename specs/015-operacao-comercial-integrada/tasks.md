# Tarefas — operação comercial integrada

## Preparação
- [x] T001 Mapear contratos e registrar decisões em specs/015-operacao-comercial-integrada/plan.md.
## US1 — Pedido no CRM
- [x] T002 [US1] Testar replay, concorrência, agenda e isolamento em apps/api/src/operacao-comercial.test.ts.
- [x] T003 [US1] Criar migration aditiva e ingestão em packages/mod-crm/migrations/0002_operacao_comercial.sql e src/operacao.ts.
- [x] T004 [US1] Ligar consumidor e validar etapas em packages/mod-crm/src/index.ts.
## US2 — Consentimento central
- [x] T005 [US2] Testar revogação entre fontes/empresas em apps/api/src/operacao-comercial.test.ts.
- [x] T006 [US2] Expor identidade/decisões em packages/mod-pessoas/src/cliente360.ts e modulo.ts.
- [x] T007 [US2] Consolidar autorização em packages/mod-core/src/consentimentos.ts e index.ts, migration aditiva.
## US3 — Cota global
- [x] T008 [US3] Testar reserva concorrente, fronteiras e retry em apps/api/src/operacao-comercial.test.ts.
- [x] T009 [US3] Implementar serviço/rotas de contatos em packages/mod-crm/src/contatos.ts e index.ts.
## US4 — Despacho
- [x] T010 [US4] Integrar autoridade global, confirmação e histórico em packages/mod-canais/src/atendimento.ts e index.ts.
- [x] T011 [US4] Validar ausência de serviço, revogação, retry e confirmação em packages/mod-canais/src/modulo.test.ts e apps/api/src/operacao-comercial.test.ts.
## Qualidade
- [x] T012 Executar gates e documentar em docs/DESENVOLVIMENTO-CONSOLIDACAO.md.

Dependências: T001→T002→T003→T004; T005→T006→T007; T008→T009; T010 depende de T007/T009; T011 após T010; T012 ao fim. US1 e pesquisa US2 são independentes; arquivos compartilhados serão editados sequencialmente. MVP US1 não encerra a fase; todas as quatro histórias devem ser validadas.

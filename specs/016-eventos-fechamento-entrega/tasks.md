# Tarefas
- [x] T001 Especificar contratos e plano em specs/016-eventos-fechamento-entrega/.
- [x] T002 [US2] Testar recuperação por consumidor em packages/modulo-sdk/src/eventos.test.ts.
- [x] T003 [US2] Implementar destinatários/ack estável em packages/modulo-sdk/src/eventos.ts e registro.ts.
- [x] T004 [US1] Testar rollback/replay de pedido em packages/mod-imobiliaria/src/repositorio-pg.test.ts.
- [x] T005 [US1] Implementar outbox da origem e replay em packages/mod-imobiliaria/src/ e apps/api/src/servidor.ts.
- [x] T006 [US3] Testar isolamento, confirmação e estorno em apps/api/src/fechamento.test.ts.
- [x] T007 [US3] Implementar serviços portal/CRM, migração e rotas em packages/mod-portal/src/index.ts e packages/mod-crm/src/fechamento.ts.
- [x] T008 Executar gates e atualizar evidências em docs/DESENVOLVIMENTO-CONSOLIDACAO.md.
- [x] T009 [US4] Produzir docs/ENTREGA-E-PENDENCIAS.md e scripts/empacotar-entrega.py.
- [x] T010 [US4] Gerar e conferir pacote e manifesto em entregas/.

Dependências: T002→T003; T004→T005; T006→T007; T008 após mudanças; T009→T010 após validação. Entregas de backend incrementais; sem agentes adicionais.

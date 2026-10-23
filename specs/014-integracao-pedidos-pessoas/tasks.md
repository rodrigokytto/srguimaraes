# Tarefas: pedidos imobiliários no Cliente 360

## Preparação e fundamentos
- [x] T001 Confirmar contratos e constituição em specs/014-integracao-pedidos-pessoas/plan.md.
- [x] T002 Definir dados mínimos em specs/014-integracao-pedidos-pessoas/contracts/eventos.md.

## US1 — Identificação e histórico
- [x] T003 [US1] Reproduzir consumidor ausente e testar replay em packages/mod-pessoas/src/pedidos.test.ts.
- [x] T004 [US1] Consumir pedido usando origem empresa/sistema/idExterno em packages/mod-pessoas/src/modulo.ts.
- [x] T005 [US1] Acrescentar empresaNome ao evento em packages/mod-imobiliaria/src/index.ts.

## US2 — Identidade e consentimento
- [x] T006 [US2] Cobrir telefone compartilhado, isolamento e ausência de consentimento automático em packages/mod-pessoas/src/pedidos.test.ts.
- [x] T007 [US2] Preservar contatos não verificados e não reautorizar marketing em packages/mod-pessoas/src/modulo.ts.

## US3 — Integração posterior
- [x] T008 [US3] Publicar identificação mínima idempotente em packages/mod-pessoas/src/modulo.ts.
- [x] T009 [US3] Validar fluxo integrado dos módulos em apps/api/src/pedidos-pessoas.test.ts.

## Revisão
- [x] T010 Executar verificações e registrar saída em docs/DESENVOLVIMENTO-CONSOLIDACAO.md.

## Dependências e estratégia
T001→T002→T003→T004→T005; T006 precede T007; T008 depende de T004; T009 depende de T005/T008; T010 após todos. Testes de US1/US2 compartilham arquivo, executar sequencialmente. O teste integrado e a revisão documental podem ser preparados em paralelo após o contrato. MVP: registro e atendimento sem recadastro, sem alegar oportunidade CRM implementada.

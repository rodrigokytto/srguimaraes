# Tarefas de segundo fator

## Preparação

- [x] T001 Registrar requisitos e pesquisa em specs/066-segundo-fator/spec.md e research.md.
- [x] T002 Conferir constituição, modelos, contratos e cofre em specs/066-segundo-fator/plan.md e data-model.md.

## Fundação

- [x] T003 Escrever vetores e testes de isolamento/replay antes do serviço em apps/api/src/segundo-fator.test.ts.
- [x] T004 Implementar algoritmo e estado transacional em apps/api/src/segundo-fator.ts.

## US1 Configuração pessoal

- [x] T005 [US1] Testar senha, inscrição expirada, confirmação e revogação em apps/api/src/segundo-fator.test.ts.
- [x] T006 [US1] Integrar senha atual e versão em apps/api/src/usuarios.ts e composição em apps/api/src/catalogo.ts.
- [x] T007 [US1] Implementar rotas pessoais testadas em apps/api/src/segundo-fator-rotas.ts e segundo-fator-rotas.test.ts.
- [x] T008 [US1] Implementar inscrição e visualização única de recuperação em apps/site-imobiliaria/src/plataforma/SegundoFator.tsx e Usuarios.tsx.

## US2 Entrada protegida

- [x] T009 [US2] Testar entrada, bloqueio persistente e falha fechada em apps/api/src/usuarios.test.ts e segundo-fator.test.ts.
- [x] T010 [US2] Integrar código opcional ao login em apps/api/src/servidor.ts e apps/site-imobiliaria/src/lib/api.ts e painel/Painel.tsx.

## US3 Recuperação

- [x] T011 [US3] Testar consumo concorrente, desativação e isolamento em apps/api/src/segundo-fator.test.ts.
- [x] T012 [US3] Implementar recuperação/desativação e estado público em apps/api/src/segundo-fator.ts e componente SegundoFator.tsx.

## Validação e publicação

- [x] T013 Validar duas conexões PostgreSQL em apps/api/src/producao.integracao.test.ts e fluxo compilado em e2e/portal/segundo-fator.spec.ts.
- [ ] T014 Validar formatos móveis, checks e publicação exata; registrar resultados em specs/066-segundo-fator/quickstart.md e recibo externo da entrega.

Dependências: T001-T004 precedem histórias; T005-T008 → T009-T010 → T011-T012 → T013-T014. Não há execução de código em paralelo nesta parcela; pesquisa pode ocorrer separada de arquivos de implementação. Entrega incremental preserva login sem inscrição e só ativa o fator confirmado. Checklist de requisitos: 8 itens completos, zero pendentes; não representa implementação concluída.

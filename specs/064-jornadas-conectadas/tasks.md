# Tarefas — entregas sequenciais

## Preparação
- [x] T001 Especificar jornadas, contratos e critérios em specs/064-jornadas-conectadas/.
- [x] T002 Receber SHA consolidado e preservar base em specs/064-jornadas-conectadas/validacao.md.

## US1 — Hoje e confiabilidade
- [x] T003 [US1] Escrever testes de prioridade, ausência, erro e limite em apps/site-imobiliaria/src/plataforma/hoje-pendencias.test.ts.
- [x] T004 [US1] Testar e implementar leitura leve e permissões em packages/mod-imobiliaria/src/plataforma.ts e plataforma.test.ts.
- [x] T005 [US1] Testar e implementar resumo documental mínimo em packages/mod-documentos/src/index.ts.
- [x] T006 [US1] Integrar fila, filtros, erros parciais e foco em apps/site-imobiliaria/src/plataforma/HojePendencias.tsx e Hoje.tsx.
- [x] T007 [US1] Navegar direto à conferência em apps/site-imobiliaria/src/plataforma/OperacaoImobiliaria.tsx.
- [x] T008 [US1] Validar jornada completa local em e2e/negocios/hoje-pendencias.spec.ts.
- [x] T009 [US1] Registrar verificar, CI, telas e publicação da fase1 em specs/064-jornadas-conectadas/validacao.md.

## Próximas fases — após fase1 publicada
- [x] T010 [US2] Detalhar e entregar comparação/retorno sobre seleção existente em apps/site-imobiliaria/src/.
- [ ] T011 [US3] Detalhar e entregar evidências e acessibilidade do grafo em apps/site-imobiliaria/src/plataforma/.
- [ ] T012 [US4] Detalhar e entregar vínculo terreno/cenário em packages/mod-construtora/src/viabilidade.ts e tela consumidora.
- [ ] T013 [US5] Detalhar e entregar formulários/ausências/rascunho em apps/site-imobiliaria/src/painel/gestao/.
- [ ] T014 [US6] Detalhar e entregar IA contextual/evaluações em packages/mod-crm/src/assistente-ficha.ts e ferramentas declaradas.
- [ ] T015 [US7] Detalhar cobertura de60meses por fonte autorizada em packages/mod-integracoes/src/.

Dependências: T002 antes de runtime; testes antes de implementação; publicação de cada fase antes da seguinte. Sem agentes paralelos; verificação independente pode executar simultaneamente quando não houver escrita nos mesmos arquivos.

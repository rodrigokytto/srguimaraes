# Tarefas

- [X] T001 Pesquisa, especificação e plano em specs/054-prospeccao-empresas-tga/.
- [X] T002 [US1] Testes red do coletor em packages/mod-integracoes/src/prospeccao.test.ts.
- [X] T003 [US1] Coletor persistente, paginação, minimização e opt-out em prospeccao.ts.
- [X] T004 [US1] Router, controles de coleta e agente na central de integrações.
- [X] T005 [US2] Qualificação determinística, serviço CRM e projeção no grafo.
- [X] T006 [US3] Interface responsiva e teste E2E.
- [X] T007 Verificar, PR, CI e test:prd. Código 219c447 aprovado localmente, nos seis controles técnicos do CI e no revisor consultivo; inclui regressão de isolamento social.
- [X] T008 Homologar fonte real, candidata e publicar com backup e manifesto. Revisão 219c447 em 100%; 512 estabelecimentos reais preservados, 248 sinais ativos no CRM e projeção no grafo conferida. Cobertura parcial: a página seguinte respondeu 429 e a retomada respeita a espera da fonte. Ver docs/operacao/liberacao-prospeccao-20261030.md.

Dependências: T001 → T002 → T003 → T004 → T005 → T006 → T007 → T008. Execução sequencial nesta entrega; nenhum subagente solicitado.

- [X] T009 Correção posterior: projetar páginas válidas mesmo após adiamento da fonte, registrar quantidade parcial e preservar espera entre rodadas. Preservar PWA c9a5920c, validar e publicar nova candidata.

Encerramento funcional T009: fonte `4c9a06d` publicada em 100%, backup `1793385028544` e oito controles aprovados; 2.560 estabelecimentos/1.256 sinais preservados. Última conferência privada principal aguarda login, registrada no manifesto; não se criaram clientes artificiais.

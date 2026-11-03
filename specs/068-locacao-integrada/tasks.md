# Tarefas — locação integrada

## Preparação
- [x] T001 Auditar capacidades em specs/068-locacao-integrada/research.md.
- [x] T002 Definir contratos e dados em specs/068-locacao-integrada/contracts/rotas.md.

## US1 — competências mensais
- [x] T003 [US1] Escrever testes de calendário, isolamento, revisão e concorrência em packages/mod-portal/src/recorrencia.test.ts.
- [x] T004 [US1] Implementar entrada estrita e parcelas em packages/mod-portal/src/recorrencia.ts:1–24 meses, dia1–31, centavos positivos, AAAA-MM.
- [x] T005 [US1] Implementar prévia e geração atômica no serviço em packages/mod-portal/src/index.ts.
- [x] T006 [US1] Expor rotas protegidas em apps/api/src/portal.ts e testar permissões.
- [x] T007 [US1] Exibir prévia, total e confirmação em apps/site-imobiliaria/src/portal/CobrancasMensais.tsx.
- [x] T008 [US1] Validar jornada em e2e/portal/recorrencia.spec.ts com computador/celular e PostgreSQL.

## Parcelas seguintes
- [ ] T009 [US2] Especificar fechamento e origem dos valores de repasse em specs/068-locacao-integrada/contracts/repasse.md; depois conectar packages/mod-imobiliaria/src/repasse.ts.
- [ ] T010 [US3] Integrar versão e evidências do contrato ao dossiê/assinatura em packages/mod-documentos/src/assinatura-servico.ts; testar revogação e isolamento.
- [ ] T011 [US3] Implementar evidências e vigência da garantia em packages/mod-documentos/src/dossie.ts; não contratar automaticamente.
- [ ] T012 [US4] Confirmar convênio/API dos bancos diretos Sicredi/Sicoob e registrar contratos em specs/068-locacao-integrada/contracts/parceiros.md antes de alterar packages/mod-portal/src/bancos.ts.
- [ ] T013 [US5] Definir obrigação, exercício e leiaute em specs/068-locacao-integrada/contracts/dimob.md; implementar apuração e validar com responsável fiscal.
- [ ] T014 [US6] Documentar custos, margem, preços propostos e métricas em specs/068-locacao-integrada/research.md; não publicar alegações sem evidências.

## Validação e liberação
- [x] T015 Executar verificar, navegador e revisão; registrar evidências em specs/068-locacao-integrada/quickstart.md.
- [ ] T016 Consolidar com base efetivamente publicada e encaminhar recibo pelo chat publicador; não fazer merge próprio.

Dependências: US1 antes de US2; US3 pode ser pesquisada em paralelo; US4 depende de cobertura contratada; US5 depende de dados conciliados; US6 depende de custos confirmados. Primeira liberação cobre somente US1, sem habilitar integração bancária.

## Anexo 03/11 — conferência de repasse
- [x] T017 [US2] Testar cenários financeiros e rateio em packages/mod-portal/src/locacao-repasse.test.ts.
- [x] T018 [US2] Reutilizar motor público em packages/mod-portal/src/locacao-repasse.ts, sem acesso entre schemas.
- [x] T019 [US2] Expor simulação com revisão e auditoria em packages/mod-portal/src/locacao-cadastro.ts.
- [x] T020 [US2] Tela acessível de conferência em apps/site-imobiliaria/src/portal/SimulacaoRepasse.tsx; não chamar resultado de pagamento.
- [x] T021 [US2] Testar jornada e validar base atual; entregar PR separado do111.

## Operação integrada
- [x] T022 [US1] Testar publicação idempotente/vínculo/versão e cobrança em packages/mod-portal/src/locacao-operacao.test.ts.
- [x] T023 [US1] Publicar cópia imutável da origem no serviço portal e rota protegida do cadastro.
- [x] T024 [US2] Apurar movimentos existentes, fechar competência e detectar alteração posterior sem apagar histórico.
- [x] T025 [US2] Interface para publicação e fechamento, com dados reais do portal e avisos de escopo.
- [x] T026 [US2] Validar banco, concorrência, permissões, navegador e regressões antes da publicação coordenada.

T026 refere-se à validação local desta parcela; revisão remota e publicação continuam pendentes. O escopo integral do anexo permanece aberto conforme auditoria-anexo-20261103.md.

## Despesas e revisão
- [x] T027 [US2] Testar despesas e reabertura em packages/mod-portal/src/locacao-operacao.test.ts.
- [x] T028 [US2] Schemas estritos e serviço transacional de despesas/autorização/reabertura.
- [x] T029 [US2] Rotas e interface com revisão, justificativa e histórico.
- [x] T030 [US2] Validar regressões e PostgreSQL; manter PR em rascunho até escopo integral.

## Consolidação e experiência do cadastro — revisão independente 03/11
- [x] T031 Reproduzir perda de alterações nas partes e proteger inclusão, remoção e seleção.
- [x] T032 Pesquisar referências antes da limitação, paginar no banco e preservar a rota legada.
- [x] T033 Testar acima de100 registros, curingas literais, empresa/tenant, permissões e duas conexões financeiras.
- [x] T034 Regressão local consolidada:172 jornadas aprovadas/10condicionais; PostgreSQL21API+2CRM e restauração fictícia61tabelas.
- [x] T035 Reexecutar operação financeira nos seis formatos (18/18) e PWA com serviço offline habilitado (180/180).
- [ ] T036 Concluir CI remoto e revisão humana da consolidação; preservar a suspensão da publicação enquanto o escopo integral estiver aberto.

Pesquisa/UX não habilitam bancos, tributos ou repasse. A apuração permanece preliminar; lacunas dos14itens continuam na auditoria do anexo. A publicação segue suspensa até aceite do escopo integrado.

## Publicação autorizada em 03/11/2026
O responsável autorizou publicar a parcela validada do PR #121, sem declarar concluídos os demais itens do anexo. A suspensão da publicação desta parcela foi revogada. Permanecem obrigatórias a revisão humana, a conclusão das verificações, a conferência da candidata e o uso do roteiro de backup/migração/retorno. Nenhum merge próprio pelo agente.

- [ ] T037 Concluir o Estúdio no executor padrão macOS Intel, mantendo os mesmos comandos e testes. Duas tentativas ARM foram canceladas sem iniciar por indisponibilidade de capacidade; evidências no recibo operacional. Referência: https://docs.github.com/en/actions/reference/runners/github-hosted-runners .
- [ ] T038 Publicar candidata sem tráfego com imagem imutável, após backup novo e simulação do histórico real, e conferir computador/celulares/tablets.
- [ ] T039 Após revisão/merge humano e aceite, promover por etag, conferir o domínio principal e entregar o recibo com retorno compatível.

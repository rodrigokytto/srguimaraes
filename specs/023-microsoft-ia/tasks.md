# Tarefas
## Preparação
- [x] T001 Especificar jornadas, limites e aceite em spec.md.
- [x] T002 Pesquisar versões/APIs oficiais com agentes somente leitura; consolidar research.md.
- [x] T003 Resolver lock Linux/Python3.12 com hashes e auditar metadados das 141 versões.
- [x] T004 Registrar contrato, modelo de dados e proposta exata de exceção de licenças.
- [x] T005 Exceções iniciais e adicionais autorizadas expressamente; inventário Python de 141 distribuições conferido com lock/hashes e avisos complementares. Gate repetido na imagem e scanner continuam obrigatórios em T012.
## P1 — equipe real
- [x] T006 Escrever testes de workflow real e callback/limites/erros, executados localmente com framework oficial.
- [ ] T007 Implementar MAF, ponte ao Cérebro e registro de execução com tenant/permissão/orçamento.
## P1 — conhecimento real
- [x] T008 Testar indexação/consulta reais, citações, integridade, isolamento, limite de chamadas e idempotência; modelo controlado nos testes, homologação GCP pendente.
- [ ] T009 Implementar GraphRAG oficial em serviço isolado, índice versionado e consultas com fontes.
## P2 — operação
- [ ] T010 Testes e interface de saúde, equipes e conhecimento; ausência/falhas explícitas.
- [ ] T011 Integração com ferramentas, IAM privado, armazenamento isolado e cancelamento seguro.
- [ ] T012 Auditoria integral Linux/NOTICE/SBOM, scanner e testes/regras de licença automatizados.
- [ ] T013 pnpm verificar/test:prd, workflows remotos, candidata e homologação real.
- [ ] T014 Backup, origem/etag, promoção e validação no link principal; evidências e reversão.

Implementação parcial de T007/T009/T010/T011 pronta para revisão: motores oficiais, ponte, API, UI e protocolo HTTP com cancelamento. IAM, imagem, testes com modelo real e publicação ainda pendentes. T012 possui inventário completo de arquivos de licença das 141 distribuições Linux e gate que falha enquanto auditoria não aprovada; classificação integral ainda pendente. A implementação iniciou após a exceção inicial; nenhuma distribuição dos novos motores foi realizada. Nada deste checklist indica componente já ativado.

# Tarefas
## Preparação
- [x] T001 Especificar jornadas, limites e aceite em spec.md.
- [x] T002 Pesquisar versões/APIs oficiais com agentes somente leitura; consolidar research.md.
- [x] T003 Resolver lock Linux/Python3.12 com hashes e auditar metadados das 141 versões.
- [x] T004 Registrar contrato, modelo de dados e proposta exata de exceção de licenças.
- [ ] T005 Receber decisão expressa do responsável para exceção; confirmar licenças dos artefatos e notices. BLOQUEANTE.
## P1 — equipe real
- [ ] T006 Após T005, escrever testes de workflow real e callback/limites/erros.
- [ ] T007 Implementar MAF, ponte ao Cérebro e registro de execução com tenant/permissão/orçamento.
## P1 — conhecimento real
- [ ] T008 Após T005, escrever testes de snapshot/indexação/citações/isolamento e orçamento.
- [ ] T009 Implementar GraphRAG oficial em serviço isolado, índice versionado e consultas com fontes.
## P2 — operação
- [ ] T010 Testes e interface de saúde, equipes e conhecimento; ausência/falhas explícitas.
- [ ] T011 Integração com ferramentas, IAM privado, armazenamento isolado e cancelamento seguro.
- [ ] T012 Auditoria integral Linux/NOTICE/SBOM, scanner e testes/regras de licença automatizados.
- [ ] T013 pnpm verificar/test:prd, workflows remotos, candidata e homologação real.
- [ ] T014 Backup, origem/etag, promoção e validação no link principal; evidências e reversão.

Dependências: T001→T002→T003/T004→T005→T006/T008→T007/T009→T010/T011→T012/T013→T014. Testes primeiro em cada história. Pesquisa é paralela; implementação só começa após gate de licença resolvido. Nada deste checklist indica componente já ativado.

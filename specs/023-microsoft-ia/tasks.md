# Tarefas
## Preparação
- [x] T001 Especificar jornadas, limites e aceite em spec.md.
- [x] T002 Pesquisar versões/APIs oficiais com agentes somente leitura; consolidar research.md.
- [x] T003 Resolver lock Linux/Python3.12 com hashes e auditar metadados das 141 versões.
- [x] T004 Registrar contrato, modelo de dados e proposta exata de exceção de licenças.
- [x] T005 Liberação expressa de Rodrigo em 23/10/2026 registrada em licencas-proposta.md: componentes livres necessários autorizados, incluindo MPL/LGPL/GPL com exceção de runtime; pagos e sem licença proibidos. Inventário de 141 distribuições e hashes preservado.
## P1 — equipe real
- [x] T006 Escrever testes de workflow real e callback/limites/erros, executados localmente com framework oficial.
- [x] T007 Implementar MAF, ponte ao Cérebro e registro de execução com tenant/permissão/orçamento.
## P1 — conhecimento real
- [x] T008 Testar indexação/consulta reais, citações, integridade, isolamento, limite de chamadas e idempotência; modelo controlado nos testes, homologação GCP pendente.
- [x] T009 Implementar GraphRAG oficial em serviço isolado, índice versionado e consultas com fontes.
## P2 — operação
- [x] T010 Testes e interface de saúde, equipes e conhecimento; ausência/falhas explícitas.
- [x] T011 Integração com ferramentas, IAM privado, armazenamento isolado e cancelamento seguro.
- [x] T012 Auditoria integral Linux/NOTICE/SBOM, scanner e testes/regras de licença automatizados: 141 distribuições, 239 avisos, SBOM com 242 componentes e zero HIGH/CRITICAL corrigíveis. Evidência: evidencias/auditoria-final.json.
- [x] T013 pnpm verificar/test:prd, workflows remotos, candidata e homologação real.
- [ ] T014 Backup, origem/etag, promoção e validação no link principal; evidências e reversão.

T005/T012 concluídos após a autorização vigente e auditoria da imagem. T007/T009/T011 homologados no GCP, inclusive após a correção de snapshots: equipe real, duas indexações, duas consultas com fontes, versões persistidas, isolamento do PostgreSQL e do protocolo; IAM privado e cancelamento verificados. T010 possui interface e testes de ausência/falha; a conferência visual autenticada da candidata faz parte de T014, ainda pendente. T013: 756 testes Node, 21 Python, oito testes de API/Postgres real, 40 jornadas de produção e quatro workflows remotos aprovados. A promoção final de T014 depende de login da equipe na candidata e conferência em computador/celular. Não marcar T014 concluído sem promoção exata e registro de reversão.

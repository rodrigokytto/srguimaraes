# Plano de implementação — Locação integrada

Plano inicial de 02/11/2026: branch codex/locacao-integrada-20261102, base histórica DD3. A consolidação de 03/11/2026 preserva a base produtiva 95e85022; DD3 não é referência de retorno desta entrega.

## Resumo
Reutilizar portal e contratos, acrescentando prévia e geração transacional de competências mensais. Depois conectar prestação de contas, assinaturas, garantias, parceiros e DIMOB. Nenhuma geração de cobrança aciona banco.

## Contexto técnico
TypeScript, Zod, Fastify, React e repositório PostgreSQL existentes. A etapa de cadastro acrescentou as tabelas de contratos, partes e eventos pela migration aditiva0002; ela não altera cobranças/contratos legados. Pesquisa e despesas reutilizam essa estrutura, sem dependências ou tabelas adicionais. Valores em centavos; até 24 competências por lote. Testes Vitest, HTTP e Playwright. Aplicação web responsiva.

## Constituição
Isolamento tenant/empresa em transação; rotas com portal.gerenciar e proteção de origem existentes. Sem PII em fixtures/logs. Testes antes de código. Preservar guards de autenticação e arquivamento. Sem violações arquiteturais identificadas; revisão após design mantém os mesmos limites.

## Estrutura
packages/mod-portal/src/recorrencia.ts: validação e calendário puro.
packages/mod-portal/src/index.ts: operação transacional e auditoria.
apps/api/src/portal.ts: prévia e confirmação protegidas.
apps/site-imobiliaria/src/portal/CobrancasMensais.tsx: prévia e confirmação.
e2e/portal/recorrencia.spec.ts: jornada desktop/celular.

## Estratégia
Implementar US1 completa, revisar/publicar parcela separada. US2–US6 seguem tarefas explícitas e dependências próprias. Não confundir código de integração com serviço contratado ou homologado.

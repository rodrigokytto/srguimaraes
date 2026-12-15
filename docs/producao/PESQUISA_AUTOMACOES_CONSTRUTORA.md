# Pesquisa especializada: skills, MCPs e fontes para o módulo Construtora

Data: 15/12/2026. Fontes primárias consultadas (5 frentes em paralelo).

## 1. Skills Anthropic aplicáveis (github.com/anthropics/skills)
- `mcp-builder` — desenho de servidores MCP com ferramentas nomeadas por domínio/ação, esquemas, paginação, erros acionáveis, leitura vs escrita e avaliações.
- `webapp-testing` — Playwright E2E: login/perfis, criar obra, itens de orçamento, aprovações de compra, diário, medição e regressão visual.
- `pdf`, `xlsx`, `docx`, `pptx` — importar/exportar SINAPI (preservando fórmula, unidade, competência e UF), orçamento, medição, RDO, contratos, atas e treinamentos.
- `frontend-design` — dashboards densos de obra com estados vazios úteis, foco visível e vocabulário claro.
- `web-artifacts-builder`, `canvas-design` — artefatos visuais; não substituem o ERP.
- Alerta do README: são exemplos educacionais; auditar scripts e testar antes de uso crítico.

## 2. MCP servers oficiais e registry (github.com/modelcontextprotocol/servers; registry.modelcontextprotocol.io)
- Referência atuais: Fetch, Filesystem, Git, Memory, Sequential Thinking, Time. GitHub, Google Maps, PostgreSQL, Puppeteer, Sentry e Slack estão arquivados — não instalar `@modelcontextprotocol/server-*` cegamente.
- GitHub (`github/github-mcp-server`): issues/PRs/workflows; permissões mínimas.
- Playwright MCP (`microsoft/playwright-mcp`): QA E2E em ambiente isolado, nunca com token de produção.
- Banco: Supabase oficial (`read_only=true`), Neon (só dev/testes). Não conectar agente ao Postgres de produção.
- Mapbox oficial: geocodificação, rotas, matrizes — obras e fornecedores.
- Clima: `@cyanheads/open-meteo-mcp-server` (uso comercial exige plano pago).
- Sentry oficial: observabilidade da equipe técnica.

## 3. Fontes brasileiras e cadência
- SINAPI (CAIXA/IBGE): mensal, UF (MT), arquivos ZIP com XLSX/PDF; sem API REST pública documentada — automatizar download + checksum + versão/retificação; nunca sobrescrever preço usado em orçamento aprovado.
- CUB-MT (Sinduscon-MT/CBIC): mensal, relatório web; sem API.
- INCC-M/INCC-10/IGP-M (FGV): mensal, release HTML/PDF e calendário de divulgação; sem API pública.
- IPCA (IBGE SIDRA, tabela 1737): API JSON oficial `servicodados.ibge.gov.br/api/docs/agregados?versao=3`.
- INMET: estação automática Tangará da Serra A902 (operante), leituras horárias; CSV/BDMEP; tratar 9999 e vazios.
- TCU Acórdão 2.622/2013 (BDI): edifícios 1º quartil 20,34%, média 22,12%, 3º quartil 25,00% — referência de auditoria, não teto universal.
- Encargos SINAPI: Livro SINAPI Cálculos e Parâmetros (PDF), varia por UF/categoria/desoneração.
- ART (CREA-MT/e-Crea): registro por evento, sem API pública — checklist e confirmação humana.
- CNO (Receita): inscrição até 30 dias do início; Gov.br Prata/Ouro — lembretes, não submissão automática.
- eSocial: leiautes/XSD por NT, web service com certificado; monitorar documentação técnica.
- NBR 15575 (edição 2025) e NR-18 (atualizada 2025): monitorar ABNT/MTE; não ingerir integralmente sem licença.

## 4. Boas práticas MCP (spec 2026-07-28)
- Tools: nomes `dominio.acao` (1–128 chars, ASCII/`_`/`-`/`.`); `inputSchema` raiz object (Zod estrito com limites); `outputSchema` opcional.
- Hints (`readOnlyHint`, `destructiveHint`, `idempotentHint`, `openWorldHint`) são metadados, não controle de acesso.
- Erro de execução → resultado com `isError: true` e mensagem acionável; erro de protocolo → JSON-RPC.
- Paginação com cursor opaco, ordenação determinística e teto de itens.
- Streamable HTTP: endpoint único POST; autorização OAuth 2.1 + RFC 9728; bearer no header.
- Toda mutação: chave de idempotência, trilha de auditoria imutável e checagem de tenant/scope.

## 5. MCPs de dados públicos brasileiros
- MCP Brasil (github.com/Mcp-Brasil/mcp-brasil): CNPJ/BrasilAPI, IBGE, DataJud, PNCP, Transparência, DOU — 533 ferramentas; amplo demais para expor inteiro.
- Dados Públicos MCP (Licitei): DuckDB local com CNPJ, PNCP, IBGE, SINAPI — MIT.
- SINAPI MCP (VC202504): importa SINAPI 27 UFs, SICRO, ORSE, SEINFRA; calcula BDI — projeto pequeno, validar contra arquivos oficiais.
- Licinexus MCP: editais, contratos, PNCP, CNPJ (BrasilAPI/MinhaReceita) — MIT, sem chave.
- BrasilAPI (CNPJ via MinhaReceita, CEP, IBAN, bancos), PNCP API aberta, IBGE APIs, DataJud CNJ, Querido Diário.

## Decisões aplicadas nesta entrega
- Motor de automações com 19 rotinas cobrindo prazos, RDO, medições, orçamentos, cronograma, almoxarifado, 3 vias, pedidos, cotações, aprovações, recebíveis, certidões, sincronização canteiro, ART/CNO, índices mensais (SINAPI/CUB/INCC/IGP-M/IPCA) e boletim executivo semanal.
- Servidor MCP da Construtora (`/api/construtora/mcp`): somente leitura por padrão, ferramentas `dominio.acao`, Zod estrito, `isError`, hints explícitos, paginação por limite e isolamento por tenant.
- Endpoint de gatilho do agendador compatível com Cloud Scheduler (token `x-agendador-token`), além de tick em processo.

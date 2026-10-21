# Repositórios para automatizar o desenvolvimento — Imob_facil

Levantamento de 21/10/2026, aprovado pelo Rodrigo no mesmo dia (pacote de 28 itens). A licença de cada item foi conferida no próprio repositório (LICENSE, package.json/pyproject e pastas `ee/`/`enterprise/`), pela mesma regra do projeto: só MIT, Apache-2.0, BSD, ISC e PostgreSQL.

Esta lista cobre as **ferramentas do desenvolvimento**: agentes de código, orquestração, método, MCP, qualidade, CI/CD e segurança. Os 193 repositórios de **produto** continuam em `repositorios-avaliados.tsv`.

Ao todo foram 90 repositórios avaliados, alguns deles em mais de uma frente.

## Pacote recomendado (aprovar primeiro)

| # | Repositório | Licença | Para quê |
|---|---|---|---|
| 1 | anthropics/claude-code-action | MIT | Issue ou comentário `@claude` vira PR no GitHub Actions. Roda o Claude Code (comercial) com chave de API. |
| 2 | github/spec-kit | MIT | Método especificação → plano → tarefas → implementação para os agentes. |
| 3 | obra/superpowers | MIT | Skills de disciplina: TDD, depuração, planos, subagentes, worktrees. |
| 4 | dagger/container-use | Apache-2.0 | Vários agentes em paralelo, cada um com container e branch próprios (sem conflito de Postgres ou porta). |
| 5 | automazeio/ccpm | MIT | Gestão de tarefas por GitHub Issues + worktrees para agentes em paralelo (alternativa leve ao item 4). |
| 6 | upstash/context7 | MIT (cliente) | Documentação atual de Drizzle, tRPC, Fastify e Vite no contexto. O índice é SaaS. |
| 7 | github/github-mcp-server | MIT | Agente opera issues, PRs e Actions. |
| 8 | microsoft/playwright-mcp | Apache-2.0 | Agente abre o navegador e confere a tela que acabou de fazer. |
| 9 | ChromeDevTools/chrome-devtools-mcp | Apache-2.0 | Console, rede e performance do React/Vite para o agente depurar. |
| 10 | googleapis/genai-toolbox | Apache-2.0 | MCP de banco (Postgres/Cloud SQL) somente leitura, com ferramentas em YAML. |
| 11 | The-PR-Agent/pr-agent | MIT | Revisão de PR por IA (Gemini/Vertex). Só comenta, sem aprovar. |
| 12 | biomejs/biome | MIT/Apache-2.0 | Lint e formatação únicos (substitui ESLint + Prettier). |
| 13 | vitest-dev/vitest | MIT | Testes unitários e de integração. |
| 14 | testcontainers/testcontainers-node | MIT | Postgres real nos testes de integração. |
| 15 | mswjs/msw | MIT | Mock das APIs externas (bancos, WhatsApp, portais). |
| 16 | faker-js/faker | MIT | Dados falsos pt_BR para seeds e testes. |
| 17 | microsoft/playwright | Apache-2.0 | Testes E2E contra o preview do Cloud Run. |
| 18 | webpro-nl/knip | ISC | Acha código, exports e dependências mortos que os agentes deixam para trás. |
| 19 | sverweij/dependency-cruiser | MIT | Trava a arquitetura modular (ex.: módulo não importa o banco de outro). |
| 20 | evilmartians/lefthook | MIT | Git hooks: Biome + commitlint + gitleaks antes do commit. |
| 21 | conventional-changelog/commitlint | MIT | Padrão de mensagens de commit. |
| 22 | googleapis/release-please | Apache-2.0 | PR de release, versão e CHANGELOG automáticos. |
| 23 | google-github-actions/deploy-cloudrun + auth | Apache-2.0 | Deploy no Cloud Run por Workload Identity, sem chave JSON. |
| 24 | gitleaks/gitleaks | MIT | Segredos no código. Usar o binário, não a action v2 (licença própria). |
| 25 | google/osv-scanner | Apache-2.0 | Vulnerabilidades no pnpm-lock. |
| 26 | RSeidelsohn/license-checker-rseidelsohn | BSD-3-Clause | Quebra o build se entrar dependência fora da lista de licenças. |
| 27 | aquasecurity/trivy | Apache-2.0 | Scan da imagem antes do deploy. |
| 28 | anchore/syft | Apache-2.0 | SBOM da imagem. |

## Opcionais

| Repositório | Licença | Para quê / ressalva |
|---|---|---|
| anomalyco/opencode (ex-sst/opencode) | MIT | Agente headless independente de fornecedor (Gemini, GPT, local). |
| OpenHands/OpenHands + software-agent-sdk | MIT | Painel self-hosted de agentes com automação issue→PR. |
| google-gemini/gemini-cli | Apache-2.0 | Agente de terminal com Gemini/Vertex. |
| cline/cline | Apache-2.0 | Agente no VS Code com aprovação passo a passo. |
| Kilo-Org/kilocode | MIT | Agente CLI + VS Code (base opencode). |
| aaif-goose/goose (ex-block/goose) | Apache-2.0 | Agente extensível com "recipes" e MCP. |
| openai/codex | Apache-2.0 | Codex CLI (modelos OpenAI). Há código vendorizado LGPL: não redistribuir o binário. |
| SWE-agent/mini-swe-agent | MIT | Agente mínimo de correção de issue para CI. |
| Fission-AI/OpenSpec | MIT | Especificação por deltas para código já existente. Usar só se não for adotado o spec-kit. |
| gotalab/cc-sdd | MIT | Especificação estilo Kiro (alternativa menor). |
| bmad-code-org/BMAD-METHOD | MIT | Agentes-persona (PM, arquiteto, QA). Nome é marca registrada. |
| wshobson/agents | MIT | Subagentes e plugins por domínio. Importar só os de TS, backend e GCP. |
| VoltAgent/awesome-claude-code-subagents | MIT | Coleção de subagentes. |
| SuperClaude-Org/SuperClaude_Framework | MIT | Sobrepõe superpowers: escolher um. |
| davila7/claude-code-templates | MIT | Instalador de agentes, hooks e MCPs. |
| anthropics/skills | Apache-2.0 (parcial) | Só as skills Apache (mcp-builder, webapp-testing, frontend-design…). Excluir docx/pdf/pptx/xlsx (proprietárias). |
| anthropics/claude-plugins-official | Apache-2.0 | Conferir a licença de cada plugin (o plugin serena puxa GPL). |
| modelcontextprotocol/servers | Apache-2.0/MIT | MCPs de referência (filesystem, git, fetch, memory). |
| crystaldba/postgres-mcp | MIT | EXPLAIN e sugestão de índices. Modo restrito. |
| GoogleCloudPlatform/cloud-run-mcp | Apache-2.0 | Deploy e logs do Cloud Run pelo agente. Só homologação, IAM mínimo. |
| yamadashy/repomix | MIT | Empacota o repositório para LLM. |
| GLips/Figma-Context-MCP | MIT | Layout do Figma para o agente (não oficial). |
| ruvnet/ruflo (= claude-flow) | MIT | Enxame de agentes + memória. Grande e experimental: só prova de conceito isolada. |
| browserbase/stagehand | MIT | E2E em linguagem natural. Só em testes. |
| stryker-mutator/stryker-js | Apache-2.0 | Teste de mutação noturno nos pacotes críticos. |
| changesets/changesets | MIT | Alternativa ao release-please (se houver pacotes publicados). |
| nektos/act | MIT | Rodar GitHub Actions localmente. |
| pulumi/pulumi | Apache-2.0 | Infra GCP em TypeScript. State em bucket GCS, sem Pulumi Cloud. |
| dagger/dagger | Apache-2.0 | CI como código. Ainda em beta. |
| anchore/grype | Apache-2.0 | Alternativa ao trivy (escolher um). |
| ossf/scorecard | Apache-2.0 | Nota semanal de segurança do repositório. |
| aboutcode-org/scancode-toolkit | Apache-2.0 + CC-BY-4.0 | Auditoria profunda de licenças (periódica). |

## Fora do escopo open source

anthropics/claude-code e anthropics/claude-agent-sdk-typescript são proprietários (Commercial Terms). Já são a ferramenta do time e entram como **serviço contratado**, não como dependência open source. O Agent SDK não deve ser embarcado no produto do cliente, porque o `mod-ia` usa o AI SDK (Apache-2.0).

## Recusados

| Repositório | Motivo |
|---|---|
| eyaltoledano/claude-task-master | MIT + Commons Clause |
| oraios/serena | GPL-3.0 (só `src/solidlsp` é MIT) |
| smtg-ai/claude-squad | AGPL-3.0 |
| coder/xum (ex-mux) | AGPL-3.0 |
| manaflow-ai/cmux | GPL-3.0 + pastas BUSL |
| charmbracelet/crush | FSL-1.1 |
| getsentry/sentry-mcp | FSL-1.1 (usar só o endpoint remoto) |
| kodustech/kodus-ai | AGPL-3.0 + licença EE |
| renovatebot/renovate | AGPL-3.0 → usar Dependabot |
| opentofu/opentofu | MPL-2.0 → usar Pulumi |
| semgrep/semgrep e opengrep | LGPL-2.1 + regras com licença própria |
| gitleaks/gitleaks-action v2+ | Licença própria → usar o binário MIT |
| hesreallyhim/awesome-claude-code | CC BY-NC-ND (só leitura) |
| parruda/claude-swarm, linear MCP | Repositório inacessível / sem código aberto confirmado |

## Descontinuados (licença ok, não adotar)

Roo Code (encerrado em mai/2026) · vibe-kanban (em desligamento) · stravu/crystal (virou Nimbalyst) · plandex (parado desde out/2025) · humanlayer (código depreciado) · Aider (sem commit desde mai/2026, usar com cautela).

## Repositórios que mudaram de nome

sst/opencode → anomalyco/opencode · block/goose → aaif-goose/goose · qodo-ai/pr-agent → The-PR-Agent/pr-agent · All-Hands-AI → OpenHands · coder/mux → coder/xum · claude-flow → ruflo.

## Esteira proposta

1. **Planejar:** a issue vira especificação com o spec-kit, depois plano e tarefas.
2. **Executar:** `@claude` na issue aciona a claude-code-action. Para várias tarefas em paralelo, usar container-use ou ccpm, cada uma com seu Postgres via testcontainers.
3. **No commit:** lefthook roda Biome, commitlint e gitleaks.
4. **No PR:** `turbo run typecheck lint test` (Vitest + testcontainers + msw), knip, dependency-cruiser, osv-scanner e license-checker. O pr-agent comenta e um humano aprova.
5. **No deploy:** release-please, build da imagem, trivy, syft e deploy-cloudrun por Workload Identity. Actions fixadas por SHA.
6. **Rotina:** Dependabot, Scorecard semanal e Stryker noturno.

Não confirmado: a licença do Dependabot/CodeQL (recursos nativos do GitHub, não embarcados) e do MCP oficial do Figma.

# Esteira de desenvolvimento

Como uma tarefa sai de uma issue e chega ao Cloud Run, com agentes de IA fazendo a maior parte e trilhos
automáticos segurando a qualidade. Lista das ferramentas e licenças: `vendor/dev-tools.tsv` e
`docs/pesquisa/repositorios-automacao-dev.md`.

## O fluxo

| Etapa | O que acontece | Ferramenta |
|---|---|---|
| 1. Planejar | A issue vira especificação, plano e lista de tarefas | spec-kit (`/speckit-*`) |
| 2. Executar | `@claude` na issue: o agente implementa e abre o PR | claude-code-action + superpowers |
| 3. Em paralelo | Várias tarefas ao mesmo tempo, cada uma isolada | container-use ou ccpm (local) |
| 4. No commit | Formata, valida a mensagem e procura segredos | lefthook + Biome + commitlint + gitleaks |
| 5. No PR | Tipos, testes (com Postgres real), arquitetura, código morto, E2E | CI (`ci.yml`) |
| 6. Segurança | Segredos, vulnerabilidades e licenças; também toda segunda | `seguranca.yml` |
| 7. Revisão | IA comenta o PR; **um humano aprova** | PR-Agent (Gemini) |
| 8. Versão | PR de versão e CHANGELOG a partir dos commits | release-please |
| 9. Deploy | Imagem varrida (Trivy), SBOM (Syft), Cloud Run por Workload Identity | `deploy.yml` |
| 10. Manutenção | PRs semanais de dependências | Dependabot |

## Configurar uma vez

### 1. Segredos e variáveis do GitHub

Em *Settings › Secrets and variables › Actions*:

| Tipo | Nome | Para quê |
|---|---|---|
| Secret | `ANTHROPIC_API_KEY` | `@claude` nas issues e PRs |
| Secret | `GEMINI_API_KEY` | Revisão por IA (Google AI Studio) |
| Variable | `GCP_PROJETO` | Projeto do Google Cloud |
| Variable | `GCP_WIF_PROVEDOR` | Provedor do Workload Identity (passo 2) |
| Variable | `GCP_SA_DEPLOY` | Conta de serviço do deploy (passo 2) |

Sem as variáveis do GCP o deploy fica desligado; o resto funciona.

### 2. Workload Identity Federation (deploy sem chave JSON)

```bash
PROJETO=<id-do-projeto>
NUMERO=$(gcloud projects describe "$PROJETO" --format='value(projectNumber)')
REPO_GH=rrodrigogon-byte/Imob_facil
SA=deploy-github@${PROJETO}.iam.gserviceaccount.com

gcloud iam service-accounts create deploy-github --project="$PROJETO" --display-name="Deploy pelo GitHub Actions"
for papel in roles/run.admin roles/artifactregistry.writer roles/iam.serviceAccountUser; do
  gcloud projects add-iam-policy-binding "$PROJETO" --member="serviceAccount:$SA" --role="$papel"
done

gcloud iam workload-identity-pools create github --project="$PROJETO" --location=global --display-name="GitHub"
gcloud iam workload-identity-pools providers create-oidc imob-facil --project="$PROJETO" --location=global \
  --workload-identity-pool=github --issuer-uri="https://token.actions.githubusercontent.com" \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository" \
  --attribute-condition="assertion.repository=='${REPO_GH}'"

gcloud iam service-accounts add-iam-policy-binding "$SA" --project="$PROJETO" \
  --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/projects/${NUMERO}/locations/global/workloadIdentityPools/github/attribute.repository/${REPO_GH}"

echo "GCP_WIF_PROVEDOR=projects/${NUMERO}/locations/global/workloadIdentityPools/github/providers/imob-facil"
echo "GCP_SA_DEPLOY=${SA}"
```

O serviço `guimaraes-teste` e o repositório `imob-facil` do Artifact Registry já existem
(criados por `infra/gcp/guimaraes-teste.sh`). O deploy só troca a imagem e mantém as variáveis do serviço.

### 3. Proteger o main

*Settings › Branches › Add rule* para `main`: exigir PR, 1 aprovação, e os checks
**Tipos, estilo, testes e arquitetura**, **Ponta a ponta (Playwright)**, **Segredos (gitleaks)**,
**Licenças das dependências** e **Vulnerabilidades (OSV-Scanner)**.

### 4. Na máquina de cada desenvolvedor

```bash
pnpm install                       # liga os git hooks
brew install gitleaks              # segredos no pre-commit (sem ele, só o CI confere)
pnpm db:subir
psql "postgres://plataforma:plataforma@localhost:5432/plataforma" -f infra/postgres/agente-leitura.sql
export GITHUB_PERSONAL_ACCESS_TOKEN=...   # MCP do GitHub
```

Ao abrir o Claude Code na pasta, aprove os servidores MCP do projeto e o plugin superpowers quando ele pedir.

Opcional, para vários agentes em paralelo: `brew install dagger/tap/container-use` e
`claude mcp add container-use -- container-use stdio`.

## Usar no dia a dia

- **Funcionalidade nova:** abra a issue e comente
  `@claude use /speckit-specify e /speckit-plan para esta issue e abra um PR só com a especificação`.
  Revise a especificação; depois `@claude implemente as tarefas de specs/<nnn>-<nome>`.
- **Correção:** `@claude corrija: <o que acontece> — escreva primeiro o teste que reproduz`.
- **Revisão:** o PR-Agent comenta sozinho ao abrir o PR. No PR: `/review`, `/improve`, `/ask "..."`.
- **Commits:** `tipo(escopo): descrição` em português. O hook recusa mensagem fora do padrão.

## O que a primeira varredura achou (21/10/2026)

O OSV-Scanner encontrou 8 vulnerabilidades conhecidas. Ficaram aceitas por 30 dias em `osv-scanner.toml`
para o CI nascer verde, cada uma com motivo. Em 21/11/2026 o CI volta a falhar se não forem corrigidas.

| Pacote | Gravidade | Correção | Onde |
|---|---|---|---|
| drizzle-orm 0.44.7 | Alta | 0.45.2 | Produção |
| react-router 6.30.6 | Média (2) | 7.18.0 (versão maior) | Produção (site) |
| tinypool 1.1.1 | Crítica (2) | via vitest 4+ | Só testes |
| vitest / @vitest/mocker 3.2.7 | Média (3) | 4.1.12+ | Só testes |

Outras observações:
- **Biome** entra aos poucos: o CI e o hook só olham arquivos alterados. Formatar o repositório inteiro
  geraria cerca de 9 mil linhas de diferença e conflitos com trabalho em andamento.
- **knip** apontou 2 arquivos e 5 exports sem uso no site (`MODO_ESTATICO`, `dinheiro`, `NOME_AGENTE`,
  `ResultadoBusca`, `ImovelAdmin`). Ficam como aviso no CI.
- **RLS:** numa conexão reaproveitada do pool, `current_setting('app.tenant_id', true)` volta `''`
  e o cast para uuid gera erro em vez de zero linhas. Não vaza dado, mas vale trocar por
  `nullif(current_setting('app.tenant_id', true), '')::uuid` em `politicaRlsTenant`.

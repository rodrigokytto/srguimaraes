# CLAUDE.md — Plataforma do grupo (Imob_facil)

Guia para o Claude Code e outros agentes de código neste repositório. Vale junto com a constituição
em `.specify/memory/constitution.md` e o `README.md`.

## Idioma

Tudo em português do Brasil: código de domínio, comentários, mensagens de commit, PRs, telas e documentos.
Inglês só para nomes de ferramentas e APIs de terceiros.

## Comandos

```bash
pnpm install                 # instala e liga os git hooks (lefthook)
pnpm db:subir                # Postgres (pgvector), NATS e Redis locais
pnpm typecheck               # tipos de todos os pacotes (Turborepo)
pnpm test                    # testes unitários (Vitest)
TESTES_INTEGRACAO=1 pnpm test  # + integração com Postgres real (precisa de Docker)
pnpm e2e                     # ponta a ponta do site (Playwright, build estático)
pnpm lint                    # Biome nos arquivos alterados em relação ao main
pnpm arquitetura             # trilhos de dependência (dependency-cruiser)
pnpm codigo-morto            # arquivos, exports e dependências sem uso (knip)
pnpm licencas                # licenças das dependências de produção
pnpm verificar               # tipos + testes + arquitetura + licenças: rode antes de abrir PR
pnpm --filter @plataforma/<pacote> test   # um pacote só
```

## Como trabalhar

1. **Funcionalidade nova:** `/speckit-specify` → `/speckit-plan` → `/speckit-tasks` → `/speckit-implement`.
   As especificações ficam em `specs/<nnn>-<nome>/`. Correção pequena não precisa de especificação.
2. **Teste antes:** escreva o teste que falha, depois o código (skill `superpowers:test-driven-development`).
3. **Bug:** reproduza com teste, ache a causa e corrija (skill `superpowers:systematic-debugging`).
4. **Antes de dizer que terminou:** rode `pnpm verificar` e mostre a saída. Sem saída, não terminou.
5. **Commits:** Conventional Commits em português, escopo = módulo
   (`feat(imobiliaria): busca por faixa de parcela`, `fix(crm): conta contato do grupo`).
6. **PR:** preencha o modelo. Agente nunca aprova nem faz merge do próprio PR.

## Arquitetura (o CI barra quem quebrar)

- `packages/modulo-sdk`: contrato de módulo, eventos, serviços e ferramentas de agente.
- `packages/db`: conexão, `comTenant` (fixa `app.tenant_id` na transação) e `politicaRlsTenant`.
- `packages/mod-*`: um módulo por negócio. **Um schema Postgres por módulo.**
- `apps/api`: Fastify + tRPC, liga só os módulos de `MODULOS_HABILITADOS`.
- `apps/site-imobiliaria`: React + Vite; `--mode estatico` gera o protótipo sem servidor.

Regras:
- Pacote usa outro só por `@plataforma/<nome>`. Nunca `../../mod-x/src/...`.
- Módulos não leem tabelas de outros: usam eventos e serviços declarados.
- `packages/*` nunca importa de `apps/*`.
- Toda tabela de negócio tem `tenant_id` + `politicaRlsTenant`; todo acesso passa por `comTenant`.
- Dependência nova: só MIT, Apache-2.0, BSD, ISC ou PostgreSQL. Confira com `pnpm licencas`.

## LGPD e IA (inegociável)

- Oferta entre empresas do grupo só com consentimento `compartilhamento_grupo`.
- Limite de contato é do grupo: 4 contatos ativos em 30 dias, 48 h entre contatos.
- Receita oftalmológica (dado de saúde) fica isolada na ótica: fora do Cliente 360, do grafo e dos agentes.
- Agentes de IA do produto só agem por ferramentas declaradas, com permissão, tenant e auditoria.
- Nunca coloque CPF, telefone, e-mail ou receita em log, URL, fixture com dado real ou prompt de teste.
  Use `fakerPT_BR` para dados de teste.
- WhatsApp com cliente só pela Cloud API oficial da Meta (Baileys e Evolution API foram recusados).
- Exceção decidida pelo responsável em 23/10/2026: avisos internos à equipe (resumo e alertas do radar de
  mercado) saem pelo servidor WAHA da empresa (`apps/api/src/notificador.ts`). Só números da equipe, cadastrados
  por quem administra; nunca cliente, lead ou oferta. Risco aceito: WAHA não é API oficial e o número pode ser
  bloqueado pela Meta, então use um número dedicado e mantenha o e-mail como canal paralelo.
  A configuração (destinatários, SMTP, WAHA e chave geral) fica em Integrações (`/plataforma/integracoes#whatsapp-waha`), por empresa, com
  senha e chave cifradas (`apps/api/src/avisos-equipe.ts`); nada é enviado sem a chave geral ligada.

## IA da plataforma

Os agentes do produto usam modelos abertos servidos por nós (`pnpm ia:subir`, guia em `docs/IA-LOCAL.md`).
Não adicione provedor pago de fora do GCP. Rotas de atendimento e copiloto são moderadas (`servicos.ts`).
Modelo novo entra em `vendor/modelos.tsv` com a licença dos pesos conferida.

## Ferramentas para o agente (MCP em `.mcp.json`)

- `context7`: documentação atual de Drizzle, tRPC, Fastify, Vite e React. Use antes de escrever código de biblioteca.
- `github`: issues, PRs e Actions (precisa de `GITHUB_PERSONAL_ACCESS_TOKEN` no ambiente).
- `playwright` e `chrome-devtools`: abra a tela que você mudou e confira antes de entregar.
- `banco`: Postgres local somente leitura (papel `agente_leitura`, criado por `infra/postgres/agente-leitura.sql`).

## Não faça

- Não rode `pnpm formatar` no repositório inteiro: o Biome entra aos poucos, pelos arquivos alterados.
- Não mude `osv-scanner.toml` para silenciar vulnerabilidade sem prazo e motivo.
- Não faça deploy, `git push --force` nem altere `infra/gcp` sem pedido explícito.
- Não leia nem grave `.env`.

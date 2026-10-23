# Constituição da Plataforma do Grupo (Imob_facil)

Princípios que toda especificação, plano e implementação deste repositório precisa seguir,
feita por pessoa ou por agente de IA. O `/speckit-plan` confere o plano contra esta lista.

## Princípios

### I. Modular de verdade
Cada negócio é um módulo (`packages/mod-*`) com contrato do `modulo-sdk`. Um Postgres schema por módulo.
Módulos não leem tabelas uns dos outros: conversam por eventos (`pessoas.pessoa.criada`) e por serviços
declarados (`core.consentimentos`). O `dependency-cruiser` barra import para dentro do `src` de outro pacote.

### II. Multi-tenant com RLS sempre
Toda tabela de negócio tem `tenant_id` e política gerada por `politicaRlsTenant`. Todo acesso passa por
`comTenant`. O mesmo código roda como SaaS e instalado no cliente (Docker/Kubernetes).

### III. LGPD no desenho, não depois
- Oferta entre empresas do grupo só com consentimento explícito (`compartilhamento_grupo`).
- Limite de contato é do grupo: 4 contatos ativos em 30 dias e 48 h entre contatos.
- Receita oftalmológica é dado de saúde: fica isolada na ótica, fora do Cliente 360, do grafo e dos agentes.
- Dado pessoal não vai para log, URL nem prompt sem necessidade.

### IV. Teste antes (inegociável)
Regra de negócio nasce com teste (Vitest). Mudança em banco ou RLS ganha teste de integração com Postgres
real (testcontainers). Tela pública ganha teste de ponta a ponta (Playwright). Nenhum PR reduz testes.

### V. Agentes de IA só agem por ferramentas
Agentes usam as ferramentas declaradas pelos módulos, com permissão, tenant e auditoria. Pontuação de
propensão vem do motor de próxima melhor ação, nunca do LLM. Aprendizado só com aprovação humana.

### VI. Só licença permissiva
Dependências e código de terceiros: MIT, Apache-2.0, BSD, ISC, PostgreSQL (fontes: OFL-1.1).
Recusados: GPL, LGPL, AGPL, MPL, BUSL, SSPL, Elastic, fair-code/Commons Clause, FSL e repositório sem licença.
`pnpm licencas` quebra o CI se entrar algo fora da lista.

### VII. Simples e em português
Nomes de domínio, comentários, mensagens e telas em português do Brasil. Começar pelo mais simples que resolve;
nada de abstração para caso que ainda não existe.

## Restrições técnicas

TypeScript estrito · pnpm + Turborepo · Fastify + tRPC · Drizzle + Postgres (pgvector) · React + Vite ·
Cloud Run no GCP · WhatsApp com cliente só pela Cloud API oficial da Meta (avisos internos à equipe pelo WAHA da empresa, decisão de 23/10/2026 registrada no CLAUDE.md) · IA por API com rota por tarefa e reserva.

## Fluxo de trabalho

1. Issue → `/speckit-specify` → `/speckit-plan` → `/speckit-tasks` → `/speckit-implement`.
2. Commits no padrão Conventional Commits, em português (`feat(crm): limita contato por grupo`).
3. PR passa por CI (tipos, Biome, testes, arquitetura, licenças, segredos, vulnerabilidades), revisão por IA
   e aprovação humana. Agente nunca aprova nem faz merge do próprio PR.

## Governança

Esta constituição vale acima de qualquer plano. Mudar um princípio exige PR próprio, aprovado pelo responsável
técnico, com o motivo registrado.

**Versão**: 1.0.0 | **Ratificada**: 2026-10-21 | **Última alteração**: 2026-10-21

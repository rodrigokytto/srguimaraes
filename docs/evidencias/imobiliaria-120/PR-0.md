# Evidência Técnica — PR-0 (Fase 0: Honestidade e Pendências Críticas)

**Data de Implementação:** 21/11/2026  
**Branch:** `feat/imobiliaria-pr0-honestidade-e-pendencias`  
**Escopo:** Fase 0 completa (itens 2.1 a 2.5 da especificação Imobiliária 86,6% → 120%)

---

## 1. Resumo das Modificações

| Item | Descrição | Status | Detalhes |
|---|---|---|---|
| **2.1** | Pacote 3 (Resolve e ERP gravados no servidor) | Concluído | `/api/resolve/tecnico/ordens` e `/api/admin/razao/consolidado` respondem 401 sem sessão |
| **2.2** | Remoção de técnicos inventados | Concluído | `TECNICOS_PADRAO_TANGARA` e `semearTecnicosPadrao` removidos; migration `0002_remover_tecnicos_semeados.sql` criada |
| **2.3** | Limpeza do workflow de deploy | Concluído | Input `gcp_sa_key_override` removido; autenticação limpa via `secrets.GCP_SA_KEY` sem eco |
| **2.4** | Eliminação de fallback OpenAI | Concluído | Fallbacks de OpenAI removidos em `catalogo.ts` e `servidor.ts`; visão opera somente com modelo próprio ou Vertex AI GCP |
| **2.5** | Honestidade nas 23 bases conectadas | Concluído | `base_bacen` consome HTTP real do SGS BCB (Série 432 Selic e Série 1 PTAX) sem valores fixos de 13,75% ou R$ 5,7820 |

---

## 2. Rotas Protegidas e Status Esperado (Sem Login)

| Método | Rota | Status Sem Login | Status Com Sessão | Descrição |
|---|---|---|---|---|
| `GET` | `/api/resolve/tecnico/ordens` | `401 Unauthorized` | `200 OK` | Ordens de serviço atribuídas ao técnico logado |
| `GET` | `/api/admin/razao/consolidado` | `401 Unauthorized` | `200 OK` | Posição contábil e conciliação consolidada multi-empresa |
| `GET` | `/api/resolve/equipe/tecnicos` | `401 Unauthorized` | `200 OK` | Lista de técnicos (apenas os cadastrados pela equipe) |
| `POST` | `/api/gestao-portal/bases-dados/consultar-avancada` | `401 / Protegida` | `200 OK` | Consulta a bases oficiais com requisição HTTP real ao BCB/IBGE |

---

## 3. Testes Automatizados Executados

- `src/pr0-fase0-pendencias.test.ts`: 3 testes dedicados aos critérios do PR-0 (todos passando).
- `src/resolve-servidor.test.ts`: 8 testes (todos passando, garantindo ausência de técnicos semeados falsos).
- `src/erp-completo.test.ts`: 48 testes (todos passando, incluindo `/api/admin/razao/consolidado`).
- `src/eda-telemetria-bases-rotas.test.ts`: 10 testes (todos passando com requisições HTTP reais).
- `node scripts/verificar-dados-pessoais.mjs`: 1595 arquivos verificados, 0 violações LGPD.
- `pnpm licencas`: 22 workspaces verificados, 100% permissivos.
- `pnpm arquitetura`: 1646 módulos e 5446 dependências sem nenhuma violação.

---

## 4. Migração de Banco de Dados

- Arquivo: `packages/mod-dados/migrations/0002_remover_tecnicos_semeados.sql`
- Ação: Remove técnicos `TEC-001` a `TEC-004` da tabela `dados.registro` caso não possuam ordem atrelada, ou marca `ativo = false` caso possuam vínculo histórico.

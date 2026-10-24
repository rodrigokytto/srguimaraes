# Plano — mercado autônomo

| Peça | Onde | Observação |
|---|---|---|
| Rotina (sentinela, analista, templates, idempotência) | `packages/mod-leiloes/src/rotina-mercado.ts` | Registros `mercado_rotina`, `mercado_tarefa` e `mercado_envio` no schema `leiloes` (registro genérico com RLS); sem migration |
| Coleta por fonte e fechamento do dia | `RadarMercado.coletar({fontes})`, `fecharDia`, `execucoes` em `mercado.ts` | Com `fontes`, o índice e o grafo ficam para `fecharDia` |
| Rotas tRPC | `leiloes.mercado.rotina.{ultima,executar}` e `leiloes.mercado.tarefas.{listar,decidir}` | |
| Porta `Notificador` | `mod-leiloes`; implementação em `apps/api/src/notificador.ts` | SMTP próprio (sem dependência nova) e WAHA por `fetch` |
| Concorrentes | `apps/api/src/fonte-concorrentes.ts` | Leitor genérico: JSON-LD (Offer, BuyAction, about, additionalProperty) → og:title → "Valor: R$" → preço da listagem |
| Rotas do agendador | `GET /mercado/fontes`, `POST /mercado/coletar/:fonte` (500 em falha, para nova tentativa), `POST /mercado/rotina` | |
| Fluxo | `infra/gcp/producao/mercado-diario.workflow.yaml` | `parallel for` com limite 3, nova tentativa em 429/5xx e falha de conexão |
| Tela | `apps/site-imobiliaria/src/plataforma/MercadoDiario.tsx` | Menu "Mercado do dia" |

Decisões: Cloud Tasks ficou dispensado, porque o `parallel for` do Workflows já dá paralelismo, nova tentativa e
espera pelo fim de todas as fontes antes da rotina. O alerta do Cloud Monitoring dispara quando a execução falha e
quando não há sucesso em 26 h.

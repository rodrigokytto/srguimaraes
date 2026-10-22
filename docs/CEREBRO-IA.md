# Cérebro e IA — guia da tela `/plataforma/cerebro`

Tela de governança da IA do grupo: gasto, qualidade e segurança dos modelos e agentes. Especificação em
`specs/009-cerebro-ia/spec.md`; código em `packages/mod-ia` (backend) e
`apps/site-imobiliaria/src/plataforma/Cerebro.tsx` + `plataforma/cerebro/` (tela).

Permissões: `ia.administrar` (todas as abas), `ia.aprovar` (caixa de aprovações) e `ia.usar` (agentes enviam
itens para aprovação e spans de ferramentas). O perfil administrador recebe as três.

## Abas

| Aba | O que faz |
|---|---|
| Visão geral | Gasto × limite (alerta a partir de 80%), chamadas, tokens, latência p50/p95, erros, % de reserva, série diária, tabela por modelo e por tarefa. Só produção: playground, avaliações e bateria ficam fora. |
| Rotas e modelos | Principal, reserva, aprovação humana, moderação e instrução ativa por tarefa. Alterar exige motivo e grava histórico (quem, quando, antes/depois). Atendimento e copiloto não podem ter a moderação desligada. Reserva acionada nas últimas 24 h com o motivo. |
| Instruções e versões | Versões numeradas por tarefa → ambiente de teste → produção; promover, reverter, diff (jsdiff) e exportar/importar no formato Dotprompt (`.prompt`). O cérebro usa a versão em produção. |
| Playground | Mesma mensagem em 1 a 4 modelos lado a lado, com custo, tokens, tempo e moderação; salvar como caso de teste. Não conta no uso nem grava aprendizado. |
| Avaliações | Conjuntos e casos, experimentos em fila no processo, critérios automáticos (igual, contém, não contém, regex), juiz pela rota copiloto, nota humana de 1 a 5 e arena com voto cego e ranking Elo. |
| Aprendizados e aprovações | Caixa única: aprendizados propostos, ações de agentes e respostas que exigem revisão. Aprovar, editar ou rejeitar (motivo obrigatório), prazo e trilha. Outros módulos enviam itens pelo serviço `ia.aprovacoes`. As etapas do mod-automacao aguardando aprovação aparecem ao lado e são decididas pelo próprio módulo. |
| Execuções e rastros | Spans no padrão OpenTelemetry GenAI (`gen_ai.operation.name`, `gen_ai.request.model`, `gen_ai.provider.name`, `gen_ai.usage.*`): tarefa → tentativas de modelo → moderação, com ferramentas e subagentes registrados por `ia.rastros.registrarSpan`. Árvore com selos de tokens, custo e tempo; modo ao vivo. |
| Modelos e saúde | Servidores próprios (`/health`), métricas do vLLM (fila, tokens/s, TTFT, cache KV), GPU pelo dcgm-exporter, llama-swap, catálogo de `vendor/modelos.tsv` com licença dos pesos, benchmarks registrados, preços e limites. |
| Moderação | Contagem por tarefa, ação e categoria; casos com trecho mascarado e "falso positivo"; bateria adversarial embutida (7 ataques genéricos) e importação do `report.jsonl` do garak. |

## Configuração

Além das variáveis de `configPorAmbiente` (ver `docs/IA-LOCAL.md`):

- `IA_METRICAS_VLLM` — URLs de `/metrics` do vLLM, separadas por vírgula.
- `IA_METRICAS_DCGM` — URLs do dcgm-exporter.
- `IA_LLAMA_SWAP_URL` — endereço do llama-swap (consulta `/running`).
- `IA_CATALOGO_MODELOS` — caminho do `modelos.tsv` (na imagem: `/app/vendor/modelos.tsv`).

A tela não aceita endereço para sondar: só os do ambiente.

Com `GRUPO_REPOSITORIO=postgres`, rotas por tenant, versões, conjuntos, experimentos, votos, aprovações,
decisões de moderação, benchmarks, preços, limites e agregados diários de uso ficam no schema `ia`
(`packages/mod-ia/migrations/0001_registros.sql`, RLS por tenant). Sem banco, ficam em memória até reiniciar.

## Dados e privacidade

- Rastros, decisões de moderação, casos de teste e itens de aprovação guardam texto mascarado
  (CPF, CNPJ, telefone, e-mail e cartão viram rótulos). O texto original vai só para o modelo.
- Usos e spans ficam num buffer circular em memória (detalhe recente); o que persiste é o agregado diário por
  tarefa, provedor, modelo e empresa, com histograma de latência para p50/p95. Os dias são contados em UTC.
- Preços começam vazios: cadastre com a fonte (tabela do Vertex AI na conta do GCP, genai-prices/models.dev ou o
  custo da GPU rateado). Sem preço, o custo aparece como zero — nenhum preço foi inventado no código.

## Limites conhecidos

- Os agregados de uso ficam em cache por instância; com várias instâncias no Cloud Run o gasto do mês pode
  atrasar alguns segundos entre elas.
- O limite por empresa é exibido e alerta, mas o bloqueio automático continua só por provedor
  (`limiteMensalCentavos`). O pedido ao cérebro precisa informar `empresaId` para entrar no gasto da empresa.
- Os aprendizados aprovados continuam na memória do processo (como antes); a fila de aprovações persiste e
  recoloca o aprendizado na memória quando ele é decidido.
- Experimentos rodam numa fila dentro do processo: reiniciar o servidor no meio deixa o experimento em
  "executando".

## Ficou para depois

- **agent-prism** (árvore pronta) e **Laminar** como pacotes: a árvore foi feita à mão no mesmo espírito.
- **Agenta** e **ai-elements**: o fluxo versão → ambiente e os cartões de aprovação foram escritos aqui.
- **Monaco**: o editor de instruções é um `textarea`; diff com jsdiff.
- **FastChat**: a arena com voto cego e Elo foi escrita aqui, sem o servidor do FastChat.
- **garak / giskard** como jobs agendados e **lm-evaluation-harness / lighteval**: rodam fora; a tela importa ou
  registra os resultados.
- **gpustack**: a tela lê health, vLLM, dcgm-exporter e llama-swap; não gerencia instâncias.
- Exportador OTLP para o Cloud Trace (os spans já seguem as convenções GenAI).

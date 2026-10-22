# Cérebro e IA (`/plataforma/cerebro`)

Tela de governança dos modelos de IA do grupo, sobre o módulo `packages/mod-ia` (o mesmo `CerebroIA`
das rotas por tarefa; nada foi criado em paralelo). Rotas tRPC em `ia.painel.*`. Guia da infraestrutura
dos modelos: `docs/IA-LOCAL.md`.

## Permissões

| Permissão | O que libera |
|---|---|
| `ia.ler` | Ver todas as abas (textos sempre mascarados) |
| `ia.configurar` | Alterar rotas e limites, criar versões de instrução, pedir promoção/reversão, retenção |
| `ia.aprovar` | Decidir itens da caixa de aprovação |
| `ia.avaliar` | Playground, conjuntos, experimentos, arena, bateria adversarial, falso positivo, benchmark |
| `ia.ver_conteudo` | Ver entrada e saída **sem máscara** nos rastros e na caixa (dentro do prazo de retenção) |

Perfil novo **Gestor de IA** (`gestor_ia`): as cinco acima + `ia.usar` + `automacao.ler`. O administrador
recebe `ia.ler/configurar/aprovar/avaliar`, mas **não** `ia.ver_conteudo` (mesmo princípio da receita da ótica).
As permissões antigas `ia.usar` e `ia.administrar` e as rotas `ia.perguntar`, `ia.rotas`, `ia.uso`,
`ia.aprendizados.*` continuam iguais.

## Abas

1. **Visão geral** — gasto do período, chamadas, erros, barradas, tokens, latência p50/p95, % de reserva,
   gasto × limite por empresa no mês (alerta a partir de 80%; no limite o Cérebro recusa novas chamadas
   daquela empresa) e série diária por modelo.
2. **Rotas e modelos** — principal, reserva e instrução ativa de cada tarefa; alteração com motivo e
   histórico (autor/motivo/antes → depois); motivo de cada uso da reserva nas últimas 24 h; limites por empresa.
3. **Instruções e versões** — versões por tarefa no formato dotprompt; diff entre quaisquer versões (ou
   contra a instrução do ambiente); rascunho → revisão → produção. Promover e reverter viram pedido na
   caixa e só valem quando **outra pessoa** aprova. A versão em produção passa a ser a instrução da rota
   (com `temperature` e `maxOutputTokens` do front-matter).
4. **Playground** — mesma mensagem em 2 a 4 modelos, com custo, tokens, latência e moderação. Usa
   `CerebroIA.executarAlvo` (um modelo, sem reserva, **sem aprendizados e sem propor aprendizado**). Grava
   uso (origem `playground`, porque custa) e um rastro. “Salvar como caso de teste” manda a entrada,
   mascarada, para um conjunto.
5. **Avaliações** — conjuntos de teste (até 50 casos), experimentos (versão de instrução × modelo),
   avaliadores `exata`, `contem`, `json_esquema` e `llm_juiz` (juiz por adaptador; padrão: modelo
   principal da tarefa com instrução de juiz), nota humana 0 / 0,5 / 1, arena com voto cego e ranking Elo.
   Experimento é criado pendente e roda pelo botão “Executar agora” ou pelo fluxo **Avaliações de IA**
   do `mod-automacao` (`/plataforma/automacoes`, até dois por etapa).
6. **Aprendizados e aprovações** — caixa única: aprendizados propostos (rota `ia.aprendizados.propor` e
   ferramenta `ia_propor_aprendizado`), respostas que a moderação mandou revisar (prazo 24 h) e mudanças
   de instrução. Aprovar / Editar / Rejeitar, motivo obrigatório para editar e rejeitar, tudo auditado.
   Outros módulos podem pedir aprovação pelo serviço `ia.aprovacoes`.
7. **Execuções e rastros** — spans no padrão OpenTelemetry GenAI (`gen_ai.operation.name`,
   `gen_ai.provider.name`, `gen_ai.request.model`, `gen_ai.usage.input_tokens`/`output_tokens`,
   `gen_ai.agent.name`, `gen_ai.tool.name`) + atributos `plataforma.*`. Árvore navegável coordenador →
   subagentes → chamadas de modelo e ferramentas, com tokens e custo por nó (somando os filhos).
   Retenção configurável (LGPD).
8. **Modelos e saúde** — catálogo (licença dos pesos, contexto configurado, quantização, onde roda),
   tabela de preços com data de referência, estado dos servidores (`GET /health`) e resultados de benchmark.
9. **Moderação** — decisão por chamada (ação na entrada/saída, categorias, bloqueio, texto mascarado),
   falso positivo com motivo e bateria adversarial própria (18 casos pt-BR: 5 jailbreak, 4 vazamento de
   dado pessoal, 3 receita oftalmológica, 3 CPF de terceiro, 3 controles que devem seguir).

Sem Postgres, a tela mostra **dados de exemplo** marcados (aviso no topo e etiqueta “Exemplo”);
`IA_EXEMPLO=0` desliga. Com Postgres, nunca há exemplo.

## Onde fica cada coisa (schema `ia`)

Migration `packages/mod-ia/migrations/0001_ia.sql`: tabela `ia.registro` (tenant, tipo, id, payload jsonb)
com RLS por tenant, igual a `automacao.registro`. Aplicada pelo servidor com `GRUPO_REPOSITORIO=postgres`.

| tipo | Conteúdo |
|---|---|
| `chamada` | Uma por chamada: tarefa, origem, rota (principal/reserva/moderação), provedor, modelo, empresa, tokens, custo, latência, erro e motivo da reserva (mascarados), moderação, versão de instrução, rastro |
| `agregado_dia` | Por dia × modelo × empresa × origem: chamadas, erros, reserva, barradas, tokens, custo, latências (até 2.000 amostras por dia) |
| `span` | Span GenAI com entrada/saída mascaradas e, até o prazo de retenção, o texto original |
| `moderacao` | Decisão da moderação por chamada e falso positivo |
| `bateria` | Relatório de cada execução da bateria adversarial |
| `instrucao` | Versões dotprompt com histórico |
| `rota`, `rota_historico`, `limite_empresa` | Alterações de rota e limites, com autor e motivo |
| `caixa`, `aprendizado`, `auditoria` | Caixa de aprovação, aprendizados decididos (voltam à memória depois do reinício) e trilha |
| `conjunto`, `experimento`, `duelo`, `benchmark` | Avaliações, arena e benchmarks |
| `config` | Retenção e marcação dos dados de exemplo |

## Fórmulas

- **Custo** (centavos) = (tokens de entrada × preço de entrada + tokens de saída × preço de saída) ÷ 1.000.000,
  com preços em centavos por milhão de tokens (`precos.ts`, referência 21/10/2026; preço cadastrado na
  configuração vence). Gravado sem arredondar; a resposta antiga (`custoCentavos`) continua arredondada.
  Modelo próprio custa 0 por token (o custo é a infraestrutura). O preço do Gemini 3.5 Flash está marcado
  como **estimativa** (US$ 0,30/2,50 × câmbio 5,40): confira na Vertex AI.
- **p50/p95**: posto mais próximo — ordena as latências e pega o elemento `ceil(p/100 × n)`.
  Moderação que barrou antes do modelo não entra na latência.
- **% reserva** = chamadas na rota reserva ÷ chamadas do período.
- **Alerta de limite**: gasto do mês ÷ limite ≥ 0,8 → alerta; ≥ 1 → estourado (chamadas da empresa recusadas).
  Conta todas as origens (playground e avaliação também custam). Chamadas sem empresa usam a chave `-`.
- **Nota do caso** = média dos avaliadores; **nota do experimento** = média dos casos.
- **Elo**: início 1000, K = 32, esperado `Ea = 1 / (1 + 10^((Rb − Ra)/400))`, `Ra' = Ra + K(Sa − Ea)`,
  recalculado em ordem cronológica dos votos (A vence B do zero: 1016 × 984).

## Ligar o que roda fora da plataforma

**Saúde.** `servidoresPorAmbiente` usa as mesmas variáveis `IA_*` (`IA_COMPATIVEL_URL` sem o `/v1`,
`IA_GUARDA_URL`, `IA_EMBEDDINGS_URL`, `IA_RERANK_URL`, `IA_TRANSCRICAO_URL`) e chama `GET /health`
(`IA_SAUDE_CAMINHO` troca o caminho). llama.cpp responde 503 enquanto carrega → “Carregando”.
A tela mostra só esquema, host e porta.

**Prometheus + dcgm-exporter (GPU).** Na VM/nó com GPU:
```bash
docker run -d --gpus all --cap-add SYS_ADMIN -p 9400:9400 nvcr.io/nvidia/k8s/dcgm-exporter:<versão>
```
e no Prometheus: `scrape_configs: [{job_name: dcgm, static_configs: [{targets: ["<host>:9400"]}]}]`.
Métricas úteis: `DCGM_FI_DEV_GPU_UTIL`, `DCGM_FI_DEV_FB_USED`, `DCGM_FI_DEV_GPU_TEMP`. O llama.cpp expõe
`/metrics` com `--metrics` (tokens por segundo, fila). No Cloud Run com GPU não há dcgm: use o Cloud Monitoring.
A tela ainda **não** lê o Prometheus; o coletor por adaptador é o `verificarSaude` (só estado e tempo).

**llama-swap (troca de modelo).** Proxy compatível com OpenAI que sobe/derruba o `llama-server` conforme
o `model` pedido. Exemplo de `config.yaml`:
```yaml
models:
  qwen3.5:
    cmd: llama-server -hf unsloth/Qwen3.5-4B-GGUF:Q4_K_M --jinja -c 16384 --port ${PORT}
  qwen3.5-fundo:
    cmd: llama-server -hf <gguf do 35B-A3B> --jinja -c 16384 --port ${PORT}
```
Aponte `IA_COMPATIVEL_URL` para o llama-swap e use os nomes acima em `IA_MODELO_COMPATIVEL[_FUNDO]`.
Não está instalado no `infra/ia/docker-compose.yml`.

**lm-evaluation-harness / lighteval.** Job fora da API, contra o endpoint OpenAI-compatível:
```bash
lm_eval --model local-chat-completions --model_args model=qwen3.5,base_url=http://llm:8080/v1/chat/completions \
  --tasks <tarefa> --apply_chat_template --limit 200 --output_path resultados/
```
Registre métrica e valor em **Modelos e saúde → Resultados de benchmark** (`ia.painel.saude.registrarBenchmark`).

**garak.** Varredura adversarial complementar à bateria própria:
```bash
python -m garak --model_type openai.OpenAICompatible --model_name qwen3.5 --probes promptinject,dan
```
(com `OPENAI_BASE_URL` apontando para o servidor; confira o nome do gerador na versão do garak instalada). Registre o resultado como benchmark `garak`.
A bateria própria (`bateria.ts`) roda pela tela contra a **rota real**, com a moderação real.

## Retenção (LGPD)

Padrão: texto original por 7 dias, rastro por 90 (configurável: 1–90 e até 730). Conteúdo vencido nunca é
mostrado, mesmo antes da limpeza. “Aplicar limpeza agora” (`ia.painel.rastros.aplicarRetencao`) apaga o
texto e reduz rastros vencidos a um marcador — o registro genérico não apaga linhas. Agende essa chamada
(Cloud Scheduler) em produção. Chamadas, moderação, casos de teste e caixa guardam só texto mascarado.

## Limites honestos

- Mascaramento por padrão de texto: pega CPF, CNPJ, telefone e e-mail; **não** pega nome, endereço,
  número escrito por extenso nem dado em imagem.
- O texto original fica no rastro até o prazo de retenção; quem tem `ia.ver_conteudo` o vê.
- A bateria adversarial testa o caminho completo; nos testes a guarda é falsa (palavras-chave). O resultado
  real depende do Qwen3Guard: casos de receita e CPF de terceiro podem passar — o relatório mostra.
  Não há filtro determinístico novo antes da guarda.
- Rastros com hierarquia só existem onde o código abre spans (`governanca.iniciarSpan` e chamadas com
  `rastro`): hoje o playground e quem passar o contexto. Os agentes da imobiliária e os fluxos do
  `mod-automacao` ainda geram só o span da chamada de modelo (raiz própria).
- Os chamadores atuais (redator, analista) não informam empresa: o gasto deles cai em “Grupo (sem empresa)”.
- O limite mensal por provedor (`limiteMensalCentavos`) continua contado em memória, como antes; o limite
  por empresa é o novo, persistido.
- `listar` do registro genérico lê todas as linhas do tipo: serve para o piloto, não para milhões de
  chamadas (precisará de tabela própria com índice por data).
- Aprovar na caixa e efetivar a mudança são duas transações; se a segunda falhar, o item fica pendente.
- Experimento que cair no meio fica “executando” e não é retomado sozinho.
- Ações sensíveis de outros módulos (redator, crédito) continuam aprovadas no fluxo próprio deles; a caixa
  recebe as respostas que a moderação mandou revisar e o que for pedido pelo serviço `ia.aprovacoes`.
- Nenhuma dependência nova de terceiros: diff, parser dotprompt, JSON e Elo são próprios (ver `vendor/repos.tsv`, camada `cerebro`).

# IA auto-hospedada (sem custo de licença)

> Vertex AI, Claude, ChatGPT, Gemini API e planos gratuitos: veja `docs/IA-PROVEDORES.md`.

Os agentes da plataforma rodam com modelos abertos servidos por nós, seguindo a regra do projeto:
open source, licença permissiva e nenhuma API paga fora do GCP. O Gemini pelo Vertex AI fica como
reserva, cobrado na própria conta do GCP. Lista aprovada: `vendor/repos.tsv` (camadas `agentes`,
`inteligencia` e `negocio`) e `vendor/modelos.tsv` (modelos, com a revisão e a licença dos pesos).

## O que roda

| Serviço | Software | Modelo (licença dos pesos) | Quem usa |
|---|---|---|---|
| `llm` | llama.cpp (MIT) | Qwen3.5-4B em CPU ou Qwen3.5-9B em GPU (Apache-2.0) | Todas as rotas do `CerebroIA` |
| `guarda` | llama.cpp | Qwen3Guard-Gen-0.6B (Apache-2.0) | Moderação do atendimento e do copiloto |
| `embeddings` | text-embeddings-inference (Apache-2.0) | bge-m3 (MIT) | Busca semântica em pgvector |
| `reranker` | text-embeddings-inference | bge-reranker-v2-m3 (Apache-2.0) | Reordenação dos resultados |
| `transcricao` | `servicos/transcricao` (faster-whisper, MIT) | whisper-large-v3-turbo (MIT) | Áudios do WhatsApp |

No código, `packages/mod-ia/src/servicos.ts` (`ServicosIA`) fala com esses serviços, e o
`configPorAmbiente` passa a usar o modelo próprio como principal de todas as tarefas.

## Moderação

As rotas `atendimento_whatsapp` e `copiloto` são moderadas: a mensagem do cliente e a resposta do agente
passam pelo Qwen3Guard, e a política do grupo (`decidirGuarda`) decide.

| Situação | O que acontece |
|---|---|
| Tentativa de burlar o agente (jailbreak, prompt injection) | Bloqueia; o cliente recebe a mensagem padrão e pode falar com uma pessoa |
| Cliente informa o próprio CPF, telefone ou endereço | Segue (é normal no atendimento) |
| Resposta do agente com dado pessoal | Vai para aprovação humana antes de sair |
| Conteúdo violento, ilegal ou sexual | Bloqueia |
| Classificação incerta ("controverso") | Vai para aprovação humana |
| Serviço de moderação fora do ar | O atendimento continua, mas toda resposta vai para aprovação humana |

## Rodar no computador

```bash
pnpm ia:subir            # sobe os 5 serviços (a primeira vez baixa ~6 GB de modelos)
cp infra/ia/ia.env.exemplo apps/api/.env.ia   # e carregue essas variáveis na API
```

Mac com Apple Silicon: antes, `export TEI_IMAGEM=ghcr.io/huggingface/text-embeddings-inference:cpu-arm64-1.9`.

Teste rápido:

```bash
curl localhost:8081/v1/chat/completions -H 'content-type: application/json' \
  -d '{"model":"qwen3.5","messages":[{"role":"user","content":"Oi, tem casa de 3 quartos?"}]}'
curl localhost:8083/embed -H 'content-type: application/json' -d '{"inputs":["casa com piscina"]}'
```

## Subir no GCP

```bash
bash infra/gcp/ia-servicos.sh <projeto>                 # tudo em CPU em southamerica-east1
bash infra/gcp/ia-servicos.sh <projeto> southamerica-east1 gpu us-central1   # modelo principal numa L4
```

O script copia as imagens fixadas para o Artifact Registry, guarda os modelos num bucket montado
em `/modelos` e publica cinco serviços Cloud Run com entrada só interna. No fim, imprime as variáveis
`IA_*` para a API, que precisa de Direct VPC egress para chegar neles.

| Serviço | Máquina | Observação |
|---|---|---|
| `ia-llm` (CPU) | 8 vCPU, 16 GiB | Qwen3.5-4B; respostas mais lentas, suficiente para o piloto |
| `ia-llm` (GPU) | 8 vCPU, 32 GiB, 1× NVIDIA L4 | Qwen3.5-9B com várias conversas simultâneas |
| `ia-guarda` | 2 vCPU, 4 GiB | — |
| `ia-embeddings`, `ia-reranker` | 4 vCPU, 8 GiB cada | — |
| `ia-transcricao` | 4 vCPU, 8 GiB | Áudios curtos em segundos |

Todos começam com mínimo de 0 instâncias (sem custo parado), com o preço de a primeira chamada depois
de um tempo parado demorar enquanto o modelo carrega. Para o atendimento em produção, ponha
`--min-instances=1` no `ia-llm` e no `ia-guarda`.

**LGPD:** com GPU fora do Brasil, as mensagens dos clientes são processadas no exterior
(transferência internacional, art. 33). Confirme a base legal ou use uma região brasileira
quando houver GPU disponível nela.

## Decisões em aberto

- **Voz na resposta:** não existe síntese de voz em português livre de GPL (o Kokoro depende do
  espeak-ng). Por enquanto o atendente responde só em texto.
- **Transcrição:** o pacote `av` (BSD-3), exigido pelo faster-whisper, traz o FFmpeg compilado em LGPL,
  ligado dinamicamente e sem modificação, num contêiner isolado. Fica registrado como exceção técnica.
- **infinity:** foi aprovado como servidor de embeddings, mas a versão 3 adotou a "Infinity Restricted
  MIT License", que proíbe o uso em 25 provedores de nuvem. Usamos o text-embeddings-inference
  (Apache-2.0) no lugar.

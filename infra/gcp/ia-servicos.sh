#!/usr/bin/env bash
# Sobe a IA auto-hospedada no Cloud Run (sem custo de licença; paga-se só a máquina do GCP):
#   ia-llm         llama.cpp + Qwen3.5 (Apache-2.0)        — modelo principal dos agentes
#   ia-guarda      llama.cpp + Qwen3Guard-Gen-0.6B          — moderação em português
#   ia-embeddings  text-embeddings-inference + bge-m3       — busca semântica
#   ia-reranker    text-embeddings-inference + bge-reranker — reordenação
#   ia-transcricao faster-whisper + whisper-large-v3-turbo — áudios do WhatsApp
#
# Uso:  bash infra/gcp/ia-servicos.sh ID_DO_PROJETO [REGIAO] [cpu|gpu] [REGIAO_GPU]
#   cpu (padrão): Qwen3.5-4B em CPU (8 vCPU, 16 GiB), tudo na REGIAO (padrão southamerica-east1).
#   gpu:          Qwen3.5-9B numa NVIDIA L4 na REGIAO_GPU (padrão us-central1). Atenção LGPD: processar
#                 mensagens de clientes fora do Brasil é transferência internacional (art. 33); confira a
#                 base legal e se a REGIAO já oferece GPU no Cloud Run antes de usar outra região.
#
# Os serviços ficam com entrada só interna (--ingress=internal): a API chega neles pela VPC
# (Direct VPC egress). Os modelos são baixados uma vez para um bucket montado em /modelos.
# Precisa: gcloud logado com permissão de dono/editor no projeto. Custo: ver docs/IA-LOCAL.md.
set -euo pipefail

PROJETO="${1:?Informe o ID do projeto do Google Cloud}"
REGIAO="${2:-southamerica-east1}"
MODO="${3:-cpu}"
REGIAO_GPU="${4:-us-central1}"
REPO="imob-facil"
BUCKET="${PROJETO}-ia-modelos"
RAIZ="$(cd "$(dirname "$0")/../.." && pwd)"
AR="${REGIAO}-docker.pkg.dev/${PROJETO}/${REPO}"

# Imagens de origem fixadas (mesmas de infra/ia/docker-compose.yml).
LLAMA_CPU="ghcr.io/ggml-org/llama.cpp:server@sha256:c7b03e45cff9c4e984acd39032a6f3a82c811075b72bf176e329f84b8598c135"
LLAMA_GPU="ghcr.io/ggml-org/llama.cpp:server-cuda@sha256:1bacc872b168d2d10bfd8c220336f5a2cd464c07605936ec146ee5198832ffce"
TEI="ghcr.io/huggingface/text-embeddings-inference:cpu-1.9.4"

passo() { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }

case "$MODO" in cpu | gpu) ;; *) echo "Modo deve ser cpu ou gpu."; exit 1 ;; esac

passo "Projeto ${PROJETO}, região ${REGIAO}, modelo principal em ${MODO}"
gcloud config set project "$PROJETO" --quiet >/dev/null
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com storage.googleapis.com --quiet

if ! gcloud artifacts repositories describe "$REPO" --location="$REGIAO" >/dev/null 2>&1; then
  gcloud artifacts repositories create "$REPO" --repository-format=docker --location="$REGIAO"
fi
if ! gcloud storage buckets describe "gs://${BUCKET}" >/dev/null 2>&1; then
  gcloud storage buckets create "gs://${BUCKET}" --location="$REGIAO" --uniform-bucket-level-access
fi

passo "Copiando as imagens fixadas para o Artifact Registry e gerando a da transcrição"
CONFIG_BUILD="$(mktemp --suffix=.yaml)"
trap 'rm -f "$CONFIG_BUILD"' EXIT
cat >"$CONFIG_BUILD" <<YAML
steps:
  - name: gcr.io/cloud-builders/docker
    entrypoint: bash
    args:
      - -c
      - |
        set -e
        for par in "${LLAMA_CPU} llama-cpu" "${LLAMA_GPU} llama-gpu" "${TEI} tei-cpu"; do
          set -- \$\$par
          docker pull "\$\$1" && docker tag "\$\$1" "\$_AR/\$\$2:fixada" && docker push "\$_AR/\$\$2:fixada"
        done
  - name: gcr.io/cloud-builders/docker
    args: ["build", "-t", "\$_AR/transcricao:fixada", "."]
images: ["\$_AR/transcricao:fixada"]
options:
  logging: CLOUD_LOGGING_ONLY
YAML
gcloud builds submit "${RAIZ}/servicos/transcricao" --config="$CONFIG_BUILD" --substitutions="_AR=${AR}"

VOLUME=(--add-volume="name=modelos,type=cloud-storage,bucket=${BUCKET}" --add-volume-mount="volume=modelos,mount-path=/modelos")
COMUM=(--ingress=internal --allow-unauthenticated --min-instances=0 --max-instances=1 --quiet)

implantar() { # nome região imagem cpu memória [args extras do gcloud] -- [args do contêiner]
  local nome="$1" regiao="$2" imagem="$3" cpu="$4" memoria="$5"
  shift 5
  passo "Cloud Run: ${nome} (${regiao})"
  gcloud run deploy "$nome" --region="$regiao" --image="$imagem" --cpu="$cpu" --memory="$memoria" \
    --no-cpu-throttling "${VOLUME[@]}" "${COMUM[@]}" "$@"
}

if [[ "$MODO" == "gpu" ]]; then
  implantar ia-llm "$REGIAO_GPU" "${AR}/llama-gpu:fixada" 8 32Gi --gpu=1 --gpu-type=nvidia-l4 \
    --set-env-vars=LLAMA_CACHE=/modelos \
    --args="-hf,unsloth/Qwen3.5-9B-GGUF:Q4_K_M,--alias,qwen3.5,--jinja,-c,32768,-ngl,99,--host,0.0.0.0,--port,8080" --port=8080
else
  implantar ia-llm "$REGIAO" "${AR}/llama-cpu:fixada" 8 16Gi \
    --set-env-vars=LLAMA_CACHE=/modelos \
    --args="-hf,unsloth/Qwen3.5-4B-GGUF:Q4_K_M,--alias,qwen3.5,--jinja,-c,16384,--host,0.0.0.0,--port,8080" --port=8080
fi

implantar ia-guarda "$REGIAO" "${AR}/llama-cpu:fixada" 2 4Gi \
  --set-env-vars=LLAMA_CACHE=/modelos \
  --args="-hf,mradermacher/Qwen3Guard-Gen-0.6B-GGUF:Q8_0,--alias,qwen3guard,--jinja,-c,4096,--host,0.0.0.0,--port,8080" --port=8080

implantar ia-embeddings "$REGIAO" "${AR}/tei-cpu:fixada" 4 8Gi \
  --set-env-vars=HF_HOME=/modelos \
  --args="--model-id,BAAI/bge-m3,--revision,5617a9f61b028005a4858fdac845db406aefb181,--port,8080" --port=8080

implantar ia-reranker "$REGIAO" "${AR}/tei-cpu:fixada" 4 8Gi \
  --set-env-vars=HF_HOME=/modelos \
  --args="--model-id,BAAI/bge-reranker-v2-m3,--revision,953dc6f6f85a1b2dbfca4c34a2796e7dde08d41e,--port,8080" --port=8080

implantar ia-transcricao "$REGIAO" "${AR}/transcricao:fixada" 4 8Gi --port=8000

url() { gcloud run services describe "$1" --region="$2" --format='value(status.url)'; }
REGIAO_LLM="$REGIAO"
[[ "$MODO" == "gpu" ]] && REGIAO_LLM="$REGIAO_GPU"

passo "Pronto. Variáveis para a API (ela precisa de Direct VPC egress para chegar nos serviços internos):"
cat <<ENV
IA_COMPATIVEL_URL=$(url ia-llm "$REGIAO_LLM")/v1
IA_MODELO_COMPATIVEL=qwen3.5
IA_GUARDA_URL=$(url ia-guarda "$REGIAO")
IA_GUARDA_MODELO=qwen3guard
IA_EMBEDDINGS_URL=$(url ia-embeddings "$REGIAO")
IA_RERANK_URL=$(url ia-reranker "$REGIAO")
IA_TRANSCRICAO_URL=$(url ia-transcricao "$REGIAO")
IA_VERTEX_PROJETO=${PROJETO}
ENV

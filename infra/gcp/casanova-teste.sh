#!/usr/bin/env bash
# Sobe o ambiente de teste do site da Casa Nova no Google Cloud:
#   1. copia as fotos do fornecedor atual para um bucket nosso (pode rodar de novo: só copia o que falta);
#   2. gera a imagem (Cloud Build) e publica no Cloud Run;
#   3. guarda a senha do painel no Secret Manager.
#
# Uso:  bash infra/gcp/casanova-teste.sh ID_DO_PROJETO [REGIAO]
# Precisa: gcloud logado (gcloud auth login) com permissão de dono/editor no projeto.
set -euo pipefail

PROJETO="${1:?Informe o ID do projeto do Google Cloud}"
REGIAO="${2:-southamerica-east1}"
SERVICO="casanova-teste"
BUCKET="${PROJETO}-casanova-fotos"
REPO="imob-facil"
IMAGEM="${REGIAO}-docker.pkg.dev/${PROJETO}/${REPO}/${SERVICO}:$(date +%Y%m%d-%H%M%S)"
ORIGEM="https://widesysw1255.s3.sa-east-1.amazonaws.com/images/widesys/produtos"
RAIZ="$(cd "$(dirname "$0")/../.." && pwd)"
LISTA="${RAIZ}/packages/mod-imobiliaria/dados/casanova-fotos.txt"

passo() { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }

passo "Projeto ${PROJETO}, região ${REGIAO}"
gcloud config set project "$PROJETO" >/dev/null
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com \
  storage.googleapis.com secretmanager.googleapis.com --quiet

passo "Bucket das fotos: gs://${BUCKET}"
if ! gcloud storage buckets describe "gs://${BUCKET}" >/dev/null 2>&1; then
  gcloud storage buckets create "gs://${BUCKET}" --location="$REGIAO" --uniform-bucket-level-access
fi
# Fotos de anúncio são públicas por natureza (vão para o site e para os portais).
if ! gcloud storage buckets add-iam-policy-binding "gs://${BUCKET}" --member=allUsers --role=roles/storage.objectViewer >/dev/null 2>&1; then
  echo "Aviso: a política da organização bloqueou acesso público ao bucket."
  echo "Use um projeto fora da organização ou peça a exceção para este bucket; sem isso as fotos não abrem no site."
fi

passo "Copiando as fotos que faltam ($(wc -l < "$LISTA" | tr -d ' ') no total)"
TEMP="$(mktemp -d)"
trap 'rm -rf "$TEMP"' EXIT
gcloud storage ls "gs://${BUCKET}/casanova/" 2>/dev/null | sed 's#.*/##' | sort > "$TEMP/ja-copiadas.txt" || true
sort "$LISTA" | comm -23 - "$TEMP/ja-copiadas.txt" > "$TEMP/faltam.txt"
FALTAM=$(wc -l < "$TEMP/faltam.txt" | tr -d ' ')
if [ "$FALTAM" -gt 0 ]; then
  mkdir -p "$TEMP/fotos"
  echo "Baixando ${FALTAM} fotos..."
  xargs -P 16 -I{} curl -fsS --retry 3 -o "$TEMP/fotos/{}" "${ORIGEM}/{}" < "$TEMP/faltam.txt" || echo "Algumas fotos falharam; rode o script de novo para tentar só as que faltam."
  gcloud storage cp "$TEMP/fotos/*" "gs://${BUCKET}/casanova/" \
    --cache-control="public, max-age=31536000, immutable" --content-type=image/jpeg
fi
echo "Fotos no bucket: $(gcloud storage ls "gs://${BUCKET}/casanova/" | wc -l | tr -d ' ')"

passo "Senha do painel (Secret Manager)"
NOVA_SENHA=""
if ! gcloud secrets describe casanova-senha-painel >/dev/null 2>&1; then
  NOVA_SENHA="$(LC_ALL=C tr -dc 'A-Za-z0-9' < /dev/urandom | head -c 14)"
  printf '%s' "$NOVA_SENHA" | gcloud secrets create casanova-senha-painel --data-file=- --replication-policy=automatic
  LC_ALL=C tr -dc 'A-Za-z0-9' < /dev/urandom | head -c 48 | gcloud secrets create casanova-painel-segredo --data-file=- --replication-policy=automatic
fi
NUMERO="$(gcloud projects describe "$PROJETO" --format='value(projectNumber)')"
CONTA_RUN="${NUMERO}-compute@developer.gserviceaccount.com"
for s in casanova-senha-painel casanova-painel-segredo; do
  gcloud secrets add-iam-policy-binding "$s" --member="serviceAccount:${CONTA_RUN}" --role=roles/secretmanager.secretAccessor >/dev/null
done

passo "Imagem (Cloud Build)"
if ! gcloud artifacts repositories describe "$REPO" --location="$REGIAO" >/dev/null 2>&1; then
  gcloud artifacts repositories create "$REPO" --repository-format=docker --location="$REGIAO"
fi
gcloud builds submit "$RAIZ" --config="${RAIZ}/infra/gcp/cloudbuild.yaml" --substitutions="_IMAGEM=${IMAGEM}"

passo "Publicando no Cloud Run"
# Uma instância só: neste ambiente de teste os pedidos ficam em memória (somem ao reiniciar).
gcloud run deploy "$SERVICO" --image="$IMAGEM" --region="$REGIAO" \
  --allow-unauthenticated --min-instances=0 --max-instances=1 --memory=1Gi --cpu=1 \
  --set-env-vars="IMOB_FOTOS_BASE=https://storage.googleapis.com/${BUCKET}/casanova/,IMOB_NAO_INDEXAR=1" \
  --set-secrets="IMOB_SENHA_PAINEL=casanova-senha-painel:latest,PAINEL_SEGREDO=casanova-painel-segredo:latest"
URL="$(gcloud run services describe "$SERVICO" --region="$REGIAO" --format='value(status.url)')"
gcloud run services update "$SERVICO" --region="$REGIAO" --update-env-vars="SITE_URL_PUBLICA=${URL}" >/dev/null

passo "Pronto"
echo "Site:   ${URL}"
echo "Painel: ${URL}/painel"
if [ -n "$NOVA_SENHA" ]; then
  echo "Senha do painel: ${NOVA_SENHA}  (guarde agora; depois só pelo Secret Manager)"
else
  echo "Senha do painel: gcloud secrets versions access latest --secret=casanova-senha-painel"
fi

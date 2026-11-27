#!/usr/bin/env bash
# Publica o commit mais recente do branch main no Cloud Run de produção (domus-site / gamapatrimonial.com.br).
# Roda no terminal do responsável autenticado no GCP (rodrigo.goncalves@kytto.com.br).
set -euo pipefail

PROJETO="${GCP_PROJECT:-avd-uisa-sistema-vision}"
REGIAO="${GCP_REGION:-us-central1}"
SERVICO="domus-site"

echo "==> [1/3] Sincronizando com a branch origin/main..."
git pull origin main

COMMIT=$(git rev-parse --short=8 HEAD)
echo "==> [2/3] Enviando build para o Cloud Build (commit ${COMMIT}) no projeto ${PROJETO}..."
gcloud builds submit \
  --project="${PROJETO}" \
  --config=infra/gcp/cloudbuild-domus.yaml \
  --substitutions=COMMIT_SHA="${COMMIT}"

echo "==> [3/3] Build e deploy concluídos com sucesso!"
echo "Validando revisão em execução na produção da Gama Patrimonial:"
curl -fsS "https://gamapatrimonial.com.br/saude" || true
echo ""

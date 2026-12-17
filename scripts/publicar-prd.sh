#!/usr/bin/env bash
# Publica o commit mais recente do branch main no Cloud Run de produção (guimaraes-teste).
# Roda no Mac / terminal do responsável autenticado no GCP.
set -euo pipefail

PROJETO="avd-uisa-sistema-vision"
REGIAO="us-central1"
SERVICO="guimaraes-teste"

echo "==> [1/3] Sincronizando com a branch origin/main..."
git pull origin main

COMMIT=$(git rev-parse --short=8 HEAD)
echo "==> [2/3] Enviando build para o Cloud Build (commit ${COMMIT})..."
gcloud builds submit \
  --project="${PROJETO}" \
  --config=infra/gcp/cloudbuild-deploy.yaml

echo "==> [3/3] Build e deploy concluídos com sucesso!"
echo "Validando revisão em execução na produção:"
curl -fsS "https://guimaraes.kytto.com.br/saude" || true
echo ""

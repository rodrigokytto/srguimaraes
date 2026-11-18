#!/usr/bin/env bash
# ==============================================================================
# SCRIPT DE IMPLANTAÇÃO OFICIAL EM PRODUÇÃO (PRD) — GOOGLE CLOUD PLATFORM
# Plataforma Casanova / Consulta 360 Enterprise v3.5.0
# Conta Autorizada: rodrigo.goncalves@kytto.com.br
# Projeto Padrão: kytto-514916 (Organização kytto.com.br)
# Região: southamerica-east1 (São Paulo)
# ==============================================================================

set -euo pipefail

ACCOUNT="rodrigo.goncalves@kytto.com.br"
REGION="southamerica-east1"
SERVICE_NAME="casanova-api"

echo "========================================================================"
echo "🚀 Iniciando Implantação em Produção no GCP Cloud Run"
echo "Conta Alvo: ${ACCOUNT} | Região: ${REGION}"
echo "========================================================================"

# 1. Verificar e renovar autenticação no Google Cloud
echo "▶ [1/5] Verificando credenciais no Google Cloud..."
if ! gcloud auth print-access-token --account="${ACCOUNT}" &>/dev/null; then
  echo "⚠️ Sessão expirada ou não autenticada para [${ACCOUNT}]."
  echo "👉 Iniciando login no navegador..."
  gcloud auth login "${ACCOUNT}"
fi

gcloud config set account "${ACCOUNT}"

# 2. Identificar ou selecionar o Projeto no GCP
PROJECT_ID="${1:-${GCP_PROJECT_ID:-kytto-514916}}"
echo "▶ [2/5] Verificando projeto [${PROJECT_ID}]..."

if ! gcloud projects describe "${PROJECT_ID}" &>/dev/null; then
  echo "⚠️ Projeto [${PROJECT_ID}] não foi encontrado ou não está acessível."
  echo "📋 Projetos disponíveis na sua conta:"
  gcloud projects list || true
  
  echo ""
  read -r -p "Digite o ID do projeto GCP correto para o deploy (padrão: kytto-514916): " INPUT_PROJECT
  if [ -n "${INPUT_PROJECT}" ]; then
    PROJECT_ID="${INPUT_PROJECT}"
  fi
fi

gcloud config set project "${PROJECT_ID}"
echo "✅ Projeto ativo definido: ${PROJECT_ID}"

# 3. Habilitar APIs necessárias
echo "▶ [3/6] Habilitando APIs essenciais (Cloud Run, Cloud Build, Artifact Registry, Storage, IAM, Vertex AI)..."
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  secretmanager.googleapis.com \
  storage.googleapis.com \
  iam.googleapis.com \
  compute.googleapis.com \
  aiplatform.googleapis.com

# 4. Conceder permissões IAM à Service Account de Build (corrige Erro 403 storage.objects.get)
echo "▶ [4/6] Configurando permissões IAM para a Service Account do Cloud Build..."
PROJECT_NUMBER=$(gcloud projects describe "${PROJECT_ID}" --format="value(projectNumber)")
COMPUTE_SA="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"
CLOUDBUILD_SA="${PROJECT_NUMBER}@cloudbuild.gserviceaccount.com"

for ROLE in roles/storage.admin roles/artifactregistry.admin roles/run.admin roles/logging.logWriter roles/iam.serviceAccountUser roles/cloudbuild.builds.builder roles/aiplatform.user; do
  gcloud projects add-iam-policy-binding "${PROJECT_ID}" \
    --member="serviceAccount:${COMPUTE_SA}" \
    --role="${ROLE}" \
    --condition=None \
    --quiet >/dev/null 2>&1 || true
  gcloud projects add-iam-policy-binding "${PROJECT_ID}" \
    --member="serviceAccount:${CLOUDBUILD_SA}" \
    --role="${ROLE}" \
    --condition=None \
    --quiet >/dev/null 2>&1 || true
done
echo "✅ Permissões IAM aplicadas para ${COMPUTE_SA}"

# 5. Garantir Repositório no Artifact Registry
echo "▶ [5/6] Verificando repositório no Artifact Registry..."
gcloud artifacts repositories create casanova-repo \
  --repository-format=docker \
  --location="${REGION}" \
  --description="Repositorio Docker Consulta360 Casanova PRD" 2>/dev/null || true

# 6. Executar Cloud Build e Deploy
echo "▶ [6/6] Executando Cloud Build e Implantação no Cloud Run..."
gcloud builds submit --config=cloudbuild.yaml .

URL_PRD=$(gcloud run services describe "${SERVICE_NAME}" --region="${REGION}" --format="value(status.url)")

echo "========================================================================"
echo "✅ Implantação concluída com sucesso em Produção!"
echo "🌐 URL Oficial do Cloud Run: ${URL_PRD}"
echo "🔗 Acesso Direto: ${URL_PRD}/plataforma/consulta-cpf"
echo "🔐 Tela de Login: ${URL_PRD}/login"
echo "🔑 Credenciais: CONSULTA360_USUARIO e CONSULTA360_SENHA no Secret Manager (nunca no script)."
echo "========================================================================"

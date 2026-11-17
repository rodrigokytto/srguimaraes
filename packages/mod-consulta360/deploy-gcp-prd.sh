#!/usr/bin/env bash
# ==============================================================================
# SCRIPT DE IMPLANTAÇÃO OFICIAL EM PRODUÇÃO (PRD) — GOOGLE CLOUD PLATFORM
# Plataforma Casanova / Consulta 360 Enterprise v3.5.0
# Conta Autorizada: rodrigo.goncalves@kytto.com.br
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
PROJECT_ID="${1:-${GCP_PROJECT_ID:-casanova}}"
echo "▶ [2/5] Verificando projeto [${PROJECT_ID}]..."

if ! gcloud projects describe "${PROJECT_ID}" &>/dev/null; then
  echo "⚠️ Projeto [${PROJECT_ID}] não foi encontrado ou não está acessível."
  echo "📋 Projetos disponíveis na sua conta:"
  gcloud projects list || true
  
  echo ""
  read -r -p "Digite o ID do projeto GCP correto para o deploy (ou Enter para tentar criar '${PROJECT_ID}'): " INPUT_PROJECT
  if [ -n "${INPUT_PROJECT}" ]; then
    PROJECT_ID="${INPUT_PROJECT}"
  else
    echo "Tentando criar projeto '${PROJECT_ID}'..."
    gcloud projects create "${PROJECT_ID}" --name="Casanova Consulta 360" || true
  fi
fi

gcloud config set project "${PROJECT_ID}"
echo "✅ Projeto ativo definido: ${PROJECT_ID}"

# 3. Habilitar APIs necessárias
echo "▶ [3/5] Habilitando APIs essenciais (Cloud Run, Cloud Build, Artifact Registry)..."
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  secretmanager.googleapis.com

# 4. Garantir Repositório no Artifact Registry
echo "▶ [4/5] Verificando repositório no Artifact Registry..."
gcloud artifacts repositories create casanova-repo \
  --repository-format=docker \
  --location="${REGION}" \
  --description="Repositorio Docker Consulta360 Casanova PRD" 2>/dev/null || true

# 5. Executar Cloud Build e Deploy
echo "▶ [5/5] Executando Cloud Build e Implantação no Cloud Run..."
gcloud builds submit --config=cloudbuild.yaml .

URL_PRD=$(gcloud run services describe "${SERVICE_NAME}" --region="${REGION}" --format="value(status.url)")

echo "========================================================================"
echo "✅ Implantação concluída com sucesso em Produção!"
echo "🌐 URL Oficial do Cloud Run: ${URL_PRD}"
echo "🔗 Acesso Direto: ${URL_PRD}/plataforma/consulta-cpf"
echo "🔐 Tela de Login: ${URL_PRD}/login"
echo "👤 Usuário: Admin"
echo "🔑 Senha:   Configurada via Secret Manager / \$CONSULTA360_AUTH_PASSWORD"
echo "========================================================================"

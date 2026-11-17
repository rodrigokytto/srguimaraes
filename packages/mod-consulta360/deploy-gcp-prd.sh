#!/usr/bin/env bash
# ==============================================================================
# SCRIPT DE IMPLANTAÇÃO OFICIAL EM PRODUÇÃO (PRD) — GOOGLE CLOUD PLATFORM
# Plataforma Casanova / Consulta 360 Enterprise v3.5.0
# Conta Autorizada: rodrigo.goncalves@kytto.com.br | Projeto: casanova
# Região: southamerica-east1 (São Paulo)
# ==============================================================================

set -euo pipefail

PROJECT_ID="casanova"
REGION="southamerica-east1"
SERVICE_NAME="casanova-api"
ACCOUNT="rodrigo.goncalves@kytto.com.br"

echo "========================================================================"
echo "🚀 Iniciando Implantação em Produção no GCP Cloud Run"
echo "Projeto: ${PROJECT_ID} | Região: ${REGION}"
echo "Conta:   ${ACCOUNT}"
echo "========================================================================"

# 1. Configurar conta e projeto ativo
echo "▶ [1/5] Configurando contexto do GCP..."
gcloud config set account "${ACCOUNT}" || true
gcloud config set project "${PROJECT_ID}"

# 2. Habilitar APIs necessárias
echo "▶ [2/5] Habilitando APIs essenciais do GCP..."
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  secretmanager.googleapis.com

# 3. Garantir Repositório no Artifact Registry
echo "▶ [3/5] Verificando repositório no Artifact Registry..."
gcloud artifacts repositories create casanova-repo \
  --repository-format=docker \
  --location="${REGION}" \
  --description="Repositório Docker Consulta360 / Casanova PRD" || true

# 4. Executar Cloud Build
echo "▶ [4/5] Executando Google Cloud Build a partir do código oficial..."
gcloud builds submit --config=cloudbuild.yaml .

# 5. Obter URL do Serviço em Produção
echo "▶ [5/5] Obtendo URL oficial do serviço no Cloud Run..."
URL_PRD=$(gcloud run services describe "${SERVICE_NAME}" --region="${REGION}" --format="value(status.url)")

echo "========================================================================"
echo "✅ Implantação concluída com sucesso em Produção!"
echo "🌐 URL Oficial do Cloud Run: ${URL_PRD}"
echo "🔗 Acesso Direto: ${URL_PRD}/plataforma/consulta-cpf"
echo "🔐 Tela de Login: ${URL_PRD}/login"
echo "👤 Usuário: Admin"
echo "🔑 Senha:   #080581Verdao"
echo "========================================================================"

#!/usr/bin/env bash
# ==============================================================================
# SCRIPT DE PROVISIONAMENTO E DEPLOY AUTOMATIZADO - GUIMARÃES CONSTRUTORA
# Google Cloud Platform (GCP)
# Projeto: kytto | Conta: rodrigo.goncalves@uisa.com.br
# Região: us-central1 | Serviço Cloud Run: srguimaraes-prd
# ==============================================================================

set -euo pipefail

PROJETO="kytto"
CONTA_RESPONSAVEL="rodrigo.goncalves@uisa.com.br"
REGIAO="us-central1"
SERVICO="srguimaraes-prd"
REPOSITORIO_ARTIFACT="srguimaraes"
IMAGEM_TAG="latest"
SA_NOME="sa-guimaraes-prd"

COR_LARANJA="\033[1;38;5;208m"
COR_AZUL="\033[1;34m"
COR_VERDE="\033[1;32m"
COR_VERM="\033[1;31m"
COR_AMAR="\033[1;33m"
SEM_COR="\033[0m"

echo -e "${COR_AZUL}======================================================================${SEM_COR}"
echo -e "${COR_LARANJA}       GUIMARÃES CONSTRUTORA · PROVISIONAMENTO & DEPLOY GCP           ${SEM_COR}"
echo -e "${COR_AZUL}       Projeto: ${PROJETO} | Gestor: ${CONTA_RESPONSAVEL}             ${SEM_COR}"
echo -e "${COR_AZUL}       Slogan: Solidez que constrói. Confiança que realiza.           ${SEM_COR}"
echo -e "${COR_AZUL}======================================================================${SEM_COR}"

# 1. Verificar gcloud CLI
if ! command -v gcloud &> /dev/null; then
  echo -e "${COR_VERM}[ERRO] Google Cloud SDK (gcloud) não encontrado!${SEM_COR}"
  echo "Por favor, instale o gcloud ou execute via Google Cloud Shell."
  exit 1
fi

echo -e "\n${COR_AZUL}[1/6] Configurando projeto e autenticação...${SEM_COR}"
gcloud config set project "${PROJETO}" --quiet

CONTA_ATIVA=$(gcloud auth list --filter=status:ACTIVE --format="value(account)" 2>/dev/null || echo "")
if [[ -z "${CONTA_ATIVA}" ]]; then
  echo -e "${COR_AMAR}[AVISO] Nenhuma conta ativa detectada no gcloud.${SEM_COR}"
  echo "Autenticando com a conta corporativa: ${CONTA_RESPONSAVEL}"
  gcloud auth login "${CONTA_RESPONSAVEL}"
else
  echo -e "${COR_VERDE}[OK] Conectado como: ${CONTA_ATIVA}${SEM_COR}"
fi

# 2. Habilitar APIs necessárias no GCP
echo -e "\n${COR_AZUL}[2/6] Habilitando APIs essenciais no projeto ${PROJETO}...${SEM_COR}"
gcloud services enable \
  run.googleapis.com \
  artifactregistry.googleapis.com \
  cloudbuild.googleapis.com \
  iam.googleapis.com \
  --quiet

echo -e "${COR_VERDE}[OK] APIs habilitadas com sucesso.${SEM_COR}"

# 3. Criar repositório no Artifact Registry se não existir
echo -e "\n${COR_AZUL}[3/6] Verificando repositório Artifact Registry...${SEM_COR}"
if ! gcloud artifacts repositories describe "${REPOSITORIO_ARTIFACT}" --location="${REGIAO}" &> /dev/null; then
  echo "Criando repositório '${REPOSITORIO_ARTIFACT}' na região ${REGIAO}..."
  gcloud artifacts repositories create "${REPOSITORIO_ARTIFACT}" \
    --repository-format=docker \
    --location="${REGIAO}" \
    --description="Repositório Docker Guimarães Construtora PRD" \
    --quiet
  echo -e "${COR_VERDE}[OK] Repositório criado com sucesso.${SEM_COR}"
else
  echo -e "${COR_VERDE}[OK] Repositório '${REPOSITORIO_ARTIFACT}' já existe.${SEM_COR}"
fi

# 4. Criar Service Account de Produção se não existir
echo -e "\n${COR_AZUL}[4/6] Verificando Service Account de Produção...${SEM_COR}"
SA_EMAIL="${SA_NOME}@${PROJETO}.iam.gserviceaccount.com"
if ! gcloud iam service-accounts describe "${SA_EMAIL}" &> /dev/null; then
  echo "Criando Service Account '${SA_NOME}'..."
  gcloud iam service-accounts create "${SA_NOME}" \
    --display-name="Service Account Guimarães Construtora PRD" \
    --description="Execução do Cloud Run e pipeline GitHub Actions" \
    --quiet

  # Atribuir permissões
  gcloud projects add-iam-policy-binding "${PROJETO}" \
    --member="serviceAccount:${SA_EMAIL}" \
    --role="roles/run.developer" \
    --quiet

  gcloud projects add-iam-policy-binding "${PROJETO}" \
    --member="serviceAccount:${SA_EMAIL}" \
    --role="roles/artifactregistry.writer" \
    --quiet

  echo -e "${COR_VERDE}[OK] Service Account '${SA_EMAIL}' configurada com sucesso.${SEM_COR}"
else
  echo -e "${COR_VERDE}[OK] Service Account '${SA_EMAIL}' já existe.${SEM_COR}"
fi

# 5. Build da Imagem de Produção via Cloud Build
echo -e "\n${COR_AZUL}[5/6] Construindo e registrando imagem Docker via Google Cloud Build...${SEM_COR}"
IMAGEM_COMPLETA="${REGIAO}-docker.pkg.dev/${PROJETO}/${REPOSITORIO_ARTIFACT}/plataforma:${IMAGEM_TAG}"

gcloud builds submit \
  --tag "${IMAGEM_COMPLETA}" \
  --project "${PROJETO}" \
  --timeout=20m \
  .

echo -e "${COR_VERDE}[OK] Imagem construída e registrada: ${IMAGEM_COMPLETA}${SEM_COR}"

# 6. Deploy do Serviço no Cloud Run
echo -e "\n${COR_AZUL}[6/6] Publicando serviço no Google Cloud Run...${SEM_COR}"
gcloud run deploy "${SERVICO}" \
  --image="${IMAGEM_COMPLETA}" \
  --region="${REGIAO}" \
  --platform=managed \
  --allow-unauthenticated \
  --service-account="${SA_EMAIL}" \
  --port=3000 \
  --memory=1Gi \
  --cpu=1 \
  --min-instances=0 \
  --max-instances=10 \
  --set-env-vars="NODE_ENV=production,PORT=3000,NOME_SISTEMA=Guimarães Construtora,SLOGAN_SISTEMA=Solidez que constrói. Confiança que realiza.,RESPONSAVEL_TECNICO=${CONTA_RESPONSAVEL}" \
  --project="${PROJETO}" \
  --quiet

URL_SERVICO=$(gcloud run services describe "${SERVICO}" --region="${REGIAO}" --format='value(status.url)' 2>/dev/null || echo "")

echo -e "\n${COR_AZUL}======================================================================${SEM_COR}"
echo -e "${COR_VERDE}   ✔ PUBLICAÇÃO EM PRODUÇÃO REALIZADA COM SUCESSO NO GCP!             ${SEM_COR}"
echo -e "${COR_AZUL}======================================================================${SEM_COR}"
echo -e "• Projeto: ${COR_LARANJA}${PROJETO}${SEM_COR}"
echo -e "• Serviço: ${COR_LARANJA}${SERVICO}${SEM_COR}"
echo -e "• Região:  ${COR_LARANJA}${REGIAO}${SEM_COR}"
echo -e "• URL PRD: ${COR_VERDE}${URL_SERVICO}${SEM_COR}"
echo -e "• Gestor:  ${COR_AZUL}${CONTA_RESPONSAVEL}${SEM_COR}"
echo -e "${COR_AZUL}======================================================================${SEM_COR}"

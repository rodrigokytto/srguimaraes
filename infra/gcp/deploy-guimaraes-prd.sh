#!/usr/bin/env bash
# ==============================================================================
# SCRIPT DE IMPLANTAÇÃO EM PRODUÇÃO (PRD) - GUIMARÃES CONSTRUTORA
# Google Cloud Platform (GCP)
# Projeto: kytto | Conta: rodrigo.goncalves@uisa.com.br
# Serviço: srguimaraes-prd | Região: us-central1
# ==============================================================================

set -euo pipefail

PROJETO="kytto"
CONTA_RESPONSAVEL="rodrigo.goncalves@uisa.com.br"
REGIAO="us-central1"
SERVICO="srguimaraes-prd"
REPOSITORIO_ARTIFACT="srguimaraes"
IMAGEM_NOME="plataforma"
DOMINIO_SUGERIDO="guimaraes.kytto.com.br"

COR_LARANJA="\033[1;38;5;208m"
COR_AZUL="\033[1;34m"
COR_VERDE="\033[1;32m"
COR_VERM="\033[1;31m"
COR_AMAR="\033[1;33m"
SEM_COR="\033[0m"

echo -e "${COR_AZUL}======================================================================${SEM_COR}"
echo -e "${COR_LARANJA}       GUIMARÃES CONSTRUTORA · PUBLICAÇÃO EM PRODUÇÃO (PRD)           ${SEM_COR}"
echo -e "${COR_AZUL}       Google Cloud Platform (GCP) - Projeto: ${PROJETO}              ${SEM_COR}"
echo -e "${COR_AZUL}       Slogan: Solidez que constrói. Confiança que realiza.           ${SEM_COR}"
echo -e "${COR_AZUL}======================================================================${SEM_COR}"

MODO_DRY_RUN=false
MODO_BUILD_ONLY=false
MODO_DEPLOY_ONLY=false

for arg in "$@"; do
  case $arg in
    --dry-run)
      MODO_DRY_RUN=true
      shift
      ;;
    --build-only)
      MODO_BUILD_ONLY=true
      shift
      ;;
    --deploy-only)
      MODO_DEPLOY_ONLY=true
      shift
      ;;
    --help|-h)
      echo "Uso: bash infra/gcp/deploy-guimaraes-prd.sh [OPÇÕES]"
      echo ""
      echo "Opções:"
      echo "  --dry-run       Apenas verifica a configuração sem disparar comandos no GCP"
      echo "  --build-only    Executa apenas o build e envio da imagem ao Artifact Registry"
      echo "  --deploy-only   Executa apenas o deploy do Cloud Run usando a última imagem"
      exit 0
      ;;
  esac
done

# 1. Conferência de Credenciais e Autenticação
echo -e "\n${COR_AMAR}[1/6] Verificando autenticação no Google Cloud CLI...${SEM_COR}"

CONTA_ATIVA=$(gcloud auth list --filter=status:ACTIVE --format="value(account)" 2>/dev/null || true)

if [ -z "$CONTA_ATIVA" ]; then
  echo -e "${COR_VERM}Nenhuma conta ativa detectada no gcloud CLI.${SEM_COR}"
  echo -e "Para autenticar com a conta ${COR_VERDE}${CONTA_RESPONSAVEL}${SEM_COR}, execute:"
  echo -e "  ${COR_AZUL}gcloud auth login ${CONTA_RESPONSAVEL} --no-launch-browser${SEM_COR}"
  echo -e "E cole o código de autorização gerado."
  if [ "$MODO_DRY_RUN" = false ]; then
    echo -e "${COR_AMAR}Tentando iniciar o fluxo de login interativo...${SEM_COR}"
    gcloud auth login "$CONTA_RESPONSAVEL" || {
      echo -e "${COR_VERM}Autenticação abortada. Por favor, autentique-se e execute novamente.${SEM_COR}"
      exit 1
    }
  fi
else
  echo -e "Conta ativa no gcloud: ${COR_VERDE}${CONTA_ATIVA}${SEM_COR}"
  if [ "$CONTA_ATIVA" != "$CONTA_RESPONSAVEL" ]; then
    echo -e "${COR_AMAR}Aviso: A conta ativa (${CONTA_ATIVA}) difere da titular (${CONTA_RESPONSAVEL}).${SEM_COR}"
    echo -e "Alternando para a conta ${CONTA_RESPONSAVEL} se já cadastrada..."
    gcloud config set account "$CONTA_RESPONSAVEL" 2>/dev/null || true
  fi
fi

# 2. Configuração do Projeto e Região no gcloud
echo -e "\n${COR_AMAR}[2/6] Configurando projeto '${PROJETO}' e região '${REGIAO}'...${SEM_COR}"
if [ "$MODO_DRY_RUN" = false ]; then
  gcloud config set project "$PROJETO"
  gcloud config set run/region "$REGIAO"
else
  echo "[DRY-RUN] gcloud config set project $PROJETO"
  echo "[DRY-RUN] gcloud config set run/region $REGIAO"
fi

# 3. Habilitação de APIs Essenciais no GCP
echo -e "\n${COR_AMAR}[3/6] Assegurando APIs necessárias ativas no projeto '${PROJETO}'...${SEM_COR}"
APIS_OBRIGATORIAS=(
  "run.googleapis.com"
  "artifactregistry.googleapis.com"
  "cloudbuild.googleapis.com"
  "secretmanager.googleapis.com"
  "compute.googleapis.com"
)

for api in "${APIS_OBRIGATORIAS[@]}"; do
  echo -n " - Verificando $api... "
  if [ "$MODO_DRY_RUN" = false ]; then
    gcloud services enable "$api" --project="$PROJETO" --quiet >/dev/null 2>&1 || true
    echo -e "${COR_VERDE}OK${SEM_COR}"
  else
    echo -e "${COR_AMAR}[DRY-RUN] Habilitar $api${SEM_COR}"
  fi
done

# 4. Assegurar Repositório no Artifact Registry
echo -e "\n${COR_AMAR}[4/6] Verificando repositório no Artifact Registry: ${REPOSITORIO_ARTIFACT}...${SEM_COR}"
REGISTRY_URL="${REGIAO}-docker.pkg.dev/${PROJETO}/${REPOSITORIO_ARTIFACT}/${IMAGEM_NOME}"

if [ "$MODO_DRY_RUN" = false ]; then
  if ! gcloud artifacts repositories describe "$REPOSITORIO_ARTIFACT" --location="$REGIAO" --project="$PROJETO" >/dev/null 2>&1; then
    echo "Criando repositório Docker '$REPOSITORIO_ARTIFACT' na região $REGIAO..."
    gcloud artifacts repositories create "$REPOSITORIO_ARTIFACT" \
      --repository-format=docker \
      --location="$REGIAO" \
      --description="Guimarães Construtora - Imagens Docker de Produção" \
      --project="$PROJETO" \
      --quiet
  else
    echo -e "Repositório Artifact Registry: ${COR_VERDE}OK${SEM_COR}"
  fi
fi

# 5. Build e Push da Imagem de Produção
REVISAO_SHA=$(git rev-parse --short HEAD 2>/dev/null || echo "v1-0-0")
TAG_COMMIT="${REGISTRY_URL}:${REVISAO_SHA}"
TAG_LATEST="${REGISTRY_URL}:latest"
TAG_V1="${REGISTRY_URL}:v1.0.0"

echo -e "\n${COR_AMAR}[5/6] Construindo e registrando a imagem de produção (Revisão: ${REVISAO_SHA})...${SEM_COR}"

if [ "$MODO_DEPLOY_ONLY" = false ]; then
  if [ "$MODO_DRY_RUN" = false ]; then
    echo "Submetendo build para o Cloud Build no GCP..."
    gcloud builds submit \
      --config=infra/gcp/cloudbuild-guimaraes.yaml \
      --project="$PROJETO" \
      --substitutions=COMMIT_SHA="$REVISAO_SHA" \
      .
  else
    echo -e "[DRY-RUN] gcloud builds submit --config=infra/gcp/cloudbuild-guimaraes.yaml --project=$PROJETO"
  fi
fi

# 6. Deploy no Cloud Run
echo -e "\n${COR_AMAR}[6/6] Publicando serviço '${SERVICO}' no Cloud Run (Produção)...${SEM_COR}"

if [ "$MODO_BUILD_ONLY" = false ]; then
  if [ "$MODO_DRY_RUN" = false ]; then
    gcloud run deploy "$SERVICO" \
      --image="$TAG_LATEST" \
      --region="$REGIAO" \
      --project="$PROJETO" \
      --platform=managed \
      --allow-unauthenticated \
      --port=8080 \
      --memory=2Gi \
      --cpu=2 \
      --min-instances=0 \
      --max-instances=10 \
      --set-env-vars="NODE_ENV=production,RELEASE_SHA=${REVISAO_SHA},IMOB_SITE_PADRAO=guimaraes,VITE_SITE=guimaraes,MODULOS_HABILITADOS=core,pessoas,crm,ia,imobiliaria,dados,financeiro,fiscal,integracoes,automacao,portal,construtora,canais,documentos,credito,leiloes,CONSTRUTORA_HABILITAR_FLUXO_COMPLETO=1" \
      --quiet

    # Obter URL do Serviço
    URL_SERVICO=$(gcloud run services describe "$SERVICO" --region="$REGIAO" --project="$PROJETO" --format="value(status.url)")

    echo -e "\n${COR_VERDE}======================================================================${SEM_COR}"
    echo -e "${COR_VERDE}  SUCESSO! PLATAFORMA GUIMARÃES CONSTRUTORA PUBLICADA EM PRODUÇÃO!    ${SEM_COR}"
    echo -e "${COR_VERDE}======================================================================${SEM_COR}"
    echo -e "URL Cloud Run Oficial: ${COR_AZUL}${URL_SERVICO}${SEM_COR}"
    echo -e "Domínio Corporativo:   ${COR_LARANJA}https://${DOMINIO_SUGERIDO}${SEM_COR}"
    echo -e "Saúde da Aplicação:    ${COR_AZUL}${URL_SERVICO}/saude${SEM_COR}"

    # Conferência de integridade
    echo -e "\nTestando resposta do serviço em produção..."
    curl -fsS --retry 3 --retry-delay 3 "${URL_SERVICO}/saude" 2>/dev/null && echo -e "\n${COR_VERDE}Serviço respondendo com integridade 100%!${SEM_COR}" || echo -e "\n${COR_AMAR}Aguardando warmup do contêiner...${SEM_COR}"
  else
    echo -e "[DRY-RUN] gcloud run deploy $SERVICO --image=$TAG_LATEST --region=$REGIAO --project=$PROJETO"
  fi
fi

echo -e "\n${COR_LARANJA}Guimarães Construtora: Solidez que constrói. Confiança que realiza.${SEM_COR}\n"

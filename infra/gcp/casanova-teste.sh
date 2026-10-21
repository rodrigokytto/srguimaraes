#!/usr/bin/env bash
# Sobe o ambiente de teste do site da Casa Nova no Google Cloud:
#   1. copia as fotos do fornecedor atual para um bucket nosso (pode rodar de novo: só copia o que falta);
#   2. gera a imagem (Cloud Build) e publica no Cloud Run;
#   3. guarda a senha do painel no Secret Manager.
#
# Uso:  bash infra/gcp/casanova-teste.sh ID_DO_PROJETO [REGIAO] [DOMINIO]
#   ex.: bash infra/gcp/casanova-teste.sh avd-uisa-sistema-vision us-central1 nossacasa.kytto.com.br
# Domínio próprio no Cloud Run só funciona em algumas regiões (us-central1 sim; southamerica-east1 não).
# Precisa: gcloud logado (gcloud auth login) com permissão de dono/editor no projeto.
set -euo pipefail

PROJETO="${1:?Informe o ID do projeto do Google Cloud}"
REGIAO="${2:-southamerica-east1}"
DOMINIO="${3:-}"
SERVICO="casanova-teste"
BUCKET="${PROJETO}-casanova-fotos"
REPO="imob-facil"
IMAGEM="${REGIAO}-docker.pkg.dev/${PROJETO}/${REPO}/${SERVICO}:$(date +%Y%m%d-%H%M%S)"
ORIGEM="https://widesysw1255.s3.sa-east-1.amazonaws.com/images/widesys/produtos"
RAIZ="$(cd "$(dirname "$0")/../.." && pwd)"
LISTA="${RAIZ}/packages/mod-imobiliaria/dados/casanova-fotos.txt"

passo() { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }

passo "Projeto ${PROJETO}, região ${REGIAO}${DOMINIO:+, domínio ${DOMINIO}}"
if ! gcloud projects describe "$PROJETO" >/dev/null 2>&1; then
  echo "Projeto '${PROJETO}' não encontrado ou sem acesso. Veja os seus com: gcloud projects list"
  exit 1
fi
gcloud config set project "$PROJETO" --quiet >/dev/null
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com \
  storage.googleapis.com secretmanager.googleapis.com cloudscheduler.googleapis.com --quiet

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
  # openssl em vez de tr|head: com pipefail, o head fechando o pipe derrubava o script.
  NOVA_SENHA="$(openssl rand -hex 8)"
  printf '%s' "$NOVA_SENHA" | gcloud secrets create casanova-senha-painel --data-file=- --replication-policy=automatic
fi
if ! gcloud secrets describe casanova-painel-segredo >/dev/null 2>&1; then
  openssl rand -hex 32 | tr -d '\n' | gcloud secrets create casanova-painel-segredo --data-file=- --replication-policy=automatic
fi
if ! gcloud secrets describe casanova-agendador-token >/dev/null 2>&1; then
  openssl rand -hex 32 | tr -d '\n' | gcloud secrets create casanova-agendador-token --data-file=- --replication-policy=automatic
fi
NUMERO="$(gcloud projects describe "$PROJETO" --format='value(projectNumber)')"
CONTA_RUN="${NUMERO}-compute@developer.gserviceaccount.com"
for s in casanova-senha-painel casanova-painel-segredo casanova-agendador-token; do
  gcloud secrets add-iam-policy-binding "$s" --member="serviceAccount:${CONTA_RUN}" --role=roles/secretmanager.secretAccessor >/dev/null
done

passo "Imagem (Cloud Build)"
if ! gcloud artifacts repositories describe "$REPO" --location="$REGIAO" >/dev/null 2>&1; then
  gcloud artifacts repositories create "$REPO" --repository-format=docker --location="$REGIAO"
fi
gcloud builds submit "$RAIZ" --config="${RAIZ}/infra/gcp/cloudbuild.yaml" --substitutions="_IMAGEM=${IMAGEM}"

passo "Publicando no Cloud Run"
# Uma instância só: neste ambiente de teste os pedidos ficam em memória (somem ao reiniciar).
# IA do redator de anúncios: só liga se a chave estiver no Secret Manager (nunca em variável comum).
#   printf '%s' "sk-ant-..." | gcloud secrets create casanova-anthropic --data-file=-
SEGREDOS="IMOB_SENHA_PAINEL=casanova-senha-painel:latest,PAINEL_SEGREDO=casanova-painel-segredo:latest,AGENDADOR_TOKEN=casanova-agendador-token:latest"
if gcloud secrets describe casanova-anthropic >/dev/null 2>&1; then
  SEGREDOS="${SEGREDOS},ANTHROPIC_API_KEY=casanova-anthropic:latest"
  gcloud secrets add-iam-policy-binding casanova-anthropic --member="serviceAccount:${CONTA_RUN}" --role=roles/secretmanager.secretAccessor >/dev/null
  echo "IA do redator: ligada (chave no Secret Manager)."
else
  echo "IA do redator: desligada (o texto sai da ficha). Para ligar, crie o segredo casanova-anthropic e rode de novo."
fi
# min-instances=1: no piloto os dados ficam em memória; com uma instância sempre ligada,
# buscas, pedidos e decisões dos agentes só se perdem num novo deploy.
gcloud run deploy "$SERVICO" --image="$IMAGEM" --region="$REGIAO" \
  --allow-unauthenticated --min-instances=1 --max-instances=1 --memory=1Gi --cpu=1 \
  --set-env-vars="IMOB_FOTOS_BASE=https://storage.googleapis.com/${BUCKET}/casanova/,IMOB_NAO_INDEXAR=1" \
  --set-secrets="$SEGREDOS"
URL="$(gcloud run services describe "$SERVICO" --region="$REGIAO" --format='value(status.url)')"
PUBLICA="${URL}"
if [ -n "$DOMINIO" ]; then
  passo "Domínio ${DOMINIO}"
  PUBLICA="https://${DOMINIO}"
  if ! gcloud beta run domain-mappings describe --domain="$DOMINIO" --region="$REGIAO" >/dev/null 2>&1; then
    if ! gcloud beta run domain-mappings create --service="$SERVICO" --domain="$DOMINIO" --region="$REGIAO"; then
      RAIZ_DOMINIO="${DOMINIO#*.}"
      echo
      echo "O Google pediu a verificação do domínio ${RAIZ_DOMINIO}. Faça uma vez:"
      echo "  gcloud domains verify ${RAIZ_DOMINIO}"
      echo "  (abre o Search Console; ele mostra um registro TXT para criar no DNS do registro.br)"
      echo "Depois rode este script de novo."
    fi
  fi
  echo
  echo "Registro de DNS a criar no registro.br (zona ${DOMINIO#*.}):"
  gcloud beta run domain-mappings describe --domain="$DOMINIO" --region="$REGIAO" \
    --format='table(status.resourceRecords[].name:label=NOME,status.resourceRecords[].type:label=TIPO,status.resourceRecords[].rrdata:label=VALOR)' 2>/dev/null \
    || echo "  ${DOMINIO%%.*}  CNAME  ghs.googlehosted.com."
  echo "O certificado HTTPS sai sozinho em até algumas horas depois que o DNS propagar."
fi
gcloud run services update "$SERVICO" --region="$REGIAO" --update-env-vars="SITE_URL_PUBLICA=${PUBLICA}" >/dev/null

passo "Agentes autônomos: rodada a cada hora (Cloud Scheduler)"
TOKEN_AGENDADOR="$(gcloud secrets versions access latest --secret=casanova-agendador-token)"
if gcloud scheduler jobs describe casanova-agentes --location="$REGIAO" >/dev/null 2>&1; then
  gcloud scheduler jobs update http casanova-agentes --location="$REGIAO" --schedule="7 * * * *" --time-zone="America/Cuiaba" \
    --uri="${URL}/agentes/rodar" --http-method=POST --update-headers="x-agendador-token=${TOKEN_AGENDADOR}" --quiet >/dev/null
else
  gcloud scheduler jobs create http casanova-agentes --location="$REGIAO" --schedule="7 * * * *" --time-zone="America/Cuiaba" \
    --uri="${URL}/agentes/rodar" --http-method=POST --headers="x-agendador-token=${TOKEN_AGENDADOR}" --quiet >/dev/null
fi
echo "Agentes rodam sozinhos no minuto 7 de cada hora (horário de Cuiabá)."

passo "Pronto"
echo "Site:   ${URL}${DOMINIO:+   (e https://${DOMINIO} quando o DNS propagar)}"
echo "Painel: ${URL}/painel"
if [ -n "$NOVA_SENHA" ]; then
  echo "Senha do painel: ${NOVA_SENHA}  (guarde agora; depois só pelo Secret Manager)"
else
  echo "Senha do painel: gcloud secrets versions access latest --secret=casanova-senha-painel"
fi

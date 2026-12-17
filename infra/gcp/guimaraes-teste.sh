#!/usr/bin/env bash
# Sobe o ambiente de teste do site da Guimarães no Google Cloud:
#   1. copia as fotos do fornecedor atual para um bucket nosso (pode rodar de novo: só copia o que falta);
#   2. gera a imagem (Cloud Build) e publica no Cloud Run;
#   3. guarda a senha do painel no Secret Manager.
#
# Uso:  bash infra/gcp/guimaraes-teste.sh ID_DO_PROJETO [REGIAO] [DOMINIO]
#   ex.: bash infra/gcp/guimaraes-teste.sh avd-uisa-sistema-vision us-central1 guimaraes.kytto.com.br
# Domínio próprio no Cloud Run só funciona em algumas regiões (us-central1 sim; southamerica-east1 não).
# Precisa: gcloud logado (gcloud auth login) com permissão de dono/editor no projeto.
set -euo pipefail

PROJETO="${1:?Informe o ID do projeto do Google Cloud}"
REGIAO="${2:-southamerica-east1}"
DOMINIO="${3:-}"
SERVICO="guimaraes-teste"
BUCKET="${PROJETO}-guimaraes-fotos"
REPO="imob-facil"
IMAGEM="${REGIAO}-docker.pkg.dev/${PROJETO}/${REPO}/${SERVICO}:$(date +%Y%m%d-%H%M%S)"
ORIGEM="https://widesysw1255.s3.sa-east-1.amazonaws.com/images/widesys/produtos"
RAIZ="$(cd "$(dirname "$0")/../.." && pwd)"
LISTA="${RAIZ}/packages/mod-imobiliaria/dados/guimaraes-fotos.txt"

passo() { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }

passo "Projeto ${PROJETO}, região ${REGIAO}${DOMINIO:+, domínio ${DOMINIO}}"
if ! gcloud projects describe "$PROJETO" >/dev/null 2>&1; then
  echo "Projeto '${PROJETO}' não encontrado ou sem acesso. Veja os seus com: gcloud projects list"
  exit 1
fi
gcloud config set project "$PROJETO" --quiet >/dev/null
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com \
  storage.googleapis.com secretmanager.googleapis.com cloudscheduler.googleapis.com \
  sqladmin.googleapis.com aiplatform.googleapis.com --quiet

passo "Bucket das fotos: gs://${BUCKET}"
if ! gcloud storage buckets describe "gs://${BUCKET}" >/dev/null 2>&1; then
  gcloud storage buckets create "gs://${BUCKET}" --location="$REGIAO" --uniform-bucket-level-access
fi
# Fotos de anúncio são públicas por natureza (vão para o site e para os portais).
if ! gcloud storage buckets add-iam-policy-binding "gs://${BUCKET}" --member=allUsers --role=roles/storage.objectViewer >/dev/null 2>&1; then
  echo "Aviso: a política da organização bloqueou acesso público ao bucket."
  echo "Use um projeto fora da organização ou peça a exceção para este bucket; sem isso as fotos não abrem no site."
fi

# Banco: Postgres 16 no Cloud SQL (serviço do GCP). As migrations e a carga do acervo rodam sozinhas ao subir.
INSTANCIA="guimaraes-pg"
passo "Postgres no Cloud SQL: ${INSTANCIA}"
if ! gcloud sql instances describe "$INSTANCIA" >/dev/null 2>&1; then
  gcloud sql instances create "$INSTANCIA" --database-version=POSTGRES_16 --edition=enterprise --tier=db-f1-micro \
    --region="$REGIAO" --storage-size=10 --storage-auto-increase --backup-start-time=06:00 --quiet
fi
gcloud sql databases describe plataforma --instance="$INSTANCIA" >/dev/null 2>&1 || gcloud sql databases create plataforma --instance="$INSTANCIA" --quiet
CONEXAO_SQL="$(gcloud sql instances describe "$INSTANCIA" --format='value(connectionName)')"
if ! gcloud secrets describe guimaraes-database-url >/dev/null 2>&1; then
  SENHA_DB="$(openssl rand -hex 24)"
  gcloud sql users create plataforma --instance="$INSTANCIA" --password="$SENHA_DB" --quiet 2>/dev/null || \
    gcloud sql users set-password plataforma --instance="$INSTANCIA" --password="$SENHA_DB" --quiet
  printf 'postgres://plataforma:%s@/plataforma?host=/cloudsql/%s' "$SENHA_DB" "$CONEXAO_SQL" | \
    gcloud secrets create guimaraes-database-url --data-file=- --replication-policy=automatic
fi

passo "Copiando as fotos que faltam ($(wc -l < "$LISTA" | tr -d ' ') no total)"
TEMP="$(mktemp -d)"
trap 'rm -rf "$TEMP"' EXIT
gcloud storage ls "gs://${BUCKET}/guimaraes/" 2>/dev/null | sed 's#.*/##' | sort > "$TEMP/ja-copiadas.txt" || true
sort "$LISTA" | comm -23 - "$TEMP/ja-copiadas.txt" > "$TEMP/faltam.txt"
FALTAM=$(wc -l < "$TEMP/faltam.txt" | tr -d ' ')
if [ "$FALTAM" -gt 0 ]; then
  mkdir -p "$TEMP/fotos"
  echo "Baixando ${FALTAM} fotos..."
  xargs -P 16 -I{} curl -fsS --retry 3 -o "$TEMP/fotos/{}" "${ORIGEM}/{}" < "$TEMP/faltam.txt" || echo "Algumas fotos falharam; rode o script de novo para tentar só as que faltam."
  gcloud storage cp "$TEMP/fotos/*" "gs://${BUCKET}/guimaraes/" \
    --cache-control="public, max-age=31536000, immutable" --content-type=image/jpeg
fi
echo "Fotos no bucket: $(gcloud storage ls "gs://${BUCKET}/guimaraes/" | wc -l | tr -d ' ')"

passo "Senha do painel (Secret Manager)"
NOVA_SENHA=""
if ! gcloud secrets describe guimaraes-senha-painel >/dev/null 2>&1; then
  # openssl em vez de tr|head: com pipefail, o head fechando o pipe derrubava o script.
  NOVA_SENHA="$(openssl rand -hex 8)"
  printf '%s' "$NOVA_SENHA" | gcloud secrets create guimaraes-senha-painel --data-file=- --replication-policy=automatic
fi
if ! gcloud secrets describe guimaraes-painel-segredo >/dev/null 2>&1; then
  openssl rand -hex 32 | tr -d '\n' | gcloud secrets create guimaraes-painel-segredo --data-file=- --replication-policy=automatic
fi
if ! gcloud secrets describe guimaraes-agendador-token >/dev/null 2>&1; then
  openssl rand -hex 32 | tr -d '\n' | gcloud secrets create guimaraes-agendador-token --data-file=- --replication-policy=automatic
fi
# Cifra as chaves de API dos provedores de IA cadastrados na tela (não troque depois: as chaves gravadas deixariam de abrir).
if ! gcloud secrets describe guimaraes-ia-segredo-chaves >/dev/null 2>&1; then
  openssl rand -hex 32 | tr -d '\n' | gcloud secrets create guimaraes-ia-segredo-chaves --data-file=- --replication-policy=automatic
fi
NUMERO="$(gcloud projects describe "$PROJETO" --format='value(projectNumber)')"
CONTA_RUN="${NUMERO}-compute@developer.gserviceaccount.com"
for s in guimaraes-senha-painel guimaraes-painel-segredo guimaraes-agendador-token guimaraes-ia-segredo-chaves guimaraes-database-url guimaraes-whatsapp-app-secret guimaraes-whatsapp-verify-token; do
  if gcloud secrets describe "$s" >/dev/null 2>&1; then
  gcloud secrets add-iam-policy-binding "$s" --member="serviceAccount:${CONTA_RUN}" --role=roles/secretmanager.secretAccessor >/dev/null
  fi
done

passo "Imagem (Cloud Build)"
if ! gcloud artifacts repositories describe "$REPO" --location="$REGIAO" >/dev/null 2>&1; then
  gcloud artifacts repositories create "$REPO" --repository-format=docker --location="$REGIAO"
fi
# Camada gratuita do Artifact Registry (0,5 GB): guarda só as 2 imagens mais novas.
cat > "$TEMP/limpeza.json" <<'JSON'
[{"name":"manter-2","action":{"type":"Keep"},"mostRecentVersions":{"keepCount":2}},
 {"name":"apagar-resto","action":{"type":"Delete"},"condition":{"tagState":"any"}}]
JSON
gcloud artifacts repositories set-cleanup-policies "$REPO" --location="$REGIAO" --policy="$TEMP/limpeza.json" --no-dry-run --quiet >/dev/null || true
gcloud builds submit "$RAIZ" --config="${RAIZ}/infra/gcp/cloudbuild.yaml" --substitutions="_IMAGEM=${IMAGEM}"

passo "Publicando no Cloud Run"
# Uma instância só: neste ambiente de teste os pedidos ficam em memória (somem ao reiniciar).
# A conta do Cloud Run fala com o Cloud SQL e com a Vertex AI (Gemini), sem chave no código.
for papel in roles/cloudsql.client roles/aiplatform.user; do
  gcloud projects add-iam-policy-binding "$PROJETO" --member="serviceAccount:${CONTA_RUN}" --role="$papel" --condition=None --quiet >/dev/null
done

# Sem licença paga fora do GCP: IA pela Vertex AI (cobrada na conta do GCP). Modelo ajustável:
#   IA_MODELO_VERTEX=gemini-3.8-flash bash infra/gcp/guimaraes-teste.sh ...   (padrão gemini-3.5-flash, região global)
SEGREDOS="IMOB_SENHA_PAINEL=guimaraes-senha-painel:latest,PAINEL_SEGREDO=guimaraes-painel-segredo:latest,AGENDADOR_TOKEN=guimaraes-agendador-token:latest,DATABASE_URL=guimaraes-database-url:latest,IA_SEGREDO_CHAVES=guimaraes-ia-segredo-chaves:latest"
if gcloud secrets describe guimaraes-whatsapp-app-secret >/dev/null 2>&1; then
  SEGREDOS="${SEGREDOS},WHATSAPP_APP_SECRET=guimaraes-whatsapp-app-secret:latest"
fi
if gcloud secrets describe guimaraes-whatsapp-verify-token >/dev/null 2>&1; then
  SEGREDOS="${SEGREDOS},WHATSAPP_VERIFY_TOKEN=guimaraes-whatsapp-verify-token:latest"
fi
VARIAVEIS="IMOB_FOTOS_BASE=https://storage.googleapis.com/${BUCKET}/guimaraes/,IMOB_NAO_INDEXAR=1,IMOB_REPOSITORIO=postgres"
VARIAVEIS="${VARIAVEIS},IA_VERTEX_PROJETO=${PROJETO},IA_VERTEX_REGIAO=${IA_VERTEX_REGIAO:-global},IA_MODELO_VERTEX=${IA_MODELO_VERTEX:-gemini-3.5-flash}"
echo "IA do redator: ${IA_MODELO_VERTEX:-gemini-3.5-flash} pela Vertex AI."
gcloud run deploy "$SERVICO" --image="$IMAGEM" --region="$REGIAO" \
  --allow-unauthenticated --min-instances=1 --max-instances=1 --memory=1Gi --cpu=1 \
  --add-cloudsql-instances="$CONEXAO_SQL" \
  --set-env-vars="$VARIAVEIS" \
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
TOKEN_AGENDADOR="$(gcloud secrets versions access latest --secret=guimaraes-agendador-token)"
if gcloud scheduler jobs describe guimaraes-agentes --location="$REGIAO" >/dev/null 2>&1; then
  gcloud scheduler jobs update http guimaraes-agentes --location="$REGIAO" --schedule="7 * * * *" --time-zone="America/Cuiaba" \
    --uri="${URL}/agentes/rodar" --http-method=POST --update-headers="x-agendador-token=${TOKEN_AGENDADOR}" --quiet >/dev/null
else
  gcloud scheduler jobs create http guimaraes-agentes --location="$REGIAO" --schedule="7 * * * *" --time-zone="America/Cuiaba" \
    --uri="${URL}/agentes/rodar" --http-method=POST --headers="x-agendador-token=${TOKEN_AGENDADOR}" --quiet >/dev/null
fi
echo "Agentes rodam sozinhos no minuto 7 de cada hora (horário de Cuiabá)."

# Radar de leilões: a Caixa publica a lista nova de madrugada; o radar baixa às 6h20 e avisa as buscas salvas.
if gcloud scheduler jobs describe guimaraes-leiloes --location="$REGIAO" >/dev/null 2>&1; then
  gcloud scheduler jobs update http guimaraes-leiloes --location="$REGIAO" --schedule="20 6 * * *" --time-zone="America/Cuiaba" \
    --uri="${URL}/leiloes/radar" --http-method=POST --update-headers="x-agendador-token=${TOKEN_AGENDADOR}" --attempt-deadline=300s --quiet >/dev/null
else
  gcloud scheduler jobs create http guimaraes-leiloes --location="$REGIAO" --schedule="20 6 * * *" --time-zone="America/Cuiaba" \
    --uri="${URL}/leiloes/radar" --http-method=POST --headers="x-agendador-token=${TOKEN_AGENDADOR}" --attempt-deadline=300s --quiet >/dev/null
fi
echo "Radar de leilões atualiza a lista da Caixa todo dia às 6h20 (horário de Cuiabá)."

passo "Pronto"
echo "Site:   ${URL}${DOMINIO:+   (e https://${DOMINIO} quando o DNS propagar)}"
echo "Painel: ${URL}/painel"
if [ -n "$NOVA_SENHA" ]; then
  echo "Senha do painel: ${NOVA_SENHA}  (guarde agora; depois só pelo Secret Manager)"
else
  echo "Senha do painel: gcloud secrets versions access latest --secret=guimaraes-senha-painel"
fi

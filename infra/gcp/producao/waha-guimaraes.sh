#!/usr/bin/env bash
# WAHA dedicado da Guimarães: só avisos internos à equipe (decisão de 23/10/2026, ver CLAUDE.md).
# Mesmo modelo do WAHA do Kytto (agro-open/ops/kytto-waha), mas separado: outra VM, outra chave, outro número.
#
#   bash infra/gcp/producao/waha-guimaraes.sh criar       # chave, rede isolada, VM e proxy HTTPS
#   bash infra/gcp/producao/waha-guimaraes.sh estado      # endereço e resposta do WAHA (sem mostrar a chave)
#   bash infra/gcp/producao/waha-guimaraes.sh ligar-site  # aponta o guimaraes-teste para este WAHA
#
# Topologia: VM guimaraes-waha (COS, WAHA em Docker, sessão em disco persistente) numa rede própria, sem entrada
# pela internet. O endereço HTTPS é um Cloud Run (guimaraes-waha-proxy, certificado do Google) que fala com a VM
# pela rede privada. A chave é gerada por openssl direto no Secret Manager: ninguém digita, vê ou copia o valor.
set -euo pipefail
PROJETO=avd-uisa-sistema-vision
REGIAO=us-central1
ZONA=us-central1-a
VM=guimaraes-waha
IP_NOME=guimaraes-waha-ip
SEGREDO=guimaraes-waha-chave
PROXY=guimaraes-waha-proxy
CONTA="guimaraes-waha@${PROJETO}.iam.gserviceaccount.com"
# Rede própria e isolada: não enxerga a uisa-vpc nem o on-premise.
REDE=guimaraes-waha-rede
SUBREDE=guimaraes-waha-sub     # VM (10.250.0.0/28)
SUBREDE_RUN=guimaraes-waha-run # saída do Cloud Run para a VM (10.250.1.0/26)
AQUI="$(cd "$(dirname "$0")" && pwd)"

url() { gcloud run services describe "$PROXY" --project="$PROJETO" --region="$REGIAO" --format='value(status.url)'; }

case "${1:-}" in
criar)
  WAHA_IMAGEM=${WAHA_IMAGEM:?Informe WAHA_IMAGEM=devlikeapro/waha@sha256:... (imagem fixada por digest)}
  CADDY_IMAGEM=${CADDY_IMAGEM:?Informe CADDY_IMAGEM=caddy@sha256:... (proxy, fixado por digest)}
  [[ "$WAHA_IMAGEM" == *@sha256:* && "$CADDY_IMAGEM" == *@sha256:* ]] || { echo "Use imagens por digest." >&2; exit 2; }
  gcloud services enable compute.googleapis.com secretmanager.googleapis.com run.googleapis.com --project="$PROJETO"
  if ! gcloud secrets describe "$SEGREDO" --project="$PROJETO" >/dev/null 2>&1; then
    gcloud secrets create "$SEGREDO" --project="$PROJETO" --replication-policy=automatic >/dev/null
    openssl rand -hex 32 | tr -d '\n' | gcloud secrets versions add "$SEGREDO" --project="$PROJETO" --data-file=- >/dev/null
    echo "Chave do WAHA gerada no Secret Manager ($SEGREDO)."
  fi
  gcloud iam service-accounts describe "$CONTA" --project="$PROJETO" >/dev/null 2>&1 ||
    gcloud iam service-accounts create guimaraes-waha --project="$PROJETO" --display-name="WAHA da Guimarães (avisos internos)"
  gcloud secrets add-iam-policy-binding "$SEGREDO" --project="$PROJETO" \
    --member="serviceAccount:${CONTA}" --role=roles/secretmanager.secretAccessor >/dev/null
  gcloud compute networks describe "$REDE" --project="$PROJETO" >/dev/null 2>&1 ||
    gcloud compute networks create "$REDE" --project="$PROJETO" --subnet-mode=custom \
      --description="Rede isolada do WAHA da Guimarães (sem peering com a uisa-vpc)"
  gcloud compute networks subnets describe "$SUBREDE" --project="$PROJETO" --region="$REGIAO" >/dev/null 2>&1 ||
    gcloud compute networks subnets create "$SUBREDE" --project="$PROJETO" --region="$REGIAO" \
      --network="$REDE" --range=10.250.0.0/28
  gcloud compute networks subnets describe "$SUBREDE_RUN" --project="$PROJETO" --region="$REGIAO" >/dev/null 2>&1 ||
    gcloud compute networks subnets create "$SUBREDE_RUN" --project="$PROJETO" --region="$REGIAO" \
      --network="$REDE" --range=10.250.1.0/26
  # Entrada só do proxy (porta do WAHA) e SSH pelo IAP; nada aberto para a internet.
  gcloud compute firewall-rules delete guimaraes-waha-https --project="$PROJETO" --quiet >/dev/null 2>&1 || true
  gcloud compute firewall-rules describe guimaraes-waha-proxy --project="$PROJETO" >/dev/null 2>&1 ||
    gcloud compute firewall-rules create guimaraes-waha-proxy --project="$PROJETO" --network="$REDE" \
      --allow=tcp:3000 --source-ranges=10.250.1.0/26 --target-tags=guimaraes-waha \
      --description="Proxy Cloud Run -> WAHA da Guimarães"
  gcloud compute firewall-rules describe guimaraes-waha-iap-ssh --project="$PROJETO" >/dev/null 2>&1 ||
    gcloud compute firewall-rules create guimaraes-waha-iap-ssh --project="$PROJETO" --network="$REDE" \
      --allow=tcp:22 --source-ranges=35.235.240.0/20 --target-tags=guimaraes-waha \
      --description="SSH só pelo IAP (manutenção do WAHA da Guimarães)"
  # IP externo fixo só para a saída da VM até o WhatsApp.
  gcloud compute addresses describe "$IP_NOME" --project="$PROJETO" --region="$REGIAO" >/dev/null 2>&1 ||
    gcloud compute addresses create "$IP_NOME" --project="$PROJETO" --region="$REGIAO"
  IP=$(gcloud compute addresses describe "$IP_NOME" --project="$PROJETO" --region="$REGIAO" --format='value(address)')
  META="segredo=${SEGREDO},waha-imagem=${WAHA_IMAGEM},enable-oslogin=TRUE"
  if gcloud compute instances describe "$VM" --project="$PROJETO" --zone="$ZONA" >/dev/null 2>&1; then
    gcloud compute instances add-metadata "$VM" --project="$PROJETO" --zone="$ZONA" --metadata="$META" \
      --metadata-from-file=startup-script="$AQUI/waha-guimaraes-inicio.sh" >/dev/null
    gcloud compute instances reset "$VM" --project="$PROJETO" --zone="$ZONA" --quiet >/dev/null
  else
    gcloud compute instances create "$VM" --project="$PROJETO" --zone="$ZONA" \
      --machine-type=e2-small --image-family=cos-stable --image-project=cos-cloud \
      --boot-disk-size=20GB --boot-disk-type=pd-balanced --address="$IP" --tags=guimaraes-waha \
      --network="$REDE" --subnet="$SUBREDE" --private-network-ip=10.250.0.2 \
      --service-account="$CONTA" --scopes=cloud-platform --shielded-secure-boot --shielded-vtpm \
      --labels=sistema=guimaraes,uso=avisos-equipe --metadata="$META" \
      --metadata-from-file=startup-script="$AQUI/waha-guimaraes-inicio.sh"
  fi
  gcloud run deploy "$PROXY" --project="$PROJETO" --region="$REGIAO" --quiet \
    --image="docker.io/library/${CADDY_IMAGEM}" --command=caddy \
    --args=reverse-proxy,--from,:8080,--to,10.250.0.2:3000 --port=8080 \
    --network="$REDE" --subnet="$SUBREDE_RUN" --vpc-egress=private-ranges-only \
    --allow-unauthenticated --cpu=1 --memory=256Mi --min-instances=0 --max-instances=2 \
    --labels=sistema=guimaraes,uso=avisos-equipe >/dev/null
  echo "WAHA da Guimarães: $(url) (a VM leva 2 a 3 minutos para subir o WAHA)."
  ;;
estado)
  U=$(url)
  echo "Endereço: ${U}"
  curl -sS -m 15 -o /dev/null -w 'Sem chave: HTTP %{http_code} (esperado 401)\n' "${U}/api/sessions" || true
  ;;
ligar-site)
  bash "$AQUI/mercado-autonomo.sh" waha "$(url)" default "$SEGREDO"
  ;;
*)
  sed -n '2,12p' "$0"
  exit 2
  ;;
esac

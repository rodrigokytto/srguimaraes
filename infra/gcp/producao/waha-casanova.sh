#!/usr/bin/env bash
# WAHA dedicado da Casa Nova: só avisos internos à equipe (decisão de 23/10/2026, ver CLAUDE.md).
# Mesmo modelo do WAHA do Kytto (agro-open/ops/kytto-waha), mas separado: outra VM, outra chave, outro número.
#
#   bash infra/gcp/producao/waha-casanova.sh criar     # chave no Secret Manager, IP fixo, firewall e VM
#   bash infra/gcp/producao/waha-casanova.sh estado    # endereço e resposta do WAHA (sem mostrar a chave)
#   bash infra/gcp/producao/waha-casanova.sh ligar-site  # aponta o casanova-teste para este WAHA (sem tráfego novo de código)
#
# A chave é gerada aqui (openssl) direto para o Secret Manager: ninguém digita, vê ou copia o valor.
# A VM roda o WAHA (Docker, sessão em disco persistente) atrás de um Caddy com HTTPS automático.
set -euo pipefail
PROJETO=avd-uisa-sistema-vision
REGIAO=us-central1
ZONA=us-central1-a
VM=casanova-waha
IP_NOME=casanova-waha-ip
SEGREDO=casanova-waha-chave
# Rede própria e isolada: a VM fica exposta na internet (HTTPS) e não deve enxergar a uisa-vpc nem o on-premise.
REDE=casanova-waha-rede
SUBREDE=casanova-waha-sub
CONTA="casanova-waha@${PROJETO}.iam.gserviceaccount.com"
AQUI="$(cd "$(dirname "$0")" && pwd)"

host() {
  local ip
  ip=$(gcloud compute addresses describe "$IP_NOME" --project="$PROJETO" --region="$REGIAO" --format='value(address)')
  echo "${ip//./-}.sslip.io"
}

case "${1:-}" in
criar)
  WAHA_IMAGEM=${WAHA_IMAGEM:?Informe WAHA_IMAGEM=devlikeapro/waha@sha256:... (imagem fixada por digest)}
  CADDY_IMAGEM=${CADDY_IMAGEM:?Informe CADDY_IMAGEM=caddy@sha256:... (imagem fixada por digest)}
  [[ "$WAHA_IMAGEM" == *@sha256:* && "$CADDY_IMAGEM" == *@sha256:* ]] || { echo "Use imagens por digest." >&2; exit 2; }
  gcloud services enable compute.googleapis.com secretmanager.googleapis.com --project="$PROJETO"
  if ! gcloud secrets describe "$SEGREDO" --project="$PROJETO" >/dev/null 2>&1; then
    gcloud secrets create "$SEGREDO" --project="$PROJETO" --replication-policy=automatic >/dev/null
    openssl rand -hex 32 | tr -d '\n' | gcloud secrets versions add "$SEGREDO" --project="$PROJETO" --data-file=- >/dev/null
    echo "Chave do WAHA gerada no Secret Manager ($SEGREDO)."
  fi
  gcloud iam service-accounts describe "$CONTA" --project="$PROJETO" >/dev/null 2>&1 ||
    gcloud iam service-accounts create casanova-waha --project="$PROJETO" --display-name="WAHA da Casa Nova (avisos internos)"
  gcloud secrets add-iam-policy-binding "$SEGREDO" --project="$PROJETO" \
    --member="serviceAccount:${CONTA}" --role=roles/secretmanager.secretAccessor >/dev/null
  gcloud compute addresses describe "$IP_NOME" --project="$PROJETO" --region="$REGIAO" >/dev/null 2>&1 ||
    gcloud compute addresses create "$IP_NOME" --project="$PROJETO" --region="$REGIAO"
  gcloud compute networks describe "$REDE" --project="$PROJETO" >/dev/null 2>&1 ||
    gcloud compute networks create "$REDE" --project="$PROJETO" --subnet-mode=custom \
      --description="Rede isolada do WAHA da Casa Nova (sem peering com a uisa-vpc)"
  gcloud compute networks subnets describe "$SUBREDE" --project="$PROJETO" --region="$REGIAO" >/dev/null 2>&1 ||
    gcloud compute networks subnets create "$SUBREDE" --project="$PROJETO" --region="$REGIAO" \
      --network="$REDE" --range=10.250.0.0/28
  gcloud compute firewall-rules describe casanova-waha-https --project="$PROJETO" >/dev/null 2>&1 ||
    gcloud compute firewall-rules create casanova-waha-https --project="$PROJETO" --network="$REDE" \
      --allow=tcp:80,tcp:443 --target-tags=casanova-waha --source-ranges=0.0.0.0/0 \
      --description="HTTPS do WAHA da Casa Nova (API protegida por chave)"
  H=$(host)
  IP=$(gcloud compute addresses describe "$IP_NOME" --project="$PROJETO" --region="$REGIAO" --format='value(address)')
  gcloud compute instances describe "$VM" --project="$PROJETO" --zone="$ZONA" >/dev/null 2>&1 ||
    gcloud compute instances create "$VM" --project="$PROJETO" --zone="$ZONA" \
      --machine-type=e2-small --image-family=cos-stable --image-project=cos-cloud \
      --boot-disk-size=20GB --boot-disk-type=pd-balanced --address="$IP" --tags=casanova-waha \
      --network="$REDE" --subnet="$SUBREDE" \
      --service-account="$CONTA" --scopes=cloud-platform --shielded-secure-boot --shielded-vtpm \
      --labels=sistema=casanova,uso=avisos-equipe \
      --metadata="host=${H},segredo=${SEGREDO},waha-imagem=${WAHA_IMAGEM},caddy-imagem=${CADDY_IMAGEM}" \
      --metadata-from-file=startup-script="$AQUI/waha-casanova-inicio.sh"
  echo "WAHA da Casa Nova: https://${H} (o certificado sai em 1 ou 2 minutos)."
  ;;
estado)
  H=$(host)
  echo "Endereço: https://${H}"
  curl -sS -o /dev/null -w 'Sem chave: HTTP %{http_code} (esperado 401)\n' "https://${H}/api/sessions" || true
  ;;
ligar-site)
  bash "$AQUI/mercado-autonomo.sh" waha "https://$(host)" default "$SEGREDO"
  ;;
*)
  sed -n '2,10p' "$0"
  exit 2
  ;;
esac

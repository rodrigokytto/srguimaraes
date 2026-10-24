#!/bin/bash
# Inicialização da VM casanova-waha (Container-Optimized OS). Roda a cada boot.
# Lê a chave do Secret Manager pela conta da VM; nada é gravado em log.
set -euo pipefail
md() { curl -sf -H 'Metadata-Flavor: Google' "http://metadata.google.internal/computeMetadata/v1/$1"; }
HOST=$(md instance/attributes/host)
SEGREDO=$(md instance/attributes/segredo)
WAHA_IMAGEM=$(md instance/attributes/waha-imagem)
CADDY_IMAGEM=$(md instance/attributes/caddy-imagem)
PROJETO=$(md project/project-id)
TOKEN=$(md instance/service-accounts/default/token | sed -nE 's/.*"access_token":"([^"]+)".*/\1/p')
CHAVE=$(curl -sf -H "Authorization: Bearer ${TOKEN}" \
  "https://secretmanager.googleapis.com/v1/projects/${PROJETO}/secrets/${SEGREDO}/versions/latest:access" |
  sed -nE 's/.*"data": *"([^"]+)".*/\1/p' | base64 -d)
[[ -n "$CHAVE" ]] || { echo "Sem chave do WAHA no Secret Manager." >&2; exit 1; }

# COS bloqueia entrada por padrão: libera só HTTP (certificado) e HTTPS.
iptables -w -C INPUT -p tcp --dport 80 -j ACCEPT 2>/dev/null || iptables -w -A INPUT -p tcp --dport 80 -j ACCEPT
iptables -w -C INPUT -p tcp --dport 443 -j ACCEPT 2>/dev/null || iptables -w -A INPUT -p tcp --dport 443 -j ACCEPT

D=/var/lib/casanova-waha
mkdir -p "$D/sessions" "$D/caddy-data" "$D/caddy-config"
printf '%s {\n  encode gzip\n  reverse_proxy waha:3000\n}\n' "$HOST" >"$D/Caddyfile"
docker network inspect waha-rede >/dev/null 2>&1 || docker network create waha-rede >/dev/null
docker rm -f waha caddy >/dev/null 2>&1 || true
docker run -d --name waha --restart unless-stopped --network waha-rede \
  -v "$D/sessions:/app/.sessions" \
  -e WAHA_API_KEY="$CHAVE" -e WHATSAPP_API_KEY="$CHAVE" \
  -e WHATSAPP_DEFAULT_ENGINE=WEBJS -e WAHA_DASHBOARD_ENABLED=False -e WHATSAPP_SWAGGER_ENABLED=False \
  -e WAHA_PRINT_QR=False -e TZ=America/Cuiaba \
  "$WAHA_IMAGEM" >/dev/null
docker run -d --name caddy --restart unless-stopped --network waha-rede -p 80:80 -p 443:443 \
  -v "$D/Caddyfile:/etc/caddy/Caddyfile:ro" -v "$D/caddy-data:/data" -v "$D/caddy-config:/config" \
  "$CADDY_IMAGEM" >/dev/null
echo "WAHA da Casa Nova iniciado em https://${HOST}"

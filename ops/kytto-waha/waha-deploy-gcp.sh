#!/usr/bin/env bash
set -euo pipefail

echo "========================================================"
echo "Instalação do Servidor WAHA Casa Nova (casanova.kytto.com.br)"
echo "========================================================"

DEST_DIR="/opt/casanova-waha"
sudo mkdir -p "${DEST_DIR}/sessions" "${DEST_DIR}/files"
sudo cp docker-compose.yml .env.example control-bridge.py casanova-waha*.service "${DEST_DIR}/"

if [[ ! -f "${DEST_DIR}/.env" ]]; then
  sudo cp "${DEST_DIR}/.env.example" "${DEST_DIR}/.env"
  echo "Arquivo .env criado em ${DEST_DIR}/.env - Ajuste os segredos se necessário."
fi

sudo chmod +x "${DEST_DIR}/control-bridge.py"
sudo cp "${DEST_DIR}/casanova-waha.service" /etc/systemd/system/
sudo cp "${DEST_DIR}/casanova-waha-bridge.service" /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable casanova-waha.service casanova-waha-bridge.service

echo "Subindo containers..."
sudo systemctl start casanova-waha.service
sudo systemctl start casanova-waha-bridge.service

echo "Servidor WAHA e Bridge iniciados com sucesso!"
echo "Verifique o status com: sudo systemctl status casanova-waha casanova-waha-bridge"

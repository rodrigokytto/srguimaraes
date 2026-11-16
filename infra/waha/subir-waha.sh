#!/usr/bin/env bash
set -e
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
docker compose -f "${DIR}/docker-compose.yml" up -d
echo "Servidor WAHA iniciado na porta 3000!"

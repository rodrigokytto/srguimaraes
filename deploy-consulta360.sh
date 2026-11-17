#!/usr/bin/env bash
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
echo "🚀 Redirecionando para o pacote packages/mod-consulta360..."
cd "${SCRIPT_DIR}/packages/mod-consulta360"
chmod +x deploy-gcp-prd.sh
exec ./deploy-gcp-prd.sh

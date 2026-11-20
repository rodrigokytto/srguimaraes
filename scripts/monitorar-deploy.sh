#!/usr/bin/env bash
set -e
RUN_ID="${1:-44794235041}"
echo "Monitorando GitHub Actions Run ID: $RUN_ID"

while true; do
  STATUS=$(gh run view "$RUN_ID" --json status,conclusion -q '.status + " - " + (.conclusion // "running")' 2>/dev/null || echo "error")
  echo "[$(date +'%T')] Status atual: $STATUS"
  
  if [[ "$STATUS" == *"completed"* ]]; then
    echo "Execução finalizada!"
    gh run view "$RUN_ID"
    break
  fi
  sleep 15
done

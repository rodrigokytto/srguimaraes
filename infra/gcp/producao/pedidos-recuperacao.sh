#!/usr/bin/env bash
# Recuperação interna de pedidos; separada da coleta de mercado e sem alteração de IAM.
# Ordem: publicar aplicação → instalar → testar → ativar. Pausar conserva histórico.
set -euo pipefail
PROJETO=avd-uisa-sistema-vision
REGIAO=us-central1
FLUXO=guimaraes-pedidos-recuperacao
CONTA=108835006988-compute@developer.gserviceaccount.com
AQUI="$(cd "$(dirname "$0")" && pwd)"
G=(--project="$PROJETO" --location="$REGIAO")
case "${1:-}" in
  conferir)
    gcloud workflows describe "$FLUXO" "${G[@]}" --format='json(name,state,serviceAccount,callLogLevel)' || true
    gcloud scheduler jobs describe "$FLUXO" "${G[@]}" --format='json(name,state,schedule,timeZone,lastAttemptTime,status)' || true
    ;;
  instalar)
    ATUAL=$(gcloud workflows describe guimaraes-mercado "${G[@]}" --format='value(serviceAccount)')
    [[ "$ATUAL" == "projects/${PROJETO}/serviceAccounts/${CONTA}" || "$ATUAL" == "$CONTA" ]] || { echo "Identidade diverge da rotina existente. Confira antes de publicar." >&2; exit 2; }
    gcloud workflows deploy "$FLUXO" "${G[@]}" --source="$AQUI/pedidos-recuperacao.workflow.yaml" --service-account="$CONTA" --call-log-level=log-none --quiet
    ;;
  testar)
    gcloud workflows run "$FLUXO" "${G[@]}" --format='json(state,result,error)'
    ;;
  ativar)
    ALVO="https://workflowexecutions.googleapis.com/v1/projects/${PROJETO}/locations/${REGIAO}/workflows/${FLUXO}/executions"
    if gcloud scheduler jobs describe "$FLUXO" "${G[@]}" >/dev/null 2>&1; then
      gcloud scheduler jobs update http "$FLUXO" "${G[@]}" --schedule='*/10 * * * *' --time-zone=America/Cuiaba --uri="$ALVO" --http-method=POST --message-body='{}' --oauth-service-account-email="$CONTA" --quiet
      ESTADO=$(gcloud scheduler jobs describe "$FLUXO" "${G[@]}" --format='value(state)')
      if [[ "$ESTADO" == PAUSED ]]; then gcloud scheduler jobs resume "$FLUXO" "${G[@]}" --quiet; fi
    else
      gcloud scheduler jobs create http "$FLUXO" "${G[@]}" --schedule='*/10 * * * *' --time-zone=America/Cuiaba --uri="$ALVO" --http-method=POST --message-body='{}' --oauth-service-account-email="$CONTA" --quiet
    fi
    ;;
  pausar)
    gcloud scheduler jobs pause "$FLUXO" "${G[@]}" --quiet
    ;;
  *) echo "Uso: bash pedidos-recuperacao.sh conferir|instalar|testar|ativar|pausar"; exit 2 ;;
esac

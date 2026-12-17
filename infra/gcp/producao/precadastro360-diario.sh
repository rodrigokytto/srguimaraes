#!/usr/bin/env bash
# Reconcilia eventos próprios. Não coleta pessoas em fontes públicas nem altera IAM.
set -euo pipefail
PROJETO=avd-uisa-sistema-vision
REGIAO=us-central1
FLUXO=guimaraes-pedidos-recuperacao
JOB=guimaraes-precadastro360-0430
CONTA=108835006988-compute@developer.gserviceaccount.com
ALVO="https://workflowexecutions.googleapis.com/v1/projects/${PROJETO}/locations/${REGIAO}/workflows/${FLUXO}/executions"
G=(--project="$PROJETO" --location="$REGIAO")
case "${1:-}" in
  conferir)
    gcloud scheduler jobs describe "$JOB" "${G[@]}" --format='json(name,state,schedule,timeZone,httpTarget.uri,httpTarget.oauthToken.serviceAccountEmail,lastAttemptTime,status)'
    ;;
  ativar)
    IDENTIDADE=$(gcloud workflows describe "$FLUXO" "${G[@]}" --format='value(serviceAccount)')
    [[ "$IDENTIDADE" == "projects/${PROJETO}/serviceAccounts/${CONTA}" ]] || { echo 'Identidade do fluxo divergente.' >&2; exit 2; }
    ESTADO=$(gcloud workflows describe "$FLUXO" "${G[@]}" --format='value(state)')
    [[ "$ESTADO" == ACTIVE ]] || { echo 'Fluxo indisponível.' >&2; exit 2; }
    if gcloud scheduler jobs describe "$JOB" "${G[@]}" >/dev/null 2>&1; then
      URI=$(gcloud scheduler jobs describe "$JOB" "${G[@]}" --format='value(httpTarget.uri)')
      [[ "$URI" == "$ALVO" ]] || { echo 'Destino existente divergente. Nenhuma alteração aplicada.' >&2; exit 2; }
      gcloud scheduler jobs update http "$JOB" "${G[@]}" --schedule='30 4 * * *' --time-zone=America/Cuiaba --uri="$ALVO" --http-method=POST --message-body='{}' --oauth-service-account-email="$CONTA" --quiet
      ESTADO=$(gcloud scheduler jobs describe "$JOB" "${G[@]}" --format='value(state)')
      if [[ "$ESTADO" == PAUSED ]]; then gcloud scheduler jobs resume "$JOB" "${G[@]}" --quiet; fi
    else
      gcloud scheduler jobs create http "$JOB" "${G[@]}" --schedule='30 4 * * *' --time-zone=America/Cuiaba --uri="$ALVO" --http-method=POST --message-body='{}' --oauth-service-account-email="$CONTA" --quiet
    fi
    ;;
  pausar) gcloud scheduler jobs pause "$JOB" "${G[@]}" --quiet ;;
  *) echo 'Uso: bash precadastro360-diario.sh conferir|ativar|pausar'; exit 2 ;;
esac

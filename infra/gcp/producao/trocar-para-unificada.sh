#!/usr/bin/env bash
# Troca o site (serviço guimaraes-teste, domínios nossaguimaraes/guimaraes.kytto.com.br) para a plataforma-unificada.
# Cada etapa é chamada à parte e só faz o que diz. Nada promove tráfego sozinho.
#
#   1) bash infra/gcp/producao/trocar-para-unificada.sh conferir
#   2) bash infra/gcp/producao/trocar-para-unificada.sh migrar  <IMAGEM@sha256:...> <SEGREDO_MIGRACAO:VERSAO>
#   3) bash infra/gcp/producao/trocar-para-unificada.sh permissoes <IMAGEM@sha256:...> <SEGREDO_MIGRACAO:VERSAO>
#   4) bash infra/gcp/producao/trocar-para-unificada.sh candidata <IMAGEM@sha256:...>
#   5) (depois de conferir a candidata) ... promover <REVISAO>     |  voltar <REVISAO_ANTERIOR>
#
# A imagem vem de `node scripts/construir-imagem-producao.mjs --executar` numa cópia limpa do commit revisado.
# O segredo de migração é a mesma referência usada nos jobs guimaraes-auditoria-* (nome:versão, nunca o valor).
set -euo pipefail
PROJETO=avd-uisa-sistema-vision
REGIAO=us-central1
SERVICO=guimaraes-teste
PAPEL_RUNTIME=guimaraes_runtime
TAG=unificada
# Atendimento sobe sem integração ativa. Crédito depende da central de documentos, que só entra com
# bucket privado (DOCUMENTOS_GCS): os dois ficam desligados até o bucket existir.
MODULOS=core,pessoas,crm,ia,imobiliaria,dados,fiscal,integracoes,automacao,portal,otica,construtora,canais,leiloes
G=(--project="$PROJETO" --region="$REGIAO")

exigir_imagem() {
  [[ "${1:-}" =~ ^us-central1-docker\.pkg\.dev/${PROJETO}/imob-facil/[a-z0-9-]+@sha256:[a-f0-9]{64}$ ]] ||
    { echo "Informe a imagem pelo digest (…@sha256:…), nunca por tag." >&2; exit 2; }
}
exigir_segredo() {
  [[ "${1:-}" =~ ^[A-Za-z0-9_-]+:[1-9][0-9]*$ ]] || { echo "Informe o segredo como nome:versão numérica." >&2; exit 2; }
}
# Conta de serviço e Cloud SQL do próprio serviço: os jobs usam exatamente os mesmos.
config_servico() {
  gcloud run services describe "$SERVICO" "${G[@]}" --format=json >/tmp/servico-$$.json
  CONTA=$(jq -r '.spec.template.spec.serviceAccountName' /tmp/servico-$$.json)
  CLOUDSQL=$(jq -r '.spec.template.metadata.annotations["run.googleapis.com/cloudsql-instances"] // empty' /tmp/servico-$$.json)
  rm -f /tmp/servico-$$.json
  [[ -n "$CONTA" && -n "$CLOUDSQL" ]] || { echo "Não achei conta de serviço/Cloud SQL do serviço." >&2; exit 3; }
}
job() { # nome imagem segredo args...
  local nome=$1 img=$2 seg=$3; shift 3
  gcloud run jobs deploy "$nome" "${G[@]}" --image="$img" --service-account="$CONTA" \
    --set-cloudsql-instances="$CLOUDSQL" --tasks=1 --parallelism=1 --max-retries=0 --task-timeout=600s \
    --set-secrets="MIGRACAO_DATABASE_URL=${seg}" --command=node "$@" --quiet
  gcloud run jobs execute "$nome" "${G[@]}" --wait
}

case "${1:-}" in
  conferir)
    gcloud run services describe "$SERVICO" "${G[@]}" \
      --format='table(status.traffic[].revisionName,status.traffic[].percent,status.traffic[].tag)'
    echo "Antes de seguir: tráfego 100% deve estar na revisão em uso (referência observada: guimaraes-teste-cold457bce) e há backup recente?"
    gcloud sql backups list --instance=guimaraes-pg --project="$PROJETO" --limit=3
    ;;
  migrar)
    exigir_imagem "${2:-}"; exigir_segredo "${3:-}"; config_servico
    # Só acrescenta arquivos pendentes e verifica os checksums do histórico aplicado.
    job guimaraes-unificada-migrar "$2" "$3" --args=/app/dist/migrar.mjs
    ;;
  permissoes)
    exigir_imagem "${2:-}"; exigir_segredo "${3:-}"; config_servico
    job guimaraes-unificada-permissoes "$2" "$3" --args=/app/dist/permissoes-banco.mjs \
      --set-env-vars="RUNTIME_DB_ROLE=${PAPEL_RUNTIME}"
    ;;
  candidata)
    exigir_imagem "${2:-}"
    # Mesma configuração, segredos e domínio do serviço; muda a imagem e a lista de módulos. Sem tráfego.
    gcloud run deploy "$SERVICO" "${G[@]}" --image="$2" --no-traffic --tag="$TAG" \
      --update-env-vars="^|^MODULOS_HABILITADOS=${MODULOS}|IMOB_NAO_INDEXAR=0|SITE_URL_PUBLICA=https://guimaraes.kytto.com.br" --quiet
    URL=$(gcloud run services describe "$SERVICO" "${G[@]}" --format=json |
      jq -r --arg t "$TAG" '.status.traffic[] | select(.tag == $t) | .url')
    REV=$(gcloud run services describe "$SERVICO" "${G[@]}" --format=json |
      jq -r --arg t "$TAG" '.status.traffic[] | select(.tag == $t) | .revisionName')
    echo "Candidata: $REV"
    echo "Conferir:  $URL/saude/pronto   e   $URL/plataforma (login normal da equipe)"
    curl -fsS "$URL/saude/pronto"; echo
    curl -fsS "$URL/saude"; echo
    ;;
  dominio)
    exigir_imagem "${2:-}"; exigir_segredo "${3:-}"; config_servico
    job guimaraes-unificada-dominio "$2" "$3" --args=/app/dist/atualizar-url-publica.mjs \
      --set-env-vars="CONFIRMAR_URL_PUBLICA=https://guimaraes.kytto.com.br"
    ;;
  promover)
    [[ "${2:-}" =~ ^${SERVICO}-[0-9]{5}-[a-z0-9]{3}$ ]] || { echo "Informe a revisão candidata exata." >&2; exit 2; }
    [[ "${REVISAO_ANTERIOR:-}" =~ ^${SERVICO}-[a-z0-9-]+$ ]] || { echo "Informe REVISAO_ANTERIOR exata anotada na conferência." >&2; exit 2; }
    node scripts/promover-revisao-exata.mjs --origem="$REVISAO_ANTERIOR" --destino="$2" --executar
    ;;
  voltar)
    [[ "${2:-}" =~ ^${SERVICO}-[a-z0-9-]+$ ]] || { echo "Informe a revisão anterior exata." >&2; exit 2; }
    gcloud run services update-traffic "$SERVICO" "${G[@]}" --to-revisions="$2=100" --quiet
    ;;
  *)
    sed -n '2,13p' "$0"; exit 2 ;;
esac

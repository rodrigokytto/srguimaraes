#!/usr/bin/env bash
# Mercado regional autônomo (onda A): Workflows diário por fonte, avisos à equipe por e-mail (SMTP) e
# WhatsApp pelo WAHA da empresa, e alerta do Cloud Monitoring quando a rotina falha.
# Roda no Mac de quem administra o GCP (gcloud já logado). Cada etapa faz só o que diz.
#
#   1) bash infra/gcp/producao/mercado-autonomo.sh conferir        # acha o WAHA que já existe no GCP (só leitura)
#   2) bash infra/gcp/producao/mercado-autonomo.sh waha <URL> [SESSAO] [SEGREDO_DA_CHAVE]
#   3) bash infra/gcp/producao/mercado-autonomo.sh equipe          # e-mails, WhatsApps e SMTP da equipe (digitados)
#   4) bash infra/gcp/producao/mercado-autonomo.sh ligar           # Workflows + Scheduler + Monitoring + variáveis
#   5) bash infra/gcp/producao/mercado-autonomo.sh testar          # roda o fluxo uma vez e mostra o resultado
#   6) bash infra/gcp/producao/mercado-autonomo.sh avisos-ligar    # só então e-mail/WhatsApp começam a sair
#   -) bash infra/gcp/producao/mercado-autonomo.sh avisos-desligar # para os envios (configuração fica)
#   -) bash infra/gcp/producao/mercado-autonomo.sh desligar        # volta o mercado para o /leiloes/radar
#
# Até o "avisos-ligar", nenhuma mensagem sai (MERCADO_AVISOS vazio): o "testar" roda a rotina e só registra.
#
# Nenhum valor de segredo é impresso, passado por argumento ou gravado em arquivo: chaves e senhas são
# digitadas (read -s) e vão direto para o Secret Manager. Endereços e números da equipe também ficam lá.
# WAHA é decisão do responsável (23/10/2026, ver CLAUDE.md): só avisos internos à equipe, nunca a clientes.
set -euo pipefail
PROJETO=avd-uisa-sistema-vision
REGIAO=us-central1
SERVICO=guimaraes-teste
FLUXO=guimaraes-mercado
AGENDA=guimaraes-mercado
HORARIO="40 6 * * *" # 6h40 em Cuiabá, depois do radar de leilões (6h20)
AQUI="$(cd "$(dirname "$0")" && pwd)"
G=(--project="$PROJETO" --region="$REGIAO")

conta_servico() {
  CONTA=$(gcloud run services describe "$SERVICO" "${G[@]}" --format='value(spec.template.spec.serviceAccountName)')
  URL=$(gcloud run services describe "$SERVICO" "${G[@]}" --format='value(status.url)')
  [[ -n "$CONTA" && -n "$URL" ]] || { echo "Não achei a conta de serviço/URL de $SERVICO." >&2; exit 3; }
}
# O tráfego do serviço fica fixado em revisões exatas (promoção com etag). Cada "services update" cria uma
# revisão nova sem tráfego; esta função a coloca no ar, mas só se ela usar a mesma imagem que está com 100%
# (muda configuração, nunca código). Caso contrário, avisa e não mexe no tráfego.
aplicar() {
  local j atual nova img_atual img_nova
  j=$(gcloud run services describe "$SERVICO" "${G[@]}" --format=json)
  if jq -e '[.spec.traffic[]? | select(.latestRevision == true and (.percent // 0) > 0)] | length > 0' <<<"$j" >/dev/null; then
    echo "  Tráfego segue a revisão mais recente: configuração já no ar."
    return 0
  fi
  atual=$(jq -r '[.status.traffic[] | select(.percent == 100)][0].revisionName // empty' <<<"$j")
  nova=$(jq -r '.status.latestReadyRevisionName // empty' <<<"$j")
  [[ -n "$atual" && -n "$nova" && "$atual" != "$nova" ]] || return 0
  img_atual=$(gcloud run revisions describe "$atual" "${G[@]}" --format='value(spec.containers[0].image)')
  img_nova=$(gcloud run revisions describe "$nova" "${G[@]}" --format='value(spec.containers[0].image)')
  if [[ "$img_atual" != "$img_nova" ]]; then
    echo "  Atenção: a revisão nova ($nova) usa outra imagem que a do ar ($atual). Tráfego não alterado."
    echo "  Publique pela candidata (publicar-mercado-autonomo.sh) para levar a configuração junto."
    return 0
  fi
  gcloud run services update-traffic "$SERVICO" "${G[@]}" --to-revisions="${nova}=100" --quiet >/dev/null
  echo "  Configuração no ar: $nova (mesma imagem; para voltar, update-traffic --to-revisions=${atual}=100)."
}
# Cria o segredo se faltar e grava nova versão com o que a pessoa digitar (sem eco).
segredo_digitado() { # nome rotulo
  local nome=$1 rotulo=$2 valor
  read -r -s -p "$rotulo (Enter para manter o atual): " valor
  echo
  if [[ -z "$valor" ]]; then return 0; fi
  gcloud secrets describe "$nome" --project="$PROJETO" >/dev/null 2>&1 ||
    gcloud secrets create "$nome" --project="$PROJETO" --replication-policy=automatic >/dev/null
  printf '%s' "$valor" | gcloud secrets versions add "$nome" --project="$PROJETO" --data-file=- >/dev/null
  gcloud secrets add-iam-policy-binding "$nome" --project="$PROJETO" \
    --member="serviceAccount:${CONTA}" --role=roles/secretmanager.secretAccessor >/dev/null
  echo "  $nome atualizado."
}
existe() { gcloud secrets describe "$1" --project="$PROJETO" >/dev/null 2>&1; }

case "${1:-}" in
conferir)
  echo "== Serviços WAHA visíveis para a sua conta (Cloud Run e Compute Engine) =="
  for p in $(gcloud projects list --format='value(projectId)'); do
    gcloud run services list --project="$p" --format='value(metadata.name,status.url,metadata.labels."cloud.googleapis.com/location")' 2>/dev/null |
      grep -i -E 'waha|whats' | sed "s/^/  run  $p  /" || true
    gcloud compute instances list --project="$p" --filter='name~(waha|whats)' \
      --format='value(name,zone.basename(),networkInterfaces[0].accessConfigs[0].natIP)' 2>/dev/null | sed "s/^/  vm   $p  /" || true
  done
  echo
  echo "Para um serviço Cloud Run acima, veja onde está a chave (só nomes, nunca valores):"
  echo "  gcloud run services describe <SERVICO> --project=<PROJETO> --region=<REGIAO> --format=json \\"
  echo "    | jq '.spec.template.spec.containers[0].env[]? | select(.name|test(\"API_KEY|SESSION\")) | {name, segredo: .valueFrom.secretKeyRef.name}'"
  echo
  echo "== Situação do mercado autônomo =="
  conta_servico
  gcloud run services describe "$SERVICO" "${G[@]}" --format=json |
    jq -r '.spec.template.spec.containers[0].env[]? | select(.name|test("^(MERCADO_ETAPAS|WAHA_URL|WAHA_SESSAO|SMTP_HOST|SMTP_PORTA|SMTP_REMETENTE|WAHA_CHAVE|SMTP_USUARIO|SMTP_SENHA|EQUIPE_EMAILS|EQUIPE_WHATSAPP)$")) | "  \(.name): \(if .valueFrom then "segredo " + .valueFrom.secretKeyRef.name else .value end)"'
  gcloud workflows describe "$FLUXO" "${G[@]}" --format='value(name,state)' 2>/dev/null || echo "  Workflows $FLUXO ainda não existe."
  gcloud scheduler jobs describe "$AGENDA" --location="$REGIAO" --project="$PROJETO" --format='value(schedule,state)' 2>/dev/null ||
    echo "  Agenda $AGENDA ainda não existe."
  ;;

waha)
  WAHA_URL=${2:?Informe a URL do WAHA (https://...)}
  SESSAO=${3:-default}
  [[ "$WAHA_URL" =~ ^https://[A-Za-z0-9.-]+(:[0-9]+)?(/.*)?$ ]] || { echo "Use a URL HTTPS do WAHA." >&2; exit 2; }
  conta_servico
  if [[ -n "${4:-}" ]]; then
    # Segredo já existente (ex.: o mesmo WAHA_API_KEY do serviço WAHA): projects/<n>/secrets/<nome> ou <nome>.
    REF=$4
    echo "Dando à conta do site acesso de leitura ao segredo informado."
    if [[ "$REF" == projects/* ]]; then
      P_REF=$(cut -d/ -f2 <<<"$REF"); S_REF=$(cut -d/ -f4 <<<"$REF")
      gcloud secrets add-iam-policy-binding "$S_REF" --project="$P_REF" \
        --member="serviceAccount:${CONTA}" --role=roles/secretmanager.secretAccessor >/dev/null
    else
      gcloud secrets add-iam-policy-binding "$REF" --project="$PROJETO" \
        --member="serviceAccount:${CONTA}" --role=roles/secretmanager.secretAccessor >/dev/null
    fi
    CHAVE_REF="${REF}:latest"
  else
    segredo_digitado guimaraes-waha-chave "Chave da API do WAHA (X-Api-Key)"
    existe guimaraes-waha-chave || { echo "Sem chave do WAHA: nada alterado." >&2; exit 2; }
    CHAVE_REF=guimaraes-waha-chave:latest
  fi
  gcloud run services update "$SERVICO" "${G[@]}" --quiet \
    --update-env-vars="WAHA_URL=${WAHA_URL%/},WAHA_SESSAO=${SESSAO}" \
    --update-secrets="WAHA_CHAVE=${CHAVE_REF}" >/dev/null
  aplicar
  echo "WAHA ligado ao site (sessão ${SESSAO}). A sessão precisa estar WORKING no painel do WAHA."
  ;;

equipe)
  conta_servico
  echo "Quem recebe os avisos do radar (só a equipe). Separe por vírgula."
  segredo_digitado guimaraes-equipe-emails "E-mails da equipe"
  segredo_digitado guimaraes-equipe-whatsapp "WhatsApp da equipe com DDI e DDD (ex.: 5565...)"
  read -r -p "Servidor SMTP [smtp.gmail.com]: " SMTP_HOST
  SMTP_HOST=${SMTP_HOST:-smtp.gmail.com}
  read -r -p "Remetente (conta que envia, ex.: radar@empresa.com.br): " REMETENTE
  segredo_digitado guimaraes-smtp-usuario "Usuário SMTP (normalmente o remetente)"
  segredo_digitado guimaraes-smtp-senha "Senha de app do SMTP"
  SEG="" # texto, não array: o bash 3.2 do macOS reclama de array vazio com set -u
  for par in EQUIPE_EMAILS=guimaraes-equipe-emails EQUIPE_WHATSAPP=guimaraes-equipe-whatsapp \
    SMTP_USUARIO=guimaraes-smtp-usuario SMTP_SENHA=guimaraes-smtp-senha; do
    if existe "${par#*=}"; then SEG="${SEG:+$SEG,}${par}:latest"; fi
  done
  ENV="SMTP_HOST=${SMTP_HOST},SMTP_PORTA=465"
  if [[ -n "$REMETENTE" ]]; then ENV="${ENV},SMTP_REMETENTE=${REMETENTE}"; fi
  if [[ -n "$SEG" ]]; then
    gcloud run services update "$SERVICO" "${G[@]}" --quiet --update-env-vars="$ENV" --update-secrets="$SEG" >/dev/null
  else
    gcloud run services update "$SERVICO" "${G[@]}" --quiet --update-env-vars="$ENV" >/dev/null
  fi
  aplicar
  echo "Equipe configurada. Sem WhatsApp ou sem SMTP, o canal que faltar só não envia."
  ;;

ligar)
  conta_servico
  gcloud services enable workflows.googleapis.com workflowexecutions.googleapis.com cloudscheduler.googleapis.com \
    monitoring.googleapis.com secretmanager.googleapis.com --project="$PROJETO"
  # A conta do site executa o fluxo, lê o token do agendador e é a identidade do Scheduler.
  gcloud projects add-iam-policy-binding "$PROJETO" --member="serviceAccount:${CONTA}" \
    --role=roles/workflows.invoker --condition=None >/dev/null
  gcloud projects add-iam-policy-binding "$PROJETO" --member="serviceAccount:${CONTA}" \
    --role=roles/logging.logWriter --condition=None >/dev/null
  gcloud secrets add-iam-policy-binding guimaraes-agendador-token --project="$PROJETO" \
    --member="serviceAccount:${CONTA}" --role=roles/secretmanager.secretAccessor >/dev/null
  gcloud workflows deploy "$FLUXO" "${G[@]}" --source="$AQUI/mercado-diario.workflow.yaml" \
    --service-account="$CONTA" --call-log-level=log-none >/dev/null
  echo "Workflows $FLUXO publicado."
  CORPO=$(jq -cn --arg base "$URL" '{argument: ({base: $base} | tojson)}')
  ALVO="https://workflowexecutions.googleapis.com/v1/projects/${PROJETO}/locations/${REGIAO}/workflows/${FLUXO}/executions"
  if gcloud scheduler jobs describe "$AGENDA" --location="$REGIAO" --project="$PROJETO" >/dev/null 2>&1; then
    gcloud scheduler jobs update http "$AGENDA" --location="$REGIAO" --project="$PROJETO" --schedule="$HORARIO" \
      --time-zone="America/Cuiaba" --uri="$ALVO" --http-method=POST --message-body="$CORPO" \
      --oauth-service-account-email="$CONTA" --quiet >/dev/null
  else
    gcloud scheduler jobs create http "$AGENDA" --location="$REGIAO" --project="$PROJETO" --schedule="$HORARIO" \
      --time-zone="America/Cuiaba" --uri="$ALVO" --http-method=POST --message-body="$CORPO" \
      --oauth-service-account-email="$CONTA" --quiet >/dev/null
  fi
  echo "Agenda $AGENDA: todo dia às 6h40 (Cuiabá)."
  # A partir daqui o /leiloes/radar (6h20) cuida só dos leilões; o mercado inteiro roda no Workflows.
  gcloud run services update "$SERVICO" "${G[@]}" --quiet --update-env-vars="MERCADO_ETAPAS=workflows" >/dev/null
  aplicar
  # Alerta: execução do fluxo com falha, ou nenhum sucesso em 26 h. Vai por e-mail para quem você indicar.
  read -r -p "E-mail para alertas do Cloud Monitoring (Enter para pular): " ALERTA
  if [[ -n "$ALERTA" ]]; then
    CANAL=$(gcloud beta monitoring channels list --project="$PROJETO" --filter="labels.email_address=\"$ALERTA\"" --format='value(name)' | head -1)
    [[ -n "$CANAL" ]] || CANAL=$(gcloud beta monitoring channels create --project="$PROJETO" --type=email \
      --display-name="Mercado autônomo" --channel-labels="email_address=$ALERTA" --format='value(name)')
    POLITICA=$(mktemp)
    jq -n --arg canal "$CANAL" --arg fluxo "$FLUXO" '{
      displayName: "Mercado regional: rotina diária falhou ou não rodou",
      combiner: "OR",
      notificationChannels: [$canal],
      documentation: {content: "Veja as execuções do Workflows \($fluxo) e a Central de integrações da plataforma.", mimeType: "text/markdown"},
      conditions: [
        {displayName: "Execução com falha",
         conditionThreshold: {
           filter: "resource.type=\"workflows.googleapis.com/Workflow\" AND resource.labels.workflow_id=\"\($fluxo)\" AND metric.type=\"workflows.googleapis.com/finished_execution_count\" AND metric.labels.status!=\"SUCCEEDED\"",
           aggregations: [{alignmentPeriod: "3600s", perSeriesAligner: "ALIGN_SUM"}],
           comparison: "COMPARISON_GT", thresholdValue: 0, duration: "0s"}},
        {displayName: "Sem sucesso em 26 h",
         conditionAbsent: {
           filter: "resource.type=\"workflows.googleapis.com/Workflow\" AND resource.labels.workflow_id=\"\($fluxo)\" AND metric.type=\"workflows.googleapis.com/finished_execution_count\" AND metric.labels.status=\"SUCCEEDED\"",
           aggregations: [{alignmentPeriod: "3600s", perSeriesAligner: "ALIGN_SUM"}],
           duration: "93600s"}}
      ]}' >"$POLITICA"
    EXISTENTE=$(gcloud alpha monitoring policies list --project="$PROJETO" \
      --filter='displayName="Mercado regional: rotina diária falhou ou não rodou"' --format='value(name)' | head -1)
    if [[ -n "$EXISTENTE" ]]; then
      gcloud alpha monitoring policies update "$EXISTENTE" --project="$PROJETO" --policy-from-file="$POLITICA" >/dev/null
    else
      gcloud alpha monitoring policies create --project="$PROJETO" --policy-from-file="$POLITICA" >/dev/null
    fi
    rm -f "$POLITICA"
    echo "Alerta do Monitoring ligado."
  fi
  echo "Pronto. Rode 'testar' para a primeira execução."
  ;;

testar)
  conta_servico
  gcloud workflows run "$FLUXO" "${G[@]}" --data="$(jq -cn --arg base "$URL" '{base: $base}')" --format='value(state,result)'
  ;;

desligar)
  gcloud scheduler jobs pause "$AGENDA" --location="$REGIAO" --project="$PROJETO" >/dev/null 2>&1 || true
  gcloud run services update "$SERVICO" "${G[@]}" --quiet --remove-env-vars=MERCADO_ETAPAS >/dev/null
  aplicar
  echo "Agenda pausada; o /leiloes/radar volta a coletar as fontes rápidas e rodar a rotina."
  ;;

avisos-ligar)
  conta_servico
  read -r -p "Ligar os envios do radar (e-mail e WhatsApp, só para a equipe)? Digite LIGAR: " r
  [[ "$r" == LIGAR ]] || { echo "Nada alterado."; exit 1; }
  gcloud run services update "$SERVICO" "${G[@]}" --quiet --update-env-vars="MERCADO_AVISOS=ligado" >/dev/null
  aplicar
  echo "Avisos ligados: o próximo resumo diário sai às 6h40."
  ;;

avisos-desligar)
  conta_servico
  gcloud run services update "$SERVICO" "${G[@]}" --quiet --remove-env-vars=MERCADO_AVISOS >/dev/null
  aplicar
  echo "Avisos desligados; a rotina continua rodando e registrando."
  ;;

*)
  sed -n '2,15p' "$0"
  exit 2
  ;;
esac

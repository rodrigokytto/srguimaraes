#!/usr/bin/env bash
# Configuração dos provedores de IA e cofre de chaves (Secret Manager) para Cloud Run
#
# Provedores suportados por empresa:
#   - Vertex AI (Google Cloud - Gemini & modelos abertos sem chave via Service Account)
#   - Gemini Studio (Google Generative AI - API Key)
#   - Claude (Anthropic - API Key)
#   - ChatGPT (OpenAI - API Key)
#   - Gratuitos / Próprios (vLLM / llama.cpp / Qwen compatível OpenAI)
#
# Uso:
#   bash infra/gcp/ia-provedores.sh <projeto> [regiao] [servico] [--aplicar]
#   ex.: bash infra/gcp/ia-provedores.sh avd-uisa-sistema-vision us-central1 casanova-teste
#   ex.: bash infra/gcp/ia-provedores.sh avd-uisa-sistema-vision us-central1 casanova-teste --aplicar
#
# Regras:
#   - Não recria o segredo casanova-ia-segredo-chaves se ele já existir.
#   - Não altera variáveis de ambiente existentes nem modelo de rotas.
#   - Sem --aplicar, apenas exibe as ações planejadas.
set -euo pipefail

PROJETO="${1:?Informe o ID do projeto GCP: bash infra/gcp/ia-provedores.sh <projeto> [regiao] [servico] [--aplicar]}"
REGIAO="${2:-us-central1}"
SERVICO="${3:-casanova-teste}"
APLICAR="0"

for arg in "$@"; do
  if [ "$arg" = "--aplicar" ]; then
    APLICAR="1"
  fi
done

SEGREDO_CHAVES="casanova-ia-segredo-chaves"

passo() { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }
info() { printf '    %s\n' "$*"; }

passo "Configuração de IA & Chaves Cifradas"
info "Projeto:   ${PROJETO}"
info "Região:    ${REGIAO}"
info "Serviço:   ${SERVICO}"
info "Segredo:   ${SEGREDO_CHAVES}"
info "Modo:      $( [ "$APLICAR" = "1" ] && echo "APLICAR (efetivo)" || echo "DRY-RUN (somente visualização)" )"

# 1. Habilitar APIs necessárias
passo "1. Verificação de APIs GCP (Secret Manager e Vertex AI)"
if [ "$APLICAR" = "1" ]; then
  gcloud services enable secretmanager.googleapis.com aiplatform.googleapis.com --project="$PROJETO" --quiet
  info "APIs habilitadas com sucesso."
else
  info "[DRY-RUN] Seria executado: gcloud services enable secretmanager.googleapis.com aiplatform.googleapis.com"
fi

# 2. Descobrir Service Account do Cloud Run
passo "2. Identificação da Service Account do Cloud Run"
SA_RUN=""
if SA_RUN=$(gcloud run services describe "$SERVICO" --region="$REGIAO" --project="$PROJETO" --format='value(spec.template.spec.serviceAccountName)' 2>/dev/null) && [ -n "$SA_RUN" ]; then
  info "Service Account identificada: ${SA_RUN}"
else
  # Fallback para Compute Engine default Service Account
  NUM_PROJETO=$(gcloud projects describe "$PROJETO" --format='value(projectNumber)' 2>/dev/null || echo "")
  if [ -n "$NUM_PROJETO" ]; then
    SA_RUN="${NUM_PROJETO}-compute@developer.gserviceaccount.com"
    info "Service Account inferida (padrão Compute): ${SA_RUN}"
  else
    SA_RUN="serviceAccount:padrao"
    info "Não foi possível obter a Service Account do serviço ${SERVICO}."
  fi
fi

# 3. Permissões Vertex AI para a Service Account
passo "3. Permissão Vertex AI (roles/aiplatform.user)"
if [ "$APLICAR" = "1" ] && [ -n "$SA_RUN" ] && [ "$SA_RUN" != "serviceAccount:padrao" ]; then
  gcloud projects add-iam-policy-binding "$PROJETO" \
    --member="serviceAccount:${SA_RUN}" \
    --role="roles/aiplatform.user" \
    --condition=None --quiet >/dev/null
  info "Permissão roles/aiplatform.user concedida para ${SA_RUN}."
else
  info "[DRY-RUN] Seria concedido: roles/aiplatform.user para serviceAccount:${SA_RUN}"
fi

# 4. Cofre de Chaves Secret Manager (casanova-ia-segredo-chaves)
passo "4. Cofre de Chaves no Secret Manager (${SEGREDO_CHAVES})"
JA_EXISTE="0"
if gcloud secrets describe "$SEGREDO_CHAVES" --project="$PROJETO" >/dev/null 2>&1; then
  JA_EXISTE="1"
  info "Segredo '${SEGREDO_CHAVES}' já existe. Preservando conteúdo existente sem recriar."
else
  info "Segredo '${SEGREDO_CHAVES}' ainda não existe."
fi

if [ "$APLICAR" = "1" ]; then
  if [ "$JA_EXISTE" = "0" ]; then
    # Cria segredo vazio com chave JSON inicial cifrada
    printf '{}' | gcloud secrets create "$SEGREDO_CHAVES" \
      --project="$PROJETO" \
      --replication-policy="automatic" \
      --data-file=- --quiet
    info "Segredo '${SEGREDO_CHAVES}' criado com sucesso."
  fi

  # Garante permissão de leitura para a Service Account
  if [ -n "$SA_RUN" ] && [ "$SA_RUN" != "serviceAccount:padrao" ]; then
    gcloud secrets add-iam-policy-binding "$SEGREDO_CHAVES" \
      --project="$PROJETO" \
      --member="serviceAccount:${SA_RUN}" \
      --role="roles/secretmanager.secretAccessor" \
      --quiet >/dev/null
    info "Permissão roles/secretmanager.secretAccessor concedida para ${SA_RUN}."
  fi
else
  if [ "$JA_EXISTE" = "0" ]; then
    info "[DRY-RUN] Seria criado: gcloud secrets create ${SEGREDO_CHAVES}"
  fi
  info "[DRY-RUN] Seria concedido: roles/secretmanager.secretAccessor para ${SA_RUN} no segredo ${SEGREDO_CHAVES}"
fi

passo "Concluído!"
if [ "$APLICAR" = "0" ]; then
  printf '\n\033[1;33mPara aplicar estas configurações de fato no GCP, execute:\033[0m\n'
  printf '  bash infra/gcp/ia-provedores.sh %s %s %s --aplicar\n\n' "$PROJETO" "$REGIAO" "$SERVICO"
fi

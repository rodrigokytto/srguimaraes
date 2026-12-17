#!/usr/bin/env bash
# Liga a IA no serviço do Cloud Run que já está no ar, sem gerar imagem nova:
#   1. habilita a Vertex AI e o Secret Manager no projeto;
#   2. dá à conta de serviço do Cloud Run o papel roles/aiplatform.user (Gemini pela Vertex, sem chave);
#   3. cria o segredo que cifra as chaves de API cadastradas na tela (Claude, ChatGPT, Gemini API, Groq...);
#   4. acrescenta as URLs exportadas de embeddings, reranker e moderação (infra/gcp/ia-servicos.sh) que faltarem;
#   5. com --vertex-servidor, acrescenta IA_VERTEX_* (muda a fila de modelos de todas as tarefas: use com cuidado);
#   6. com --leitores-vertex, passa a leitura de fotos, documentos e receita para a Vertex.
# Nunca troca variável que já está no serviço: o que funciona hoje continua igual.
#
# Uso:  bash infra/gcp/ia-provedores.sh PROJETO [REGIAO_DO_SERVICO] [SERVICO] [--aplicar] [--vertex-servidor] [--leitores-vertex]
#   ex.: bash infra/gcp/ia-provedores.sh avd-uisa-sistema-vision us-central1 guimaraes-teste --aplicar
# Sem --aplicar, só mostra os comandos. Variáveis opcionais: IA_VERTEX_REGIAO (global), IA_MODELO_VERTEX
# (gemini-3.5-flash), IA_EMBEDDINGS_URL, IA_RERANK_URL, IA_GUARDA_URL.
# Pode rodar de novo: cada passo confere o que já existe.
set -euo pipefail

PROJETO="${1:?Informe o ID do projeto do Google Cloud}"
REGIAO="${2:-us-central1}"
SERVICO="${3:-guimaraes-teste}"
APLICAR=0
LEITORES=0
VERTEX_SERVIDOR=0
for a in "$@"; do
  [[ "$a" == "--vertex-servidor" ]] && VERTEX_SERVIDOR=1
  [[ "$a" == "--aplicar" ]] && APLICAR=1
  [[ "$a" == "--leitores-vertex" ]] && LEITORES=1
done
VREGIAO="${IA_VERTEX_REGIAO:-global}"
MODELO="${IA_MODELO_VERTEX:-gemini-3.5-flash}"
SEGREDO="guimaraes-ia-segredo-chaves"

passo() { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }
rodar() {
  printf '  $ %s\n' "$*"
  if [[ $APLICAR -eq 1 ]]; then "$@"; fi
}

passo "Projeto ${PROJETO}, serviço ${SERVICO} (${REGIAO}); Vertex em ${VREGIAO} com ${MODELO}"
[[ $APLICAR -eq 1 ]] || echo "  (simulação: nada é alterado sem --aplicar)"
gcloud config set project "$PROJETO" >/dev/null

passo "APIs"
rodar gcloud services enable aiplatform.googleapis.com secretmanager.googleapis.com --quiet

passo "Conta de serviço do Cloud Run com acesso à Vertex AI"
CONTA="$(gcloud run services describe "$SERVICO" --region="$REGIAO" --format='value(spec.template.spec.serviceAccountName)' 2>/dev/null || true)"
if [[ -z "$CONTA" ]]; then
  NUMERO="$(gcloud projects describe "$PROJETO" --format='value(projectNumber)')"
  CONTA="${NUMERO}-compute@developer.gserviceaccount.com"
fi
echo "  conta: ${CONTA}"
rodar gcloud projects add-iam-policy-binding "$PROJETO" --member="serviceAccount:${CONTA}" \
  --role=roles/aiplatform.user --condition=None --quiet

passo "Segredo que cifra as chaves de API da tela (${SEGREDO})"
if gcloud secrets describe "$SEGREDO" >/dev/null 2>&1; then
  # Uma versão antiga deste script criava o segredo com "{}". Valor com menos de 16 caracteres
  # deixa o cofre desligado (nenhuma chave pode ter sido gravada com ele), então é seguro
  # acrescentar uma versão nova. Com 16 ou mais, não mexe: as chaves gravadas deixariam de abrir.
  TAMANHO="$(gcloud secrets versions access latest --secret="$SEGREDO" 2>/dev/null | tr -d '\n' | wc -c | tr -d ' ')"
  if [[ "${TAMANHO:-0}" -lt 16 ]]; then
    echo "  já existe, mas o valor atual é curto demais para cifrar (${TAMANHO} caracteres): acrescenta versão nova."
    printf '  $ openssl rand -hex 32 | gcloud secrets versions add %s --data-file=-\n' "$SEGREDO"
    if [[ $APLICAR -eq 1 ]]; then
      openssl rand -hex 32 | tr -d '\n' | gcloud secrets versions add "$SEGREDO" --data-file=-
    fi
  else
    echo "  já existe; não troque, senão as chaves gravadas deixam de abrir."
  fi
else
  printf '  $ openssl rand -hex 32 | gcloud secrets create %s --data-file=- --replication-policy=automatic\n' "$SEGREDO"
  if [[ $APLICAR -eq 1 ]]; then
    openssl rand -hex 32 | tr -d '\n' | gcloud secrets create "$SEGREDO" --data-file=- --replication-policy=automatic
  fi
fi
rodar gcloud secrets add-iam-policy-binding "$SEGREDO" --member="serviceAccount:${CONTA}" \
  --role=roles/secretmanager.secretAccessor --quiet

passo "Variáveis do serviço (só acrescenta o que falta; nada que já está configurado é trocado)"
ATUAIS="$(gcloud run services describe "$SERVICO" --region="$REGIAO" \
  --format='value(spec.template.spec.containers[0].env[].name)' 2>/dev/null | tr ';,' '\n\n' || true)"
SEGREDO_LIGADO="$(gcloud run services describe "$SERVICO" --region="$REGIAO" --format=json 2>/dev/null \
  | grep -c '"name": "IA_SEGREDO_CHAVES"' || true)"
tem() { printf '%s\n' "$ATUAIS" | grep -qx "$1"; }
VARS=""
add() { if tem "$1"; then echo "  mantém $1 (já configurada)"; else VARS="${VARS:+${VARS},}$1=$2"; echo "  acrescenta $1"; fi; }
# A Vertex no servidor entra na fila de provedores de TODAS as tarefas e pode virar a principal. Por isso só com
# --vertex-servidor; sem ele, ligue a Vertex pela tela (Cérebro e IA › Provedores), que não muda rota nenhuma.
if [[ $VERTEX_SERVIDOR -eq 1 ]]; then
  add IA_VERTEX_PROJETO "$PROJETO"
  add IA_VERTEX_REGIAO "$VREGIAO"
  add IA_MODELO_VERTEX "$MODELO"
fi
# Serviços auto-hospedados de apoio (não mudam o modelo das rotas): embeddings, reranker e moderação.
for v in IA_EMBEDDINGS_URL IA_RERANK_URL IA_GUARDA_URL; do
  [[ -n "${!v:-}" ]] && add "$v" "${!v}"
done
# Leitura de fotos, documentos e receita pela Vertex: só com --leitores-vertex, porque muda o modelo que hoje lê
# esses arquivos em produção. Teste antes em /plataforma/cerebro?aba=provedores.
if [[ $LEITORES -eq 1 ]]; then
  LEITOR="vertex:${PROJETO}/${VREGIAO}:${MODELO}"
  for v in IMOB_LEITOR_FOTOS DOCUMENTOS_LEITOR OTICA_LEITOR_RECEITA; do add "$v" "$LEITOR"; done
fi
ARGS=()
[[ -n "$VARS" ]] && ARGS+=(--update-env-vars="$VARS")
if [[ "$SEGREDO_LIGADO" == "0" ]]; then ARGS+=(--update-secrets="IA_SEGREDO_CHAVES=${SEGREDO}:latest"); else echo "  mantém IA_SEGREDO_CHAVES (já ligado)"; fi
if [[ ${#ARGS[@]} -gt 0 ]]; then
  rodar gcloud run services update "$SERVICO" --region="$REGIAO" "${ARGS[@]}"
else
  echo "  nada a mudar no serviço."
fi

passo "Pronto"
cat <<FIM
  Confira em /plataforma/cerebro?aba=provedores: o aviso de IA_SEGREDO_CHAVES some. Ligue a Vertex (projeto
  ${PROJETO}) e, se quiser, Claude, ChatGPT, Gemini API ou gratuitos na mesma aba; teste e só então escolha em
  Rotas e modelos. Nenhuma rota muda sozinha.
  Modelos abertos gratuitos no GCP: bash infra/gcp/ia-servicos.sh ${PROJETO} (e rode este script de novo
  com as URLs exportadas).
FIM

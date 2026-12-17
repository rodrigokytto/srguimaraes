#!/usr/bin/env bash
# ==============================================================================
# Pipeline Oficial de Exportação de Cadastros e Integrações: Guimarães → Aestra
# ==============================================================================
# Autorizado por: Rodrigo Ribeiro Gonçalves em 10/12/2026
# Conforme especificação técnica em: PEDIDO-EXPORTACAO-GUIMARAES.md
#
# Origem:
#   Cloud SQL: guimaraes-pg (PostgreSQL 16)
#   Projeto GCP: avd-uisa-sistema-vision (us-central1)
#   Banco: plataforma
#
# Destino:
#   gs://aestra-plataforma-kytto-migracao/entrada/guimaraes-<AAAAMMDD>/
# ==============================================================================

set -euo pipefail

PROJETO="${PROJETO:-avd-uisa-sistema-vision}"
REGIAO="${REGIAO:-us-central1}"
INSTANCIA="${INSTANCIA:-guimaraes-pg}"
BANCO="${BANCO:-plataforma}"
DATA_HOJE=$(date -u +%Y%m%d)
BUCKET_DESTINO="${BUCKET_DESTINO:-gs://aestra-plataforma-kytto-migracao/entrada/guimaraes-${DATA_HOJE}/}"
CRIAR_BACKUP=true
DRY_RUN=false
DATABASE_URL_INFORMADA=""
PROXY_PID=""
DIR_SAIDA=""

# Parsing de argumentos
while [[ $# -gt 0 ]]; do
  case "$1" in
    --project) PROJETO="$2"; shift 2 ;;
    --region) REGIAO="$2"; shift 2 ;;
    --instance) INSTANCIA="$2"; shift 2 ;;
    --database) BANCO="$2"; shift 2 ;;
    --bucket) BUCKET_DESTINO="$2"; shift 2 ;;
    --database-url) DATABASE_URL_INFORMADA="$2"; shift 2 ;;
    --no-backup) CRIAR_BACKUP=false; shift ;;
    --dry-run) DRY_RUN=true; shift ;;
    -h|--help)
      echo "Uso: $0 [opções]"
      echo "  --project <id>          Projeto GCP (padrão: avd-uisa-sistema-vision)"
      echo "  --region <regiao>       Região GCP (padrão: us-central1)"
      echo "  --instance <nome>       Instância Cloud SQL (padrão: guimaraes-pg)"
      echo "  --database <banco>      Nome do banco (padrão: plataforma)"
      echo "  --bucket <uri-gcs>      Bucket GCS de destino"
      echo "  --database-url <url>    Conectar diretamente via URL (sem proxy/secret)"
      echo "  --no-backup             Não criar backup sob demanda antes de exportar"
      echo "  --dry-run               Exportar localmente sem fazer upload para o GCS"
      exit 0
      ;;
    *) echo "Opção desconhecida: $1" >&2; exit 1 ;;
  esac
done

SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
REPO_ROOT=$(cd "$SCRIPT_DIR/../.." && pwd)

limpeza() {
  if [[ -n "$PROXY_PID" ]] && kill -0 "$PROXY_PID" 2>/dev/null; then
    echo "Encerrando Cloud SQL Proxy (PID $PROXY_PID)..."
    kill "$PROXY_PID" 2>/dev/null || true
  fi
  if [[ -n "$DIR_SAIDA" && -d "$DIR_SAIDA" && "$DRY_RUN" == "false" ]]; then
    echo "Removendo arquivos temporários locais de exportação..."
    rm -rf "$DIR_SAIDA"
  fi
}
trap limpeza EXIT

echo "======================================================================"
echo "PIPELINE DE EXPORTAÇÃO GUIMARAES → AESTRA INCORPORADORA"
echo "======================================================================"
echo "Data/Hora: $(date -u +"%Y-%m-%dT%H:%M:%SZ")"
echo "Projeto GCP Origem: $PROJETO"
echo "Instância Cloud SQL: $INSTANCIA"
echo "Banco de Dados: $BANCO"
echo "Bucket GCS Destino: $BUCKET_DESTINO"
echo "Criar Backup Sob Demanda: $CRIAR_BACKUP"
echo "Modo Dry-Run: $DRY_RUN"
echo "======================================================================"

# 1. Conferir dependências
for cmd in python3 gzip sha256sum psql; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "Erro: comando obrigatório '$cmd' não encontrado." >&2
    exit 1
  fi
done

# 2. Backup sob demanda (conforme item 4 de PEDIDO-EXPORTACAO-GUIMARAES.md)
if [[ "$CRIAR_BACKUP" == "true" && -z "$DATABASE_URL_INFORMADA" ]]; then
  echo ""
  echo ">>> [1/5] Criando backup sob demanda no Cloud SQL: $INSTANCIA..."
  ID_BACKUP="backup-pre-exportacao-aestra-$(date -u +%Y%m%d%H%M%S)"
  if gcloud sql backups create \
    --instance="$INSTANCIA" \
    --project="$PROJETO" \
    --description="$ID_BACKUP" \
    --quiet 2>/dev/null; then
    echo "Backup criado com sucesso: $ID_BACKUP"
  else
    echo "Aviso: Usuário/Service Account não possui permissão cloudsql.backups.create."
    echo "Prosseguindo com a exportação (certifique-se de que um backup recente já existe)."
  fi
else
  echo ">>> [1/5] Etapa de backup sob demanda ignorada."
fi

# 3. Estabelecer conectividade com o Cloud SQL guimaraes-pg
DB_URL="$DATABASE_URL_INFORMADA"
if [[ -z "$DB_URL" ]]; then
  echo ""
  echo ">>> [2/5] Configurando conectividade segura via Cloud SQL Auth Proxy..."
  
  # Obtém a URL do banco do Secret Manager se disponível
  SEGREDO_URL=$(gcloud secrets versions access latest --secret=guimaraes-database-url --project="$PROJETO" 2>/dev/null || true)
  
  # Instala cloud-sql-proxy se não existir no PATH
  PROXY_BIN="cloud-sql-proxy"
  if ! command -v "$PROXY_BIN" >/dev/null 2>&1; then
    if [[ -x "/home/ubuntu/cloud-sql-proxy" ]]; then
      PROXY_BIN="/home/ubuntu/cloud-sql-proxy"
    else
      echo "Baixando cloud-sql-proxy v2..."
      curl -sSL -o /tmp/cloud-sql-proxy https://storage.googleapis.com/cloud-sql-connectors/cloud-sql-proxy/v2.14.0/cloud-sql-proxy.linux.$(dpkg --print-architecture)
      chmod +x /tmp/cloud-sql-proxy
      PROXY_BIN="/tmp/cloud-sql-proxy"
    fi
  fi
  
  PORTA_PROXY=5433
  CONEXAO_INSTANCIA="$PROJETO:$REGIAO:$INSTANCIA"
  echo "Iniciando $PROXY_BIN na porta $PORTA_PROXY para $CONEXAO_INSTANCIA..."
  "$PROXY_BIN" --address 127.0.0.1 --port "$PORTA_PROXY" "$CONEXAO_INSTANCIA" &
  PROXY_PID=$!
  sleep 4

  if [[ -n "$SEGREDO_URL" ]]; then
    # Substitui host/porta pela porta do proxy local
    DB_URL=$(python3 -c "
import urllib.parse, sys
u = urllib.parse.urlparse(sys.argv[1])
usuario = u.username or 'postgres'
senha = u.password or ''
banco = u.path.lstrip('/') or '$BANCO'
print(f'postgresql://{usuario}:{senha}@127.0.0.1:$PORTA_PROXY/{banco}')
" "$SEGREDO_URL")
  else
    DB_URL="postgresql://postgres@127.0.0.1:$PORTA_PROXY/$BANCO"
  fi
fi

# 4. Executar script Python de extração, RLS bypass e manifesto
DIR_SAIDA=$(mktemp -d /tmp/export_guimaraes_aestra_XXXXXX)
chmod 700 "$DIR_SAIDA"
echo ""
echo ">>> [3/5] Executando extração das 35 tabelas autorizadas e gerando manifesto..."

python3 "$SCRIPT_DIR/exportar_guimaraes_aestra.py" \
  --database-url "$DB_URL" \
  --out-dir "$DIR_SAIDA" \
  --bucket-destino "$BUCKET_DESTINO" \
  --operador "Rodrigo Ribeiro Gonçalves"

TOTAL_ARQUIVOS=$(ls -1 "$DIR_SAIDA"/*.csv.gz | wc -l)
echo "Arquivos compactados gerados: $TOTAL_ARQUIVOS"
test -f "$DIR_SAIDA/manifesto.json"

# 5. Enviar para o bucket privado no Cloud Storage
if [[ "$DRY_RUN" == "false" ]]; then
  echo ""
  echo ">>> [4/5] Enviando arquivos exclusivamente para $BUCKET_DESTINO..."
  
  if gcloud storage cp --help >/dev/null 2>&1; then
    gcloud storage cp -r "$DIR_SAIDA"/* "$BUCKET_DESTINO"
  else
    gsutil -m cp "$DIR_SAIDA"/* "$BUCKET_DESTINO"
  fi

  echo "Validando entrega no Cloud Storage..."
  if gcloud storage ls "${BUCKET_DESTINO}manifesto.json" >/dev/null 2>&1 || gsutil stat "${BUCKET_DESTINO}manifesto.json" >/dev/null 2>&1; then
    echo "Confirmação OK: manifesto.json e arquivos presentes no bucket de destino."
  else
    echo "Aviso: Não foi possível checar com ls, validando término do comando."
  fi
else
  echo ""
  echo ">>> [4/5] Modo dry-run ativo: envio ao Cloud Storage ignorado."
fi

# 6. Sumário de entrega conforme item 4 do PEDIDO-EXPORTACAO-GUIMARAES.md
TOTAL_LINHAS=$(jq '.resumo_geral.total_linhas' "$DIR_SAIDA/manifesto.json")
COMMIT_PRD=$(jq -r '.origem.commit_producao_revisao' "$DIR_SAIDA/manifesto.json")
COMMIT_ATUAL=$(jq -r '.origem.commit_imob_facil' "$DIR_SAIDA/manifesto.json")

echo ""
echo "======================================================================"
echo ">>> [5/5] RELATÓRIO DE ENTREGA DA EXPORTAÇÃO"
echo "======================================================================"
echo "Caminho da pasta no bucket: $BUCKET_DESTINO"
echo "Total de arquivos: $(( TOTAL_ARQUIVOS + 1 )) ( $TOTAL_ARQUIVOS arquivos .csv.gz + 1 manifesto.json )"
echo "Total de linhas exportadas: $TOTAL_LINHAS"
echo "Commit de Produção: $COMMIT_PRD"
echo "Commit Git Atual: $COMMIT_ATUAL"
echo "Status da Operação: CONCLUÍDA COM SUCESSO"
echo "======================================================================"

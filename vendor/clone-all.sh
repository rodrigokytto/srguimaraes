#!/usr/bin/env bash
# Clona todos os repositórios aprovados no commit fixado em repos.tsv,
# remove os trechos com licença comercial (Enterprise) e gera um relatório de licenças.
#
# Uso:  ./clone-all.sh [pasta-destino]      (padrão: ./src)
#       CAMADA=fiscal ./clone-all.sh         (só uma camada)
set -euo pipefail

AQUI="$(cd "$(dirname "$0")" && pwd)"
DESTINO="${1:-$AQUI/src}"
MANIFESTO="$AQUI/repos.tsv"
RELATORIO="$AQUI/LICENCAS.md"
mkdir -p "$DESTINO"

remover_ee_medusa() {
  # Remove os caminhos listados como "Enterprise Materials" no próprio repositório.
  local dir="$1"
  [ -f "$dir/ENTERPRISE-LICENSE.md" ] || return 0
  grep -oE '^- `[^`]+`' "$dir/ENTERPRISE-LICENSE.md" | sed -E 's/^- `(.*)`$/\1/' | while read -r p; do
    rm -rf "${dir:?}/$p"
  done
}

remover_ee_chatwoot() {
  local dir="$1"
  find "$dir" -type d -name enterprise -prune -exec rm -rf {} +
}

echo "# Relatório de licenças — $(date +%F)" > "$RELATORIO"
echo "" >> "$RELATORIO"
echo "| Camada | Repositório | Commit | Licença declarada | Arquivo de licença | Tratamento |" >> "$RELATORIO"
echo "|---|---|---|---|---|---|" >> "$RELATORIO"

grep -v '^#' "$MANIFESTO" | while IFS=$'\t' read -r camada repo commit licenca papel tratamento; do
  [ -z "${repo:-}" ] && continue
  if [ -n "${CAMADA:-}" ] && [ "$CAMADA" != "$camada" ]; then continue; fi
  alvo="$DESTINO/$camada/$(basename "$repo")"
  echo ">> $repo ($camada)"
  if [ ! -d "$alvo/.git" ]; then
    mkdir -p "$alvo"
    git -C "$alvo" init -q
    git -C "$alvo" remote add origin "https://github.com/$repo"
  fi
  git -C "$alvo" fetch -q --depth 1 origin "$commit"
  git -C "$alvo" checkout -q --force FETCH_HEAD
  case "$tratamento" in
    remover-ee-medusa)   remover_ee_medusa "$alvo" ;;
    remover-ee-chatwoot) remover_ee_chatwoot "$alvo" ;;
  esac
  arq=$(ls "$alvo" | grep -iE '^(licen[cs]e|copying|mit-licen)' | head -1 || true)
  echo "| $camada | $repo | \`${commit:0:10}\` | $licenca | ${arq:-—} | $tratamento |" >> "$RELATORIO"
done

echo ""
echo "Concluído. Repositórios em: $DESTINO"
echo "Relatório: $RELATORIO"

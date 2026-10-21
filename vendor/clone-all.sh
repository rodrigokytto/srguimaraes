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

# Genérico: remove toda pasta "ee" ou "enterprise" (partes com licença comercial).
remover_ee() {
  local dir="$1"
  find "$dir" -type d \( -name ee -o -name enterprise \) -not -path "*/node_modules/*" -prune -exec rm -rf {} +
}

# Alguns repositórios permissivos trazem subpacotes com licença diferente (ex.: integrações GPL dentro
# de um monorepo MIT, ou um pacote ELv2). Toda subpasta cujo arquivo de licença seja copyleft ou
# source-available é removida, e a remoção fica registrada no relatório.
PADRAO_RESTRITO='GNU (AFFERO|GENERAL|LESSER) (PUBLIC|GENERAL)|Business Source License|Elastic License|Server Side Public License'
remover_subpastas_restritas() {
  local dir="$1" removidas=""
  while IFS= read -r arq; do
    local sub; sub="$(dirname "$arq")"
    [ "$sub" = "$dir" ] && continue
    case "$sub" in */fonts|*/standard_fonts|*/fonts/*) continue ;; esac
    rm -rf "$sub"
    removidas="$removidas ${sub#"$dir"/}"
  done < <(grep -rlE --include='LICEN[CS]E*' --include='COPYING*' "$PADRAO_RESTRITO" "$dir" 2>/dev/null | grep -v node_modules || true)
  echo "$removidas"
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
  # Alguns servidores não aceitam buscar por SHA: nesse caso busca o HEAD e confere se é o commit fixado.
  if ! git -C "$alvo" fetch -q --depth 1 origin "$commit" 2>/dev/null; then
    if ! git -C "$alvo" fetch -q --depth 1 origin HEAD; then
      echo "   !! falha ao baixar $repo — pulando"
      echo "| $camada | $repo | \`${commit:0:10}\` | $licenca | — | FALHA NO DOWNLOAD |" >> "$RELATORIO"
      continue
    fi
    atual=$(git -C "$alvo" rev-parse FETCH_HEAD)
    if [ "$atual" != "$commit" ]; then
      echo "   !! $repo mudou ($atual) — reveja a licença antes de atualizar o manifesto; pulando"
      echo "| $camada | $repo | \`${commit:0:10}\` | $licenca | — | MUDOU, REVISAR |" >> "$RELATORIO"
      continue
    fi
  fi
  git -C "$alvo" checkout -q --force FETCH_HEAD
  case "$tratamento" in
    remover-ee-medusa)   remover_ee_medusa "$alvo" ;;
    remover-ee-chatwoot) remover_ee_chatwoot "$alvo" ;;
    remover-ee)          remover_ee "$alvo" ;;
  esac
  removidas="$(remover_subpastas_restritas "$alvo")"
  [ -n "$removidas" ] && tratamento="$tratamento; subpastas removidas:$removidas"
  arq=$(ls "$alvo" | grep -iE '^(licen[cs]e|copying|mit-licen)' | head -1 || true)
  echo "| $camada | $repo | \`${commit:0:10}\` | $licenca | ${arq:-—} | $tratamento |" >> "$RELATORIO"
done

echo ""
echo "Concluído. Repositórios em: $DESTINO"
echo "Relatório: $RELATORIO"

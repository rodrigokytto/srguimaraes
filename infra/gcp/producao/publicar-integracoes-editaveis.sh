#!/usr/bin/env bash
# Publica a branch integracoes-editaveis-v2 (box editáveis, configuração por empresa e catálogo público de
# integrações, spec 026) no casanova-teste. Pedido do responsável em 28/10/2026 ("entregar em prd").
# Roda no Mac, com git, gh, pnpm e gcloud já autenticados, numa pasta própria da branch do GitHub:
#
#   cd ~/dev/Imob_facil && git fetch origin && git worktree add ~/dev/Imob_facil-integ-prd -B integracoes-editaveis-prd origin/integracoes-editaveis-v2
#   cd ~/dev/Imob_facil-integ-prd && bash infra/gcp/producao/publicar-integracoes-editaveis.sh
#
# Etapas: junta o que está no ar (origin/mercado-autonomo e origin/main) sem perder nada do Codex nem o WAHA,
# roda pnpm verificar, envia a branch e abre o PR, constrói a imagem, sobe a candidata sem tráfego, testa e
# só promove depois de você digitar PROMOVER (com backup do banco antes). Sem migration nova.
set -euo pipefail
cd "$(dirname "$0")/../../.."
BRANCH=integracoes-editaveis-v2
LOCAL="$(git branch --show-current)"
PUBLICAR=infra/gcp/producao/publicar-mercado-autonomo.sh
LOG="${TMPDIR:-/tmp}/publicar-integracoes-$(date +%Y%m%d%H%M%S)"
passo() { printf '\n== %s ==\n' "$1"; }

git worktree repair >/dev/null 2>&1 || true
[[ -n "$LOCAL" ]] || { echo "Rode numa branch local criada a partir de origin/$BRANCH (veja o cabeçalho)." >&2; exit 2; }
[[ -z "$(git status --porcelain)" ]] || { echo "Há alterações locais nesta pasta; nada foi feito." >&2; git status --short; exit 2; }

passo "Juntar o que está no ar (mercado-autonomo com WAHA e Codex) e a main"
git fetch origin
git merge --ff-only "origin/$BRANCH" || { echo "A branch local divergiu de origin/$BRANCH. Crie a pasta de novo (veja o cabeçalho)." >&2; exit 2; }
for base in origin/mercado-autonomo origin/main; do
  if ! git merge --no-edit "$base"; then
    git merge --abort
    echo "Conflito ao juntar $base. Nada foi enviado nem publicado. Mande esta saída para o Claude resolver." >&2
    exit 3
  fi
done

passo "Verificar (tipos, testes, arquitetura, licenças e lint dos arquivos da entrega)"
pnpm install --frozen-lockfile
pnpm verificar
pnpm exec biome ci packages/mod-integracoes/src/configuracoes.ts packages/mod-integracoes/src/catalogo-sugerido.ts \
  packages/mod-integracoes/src/configuracoes.test.ts apps/site-imobiliaria/src/plataforma/IntegracaoConfiguracao.tsx \
  apps/site-imobiliaria/src/plataforma/IntegracoesGrupo.tsx apps/site-imobiliaria/src/plataforma/grupo.css

passo "Enviar a branch e abrir o PR"
git push origin "HEAD:$BRANCH"
if command -v gh >/dev/null 2>&1; then
  gh pr view "$BRANCH" --json url -q .url 2>/dev/null ||
    gh pr create --base main --head "$BRANCH" \
      --title "feat(integracoes): box editáveis, configuração por empresa e catálogo público" \
      --body-file specs/026-integracoes-editaveis/spec.md
fi

passo "Imagem, candidata e testes"
BRANCH=$BRANCH bash "$PUBLICAR" imagem | tee "$LOG-imagem.log"
IMAGEM=$(sed -n 's/^Imagem: //p' "$LOG-imagem.log" | tail -1)
[[ "$IMAGEM" == *@sha256:* ]] || { echo "Imagem não identificada; nada publicado." >&2; exit 4; }
BRANCH=$BRANCH bash "$PUBLICAR" candidata "$IMAGEM" | tee "$LOG-candidata.log"
CANDIDATA=$(sed -n 's/^== Testes na candidata (\(.*\)) ==$/\1/p' "$LOG-candidata.log" | tail -1)
URL=$(sed -n 's#^Candidata aprovada. Para conferir à mão: \(.*\)/plataforma/mercado.*#\1#p' "$LOG-candidata.log" | tail -1)
[[ -n "$CANDIDATA" && -n "$URL" ]] || { echo "Candidata não identificada; nada promovido." >&2; exit 5; }
curl -fsS "$URL/plataforma/integracoes" >/dev/null && echo "  ok    tela /plataforma/integracoes"
codigo=$(curl -s -o /dev/null -w '%{http_code}' "$URL/trpc/integracoes.modelos?input=%7B%22site%22%3A%22casanova%22%7D")
[[ "$codigo" == 401 ]] || { echo "  FALHA catálogo de integrações deveria pedir login (veio $codigo); nada promovido." >&2; exit 5; }
echo "  ok    catálogo de integrações protegido (401 sem login)"
echo "Confira à mão antes de promover: $URL/plataforma/integracoes (login normal da equipe)."

read -r -p "Promover $CANDIDATA para 100% do tráfego? Digite PROMOVER: " r
[[ "$r" == PROMOVER ]] || { echo "Parado: a candidata fica sem tráfego."; exit 1; }
BRANCH=$BRANCH bash "$PUBLICAR" promover "$CANDIDATA"
passo "Publicado"
echo "No ar: https://nossacasa.kytto.com.br/plataforma/integracoes"
echo "Para voltar, use a revisão anterior mostrada acima: bash $PUBLICAR voltar <revisão anterior>"

#!/usr/bin/env bash
# Publica a branch mercado-autonomo (comparativo, rotina diária, concorrentes, captura e construtoras) e liga o
# mercado autônomo. Roda no Mac do responsável, com git e gcloud já autenticados. Autorização do responsável em
# 23/10/2026 ("autorizado, faça tudo completo").
#
#   git -C ~/dev/Imob_facil worktree add ~/dev/Imob_facil-mercado mercado-autonomo && cd ~/dev/Imob_facil-mercado
#   bash infra/gcp/producao/publicar-mercado-autonomo.sh tudo        # enviar, imagem, candidata e promoção (pede PROMOVER)
#
# Ou etapa por etapa:
#   enviar                 push de grafo-mercado e mercado-autonomo + PR para o main (merge é da equipe)
#   imagem                 confere a produção, constrói a imagem do commit numa cópia limpa e mostra o digest
#   candidata <DIGEST>     sobe a revisão sem tráfego (só muda a imagem) e testa saúde, rotas do mercado e a tela
#   promover <REVISAO>     troca 100% do tráfego para a candidata (com etag; detecta publicação paralela)
#   ligar                  à parte, depois: configura WAHA, equipe e Workflows sem enviar nada (avisos ficam desligados)
#   voltar <REVISAO>       devolve o tráfego para a revisão anterior
#
# Travas: só segue se o commit em produção estiver contido na branch (nada do Codex se perde) e se a branch não
# trouxer migration nova. Nenhuma senha passa por aqui: as do WAHA e do SMTP são digitadas na etapa "ligar".
set -euo pipefail
PROJETO=avd-uisa-sistema-vision
REGIAO=us-central1
SERVICO=casanova-teste
BRANCH=${BRANCH:-mercado-autonomo}
REPO=imob-facil
IMAGEM_BASE=us-central1-docker.pkg.dev/${PROJETO}/${REPO}/casanova-producao
G=(--project="$PROJETO" --region="$REGIAO")
RAIZ="$(cd "$(dirname "$0")/../../.." && pwd)"
cd "$RAIZ"
# Roda de uma cópia da própria branch (a pasta principal tem trabalho do Codex em andamento no main):
#   git -C ~/dev/Imob_facil worktree add ~/dev/Imob_facil-mercado mercado-autonomo
if [[ "$(git rev-parse HEAD)" != "$(git rev-parse "$BRANCH" 2>/dev/null)" ]]; then
  echo "Rode a partir de uma cópia da branch ${BRANCH}:" >&2
  echo "  git -C ~/dev/Imob_facil worktree add ~/dev/Imob_facil-mercado ${BRANCH} && cd ~/dev/Imob_facil-mercado" >&2
  exit 2
fi
[[ -z "$(git status --porcelain)" ]] || { echo "A cópia tem alterações locais; use uma cópia limpa." >&2; exit 2; }

passo() { printf '\n== %s ==\n' "$1"; }
confirmar() { # texto palavra
  local r
  read -r -p "$1 Digite $2 para seguir: " r
  [[ "$r" == "$2" ]] || { echo "Parado sem alterar nada."; exit 1; }
}
revisao_atual() {
  gcloud run services describe "$SERVICO" "${G[@]}" --format=json |
    jq -r '[.status.traffic[] | select(.percent == 100)][0].revisionName // empty'
}
# Commit da imagem em produção: tag "portal-<12 hex>" do mesmo digest no Artifact Registry.
commit_producao() {
  local rev img digest
  rev=$(revisao_atual)
  [[ -n "$rev" ]] || { echo "Não há revisão com 100% do tráfego." >&2; return 1; }
  img=$(gcloud run revisions describe "$rev" "${G[@]}" --format='value(spec.containers[0].image)')
  digest=${img##*@}
  [[ "$digest" == sha256:* ]] || { echo "Imagem em produção sem digest: $img" >&2; return 1; }
  gcloud artifacts docker tags list "$IMAGEM_BASE" --project="$PROJETO" --format='value(tag)' \
    --filter="version~${digest#sha256:}" 2>/dev/null |
    sed -n 's#.*portal-\([0-9a-f]\{12\}\).*#\1#p' | head -1
}

enviar() {
  passo "Enviar as branches para o GitHub"
  git fetch origin
  git push origin "grafo-mercado:refs/heads/grafo-mercado" "${BRANCH}:refs/heads/${BRANCH}"
  if command -v gh >/dev/null 2>&1; then
    if gh pr view "$BRANCH" --json url -q .url >/dev/null 2>&1; then
      echo "PR já existe: $(gh pr view "$BRANCH" --json url -q .url)"
    else
      gh pr create --base main --head "$BRANCH" \
        --title "feat(leiloes): mercado regional autônomo, concorrentes, captura e construtoras" \
        --body-file "$RAIZ/infra/gcp/producao/pr-mercado-autonomo.md"
    fi
  else
    echo "Abra o PR: https://github.com/rrodrigogon-byte/Imob_facil/compare/main...${BRANCH}?expand=1"
  fi
  echo "O merge no main fica com a equipe, depois da revisão (o agente não aprova o próprio PR)."
}

imagem() {
  passo "Conferir a produção antes de construir"
  git fetch origin
  local prod alvo
  alvo=$(git rev-parse "$BRANCH")
  # O commit da imagem não inclui necessariamente a documentação do merge já aprovado.
  # Preservar a main inteira, inclusive NOTICE, SBOM, homologação e manifesto.
  if ! git merge-base --is-ancestor origin/main "$alvo"; then
    echo "A branch não contém a main completa. Integre origin/main antes de construir." >&2
    exit 3
  fi
  prod=$(commit_producao || true)
  if [[ -z "$prod" ]]; then
    echo "Não consegui descobrir o commit em produção pela tag da imagem."
    echo "Confira com o Codex/COORDENACAO qual commit está no ar antes de seguir."
    confirmar "Seguir mesmo assim?" SEGUIR
  else
    echo "Produção: $prod · branch: ${alvo:0:12}"
    git cat-file -e "${prod}^{commit}" 2>/dev/null || git fetch origin "+refs/heads/*:refs/remotes/origin/*"
    if ! git merge-base --is-ancestor "$prod" "$alvo"; then
      echo "A produção tem commits que a ${BRANCH} não tem (provável publicação do Codex)."
      echo "Atualize a branch com o main antes: git checkout ${BRANCH} && git merge origin/main"
      exit 3
    fi
    if git diff --name-only "$prod" "$alvo" | grep -E '(^|/)migrations?/' >/dev/null; then
      echo "A branch traz migration que a produção não tem: rode a etapa migrar do trocar-para-unificada.sh antes."
      git diff --name-only "$prod" "$alvo" | grep -E '(^|/)migrations?/'
      exit 3
    fi
    echo "Produção contida na branch e sem migration nova."
  fi
  passo "Construir a imagem do commit ${alvo:0:12} numa cópia limpa"
  local copia="${TMPDIR:-/tmp}/imob-publicar-${alvo:0:12}"
  [[ -d "$copia" ]] || git worktree add --detach "$copia" "$alvo"
  (cd "$copia" && node scripts/construir-imagem-producao.mjs --executar) | tee "${TMPDIR:-/tmp}/build-${alvo:0:12}.json"
  local id
  id=$(jq -r .id "${TMPDIR:-/tmp}/build-${alvo:0:12}.json")
  echo "Acompanhando o Cloud Build $id (alguns minutos)…"
  gcloud builds log --stream "$id" --project="$PROJETO" >/dev/null 2>&1 || true
  local estado
  estado=$(gcloud builds describe "$id" --project="$PROJETO" --format='value(status)')
  [[ "$estado" == SUCCESS ]] || { echo "Build terminou em $estado: gcloud builds log $id --project=$PROJETO"; exit 4; }
  DIGEST=$(gcloud artifacts docker images describe "${IMAGEM_BASE}:portal-${alvo:0:12}" \
    --project="$PROJETO" --format='value(image_summary.digest)')
  IMAGEM="${IMAGEM_BASE}@${DIGEST}"
  echo "Imagem: $IMAGEM"
}

candidata() {
  local img=$1
  passo "Subir a candidata sem tráfego"
  ANTERIOR=$(revisao_atual)
  echo "Revisão em produção agora (para voltar): $ANTERIOR"
  # Só troca a imagem: módulos, variáveis, segredos, conta e Cloud SQL ficam como os da produção. Para isso o
  # modelo do serviço precisa ser o da revisão no ar (sem candidata pendente de outra publicação).
  local ultima
  ultima=$(gcloud run services describe "$SERVICO" "${G[@]}" --format='value(status.latestCreatedRevisionName)')
  if [[ "$ultima" != "$ANTERIOR" && "${ACEITAR_MODELO:-}" != "$ultima" ]]; then
    echo "A revisão mais recente do serviço ($ultima) não é a do ar ($ANTERIOR): há candidata pendente de outra publicação."
    echo "Confira com o Codex. Se o modelo dela estiver certo, rode de novo com ACEITAR_MODELO=$ultima."
    exit 3
  fi
  gcloud run deploy "$SERVICO" "${G[@]}" --image="$img" --no-traffic --tag=mercado --quiet
  local url token
  url=$(gcloud run services describe "$SERVICO" "${G[@]}" --format=json |
    jq -r '.status.traffic[] | select(.tag == "mercado") | .url')
  CANDIDATA=$(gcloud run services describe "$SERVICO" "${G[@]}" --format=json |
    jq -r '.status.traffic[] | select(.tag == "mercado") | .revisionName')
  token=$(gcloud secrets versions access latest --secret=casanova-agendador-token --project="$PROJETO")
  passo "Testes na candidata ($CANDIDATA)"
  local falhas=0
  teste() { # nome comando...
    if "${@:2}" >/dev/null 2>&1; then echo "  ok    $1"; else echo "  FALHA $1"; falhas=$((falhas + 1)); fi
  }
  teste "saúde" curl -fsS "$url/saude/pronto"
  teste "tela /plataforma/mercado" curl -fsS "$url/plataforma/mercado"
  teste "agendador protegido (401 sem token)" bash -c "[ \"\$(curl -s -o /dev/null -w '%{http_code}' $url/mercado/fontes)\" = 401 ]"
  teste "lista de fontes do mercado" bash -c "curl -fsS -H 'x-agendador-token: $token' $url/mercado/fontes | jq -e '.fontes | index(\"golin\")'"
  teste "coleta de uma fonte (acervo)" bash -c "curl -fsS -X POST -H 'x-agendador-token: $token' $url/mercado/coletar/acervo | jq -e '.estado == \"concluida\"'"
  unset token
  [[ $falhas -eq 0 ]] || { echo "$falhas teste(s) falharam: a candidata fica sem tráfego. Nada foi promovido."; exit 5; }
  echo "Candidata aprovada. Para conferir à mão: $url/plataforma/mercado (login normal da equipe)."
}

promover() {
  local rev=$1
  ANTERIOR=${ANTERIOR:-$(revisao_atual)}
  # Conferir o commit da própria imagem candidata, não só o HEAD da pasta local.
  local digest alvo referencia descricao backup
  git fetch origin main
  digest=$(gcloud run revisions describe "$rev" "${G[@]}" --format='value(status.imageDigest)')
  [[ "$digest" == "${IMAGEM_BASE}@sha256:"* ]] || { echo "Imagem candidata inesperada." >&2; exit 3; }
  referencia=$(gcloud artifacts docker tags list "$IMAGEM_BASE" --project="$PROJETO" \
    --format='value(tag)' --filter="version~${digest##*@sha256:}" | sed -n 's#.*portal-\([0-9a-f]\{12\}\).*#\1#p' | head -1)
  [[ -n "$referencia" ]] || { echo "Commit da candidata não identificável; nada promovido." >&2; exit 3; }
  alvo=$(git rev-parse "${referencia}^{commit}")
  git merge-base --is-ancestor origin/main "$alvo" || { echo "A imagem candidata não contém a main completa. Reconstrua após a integração." >&2; exit 3; }
  descricao="pre-mercado-${rev}-$(date -u +%Y%m%dT%H%M%SZ)"
  passo "Backup novo de casanova-pg antes da promoção"
  gcloud sql backups create --instance=casanova-pg --project="$PROJETO" --description="$descricao" --quiet
  backup=$(gcloud sql backups list --instance=casanova-pg --project="$PROJETO" --filter="description=$descricao" --format=json)
  echo "$backup" | jq -e 'length == 1 and .[0].status == "SUCCESSFUL"' >/dev/null || { echo "Backup não confirmado; nada promovido." >&2; exit 3; }
  echo "$backup" | jq '[.[] | {id, status, startTime, endTime, description}]'
  passo "Promover $rev (anterior: $ANTERIOR)"
  REVISAO_ANTERIOR="$ANTERIOR" bash "$RAIZ/infra/gcp/producao/trocar-para-unificada.sh" promover "$rev"
  curl -fsS https://nossacasa.kytto.com.br/saude/pronto && echo
  echo "Para voltar: bash $0 voltar $ANTERIOR"
}

ligar() {
  passo "Ligar o mercado autônomo (WAHA, equipe, Workflows, Scheduler, Monitoring)"
  local s="$RAIZ/infra/gcp/producao/mercado-autonomo.sh"
  bash "$s" conferir
  local waha sessao chave
  read -r -p "URL HTTPS do WAHA encontrado acima (Enter para pular o WhatsApp): " waha
  if [[ -n "$waha" ]]; then
    read -r -p "Sessão do WAHA [default]: " sessao
    read -r -p "Segredo existente com a chave do WAHA (projects/<n>/secrets/<nome>; Enter para digitar a chave): " chave
    bash "$s" waha "$waha" "${sessao:-default}" ${chave:+"$chave"}
  fi
  bash "$s" equipe
  bash "$s" ligar
  bash "$s" testar
}

case "${1:-}" in
  enviar) enviar ;;
  imagem) imagem ;;
  candidata) [[ "${2:-}" == *@sha256:* ]] || { echo "Informe a imagem pelo digest."; exit 2; }; candidata "$2" ;;
  promover) [[ -n "${2:-}" ]] || { echo "Informe a revisão candidata."; exit 2; }; promover "$2" ;;
  ligar) ligar ;;
  voltar)
    [[ -n "${2:-}" ]] || { echo "Informe a revisão anterior."; exit 2; }
    bash "$RAIZ/infra/gcp/producao/trocar-para-unificada.sh" voltar "$2"
    ;;
  tudo)
    enviar
    imagem
    candidata "$IMAGEM"
    confirmar "Candidata $CANDIDATA testada. Promover para 100% do tráfego (anterior $ANTERIOR)?" PROMOVER
    promover "$CANDIDATA"
    passo "Publicação concluída; canais não ativados por esta etapa"
    echo "A configuração de avisos internos é separada: bash $0 ligar"
    echo "No ar: https://nossacasa.kytto.com.br/plataforma/mercado · voltar: bash $0 voltar $ANTERIOR"
    echo "Nada foi enviado e nenhum canal foi ligado. Quando a equipe decidir, rode a etapa: bash $0 ligar"
    ;;
  *) sed -n '2,18p' "$0"; exit 2 ;;
esac

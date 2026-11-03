#!/usr/bin/env bash
# Publica o Estúdio de vídeos fiel ao projeto (branch feat/estudio-cinema-fiel) e o render "estudio-cinema".
# Roda no Mac do responsável, com git, gh e gcloud já autenticados. Pedido do responsável em 02/11/2026
# ("ok, vamos colocar em prd").
#
#   git -C ~/dev/Imob_facil worktree add ~/dev/Imob_facil-estudio feat/estudio-cinema-fiel   # (já existe em .wt-estudio)
#   cd ~/dev/Imob_facil/.wt-estudio
#   bash infra/gcp/producao/publicar-estudio-cinema.sh tudo        # integrar, enviar, imagem, candidata, promover, cinema
#
# Etapa por etapa:
#   integrar               traz origin/main para a branch (para em conflito) e roda typecheck + testes do estúdio
#   enviar                 push da branch + PR para o main (o merge fica com a equipe)
#   imagem                 confere a produção, constrói a imagem do commit numa cópia limpa e mostra o digest
#   candidata <DIGEST>     sobe a revisão sem tráfego (só muda a imagem) e testa saúde, tela e API do estúdio
#   promover <REVISAO>     backup do casanova-pg e troca 100% do tráfego para a candidata
#   cinema                 imagem do render (Blender/Cycles) + bucket privado + Cloud Run Job "estudio-cinema"
#   renderizar <PASTA> <ID>  envia a pasta do projeto (SKP, planos, marca, fontes, trilha), roda o job e baixa os vídeos
#   voltar <REVISAO>       devolve o tráfego para a revisão anterior
#
# Travas: a produção tem de estar contida na branch (nada publicado por outra pessoa se perde) e a branch não pode
# trazer migration nova (esta não traz: o projeto do estúdio é JSON em registros). Nenhuma senha passa por aqui.
set -euo pipefail
PROJETO=${PROJETO:-avd-uisa-sistema-vision}
REGIAO=${REGIAO:-us-central1}
SERVICO=${SERVICO:-casanova-teste}
BRANCH=feat/estudio-cinema-fiel
REPO=imob-facil
IMAGEM_BASE=${REGIAO}-docker.pkg.dev/${PROJETO}/${REPO}/casanova-producao
CINEMA_IMG_BASE=${REGIAO}-docker.pkg.dev/${PROJETO}/${REPO}/estudio-cinema
BUCKET=${BUCKET:-${PROJETO}-estudio-cinema}
JOB=estudio-cinema
CONTA_JOB=estudio-cinema@${PROJETO}.iam.gserviceaccount.com
G=(--project="$PROJETO" --region="$REGIAO")
RAIZ="$(cd "$(dirname "$0")/../../.." && pwd)"
cd "$RAIZ"

passo() { printf '\n== %s ==\n' "$1"; }
confirmar() { # texto palavra
  local r
  read -r -p "$1 Digite $2 para seguir: " r
  [[ "$r" == "$2" ]] || { echo "Parado sem alterar nada."; exit 1; }
}
na_branch() {
  [[ "$(git rev-parse --abbrev-ref HEAD)" == "$BRANCH" ]] || { echo "Rode a partir da cópia da branch ${BRANCH}." >&2; exit 2; }
  [[ -z "$(git status --porcelain)" ]] || { echo "A cópia tem alterações locais; use uma cópia limpa." >&2; exit 2; }
}
revisao_atual() {
  gcloud run services describe "$SERVICO" "${G[@]}" --format=json |
    jq -r '[.status.traffic[] | select(.percent == 100)][0].revisionName // empty'
}
commit_producao() { # commit da imagem no ar: tag "portal-<12 hex>" do mesmo digest
  local rev img digest
  rev=$(revisao_atual)
  [[ -n "$rev" ]] || return 1
  img=$(gcloud run revisions describe "$rev" "${G[@]}" --format='value(spec.containers[0].image)')
  digest=${img##*@}
  [[ "$digest" == sha256:* ]] || return 1
  gcloud artifacts docker tags list "$IMAGEM_BASE" --project="$PROJETO" --format='value(tag)' \
    --filter="version~${digest#sha256:}" 2>/dev/null | sed -n 's#.*portal-\([0-9a-f]\{12\}\).*#\1#p' | head -1
}

integrar() {
  na_branch
  passo "Trazer origin/main e o que está em produção para a branch"
  git fetch origin
  git merge --no-edit origin/main || { echo "Conflito ao integrar origin/main: resolva, faça o commit e rode de novo." >&2; exit 3; }
  local prod
  prod=$(commit_producao || true)
  if [[ -n "$prod" ]] && ! git merge-base --is-ancestor "$prod" HEAD; then
    git fetch origin "+refs/heads/*:refs/remotes/origin/*"
    git merge --no-edit "$prod" || { echo "Conflito ao integrar o commit em produção ($prod)." >&2; exit 3; }
  fi
  passo "Conferências (typecheck, testes do estúdio, arquitetura, licenças)"
  pnpm install --frozen-lockfile
  pnpm --filter @plataforma/api exec vitest run src/estudio.test.ts src/estudio-veo.test.ts
  pnpm typecheck
  pnpm arquitetura
  pnpm licencas
}

enviar() {
  na_branch
  passo "Enviar a branch e abrir o PR"
  git push origin "${BRANCH}:refs/heads/${BRANCH}"
  if command -v gh >/dev/null 2>&1; then
    if gh pr view "$BRANCH" --json url -q .url >/dev/null 2>&1; then
      echo "PR já existe: $(gh pr view "$BRANCH" --json url -q .url)"
    else
      gh pr create --base main --head "$BRANCH" \
        --title "feat(estudio): vídeo fiel ao projeto, trava de fidelidade e render estudio-cinema" \
        --body-file "$RAIZ/infra/gcp/producao/pr-estudio-cinema.md"
    fi
  else
    echo "Abra o PR: https://github.com/rrodrigogon-byte/Imob_facil/compare/main...${BRANCH}?expand=1"
  fi
}

imagem() {
  na_branch
  passo "Conferir a produção antes de construir"
  git fetch origin
  local prod alvo
  alvo=$(git rev-parse HEAD)
  git merge-base --is-ancestor origin/main "$alvo" || { echo "A branch não contém a main. Rode a etapa integrar." >&2; exit 3; }
  prod=$(commit_producao || true)
  if [[ -z "$prod" ]]; then
    echo "Não consegui descobrir o commit em produção pela tag da imagem."
    confirmar "Seguir mesmo assim?" SEGUIR
  else
    echo "Produção: $prod · branch: ${alvo:0:12}"
    git merge-base --is-ancestor "$prod" "$alvo" || { echo "A produção tem commits que a branch não tem. Rode a etapa integrar." >&2; exit 3; }
    if git diff --name-only "$prod" "$alvo" | grep -E '(^|/)migrations?/' >/dev/null; then
      echo "A branch traz migration que a produção não tem:" >&2
      git diff --name-only "$prod" "$alvo" | grep -E '(^|/)migrations?/' >&2
      exit 3
    fi
    echo "Produção contida na branch e sem migration nova."
  fi
  passo "Construir a imagem do commit ${alvo:0:12} numa cópia limpa"
  local copia="${TMPDIR:-/tmp}/imob-estudio-${alvo:0:12}"
  [[ -d "$copia" ]] || git worktree add --detach "$copia" "$alvo"
  (cd "$copia" && node scripts/construir-imagem-producao.mjs --executar) | tee "${TMPDIR:-/tmp}/build-${alvo:0:12}.json"
  local id estado
  id=$(jq -r .id "${TMPDIR:-/tmp}/build-${alvo:0:12}.json")
  gcloud builds log --stream "$id" --project="$PROJETO" >/dev/null 2>&1 || true
  estado=$(gcloud builds describe "$id" --project="$PROJETO" --format='value(status)')
  [[ "$estado" == SUCCESS ]] || { echo "Build terminou em $estado: gcloud builds log $id --project=$PROJETO"; exit 4; }
  DIGEST=$(gcloud artifacts docker images describe "${IMAGEM_BASE}:portal-${alvo:0:12}" --project="$PROJETO" \
    --format='value(image_summary.digest)')
  IMAGEM="${IMAGEM_BASE}@${DIGEST}"
  echo "Imagem: $IMAGEM"
}

candidata() {
  local img=$1 ultima url
  passo "Subir a candidata sem tráfego"
  ANTERIOR=$(revisao_atual)
  echo "Revisão em produção agora (para voltar): $ANTERIOR"
  ultima=$(gcloud run services describe "$SERVICO" "${G[@]}" --format='value(status.latestCreatedRevisionName)')
  if [[ "$ultima" != "$ANTERIOR" && "${ACEITAR_MODELO:-}" != "$ultima" ]]; then
    echo "A revisão mais recente ($ultima) não é a do ar ($ANTERIOR): há candidata pendente de outra publicação."
    echo "Se o modelo dela estiver certo, rode de novo com ACEITAR_MODELO=$ultima."
    exit 3
  fi
  gcloud run deploy "$SERVICO" "${G[@]}" --image="$img" --no-traffic --tag=estudio --quiet
  url=$(gcloud run services describe "$SERVICO" "${G[@]}" --format=json | jq -r '.status.traffic[] | select(.tag == "estudio") | .url')
  CANDIDATA=$(gcloud run services describe "$SERVICO" "${G[@]}" --format=json |
    jq -r '.status.traffic[] | select(.tag == "estudio") | .revisionName')
  passo "Testes na candidata ($CANDIDATA)"
  local falhas=0
  teste() { if "${@:2}" >/dev/null 2>&1; then echo "  ok    $1"; else echo "  FALHA $1"; falhas=$((falhas + 1)); fi; }
  teste "saúde" curl -fsS "$url/saude/pronto"
  teste "tela /plataforma/estudio-videos" curl -fsS "$url/plataforma/estudio-videos"
  teste "API do estúdio exige login (401)" bash -c "[ \"\$(curl -s -o /dev/null -w '%{http_code}' $url/api/estudio/projetos?site=casanova)\" = 401 ]"
  teste "tela /plataforma/mercado (não regrediu)" curl -fsS "$url/plataforma/mercado"
  [[ $falhas -eq 0 ]] || { echo "$falhas teste(s) falharam: a candidata fica sem tráfego. Nada foi promovido."; exit 5; }
  echo "Candidata aprovada. Conferir à mão: $url/plataforma/estudio-videos (login normal da equipe)."
}

promover() {
  local rev=$1 descricao backup
  ANTERIOR=${ANTERIOR:-$(revisao_atual)}
  descricao="pre-estudio-${rev}-$(date -u +%Y%m%dT%H%M%SZ)"
  passo "Backup novo de casanova-pg antes da promoção"
  gcloud sql backups create --instance=casanova-pg --project="$PROJETO" --description="$descricao" --quiet
  backup=$(gcloud sql backups list --instance=casanova-pg --project="$PROJETO" --filter="description=$descricao" --format=json)
  echo "$backup" | jq -e 'length == 1 and .[0].status == "SUCCESSFUL"' >/dev/null || { echo "Backup não confirmado; nada promovido." >&2; exit 3; }
  passo "Promover $rev (anterior: $ANTERIOR)"
  REVISAO_ANTERIOR="$ANTERIOR" bash "$RAIZ/infra/gcp/producao/trocar-para-unificada.sh" promover "$rev"
  curl -fsS https://casanova.kytto.com.br/saude/pronto && echo
  echo "Para voltar: bash $0 voltar $ANTERIOR"
}

cinema() {
  local alvo tag
  alvo=$(git rev-parse HEAD)
  tag="${CINEMA_IMG_BASE}:cinema-${alvo:0:12}"
  passo "Imagem do render estudio-cinema ($tag)"
  gcloud builds submit "$RAIZ/servicos/estudio-cinema" --project="$PROJETO" --region="$REGIAO" --tag="$tag" --timeout=3600s
  passo "Bucket privado do trabalho (gs://${BUCKET})"
  if ! gcloud storage buckets describe "gs://${BUCKET}" --project="$PROJETO" >/dev/null 2>&1; then
    gcloud storage buckets create "gs://${BUCKET}" --project="$PROJETO" --location="$REGIAO" \
      --uniform-bucket-level-access --public-access-prevention
    # arquivos de trabalho somem sozinhos em 30 dias (modelo, quadros, vídeos ficam no Estúdio)
    printf '{"rule":[{"action":{"type":"Delete"},"condition":{"age":30}}]}' >"${TMPDIR:-/tmp}/ciclo.json"
    gcloud storage buckets update "gs://${BUCKET}" --lifecycle-file="${TMPDIR:-/tmp}/ciclo.json"
  fi
  passo "Conta de serviço do job (só acesso ao bucket)"
  gcloud iam service-accounts describe "$CONTA_JOB" --project="$PROJETO" >/dev/null 2>&1 ||
    gcloud iam service-accounts create estudio-cinema --project="$PROJETO" --display-name="Estúdio cinema (render)"
  gcloud storage buckets add-iam-policy-binding "gs://${BUCKET}" --member="serviceAccount:${CONTA_JOB}" \
    --role=roles/storage.objectUser >/dev/null
  passo "Cloud Run Job ${JOB} (8 vCPU, 16 GiB, até 3 h, sem novas tentativas)"
  gcloud run jobs deploy "$JOB" "${G[@]}" --image="$tag" --cpu=8 --memory=16Gi --task-timeout=3h --max-retries=0 \
    --service-account="$CONTA_JOB" --add-volume=name=trabalho,type=cloud-storage,bucket="$BUCKET" \
    --add-volume-mount=volume=trabalho,mount-path=/trabalho --quiet
  echo "Pronto. Para gerar os vídeos de um projeto: bash $0 renderizar <pasta> <id>"
}

renderizar() { # pasta id
  local pasta=$1 id=$2 skp
  [[ "$id" =~ ^[a-z0-9-]{3,60}$ ]] || { echo "Id do trabalho: letras minúsculas, números e hífen." >&2; exit 2; }
  skp=$(cd "$pasta" && ls -1 *.skp | head -1)
  [[ -n "$skp" && -f "$pasta/planos.json" && -d "$pasta/marca" && -d "$pasta/fontes" && -f "$pasta/audio/trilha_referencia.wav" ]] || {
    echo "A pasta precisa de: <projeto>.skp, planos.json, marca/, fontes/ e audio/trilha_referencia.wav." >&2
    echo "Use servicos/estudio-cinema/exemplos/perspectiva/planos_padrao_marca.json como planos.json." >&2
    exit 2
  }
  passo "Roteiros no padrão da marca (caminhos de /trabalho/${id} dentro do job)"
  mkdir -p "$pasta/roteiros"
  ESTUDIO_DIR="/trabalho/${id}" ROTEIROS_SAIDA="$pasta/roteiros" \
    python3 "$RAIZ/servicos/estudio-cinema/exemplos/perspectiva/roteiros_padrao_marca.py"
  passo "Enviar a pasta para gs://${BUCKET}/${id}/"
  gcloud storage rsync -r "$pasta" "gs://${BUCKET}/${id}/"
  passo "Rodar o job (render + montagem + conferência)"
  gcloud run jobs execute "$JOB" "${G[@]}" --wait --update-env-vars="ESTUDIO_DIR=/trabalho/${id}" \
    --args="/trabalho/${id}/${skp},/trabalho/${id}/planos.json,/trabalho/${id}/roteiros,20"
  passo "Baixar vídeos e relatórios de qualidade"
  mkdir -p "$pasta/saida"
  gcloud storage cp "gs://${BUCKET}/${id}/saida/*" "$pasta/saida/"
  ls -la "$pasta/saida"
}

case "${1:-}" in
  integrar) integrar ;;
  enviar) enviar ;;
  imagem) imagem ;;
  candidata) [[ "${2:-}" == *@sha256:* ]] || { echo "Informe a imagem pelo digest."; exit 2; }; candidata "$2" ;;
  promover) [[ -n "${2:-}" ]] || { echo "Informe a revisão candidata."; exit 2; }; promover "$2" ;;
  cinema) cinema ;;
  renderizar) [[ -n "${3:-}" ]] || { echo "Uso: renderizar <pasta> <id>"; exit 2; }; renderizar "$2" "$3" ;;
  voltar) [[ -n "${2:-}" ]] || { echo "Informe a revisão anterior."; exit 2; }
    bash "$RAIZ/infra/gcp/producao/trocar-para-unificada.sh" voltar "$2" ;;
  tudo)
    integrar
    enviar
    imagem
    candidata "$IMAGEM"
    confirmar "Candidata $CANDIDATA testada. Promover para 100% do tráfego (anterior $ANTERIOR)?" PROMOVER
    promover "$CANDIDATA"
    cinema
    passo "Publicação concluída"
    echo "No ar: https://casanova.kytto.com.br/plataforma/estudio-videos · voltar: bash $0 voltar $ANTERIOR"
    ;;
  *) sed -n '2,22p' "$0"; exit 2 ;;
esac

#!/usr/bin/env bash
set -euo pipefail

imagem=${1:?Informe a imagem para homologação}
saida=${2:?Informe a pasta de evidências}
pasta=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
mkdir -p "$saida"

docker run --rm --network none --entrypoint python3 -i "$imagem" -S - < "$pasta/test_servidor.py"
id=$(docker run --detach --memory=4g --cpus=1 "$imagem")
limpar() {
  docker logs "$id" > "$saida/clamav-runtime.log" 2>&1 || true
  docker rm -f "$id" >/dev/null 2>&1 || true
}
trap limpar EXIT

# A base pré-carregada pode precisar de atualização e recarga antes da prontidão.
for tentativa in $(seq 1 90); do
  if docker exec "$id" python3 -S -c 'import urllib.request; urllib.request.urlopen("http://127.0.0.1:8080/saude", timeout=3).close()' >/dev/null 2>&1; then
    docker exec -i "$id" python3 -S - < "$pasta/smoke.py" | tee "$saida/smoke-antivirus.json"
    exit 0
  fi
  if [[ $(docker inspect --format '{{.State.Running}}' "$id") != true ]]; then
    break
  fi
  sleep 4
done
docker logs --tail 30 "$id" >&2 || true
echo "O scanner não confirmou base atualizada no prazo." >&2
exit 1

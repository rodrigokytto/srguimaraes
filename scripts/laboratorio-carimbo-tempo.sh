#!/usr/bin/env bash
# Exercita emissão RFC 3161 em laboratório. A chave fica em um diretório temporário.
set -euo pipefail
umask 077

if [[ $# -ne 1 ]]; then
  printf 'Uso: bash scripts/laboratorio-carimbo-tempo.sh <diretório novo de evidências>\n' >&2
  exit 2
fi

saida="$(cd "$(dirname -- "$1")" && pwd)/$(basename -- "$1")"
if [[ -e "$saida" || -L "$saida" ]]; then
  printf 'Escolha um diretório de saída novo.\n' >&2
  exit 2
fi

trabalho=$(mktemp -d)
trap 'rm -rf -- "$trabalho"' EXIT
cd "$trabalho"
politica=1.3.6.1.4.1.32473.1
exec 3>openssl.log
cli() {
  if ! openssl "$@" 2>&3; then
    tail -n 20 openssl.log >&2
    return 1
  fi
}

cli req -x509 -newkey rsa:2048 -nodes -days 2 -sha256 \
  -subj '/CN=Casa Nova - raiz efemera de laboratorio' \
  -addext 'basicConstraints=critical,CA:TRUE,pathlen:0' \
  -addext 'keyUsage=critical,keyCertSign,cRLSign' -keyout raiz.key -out raiz.pem

cli req -new -newkey rsa:2048 -nodes -sha256 \
  -subj '/CN=Casa Nova - carimbo de laboratorio' -keyout tsa.key -out tsa.csr

cat > tsa.ext <<'EXT'
basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature
extendedKeyUsage=critical,timeStamping
subjectKeyIdentifier=hash
authorityKeyIdentifier=keyid
EXT
cli x509 -req -in tsa.csr -CA raiz.pem -CAkey raiz.key -set_serial 2 -days 1 \
  -sha256 -extfile tsa.ext -out tsa.pem

printf '01\n' > serial
cat > tsa.cnf <<CONF
[tsa]
default_tsa = laboratorio
[laboratorio]
serial = serial
signer_cert = tsa.pem
signer_key = tsa.key
signer_digest = sha256
default_policy = $politica
digests = sha256
ess_cert_id_alg = sha256
ess_cert_id_chain = no
CONF

printf 'Documento fictício da Casa Nova para ensaio de carimbo do tempo.\n' > documento.txt
cli ts -query -data documento.txt -sha256 -tspolicy "$politica" -cert -out consulta.tsq
cli ts -reply -config tsa.cnf -queryfile consulta.tsq -out resposta.tsr
cli ts -verify -in resposta.tsr -queryfile consulta.tsq -CAfile raiz.pem > verificacao.txt
cli ts -verify -in resposta.tsr -data documento.txt -CAfile raiz.pem >> verificacao.txt
cli ts -reply -in resposta.tsr -token_out -out token.der
cli ts -reply -in resposta.tsr -text > detalhes.txt

recusar() {
  local descricao="$1"
  shift
  if openssl ts -verify "$@" >>openssl.log 2>&1; then
    printf 'Falha: aceitou %s.\n' "$descricao" >&2
    exit 1
  fi
  printf 'Rejeitado: %s\n' "$descricao" >> verificacao.txt
}

printf 'Alteração fictícia.\n' > adulterado.txt
recusar 'documento alterado' -in resposta.tsr -data adulterado.txt -CAfile raiz.pem
cli ts -query -data documento.txt -sha256 -tspolicy "$politica" -cert -out outra-consulta.tsq
recusar 'resposta de outra consulta (nonce)' -in resposta.tsr -queryfile outra-consulta.tsq -CAfile raiz.pem
cli ts -query -data documento.txt -sha256 -tspolicy "${politica}.2" -cert -out outra-politica.tsq
cli ts -reply -config tsa.cnf -queryfile outra-politica.tsq -out politica-recusada.tsr
recusar 'solicitação com política fora da configuração' -in politica-recusada.tsr -queryfile outra-politica.tsq -CAfile raiz.pem
cli req -x509 -newkey rsa:2048 -nodes -days 1 -sha256 -subj '/CN=Raiz alternativa de laboratorio' \
  -addext 'basicConstraints=critical,CA:TRUE' -keyout alternativa.key -out alternativa.pem
recusar 'cadeia de confiança diferente' -in resposta.tsr -queryfile consulta.tsq -CAfile alternativa.pem

mkdir -- "$saida"
cp documento.txt raiz.pem tsa.pem consulta.tsq resposta.tsr token.der detalhes.txt verificacao.txt "$saida"
cat verificacao.txt
printf 'Evidências de laboratório em %s\n' "$saida"

#!/usr/bin/env bash
# Cria, UMA VEZ, a chave de release dos apps Android da Casa Nova e cadastra os segredos no GitHub.
# Rode no seu computador (precisa de: keytool do Java, openssl e gh logado com acesso de admin ao repo):
#
#   bash apps/android/scripts/criar-chave-release.sh
#
# O que faz:
# 1. Gera casanova-release.p12 e senhas aleatórias em ~/CasaNova-chave-release (só você tem acesso).
# 2. Cadastra ANDROID_KEYSTORE_BASE64, ANDROID_KEYSTORE_SENHA, ANDROID_KEY_ALIAS e ANDROID_KEY_SENHA no repositório.
# 3. Dispara o workflow "APKs Android" com publicar=SIM, que assina os APKs e abre o PR de publicação.
#
# GUARDE a pasta ~/CasaNova-chave-release no cofre da empresa. Sem essa chave não é possível atualizar os
# apps já instalados nos tablets. Nunca coloque esses arquivos no repositório nem em mensagens.
set -euo pipefail

REPO="${REPO:-rrodrigogon-byte/Imob_facil}"
PASTA="${PASTA:-$HOME/CasaNova-chave-release}"
KS="$PASTA/casanova-release.p12"
ALIAS="casanova"

for cmd in keytool openssl gh base64; do
  command -v "$cmd" >/dev/null || { echo "Falta o comando: $cmd" >&2; exit 1; }
done
gh auth status >/dev/null 2>&1 || { echo "Entre no GitHub antes: gh auth login" >&2; exit 1; }
if [[ -e "$KS" ]]; then
  echo "Já existe $KS. Para não trocar a chave por engano, este script não sobrescreve." >&2
  echo "Se quiser só recadastrar os segredos, use as senhas de $PASTA/senhas.txt com 'gh secret set'." >&2
  exit 1
fi

umask 077
mkdir -p "$PASTA"
SENHA="$(openssl rand -base64 33 | tr -dc 'A-Za-z0-9' | head -c 32)"
keytool -genkeypair -keystore "$KS" -storetype PKCS12 -storepass "$SENHA" -keypass "$SENHA" -alias "$ALIAS" \
  -keyalg RSA -keysize 3072 -validity 10000 \
  -dname "CN=Casa Nova Imoveis, OU=Apps Android, O=Kytto Tecnologia, L=Tangara da Serra, ST=MT, C=BR" >/dev/null
printf 'Keystore: %s\nAlias: %s\nSenha do keystore e da chave: %s\nCriado em: %s\n' \
  "$KS" "$ALIAS" "$SENHA" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" > "$PASTA/senhas.txt"
keytool -list -v -keystore "$KS" -storepass "$SENHA" -alias "$ALIAS" | grep -E "SHA256:" > "$PASTA/certificado-sha256.txt" || true

base64 < "$KS" | tr -d '\n' | gh secret set ANDROID_KEYSTORE_BASE64 -R "$REPO"
printf '%s' "$SENHA" | gh secret set ANDROID_KEYSTORE_SENHA -R "$REPO"
printf '%s' "$SENHA" | gh secret set ANDROID_KEY_SENHA -R "$REPO"
printf '%s' "$ALIAS" | gh secret set ANDROID_KEY_ALIAS -R "$REPO"
echo "Segredos cadastrados em $REPO."

gh workflow run apks-android.yml -R "$REPO" --ref main -f publicar=SIM
echo "Workflow 'APKs Android' disparado. Acompanhe em https://github.com/$REPO/actions/workflows/apks-android.yml"
echo
echo "IMPORTANTE: guarde a pasta $PASTA no cofre da empresa (ela tem a chave e a senha)."

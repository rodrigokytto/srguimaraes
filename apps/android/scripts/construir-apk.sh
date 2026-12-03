#!/usr/bin/env bash
# Constrói e assina os APKs da Casa Nova a partir do código deste diretório.
#
#   bash scripts/construir-apk.sh campo-tablet resolve-tecnico cliente
#
# Requisitos: JDK 17+, Android SDK com build-tools 35.0.0 e platforms/android-34 em $ANDROID_HOME.
# Assinatura: TODOS os apps usam a MESMA chave de release, que nunca fica no repositório. Informe por ambiente:
#   ANDROID_KEYSTORE (caminho do .jks), ANDROID_KEYSTORE_SENHA, ANDROID_KEY_ALIAS, ANDROID_KEY_SENHA
# Sem essas variáveis, use ASSINATURA_TESTE=1: gera uma chave descartável e marca o APK como "teste"
# (não serve para distribuir: não atualiza um app instalado com a chave de release).
#
# Saída em dist/: o APK, o .sha256 e manifesto-apks.json (versão, pacote, SHA-256 e certificado de cada app).
set -euo pipefail

RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
DIST="$RAIZ/dist"
BT="${ANDROID_HOME:?Defina ANDROID_HOME}/build-tools/35.0.0"
JAR_ANDROID="$ANDROID_HOME/platforms/android-34/android.jar"
for f in "$BT/aapt2" "$BT/d8" "$BT/zipalign" "$BT/apksigner" "$JAR_ANDROID"; do
  [[ -e "$f" ]] || { echo "Ferramenta ausente: $f" >&2; exit 1; }
done
[[ $# -gt 0 ]] || { echo "Uso: $0 <app> [app...]  (apps: campo-tablet, resolve-tecnico, cliente)" >&2; exit 1; }

TRABALHO="$(mktemp -d)"
trap 'rm -rf "$TRABALHO"' EXIT
mkdir -p "$DIST"

if [[ -n "${ANDROID_KEYSTORE:-}" ]]; then
  : "${ANDROID_KEYSTORE_SENHA:?}" "${ANDROID_KEY_ALIAS:?}" "${ANDROID_KEY_SENHA:?}"
  KS="$ANDROID_KEYSTORE"; KS_SENHA="$ANDROID_KEYSTORE_SENHA"; ALIAS="$ANDROID_KEY_ALIAS"; KEY_SENHA="$ANDROID_KEY_SENHA"
  MODO="release"
elif [[ "${ASSINATURA_TESTE:-}" == "1" ]]; then
  KS="$TRABALHO/teste.jks"; KS_SENHA="$(head -c 24 /dev/urandom | base64 | tr -dc 'A-Za-z0-9')"; ALIAS="teste"; KEY_SENHA="$KS_SENHA"
  keytool -genkeypair -keystore "$KS" -storepass "$KS_SENHA" -keypass "$KEY_SENHA" -alias "$ALIAS" \
    -keyalg RSA -keysize 3072 -validity 30 -dname "CN=Casa Nova TESTE, O=Kytto, C=BR" >/dev/null 2>&1
  MODO="teste"
else
  echo "Sem chave de assinatura. Defina ANDROID_KEYSTORE e senhas, ou ASSINATURA_TESTE=1 para um APK de teste." >&2
  exit 1
fi

json_itens=()
for APP in "$@"; do
  CONF="$RAIZ/$APP/app.conf"
  [[ -f "$CONF" ]] || { echo "App desconhecido: $APP" >&2; exit 1; }
  # shellcheck disable=SC1090
  ( set -a; source "$CONF"; set +a
    T="$TRABALHO/$APP"
    mkdir -p "$T/res/values" "$T/res/xml" "$T/res/drawable" "$T/assets" "$T/classes" "$T/compilado"
    sed -e "s|@PACOTE@|$PACOTE|" -e "s|@VERSAO_CODIGO@|$VERSAO_CODIGO|" -e "s|@VERSAO_NOME@|$VERSAO_NOME|" \
        -e "s|@ORIGEM@|$ORIGEM|" -e "s|@INICIO@|$INICIO|" -e "s|@LOCAL@|$LOCAL|" \
        "$RAIZ/casca/AndroidManifest.modelo.xml" > "$T/AndroidManifest.xml"
    printf '<?xml version="1.0" encoding="utf-8"?>\n<resources><string name="app_name">%s</string></resources>\n' "$NOME" \
      > "$T/res/values/strings.xml"
    cp "$RAIZ/casca/res/xml/"*.xml "$T/res/xml/"
    cp "$RAIZ/$APP/ic_launcher.png" "$T/res/drawable/ic_launcher.png"
    if [[ -d "$RAIZ/$APP/www" ]]; then
      cp -r "$RAIZ/$APP/www" "$T/assets/www"
      # O número de versão mostrado no app é sempre o do pacote.
      sed -i "s|export const VERSAO = \"[^\"]*\";|export const VERSAO = \"$VERSAO_NOME\";|" "$T/assets/www/app.js"
    fi

    "$BT/aapt2" compile --dir "$T/res" -o "$T/compilado/res.zip"
    "$BT/aapt2" link -o "$T/base.apk" -I "$JAR_ANDROID" --manifest "$T/AndroidManifest.xml" \
      -A "$T/assets" "$T/compilado/res.zip"
    javac --release 8 -Xlint:-options -nowarn -classpath "$JAR_ANDROID" -d "$T/classes" \
      $(find "$RAIZ/casca/java" -name '*.java') 2>&1 | grep -v "^Note:" || true
    [[ -f "$T/classes/br/com/kytto/casca/MainActivity.class" ]] || { echo "Falha ao compilar a casca" >&2; exit 1; }
    "$BT/d8" --release --min-api 26 --lib "$JAR_ANDROID" --output "$T" $(find "$T/classes" -name '*.class')
    (cd "$T" && cp base.apk semdex.apk && zip -q -X semdex.apk classes.dex)
    "$BT/zipalign" -f -p 4 "$T/semdex.apk" "$T/alinhado.apk"
    SAIDA="$DIST/$ARQUIVO"
    [[ "$MODO" == "teste" ]] && SAIDA="$DIST/${ARQUIVO%.apk}_TESTE.apk"
    "$BT/apksigner" sign --ks "$KS" --ks-pass "pass:$KS_SENHA" --ks-key-alias "$ALIAS" --key-pass "pass:$KEY_SENHA" \
      --v1-signing-enabled false --v2-signing-enabled true --v3-signing-enabled true --out "$SAIDA" "$T/alinhado.apk"
    "$BT/apksigner" verify "$SAIDA"
    SHA="$(sha256sum "$SAIDA" | cut -d' ' -f1)"
    echo "$SHA  $(basename "$SAIDA")" > "$SAIDA.sha256"
    CERT="$("$BT/apksigner" verify --print-certs "$SAIDA" | sed -n 's/^Signer #1 certificate SHA-256 digest: //p')"
    # Conteúdo sem a assinatura: o APK de teste e o de release do mesmo código têm o mesmo valor.
    CONTEUDO="$(python3 -I "$RAIZ/scripts/conteudo-apk.py" "$SAIDA")"
    printf '{"app":"%s","arquivo":"%s","pacote":"%s","versao":"%s","versaoCodigo":%s,"sha256":"%s","conteudoSha256":"%s","certificadoSha256":"%s","assinatura":"%s"}\n' \
      "$APP" "$(basename "$SAIDA")" "$PACOTE" "$VERSAO_NOME" "$VERSAO_CODIGO" "$SHA" "$CONTEUDO" "$CERT" "$MODO" > "$T/item.json"
    # Nomes fixos (links antigos do site): cópia idêntica do APK versionado, só na assinatura de release.
    if [[ "$MODO" == "release" ]]; then
      for ALIAS in ${ALIASES:-}; do cp "$SAIDA" "$DIST/$ALIAS"; done
    fi
    echo "OK $APP -> $(basename "$SAIDA") sha256=$SHA"
  )
  json_itens+=("$(cat "$TRABALHO/$APP/item.json")")
done

{
  echo "{\"geradoEm\":\"$(date -u +%Y-%m-%dT%H:%M:%SZ)\",\"apps\":["
  sep=""
  for item in "${json_itens[@]}"; do printf '%s%s' "$sep" "$item"; sep=$',\n'; done
  echo "]}"
} > "$DIST/manifesto-apks.json"

# Todos os APKs desta execução precisam ter o mesmo certificado.
certs="$(grep -o '"certificadoSha256":"[0-9a-f]*"' "$DIST/manifesto-apks.json" | sort -u | wc -l)"
[[ "$certs" == "1" ]] || { echo "APKs com certificados diferentes" >&2; exit 1; }
echo "Manifesto: $DIST/manifesto-apks.json"

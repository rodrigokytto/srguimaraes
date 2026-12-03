/**
 * A casca Android oficial (apps/android/casca) acrescenta "CasaNovaApp/<pacote>" ao user agent. Dentro do app
 * instalado não faz sentido oferecer "baixar o APK" ou "instalar o PWA".
 */
export function emAppNativo(ua: string = typeof navigator === "undefined" ? "" : navigator.userAgent): boolean {
  return /\bCasaNovaApp\//.test(ua);
}

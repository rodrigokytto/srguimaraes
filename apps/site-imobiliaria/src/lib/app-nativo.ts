type JanelaComPonte = { webkit?: { messageHandlers?: Record<string, unknown> } };

/**
 * Diz se a página está dentro de um app instalado da Casa Nova, onde não faz sentido oferecer "baixar o APK",
 * "instalar o PWA" ou levar o usuário para o site.
 * - A casca Android oficial (apps/android/casca) acrescenta "CasaNovaApp/<pacote>" ao user agent.
 * - O app iOS (WKWebView) registra a ponte nativa `casaNovaNative`, que o Safari não tem.
 */
export function emAppNativo(
  ua: string = typeof navigator === "undefined" ? "" : navigator.userAgent,
  janela: JanelaComPonte | undefined = typeof window === "undefined" ? undefined : (window as JanelaComPonte),
): boolean {
  if (/\bCasaNovaApp\//.test(ua)) return true;
  return Boolean(janela?.webkit?.messageHandlers?.casaNovaNative);
}

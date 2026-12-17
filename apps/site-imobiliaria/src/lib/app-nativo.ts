type JanelaComPonte = { webkit?: { messageHandlers?: Record<string, unknown> } };

/**
 * Diz se a página está dentro de um app instalado da Guimarães Construtora, onde não faz sentido oferecer "baixar o APK",
 * "instalar o PWA" ou levar o usuário para o site.
 * - A casca Android oficial (apps/android/casca) acrescenta "GuimaraesApp/<pacote>" ao user agent.
 * - O app iOS (WKWebView) registra a ponte nativa `guimaraesNative`, que o Safari não tem.
 */
export function emAppNativo(
  ua: string = typeof navigator === "undefined" ? "" : navigator.userAgent,
  janela: JanelaComPonte | undefined = typeof window === "undefined" ? undefined : (window as JanelaComPonte),
): boolean {
  if (/\bGuimaraesApp\//.test(ua)) return true;
  return Boolean(janela?.webkit?.messageHandlers?.guimaraesNative);
}

import { useEffect } from "react";

/**
 * As rotas antigas do app de campo (/campo/tablet, /pwa/corretor, /plataforma/campo-tablet) levam ao app real,
 * publicado em /app-campo/ a partir do mesmo código do APK (apps/android/campo-tablet/www).
 */
export function AbrirAppCampo() {
  useEffect(() => {
    window.location.replace("/app-campo/index.html");
  }, []);
  return (
    <p style={{ padding: 24 }}>
      Abrindo o app de campo… Se não abrir, <a href="/app-campo/index.html">toque aqui</a>.
    </p>
  );
}

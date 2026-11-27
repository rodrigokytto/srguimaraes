import { useSite } from "../lib/marca";

/** Logo oficial da imobiliária (versão clara para fundos escuros). */
export function Logo({
  claro = false,
  subtitulo,
  className = "",
}: {
  claro?: boolean;
  subtitulo?: string;
  className?: string;
}) {
  const site = useSite();
  const ehGama = site.chave === "domus" || site.marca.nome.toLowerCase().includes("gama");

  if (ehGama) {
    return (
      <div
        className={`logo-gama-lockup ${claro ? "claro" : "escuro"} ${className}`}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "10px",
          textDecoration: "none",
        }}
      >
        <img
          src="/marcas/gama/simbolo.svg"
          alt={site.marca.nome}
          style={{
            width: "40px",
            height: "40px",
            objectFit: "contain",
            flexShrink: 0,
            display: "block",
          }}
        />
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            lineHeight: "1.15",
          }}
        >
          <span
            style={{
              fontFamily: "var(--fonte-titulo, system-ui, sans-serif)",
              fontSize: "16px",
              fontWeight: 800,
              color: claro ? "#F7F3EA" : "#121212",
              letterSpacing: "0.06em",
              whiteSpace: "nowrap",
            }}
          >
            GAMA PATRIMONIAL
          </span>
          <span
            style={{
              fontSize: "10px",
              fontWeight: 700,
              color: "#C6A15B",
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              marginTop: "2px",
              whiteSpace: "nowrap",
            }}
          >
            {subtitulo || "Gestão & Soluções"}
          </span>
        </div>
      </div>
    );
  }

  const url = claro ? (site.marca.logoClaroUrl ?? site.marca.logoUrl) : site.marca.logoUrl;
  if (url) return <img className={`logo-img ${className}`} src={url} alt={site.marca.nome} width={329} height={100} />;
  return <span className={`logo-texto-simples ${claro ? "claro" : ""} ${className}`}>{site.marca.nome}</span>;
}

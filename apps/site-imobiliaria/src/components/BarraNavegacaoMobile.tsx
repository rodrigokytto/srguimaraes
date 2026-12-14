import { ClipboardCheck, Map as MapIcon, MessageCircle, Search, Sparkles } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useSite } from "../lib/marca";

export function BarraNavegacaoMobile() {
  const site = useSite();
  const location = useLocation();

  // Não exibir no painel interno ou tour tela cheia
  if (
    location.pathname.startsWith("/painel") ||
    location.pathname.startsWith("/plataforma") ||
    location.pathname.startsWith("/tour")
  ) {
    return null;
  }

  const numWhats = site?.contatos?.whatsappPlantao?.replace(/\D/g, "") || "5565999025800";
  const linkWhats = `https://wa.me/${numWhats}?text=${encodeURIComponent(`Olá! Estou no site da ${site?.marca?.nome ?? "Guimarães Construtora"} e gostaria de atendimento.`)}`;

  const isActive = (path: string) => {
    if (
      path === "/imoveis" &&
      location.pathname === "/imoveis" &&
      !location.search.includes("recentes") &&
      !location.search.includes("mapa")
    )
      return true;
    if (path.includes("mapa") && location.search.includes("mapa")) return true;
    if (path.includes("recentes") && location.search.includes("recentes")) return true;
    return false;
  };

  return (
    <nav
      className="barra-mobile-inferior"
      aria-label="Navegação rápida móvel"
      style={{
        position: "fixed",
        bottom: 0,
        left: 0,
        right: 0,
        height: "64px",
        backgroundColor: "rgba(255, 255, 255, 0.95)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        borderTop: "1px solid #e2e8f0",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-around",
        zIndex: 30,
        paddingBottom: "env(safe-area-inset-bottom, 0px)",
        boxShadow: "0 -2px 10px rgba(0, 0, 0, 0.05)",
      }}
    >
      <Link
        to="/imoveis"
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "3px",
          color: isActive("/imoveis") ? "#E0531A" : "#64748b",
          textDecoration: "none",
          fontSize: "11px",
          fontWeight: isActive("/imoveis") ? 700 : 500,
          flex: 1,
          height: "100%",
        }}
      >
        <Search size={20} strokeWidth={isActive("/imoveis") ? 2.5 : 2} />
        <span>Buscar</span>
      </Link>

      <Link
        to="/imoveis?modo=mapa"
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "3px",
          color: isActive("modo=mapa") ? "#E0531A" : "#64748b",
          textDecoration: "none",
          fontSize: "11px",
          fontWeight: isActive("modo=mapa") ? 700 : 500,
          flex: 1,
          height: "100%",
        }}
      >
        <MapIcon size={20} strokeWidth={isActive("modo=mapa") ? 2.5 : 2} />
        <span>Mapa</span>
      </Link>

      <Link
        to="/imoveis?ordem=recentes"
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "3px",
          color: isActive("ordem=recentes") ? "#E0531A" : "#64748b",
          textDecoration: "none",
          fontSize: "11px",
          fontWeight: isActive("ordem=recentes") ? 700 : 500,
          flex: 1,
          height: "100%",
        }}
      >
        <Sparkles size={20} strokeWidth={isActive("ordem=recentes") ? 2.5 : 2} />
        <span>Novidades</span>
      </Link>

      <Link
        to="/cliente?aba=vistorias"
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "3px",
          color: location.pathname.startsWith("/cliente") ? "#E0531A" : "#64748b",
          textDecoration: "none",
          fontSize: "11px",
          fontWeight: location.pathname.startsWith("/cliente") ? 700 : 500,
          flex: 1,
          height: "100%",
        }}
      >
        <ClipboardCheck size={20} strokeWidth={location.pathname.startsWith("/cliente") ? 2.5 : 2} />
        <span>Vistorias IA</span>
      </Link>

      <a
        href={linkWhats}
        target="_blank"
        rel="noopener noreferrer"
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "3px",
          color: "#16a34a",
          textDecoration: "none",
          fontSize: "11px",
          fontWeight: 600,
          flex: 1,
          height: "100%",
        }}
      >
        <div
          style={{
            background: "#22c55e",
            color: "#ffffff",
            borderRadius: "50%",
            width: "24px",
            height: "24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <MessageCircle size={15} />
        </div>
        <span>WhatsApp</span>
      </a>
    </nav>
  );
}

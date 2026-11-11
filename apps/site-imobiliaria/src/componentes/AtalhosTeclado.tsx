import { useEffect } from "react";

export interface PropriedadesAtalhosTeclado {
  aoBuscarRapido?: () => void;
  aoCancelarModal?: () => void;
  exibirLegenda?: boolean;
}

export function AtalhosTeclado({ aoBuscarRapido, aoCancelarModal, exibirLegenda = true }: PropriedadesAtalhosTeclado) {
  useEffect(() => {
    const handler = (ev: KeyboardEvent) => {
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "k") {
        if (aoBuscarRapido) {
          ev.preventDefault();
          aoBuscarRapido();
        }
        return;
      }
      if (ev.key === "Escape" && aoCancelarModal) {
        aoCancelarModal();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [aoBuscarRapido, aoCancelarModal]);

  if (!exibirLegenda) return null;

  return (
    <section
      aria-label="Atalhos de teclado disponíveis"
      style={{
        display: "inline-flex",
        flexWrap: "wrap",
        gap: 10,
        alignItems: "center",
        fontSize: 12,
        color: "#475569",
        padding: "6px 10px",
        borderRadius: 8,
        background: "#f1f5f9",
      }}
    >
      <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
        <kbd
          style={{
            padding: "2px 6px",
            borderRadius: 4,
            border: "1px solid #cbd5e1",
            background: "#ffffff",
            fontWeight: 700,
            fontSize: 11,
            color: "#0f172a",
          }}
        >
          Ctrl+K
        </kbd>
        <span>Busca global</span>
      </span>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
        <kbd
          style={{
            padding: "2px 6px",
            borderRadius: 4,
            border: "1px solid #cbd5e1",
            background: "#ffffff",
            fontWeight: 700,
            fontSize: 11,
            color: "#0f172a",
          }}
        >
          Esc
        </kbd>
        <span>Fechar janela</span>
      </span>
    </section>
  );
}

export default AtalhosTeclado;

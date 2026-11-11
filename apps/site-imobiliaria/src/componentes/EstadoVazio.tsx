import type { ReactNode } from "react";

export interface PropriedadesEstadoVazio {
  icone?: ReactNode;
  titulo?: string;
  descricao?: string;
  acaoRotulo?: string;
  aoClicarAcao?: () => void;
  compacto?: boolean;
}

export function EstadoVazio({
  icone = "📋",
  titulo = "Nenhum registro encontrado",
  descricao = "Ainda não há dados cadastrados para o filtro selecionado.",
  acaoRotulo,
  aoClicarAcao,
  compacto = false,
}: PropriedadesEstadoVazio) {
  return (
    <div
      role="status"
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        padding: compacto ? "24px 16px" : "40px 24px",
        borderRadius: 12,
        border: "1px dashed #cbd5e1",
        background: "#f8fafc",
        gap: 10,
      }}
    >
      <div style={{ fontSize: compacto ? 28 : 36, lineHeight: 1 }} aria-hidden="true">
        {icone}
      </div>
      <h3 style={{ margin: 0, fontSize: compacto ? 15 : 17, fontWeight: 700, color: "#0f172a" }}>{titulo}</h3>
      {descricao && (
        <p style={{ margin: 0, fontSize: 13.5, color: "#475569", maxWidth: 460, lineHeight: 1.5 }}>{descricao}</p>
      )}
      {acaoRotulo && aoClicarAcao && (
        <button
          type="button"
          onClick={aoClicarAcao}
          style={{
            marginTop: 6,
            padding: "8px 16px",
            borderRadius: 8,
            border: "none",
            background: "#0284c7",
            color: "#ffffff",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          {acaoRotulo}
        </button>
      )}
    </div>
  );
}

export default EstadoVazio;

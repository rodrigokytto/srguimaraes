import { CalendarDays, ListFilter } from "lucide-react";
import { lazy, Suspense, useState } from "react";
import AgendaGoogleGrupo from "./AgendaGoogleGrupo";

const Atendimento = lazy(() => import("../painel/gestao/Atendimento"));

export default function AgendaUnificada() {
  const [abaAtiva, setAbaAtiva] = useState<"google" | "crm">("google");

  return (
    <div className="agenda-unificada-container">
      {/* Barra de Alternância de Visão da Agenda */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "12px",
          background: "#ffffff",
          padding: "12px 20px",
          borderRadius: "12px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
          marginBottom: "16px",
          border: "1px solid #e2e8f0",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <div
            style={{
              width: "36px",
              height: "36px",
              borderRadius: "8px",
              background: "#059669",
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <CalendarDays size={20} />
          </div>
          <div>
            <h1 style={{ fontSize: "18px", fontWeight: "700", color: "#0f172a", margin: 0 }}>
              Agenda Corporativa Casa Nova
            </h1>
            <p style={{ fontSize: "12px", color: "#64748b", margin: 0 }}>
              Fuso Horário Oficial: Tangará da Serra / Cuiabá (UTC-4) · Gestão Multi-equipe e Multi-negócios
            </p>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            background: "#f1f5f9",
            padding: "4px",
            borderRadius: "8px",
          }}
        >
          <button
            type="button"
            onClick={() => setAbaAtiva("google")}
            style={{
              padding: "6px 14px",
              fontSize: "13px",
              fontWeight: "600",
              borderRadius: "6px",
              border: "none",
              cursor: "pointer",
              transition: "all 0.15s ease",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              background: abaAtiva === "google" ? "#059669" : "transparent",
              color: abaAtiva === "google" ? "#ffffff" : "#475569",
              boxShadow: abaAtiva === "google" ? "0 1px 2px rgba(0,0,0,0.1)" : "none",
            }}
          >
            <CalendarDays size={16} />
            Google Agenda (Dia / Semana / Mês / Equipe)
          </button>

          <button
            type="button"
            onClick={() => setAbaAtiva("crm")}
            style={{
              padding: "6px 14px",
              fontSize: "13px",
              fontWeight: "600",
              borderRadius: "6px",
              border: "none",
              cursor: "pointer",
              transition: "all 0.15s ease",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              background: abaAtiva === "crm" ? "#059669" : "transparent",
              color: abaAtiva === "crm" ? "#ffffff" : "#475569",
              boxShadow: abaAtiva === "crm" ? "0 1px 2px rgba(0,0,0,0.1)" : "none",
            }}
          >
            <ListFilter size={16} />
            Visitas do CRM Imobiliário
          </button>
        </div>
      </div>

      {/* Conteúdo Renderizado */}
      {abaAtiva === "google" ? (
        <AgendaGoogleGrupo />
      ) : (
        <Suspense
          fallback={
            <p role="status" style={{ padding: "20px", color: "#64748b" }}>
              Carregando visitas do CRM…
            </p>
          }
        >
          <Atendimento modo="agenda" />
        </Suspense>
      )}
    </div>
  );
}

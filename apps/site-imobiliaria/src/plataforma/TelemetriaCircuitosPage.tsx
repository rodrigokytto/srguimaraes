import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { PainelTelemetriaCircuitos } from "./PainelTelemetriaCircuitos";

export function TelemetriaCircuitosPage() {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#030712",
        color: "#f8fafc",
        padding: "24px 20px 48px",
        fontFamily: "'Public Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      <div style={{ maxWidth: 1400, margin: "0 auto" }}>
        {/* BARRA SUPERIOR DE NAVEGAÇÃO E BREADCRUMBS */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 20,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Link
              to="/plataforma/administracao"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                background: "#0f172a",
                border: "1px solid #1e293b",
                borderRadius: 8,
                color: "#94a3b8",
                fontSize: 13,
                fontWeight: 700,
                textDecoration: "none",
                transition: "all 0.15s ease",
              }}
            >
              <ArrowLeft size={16} /> Voltar para Administração
            </Link>

            <span style={{ color: "#475569" }}>/</span>

            <span style={{ color: "#cbd5e1", fontSize: 13, fontWeight: 600 }}>
              Administração & TI · Telemetria de Circuitos
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Link
              to="/plataforma/consulta-cpf"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                background: "#064e3b",
                border: "1px solid #059669",
                borderRadius: 8,
                color: "#34d399",
                fontSize: 13,
                fontWeight: 700,
                textDecoration: "none",
              }}
            >
              Ir para Consulta CPF Clean →
            </Link>
          </div>
        </div>

        {/* COMPONENTE PRINCIPAL DE TELEMETRIA DOS 24 CIRCUITOS */}
        <PainelTelemetriaCircuitos />
      </div>
    </div>
  );
}

export default TelemetriaCircuitosPage;

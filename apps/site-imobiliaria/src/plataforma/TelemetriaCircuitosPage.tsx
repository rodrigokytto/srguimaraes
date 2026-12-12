import { ArrowLeft, Search, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { PainelTelemetriaCircuitos } from "./PainelTelemetriaCircuitos";
import "./grupo.css";

export function TelemetriaCircuitosPage() {
  return (
    <div className="grupo-pagina" style={{ maxWidth: 1440, margin: "0 auto", paddingBottom: 40 }}>
      {/* BARRA SUPERIOR DE NAVEGAÇÃO E BREADCRUMBS NO PADRÃO CASA NOVA */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
          padding: "10px 0 16px",
          borderBottom: "1px solid var(--p-borda, #dde1da)",
          marginBottom: 16,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <Link
            to="/plataforma/administracao"
            className="plat-botao sec peq"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              background: "#ffffff",
              border: "1px solid #dde1da",
              borderRadius: 8,
              color: "#3b4540",
              fontSize: 13,
              fontWeight: 600,
              textDecoration: "none",
              padding: "6px 12px",
            }}
          >
            <ArrowLeft size={15} /> Voltar para Administração
          </Link>

          <span style={{ color: "#94a3b8" }}>/</span>

          <span style={{ color: "#56605a", fontSize: 13, fontWeight: 600 }}>
            Administração & TI · Telemetria de Circuitos M-LED
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <Link
            to="/plataforma/consulta-cpf"
            className="plat-botao peq"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              background: "#E0531A",
              border: "1px solid #E0531A",
              borderRadius: 8,
              color: "#ffffff",
              fontSize: 13,
              fontWeight: 600,
              textDecoration: "none",
              padding: "6px 14px",
            }}
          >
            <Search size={14} /> Ir para Consulta CPF Clean →
          </Link>
          <Link
            to="/plataforma/integracoes"
            className="plat-botao sec peq"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              background: "#ffffff",
              border: "1px solid #dde1da",
              borderRadius: 8,
              color: "#3b4540",
              fontSize: 13,
              fontWeight: 600,
              textDecoration: "none",
              padding: "6px 12px",
            }}
          >
            <ShieldCheck size={14} /> Central de Integrações
          </Link>
        </div>
      </div>

      {/* COMPONENTE PRINCIPAL DE TELEMETRIA DOS CIRCUITOS */}
      <PainelTelemetriaCircuitos />
    </div>
  );
}

export default TelemetriaCircuitosPage;

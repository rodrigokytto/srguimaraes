import { ArrowRight, Building2, CheckCircle2, Compass, PieChart, Printer, Sparkles, Users } from "lucide-react";
import type React from "react";
import { Link, useLocation } from "react-router-dom";

export const MODULOS_ESTRATEGICOS_360 = [
  {
    slug: "/plataforma/roteiro-visitas",
    curto: "Roteiro de Visitas Otimizado",
    area: "Atendimento & CRM",
    descricao: "Sequenciamento GPS 2-Opt em Tangará da Serra, reserva de chaves, Waze/Maps e opinião 360 do cliente.",
    cor: "#16a34a",
    bg: "#f0fdf4",
    borda: "#bbf7d0",
    icone: Compass,
  },
  {
    slug: "/plataforma/roleta-leads",
    curto: "Roleta de Leads (SLA 15min)",
    area: "Atendimento & CRM",
    descricao: "Distribuição automática por plantão e especialidade com transbordo em tempo real no servidor.",
    cor: "#ca8a04",
    bg: "#fefce8",
    borda: "#fef08a",
    icone: Users,
  },
  {
    slug: "/plataforma/locacao-regua-dimob",
    curto: "Régua Locação D-5..D+30 & DIMOB",
    area: "Locação",
    descricao: "Cobrança preventiva WhatsApp/Pix, repasse ao proprietário com NSU real e exportador oficial DIMOB RFB.",
    cor: "#0369a1",
    bg: "#f0f9ff",
    borda: "#bae6fd",
    icone: Building2,
  },
  {
    slug: "/plataforma/cadastro-imovel-ia",
    curto: "Cadastro Imóvel Áudio/Matrícula",
    area: "Acervo & Anúncios",
    descricao: "Extração estruturada a partir de áudio do corretor ou certidão do 1º Ofício de Registro de Imóveis.",
    cor: "#6d28d9",
    bg: "#f5f3ff",
    borda: "#ddd6fe",
    icone: Sparkles,
  },
  {
    slug: "/plataforma/rateio-comissoes",
    curto: "Rateio de Comissões & RPA",
    area: "Contratos & Fiscal",
    descricao: "Divisão automática Captador × Vendedor × Gerência × Imobiliária com cálculo de retenções e recibo.",
    cor: "#be123c",
    bg: "#fff1f2",
    borda: "#fecdd3",
    icone: PieChart,
  },
];

export const BarraNavegacaoRapidaModulos360: React.FC<{ tituloModulo?: string }> = ({ tituloModulo }) => {
  const local = useLocation();

  return (
    <div
      style={{
        background: "#ffffff",
        border: "1px solid #e2e8f0",
        borderRadius: "12px",
        padding: "12px 16px",
        marginBottom: "18px",
        boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
        width: "100%",
        maxWidth: "100%",
        minWidth: 0,
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "10px",
          marginBottom: "10px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span
            style={{
              background: "#dcfce7",
              color: "#166534",
              fontSize: "11px",
              fontWeight: 800,
              padding: "3px 8px",
              borderRadius: "999px",
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
            }}
          >
            <CheckCircle2 size={12} /> ECOSSISTEMA 360 EM PRODUÇÃO
          </span>
          <strong style={{ fontSize: "13px", color: "#0f172a" }}>
            {tituloModulo || "Navegação Rápida entre Módulos Homologados"}
          </strong>
        </div>

        <div style={{ display: "flex", gap: "8px" }}>
          <button
            type="button"
            onClick={() => window.print()}
            style={{
              background: "#f8fafc",
              border: "1px solid #cbd5e1",
              borderRadius: "8px",
              padding: "5px 12px",
              fontSize: "12px",
              fontWeight: 700,
              color: "#334155",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Printer size={13} /> Imprimir Dossiê A4
          </button>
          <Link
            to="/plataforma"
            style={{
              background: "#0f172a",
              color: "#ffffff",
              borderRadius: "8px",
              padding: "5px 12px",
              fontSize: "12px",
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            Voltar ao Painel Hoje
          </Link>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          gap: "6px",
          overflowX: "auto",
          paddingBottom: "4px",
        }}
      >
        {MODULOS_ESTRATEGICOS_360.map((m) => {
          const ativo = local.pathname === m.slug;
          return (
            <Link
              key={m.slug}
              to={m.slug}
              style={{
                whiteSpace: "nowrap",
                padding: "6px 12px",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: 700,
                textDecoration: "none",
                background: ativo ? m.cor : "#f1f5f9",
                color: ativo ? "#ffffff" : "#334155",
                border: ativo ? `1px solid ${m.cor}` : "1px solid #e2e8f0",
              }}
            >
              {m.curto}
            </Link>
          );
        })}
      </div>
    </div>
  );
};

export const PainelAtalhosExecutivo360: React.FC = () => {
  return (
    <section
      style={{
        background: "#ffffff",
        border: "1px solid var(--p-borda, #e2e8f0)",
        borderRadius: "14px",
        padding: "20px",
        marginTop: "16px",
        marginBottom: "16px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "10px",
          marginBottom: "16px",
        }}
      >
        <div>
          <span
            style={{
              fontSize: "11px",
              fontWeight: 800,
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              color: "#059669",
              display: "block",
              marginBottom: "2px",
            }}
          >
            Auditoria 100% Concluída • IA Soberana GCP • Open Finance • Construtora • Ótica • ERP
          </span>
          <h2 style={{ margin: 0, fontSize: "18px", color: "#0f172a" }}>
            Suíte Executiva de Módulos Avançados (Acesso Direto 1-Clique)
          </h2>
        </div>
        <span
          style={{
            background: "#dcfce7",
            color: "#166534",
            padding: "4px 12px",
            borderRadius: "999px",
            fontSize: "12px",
            fontWeight: 800,
          }}
        >
          14 Motores Operacionais Ativos em Produção
        </span>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(265px, 1fr))",
          gap: "12px",
        }}
      >
        {MODULOS_ESTRATEGICOS_360.map((m) => {
          const Icone = m.icone;
          return (
            <div
              key={m.slug}
              style={{
                background: m.bg,
                border: `1px solid ${m.borda}`,
                borderRadius: "10px",
                padding: "14px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "10px",
              }}
            >
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "6px",
                  }}
                >
                  <span
                    style={{
                      fontSize: "10px",
                      fontWeight: 800,
                      textTransform: "uppercase",
                      color: m.cor,
                      background: "rgba(255,255,255,0.8)",
                      padding: "2px 8px",
                      borderRadius: "999px",
                    }}
                  >
                    {m.area}
                  </span>
                  <Icone size={16} color={m.cor} />
                </div>
                <strong style={{ fontSize: "14px", color: "#0f172a", display: "block", marginBottom: "4px" }}>
                  {m.curto}
                </strong>
                <p style={{ margin: 0, fontSize: "12px", color: "#334155", lineHeight: 1.45 }}>{m.descricao}</p>
              </div>
              <Link
                to={m.slug}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  fontSize: "12px",
                  fontWeight: 800,
                  color: m.cor,
                  textDecoration: "none",
                }}
              >
                Abrir Módulo Agora <ArrowRight size={13} />
              </Link>
            </div>
          );
        })}
      </div>
    </section>
  );
};

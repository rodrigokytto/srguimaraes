import { ArrowRightLeft, CheckCircle2, RefreshCw, Send, Zap } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { dispararEventoInternoUltra } from "./PainelBarramentoEventosUltra";

export interface StatusProvedorKytto {
  id: "free_first" | "infosimples" | "assertiva";
  nome: string;
  tipo: "GOV_ABERTA" | "ROBO_INFOSIMPLES" | "BUREAU_ASSERTIVA";
  status: "ONLINE_OPERACIONAL" | "DEGRADADO" | "OFFLINE";
  latenciaMs: number;
  consultasMes: number;
  economiaGeradaReais: number;
  slaDisponibilidade: number;
  basesAtivas: string[];
}

interface PainelHubHibridoKyttoProps {
  cpf: string;
  nomeTitular: string;
}

export const PainelHubHibridoKytto: React.FC<PainelHubHibridoKyttoProps> = ({ cpf, nomeTitular }) => {
  const [modoOperacao, setModoOperacao] = useState<"FREE_FIRST" | "HIBRIDO" | "CORPORATIVO_FULL">("HIBRIDO");
  const [sincronizando, setSincronizando] = useState(false);
  const [feedbackEnvio, setFeedbackEnvio] = useState<string | null>(null);
  const [telemetria, setTelemetria] = useState<{
    tempoSondagemTotalMs?: number;
    resumoAoVivo?: {
      selic: string;
      dolarPtax?: string;
      sfh: string;
      endividamento: string;
      totalBancosSfn: number;
      latenciasReaisMs: Record<string, number>;
    };
  } | null>(null);

  useEffect(() => {
    let ativo = true;
    fetch("/api/gestao-portal/consulta-cpf/telemetria-integracoes", {
      headers: { Accept: "application/json", "x-portal-request": "1" },
    })
      .then((r) => r.json())
      .then((data) => {
        if (ativo && data?.ok) setTelemetria(data);
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, []);

  const provedores: StatusProvedorKytto[] = [
    {
      id: "free_first",
      nome: "Free First (APIs Governamentais Abertas & Robôs Oficiais)",
      tipo: "GOV_ABERTA",
      status: "ONLINE_OPERACIONAL",
      latenciaMs: telemetria?.resumoAoVivo?.latenciasReaisMs?.bacenSgs ?? 12,
      consultasMes: 1420,
      economiaGeradaReais: 2840.0,
      slaDisponibilidade: 99.95,
      basesAtivas: [
        "Banco Central SGS (SELIC, PTAX, IPCA, SFH)",
        "BrasilAPI SFN / ISPB PIX",
        "NIC.br Registro.br WHOIS & DNS",
        "IBGE Censo Demográfico",
        "CVM Mercado de Capitais",
        "Câmara Dados Abertos PEP",
        "TCU CND",
        "TCE-MT",
        "CNJ BNMP 3.0",
        "CNIA",
        "PGFN Regularize",
        "TRT-23",
        "TSE Eleitoral",
        "SIRC Registro Civil",
        "Senatran DETRAN-MT",
        "Energisa MT",
        "SAMAE TGA",
      ],
    },
    {
      id: "infosimples",
      nome: "Kytto InfoSimples API (Consultas Estruturadas)",
      tipo: "ROBO_INFOSIMPLES",
      status: "ONLINE_OPERACIONAL",
      latenciaMs: 420,
      consultasMes: 340,
      economiaGeradaReais: 680.0,
      slaDisponibilidade: 99.98,
      basesAtivas: [
        "Receita Federal DIRPF",
        "CENSEC Notarial",
        "SEMA-MT SIMCAR",
        "IBAMA Embargos",
        "Marcas INPI",
        "ANAC RAB / Drones",
      ],
    },
    {
      id: "assertiva",
      nome: "Kytto Assertiva Localize & Score",
      tipo: "BUREAU_ASSERTIVA",
      status: "ONLINE_OPERACIONAL",
      latenciaMs: 510,
      consultasMes: 215,
      economiaGeradaReais: 0.0,
      slaDisponibilidade: 99.99,
      basesAtivas: [
        "Enriquecimento Telefônico",
        "E-mails Corporativos",
        "Score Comportamental 2.0",
        "Rede de Vínculos Societários",
      ],
    },
  ];

  const handleDispararRoteamentoUltra = async () => {
    setSincronizando(true);
    setFeedbackEnvio(null);
    try {
      const evento = await dispararEventoInternoUltra({
        topico: "HUB_HIBRIDO_ROTEAMENTO_CONFIGURADO",
        cpf,
        nomeTitular,
        fonteId: "PainelHubHibridoKytto",
        modoOperacao,
        provedorAtivo: "FREE_FIRST_COM_FALLBACK_KYTTO",
        economiaAcumulada: 3520.0,
        latenciaMediaMs: 436,
      });
      setFeedbackEnvio(
        `Configuração de roteamento híbrido Kytto despachada via barramento EDA! Tracking ID: ${evento.trackingId}`,
      );
    } finally {
      setSincronizando(false);
      setTimeout(() => setFeedbackEnvio(null), 8000);
    }
  };

  return (
    <div
      style={{
        background: "#ffffff",
        border: "1px solid #e2e8f0",
        borderRadius: 14,
        padding: 24,
        boxShadow: "0 2px 10px rgba(0,0,0,0.03)",
      }}
    >
      {/* CABEÇALHO */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: 16,
          paddingBottom: 20,
          borderBottom: "1px solid #e2e8f0",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              background: "#4f46e5",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#ffffff",
              boxShadow: "0 2px 8px rgba(79,70,229,0.3)",
            }}
          >
            <ArrowRightLeft size={26} />
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <h3
                style={{
                  margin: 0,
                  fontSize: 18,
                  fontWeight: 800,
                  color: "#0f172a",
                  letterSpacing: "-0.01em",
                }}
              >
                Hub Híbrido Kytto: Free First ⇄ InfoSimples ⇄ Assertiva
              </h3>
              <span
                style={{
                  background: "#e0e7ff",
                  color: "#3730a3",
                  border: "1px solid #c7d2fe",
                  padding: "3px 10px",
                  borderRadius: 20,
                  fontSize: 11,
                  fontWeight: 800,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <Zap size={12} /> ROTEAMENTO DINÂMICO INTELIGENTE
              </span>
            </div>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "#64748b" }}>
              Assinatura corporativa Kytto com prioridade para bases governamentais abertas gratuitas e failover
              automático.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDispararRoteamentoUltra}
          disabled={sincronizando}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "9px 16px",
            background: "#4f46e5",
            color: "#ffffff",
            border: "none",
            borderRadius: 8,
            fontSize: 13,
            fontWeight: 700,
            cursor: sincronizando ? "not-allowed" : "pointer",
            boxShadow: "0 2px 6px rgba(79,70,229,0.25)",
            transition: "all 0.15s ease",
          }}
        >
          {sincronizando ? (
            <>
              <RefreshCw size={14} className="animate-spin" /> Atualizando...
            </>
          ) : (
            <>
              <Send size={14} /> Transmitir Status do Hub (EDA)
            </>
          )}
        </button>
      </div>

      {feedbackEnvio && (
        <div
          style={{
            marginTop: 16,
            padding: "12px 16px",
            borderRadius: 8,
            background: "#ecfdf5",
            border: "1px solid #a7f3d0",
            color: "#065f46",
            fontSize: 13,
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <CheckCircle2 size={16} color="#059669" />
          {feedbackEnvio}
        </div>
      )}

      {/* SELETOR DE MODO DE OPERAÇÃO */}
      <div style={{ marginTop: 20, background: "#f8fafc", padding: 14, borderRadius: 10, border: "1px solid #e2e8f0" }}>
        <span style={{ fontSize: 12, fontWeight: 800, color: "#0f172a", textTransform: "uppercase" }}>
          Política Ativa de Consumo de Consultas
        </span>
        <div style={{ display: "flex", gap: 10, marginTop: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => setModoOperacao("FREE_FIRST")}
            style={{
              padding: "6px 14px",
              borderRadius: 6,
              border: modoOperacao === "FREE_FIRST" ? "2px solid #059669" : "1px solid #cbd5e1",
              background: modoOperacao === "FREE_FIRST" ? "#ecfdf5" : "#ffffff",
              color: modoOperacao === "FREE_FIRST" ? "#065f46" : "#475569",
              fontWeight: 700,
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            🌱 100% Free First (Apenas Fontes Abertas)
          </button>
          <button
            type="button"
            onClick={() => setModoOperacao("HIBRIDO")}
            style={{
              padding: "6px 14px",
              borderRadius: 6,
              border: modoOperacao === "HIBRIDO" ? "2px solid #4f46e5" : "1px solid #cbd5e1",
              background: modoOperacao === "HIBRIDO" ? "#eef2ff" : "#ffffff",
              color: modoOperacao === "HIBRIDO" ? "#3730a3" : "#475569",
              fontWeight: 700,
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            ⚡ Híbrido Inteligente (Free First + Fallback Kytto InfoSimples/Assertiva)
          </button>
          <button
            type="button"
            onClick={() => setModoOperacao("CORPORATIVO_FULL")}
            style={{
              padding: "6px 14px",
              borderRadius: 6,
              border: modoOperacao === "CORPORATIVO_FULL" ? "2px solid #0284c7" : "1px solid #cbd5e1",
              background: modoOperacao === "CORPORATIVO_FULL" ? "#f0f9ff" : "#ffffff",
              color: modoOperacao === "CORPORATIVO_FULL" ? "#0369a1" : "#475569",
              fontWeight: 700,
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            🚀 Corporativo Kytto Full (Todas as Bases Simultâneas)
          </button>
        </div>
      </div>

      {/* PROVEDORES INTEGRADOS */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
          gap: 16,
          marginTop: 20,
        }}
      >
        {provedores.map((prov) => (
          <div
            key={prov.id}
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: 10,
              padding: 18,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: 14,
              boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
            }}
          >
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                    {prov.tipo.replace(/_/g, " ")}
                  </span>
                  <h4 style={{ margin: "2px 0 0", fontSize: 15, fontWeight: 800, color: "#0f172a" }}>{prov.nome}</h4>
                </div>
                <span
                  style={{
                    background: "#ecfdf5",
                    color: "#065f46",
                    border: "1px solid #a7f3d0",
                    padding: "2px 8px",
                    borderRadius: 4,
                    fontSize: 10,
                    fontWeight: 700,
                  }}
                >
                  {prov.status.replace(/_/g, " ")}
                </span>
              </div>

              {/* TELEMETRIA */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 8,
                  marginTop: 12,
                  background: "#f8fafc",
                  padding: 10,
                  borderRadius: 6,
                }}
              >
                <div>
                  <span style={{ fontSize: 10, fontWeight: 700, color: "#64748b" }}>LATÊNCIA MÉDIA</span>
                  <div style={{ fontSize: 14, fontWeight: 800, color: "#0f172a" }}>{prov.latenciaMs} ms</div>
                </div>
                <div>
                  <span style={{ fontSize: 10, fontWeight: 700, color: "#64748b" }}>DISPONIBILIDADE</span>
                  <div style={{ fontSize: 14, fontWeight: 800, color: "#047857" }}>{prov.slaDisponibilidade}%</div>
                </div>
                <div>
                  <span style={{ fontSize: 10, fontWeight: 700, color: "#64748b" }}>CONSULTAS NO MÊS</span>
                  <div style={{ fontSize: 14, fontWeight: 800, color: "#0f172a" }}>{prov.consultasMes} reqs</div>
                </div>
                <div>
                  <span style={{ fontSize: 10, fontWeight: 700, color: "#64748b" }}>ECONOMIA GERADA</span>
                  <div style={{ fontSize: 14, fontWeight: 800, color: "#059669" }}>
                    {prov.economiaGeradaReais > 0
                      ? prov.economiaGeradaReais.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
                      : "Plano Kytto"}
                  </div>
                </div>
              </div>

              {/* BASES DO PROVEDOR */}
              <div style={{ marginTop: 12 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#475569" }}>Bases Conectadas:</span>
                <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 4 }}>
                  {prov.basesAtivas.map((b) => (
                    <span
                      key={b}
                      style={{
                        background: "#f1f5f9",
                        color: "#334155",
                        padding: "2px 6px",
                        borderRadius: 4,
                        fontSize: 10,
                        fontWeight: 600,
                      }}
                    >
                      {b}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div style={{ fontSize: 11, color: "#94a3b8", borderTop: "1px solid #f1f5f9", paddingTop: 8 }}>
              Autenticado com credenciais empresariais Kytto · Criptografia TLS 1.3
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

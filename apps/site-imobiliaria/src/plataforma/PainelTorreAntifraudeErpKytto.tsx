import { Camera, Lock, RefreshCw, ShieldCheck, Unlock } from "lucide-react";
import type React from "react";
import { useState } from "react";

interface PainelTorreAntifraudeProps {
  empresaAtivaId?: string;
  exibirToast?: (mensagem: string, tipo?: "sucesso" | "erro" | "info") => void;
}

interface CelulaCarga {
  id: string;
  posicao: string;
  pesoKg: number;
  capacidadeTon: number;
  status: "ok" | "atencao" | "falha";
  voltagem: string;
}

interface LogAuditoria {
  id: string;
  hora: string;
  placa: string;
  prefixo: string;
  tipo: string;
  taraNominalKg: number;
  taraMedidaKg: number;
  desvioKg: number;
  desvioPercentual: number;
  statusAntifraude: "liberado_conforme" | "alerta_anomalia_tara" | "bloqueado_fraude";
  resultadoOcrLpr: string;
  camerasCftvSincronizadas: number;
}

export const PainelTorreAntifraudeErpKytto: React.FC<PainelTorreAntifraudeProps> = ({
  empresaAtivaId: _empresaAtivaId = "emp-guimaraes",
  exibirToast,
}) => {
  const [toleranciaTaraPct, setToleranciaTaraPct] = useState<number>(2.5);
  const [cancelaAberta, setCancelaAberta] = useState<boolean>(true);

  const [celulas, _setCelulas] = useState<CelulaCarga[]>([
    {
      id: "DLC-01",
      posicao: "Par 1 · Diant. Esq.",
      pesoKg: 1618,
      capacidadeTon: 10,
      status: "ok",
      voltagem: "12.04 mV",
    },
    {
      id: "DLC-02",
      posicao: "Par 1 · Diant. Dir.",
      pesoKg: 1622,
      capacidadeTon: 10,
      status: "ok",
      voltagem: "12.06 mV",
    },
    {
      id: "DLC-03",
      posicao: "Par 2 · Interm. 1 Esq.",
      pesoKg: 1612,
      capacidadeTon: 10,
      status: "ok",
      voltagem: "12.01 mV",
    },
    {
      id: "DLC-04",
      posicao: "Par 2 · Interm. 1 Dir.",
      pesoKg: 1616,
      capacidadeTon: 10,
      status: "ok",
      voltagem: "12.03 mV",
    },
    {
      id: "DLC-05",
      posicao: "Par 3 · Interm. 2 Esq.",
      pesoKg: 1620,
      capacidadeTon: 10,
      status: "ok",
      voltagem: "12.05 mV",
    },
    {
      id: "DLC-06",
      posicao: "Par 3 · Interm. 2 Dir.",
      pesoKg: 1614,
      capacidadeTon: 10,
      status: "ok",
      voltagem: "12.02 mV",
    },
    {
      id: "DLC-07",
      posicao: "Par 4 · Tras. Esq.",
      pesoKg: 1608,
      capacidadeTon: 10,
      status: "ok",
      voltagem: "11.98 mV",
    },
    {
      id: "DLC-08",
      posicao: "Par 4 · Tras. Dir.",
      pesoKg: 1610,
      capacidadeTon: 10,
      status: "ok",
      voltagem: "11.99 mV",
    },
  ]);

  const [logsAuditoria, _setLogsAuditoria] = useState<LogAuditoria[]>([
    {
      id: "AUD-2026-0041",
      hora: "13:34",
      placa: "NJK-3307",
      prefixo: "CB-03",
      tipo: "Caçamba Basculante (3 Eixos)",
      taraNominalKg: 14200,
      taraMedidaKg: 14210,
      desvioKg: 10,
      desvioPercentual: 0.07,
      statusAntifraude: "liberado_conforme",
      resultadoOcrLpr: "100% Match (Diant/Tras)",
      camerasCftvSincronizadas: 4,
    },
    {
      id: "AUD-2026-0040",
      hora: "12:15",
      placa: "OBE-4481",
      prefixo: "BT-08",
      tipo: "Betoneira 8m³ Traço 25MPa",
      taraNominalKg: 15400,
      taraMedidaKg: 15450,
      desvioKg: 50,
      desvioPercentual: 0.32,
      statusAntifraude: "liberado_conforme",
      resultadoOcrLpr: "100% Match",
      camerasCftvSincronizadas: 4,
    },
    {
      id: "AUD-2026-0039",
      hora: "10:40",
      placa: "RAA-7719",
      prefixo: "TR-12",
      tipo: "Carreta Graneleira 7 Eixos",
      taraNominalKg: 19800,
      taraMedidaKg: 20420,
      desvioKg: 620,
      desvioPercentual: 3.13,
      statusAntifraude: "alerta_anomalia_tara",
      resultadoOcrLpr: "Aviso de peso residual no vagão",
      camerasCftvSincronizadas: 4,
    },
  ]);

  const pesoTotalPlataformaKg = celulas.reduce((acc, c) => acc + c.pesoKg, 0);

  const alternarCancela = () => {
    const novoStatus = !cancelaAberta;
    setCancelaAberta(novoStatus);
    if (exibirToast) {
      exibirToast(
        novoStatus
          ? "Cancela automática aberta. Tráfego liberado."
          : "Cancela automática bloqueada para inspeção forense.",
        novoStatus ? "sucesso" : "erro",
      );
    }
  };

  const reavaliarAuditoria = () => {
    if (exibirToast) {
      exibirToast("Telemetria das 8 células de carga Toledo DLC-10t sincronizada com sucesso!", "sucesso");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* HEADER DA TORRE ANTIFRAUDE */}
      <div
        style={{
          background: "linear-gradient(135deg, #090d16 0%, #1e1b4b 100%)",
          color: "#ffffff",
          borderRadius: 12,
          padding: "24px 28px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          boxShadow: "0 4px 12px rgba(0, 0, 0, 0.3)",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
            <ShieldCheck size={28} color="#38bdf8" />
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>
              Torre de Controle Antifraude & Telemetria Forense Toledo DLC-10t
            </h2>
          </div>
          <p style={{ margin: 0, fontSize: 13, color: "#94a3b8" }}>
            Monitoramento em tempo real das 8 células de carga da ponte de 21m, análise de tolerância de tara dinâmica,
            reconhecimento de placas LPR/OCR e bloqueio inteligente de cancelas.
          </p>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <button
            type="button"
            onClick={alternarCancela}
            style={{
              background: cancelaAberta ? "#15803d" : "#b91c1c",
              color: "#ffffff",
              border: "none",
              borderRadius: 8,
              padding: "10px 16px",
              fontWeight: 700,
              fontSize: 13,
              display: "flex",
              alignItems: "center",
              gap: 8,
              cursor: "pointer",
            }}
          >
            {cancelaAberta ? <Unlock size={16} /> : <Lock size={16} />}
            {cancelaAberta ? "Cancela Aberta" : "Cancela Bloqueada"}
          </button>

          <button
            type="button"
            onClick={reavaliarAuditoria}
            style={{
              background: "#4f46e5",
              color: "#ffffff",
              border: "none",
              borderRadius: 8,
              padding: "10px 16px",
              fontWeight: 700,
              fontSize: 13,
              display: "flex",
              alignItems: "center",
              gap: 8,
              cursor: "pointer",
            }}
          >
            <RefreshCw size={16} />
            Calibrar Telemetria
          </button>
        </div>
      </div>

      {/* CARDS DE MONITORAMENTO DE SENSORES */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
        <div
          style={{
            background: "#ffffff",
            padding: "16px 20px",
            borderRadius: 10,
            border: "1px solid #e2e8f0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          }}
        >
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Peso Plataforma Vazia</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", marginTop: 4 }}>
            {pesoTotalPlataformaKg.toLocaleString("pt-BR")} kg
          </div>
          <div style={{ fontSize: 11, color: "#16a34a", marginTop: 4, fontWeight: 700 }}>
            Zero estático verificado (± 2 kg)
          </div>
        </div>

        <div
          style={{
            background: "#ffffff",
            padding: "16px 20px",
            borderRadius: 10,
            border: "1px solid #e2e8f0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          }}
        >
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Tolerância Máxima de Tara</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#0284c7", marginTop: 4 }}>± {toleranciaTaraPct}%</div>
          <div style={{ fontSize: 11, color: "#0284c7", marginTop: 4, fontWeight: 700 }}>
            Algoritmo antifraude INMETRO
          </div>
        </div>

        <div
          style={{
            background: "#ffffff",
            padding: "16px 20px",
            borderRadius: 10,
            border: "1px solid #e2e8f0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          }}
        >
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Câmeras OCR / LPR Ativas</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#16a34a", marginTop: 4 }}>4 Câmeras CFTV</div>
          <div style={{ fontSize: 11, color: "#16a34a", marginTop: 4, fontWeight: 700 }}>
            Reconhecimento frontal e traseiro
          </div>
        </div>

        <div
          style={{
            background: "#ffffff",
            padding: "16px 20px",
            borderRadius: 10,
            border: "1px solid #e2e8f0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          }}
        >
          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Alerta de Anomalia Forense</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#eab308", marginTop: 4 }}>1 Pendência</div>
          <div style={{ fontSize: 11, color: "#ca8a04", marginTop: 4, fontWeight: 700 }}>Vagão residual em triagem</div>
        </div>
      </div>

      {/* GRID DAS 8 CÉLULAS DE CARGA TOLEDO DLC-10T */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 10,
          border: "1px solid #e2e8f0",
          padding: "20px 24px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 16,
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
              Telemetria Digital das 8 Células de Carga (Ponte de 21m · Toledo DLC-10t)
            </h3>
            <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>
              Leitura milivolt (mV) independente para balanceamento diagonal e detecção de roda fora da plataforma
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 12, color: "#64748b" }}>Sensibilidade Antifraude:</span>
            <input
              type="range"
              min="1.0"
              max="5.0"
              step="0.5"
              value={toleranciaTaraPct}
              onChange={(e) => setToleranciaTaraPct(Number.parseFloat(e.target.value))}
              style={{ cursor: "pointer" }}
            />
            <span style={{ fontSize: 12, fontWeight: 700, color: "#0284c7" }}>{toleranciaTaraPct}%</span>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
          {celulas.map((c) => (
            <div
              key={c.id}
              style={{
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: 8,
                padding: "14px",
                display: "flex",
                flexDirection: "column",
                gap: 6,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 13, fontWeight: 800, color: "#0284c7" }}>{c.id}</span>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    background: "#dcfce7",
                    color: "#15803d",
                    padding: "2px 6px",
                    borderRadius: 4,
                  }}
                >
                  CALIBRADA
                </span>
              </div>
              <div style={{ fontSize: 12, fontWeight: 600, color: "#334155" }}>{c.posicao}</div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 12,
                  marginTop: 6,
                  paddingTop: 6,
                  borderTop: "1px dashed #cbd5e1",
                }}
              >
                <span style={{ color: "#64748b" }}>Peso: {c.pesoKg} kg</span>
                <span style={{ color: "#475569", fontWeight: 700 }}>{c.voltagem}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* LOG DE AUDITORIA FORENSE & DETECÇÃO DE DESVIOS */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 10,
          border: "1px solid #e2e8f0",
          overflow: "hidden",
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        }}
      >
        <div
          style={{
            padding: "16px 20px",
            background: "#f8fafc",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#0f172a" }}>
            Trilhas de Auditoria Forense de Pesagem & Conformidade
          </h3>
          <span style={{ fontSize: 12, color: "#64748b" }}>Confronto automatizado Tara Nominal vs Tara Medida</span>
        </div>

        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, textAlign: "left" }}>
          <thead>
            <tr style={{ background: "#f1f5f9", color: "#475569", borderBottom: "1px solid #cbd5e1" }}>
              <th style={{ padding: "10px 16px" }}>Hora / ID</th>
              <th style={{ padding: "10px 16px" }}>Placa & Tipo de Veículo</th>
              <th style={{ padding: "10px 16px" }}>Tara Nominal (kg)</th>
              <th style={{ padding: "10px 16px" }}>Tara Medida (kg)</th>
              <th style={{ padding: "10px 16px" }}>Desvio (%)</th>
              <th style={{ padding: "10px 16px" }}>OCR LPR Placas</th>
              <th style={{ padding: "10px 16px", textAlign: "right" }}>Parecer Antifraude</th>
            </tr>
          </thead>
          <tbody>
            {logsAuditoria.map((l) => {
              const alerta = l.statusAntifraude === "alerta_anomalia_tara";
              return (
                <tr
                  key={l.id}
                  style={{ borderBottom: "1px solid #f1f5f9", background: alerta ? "#fffbeb" : "inherit" }}
                >
                  <td style={{ padding: "12px 16px" }}>
                    <div style={{ fontWeight: 700, color: "#0f172a" }}>{l.hora}</div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>{l.id}</div>
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <div style={{ fontWeight: 800, color: "#0284c7" }}>
                      {l.placa} ({l.prefixo})
                    </div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>{l.tipo}</div>
                  </td>
                  <td style={{ padding: "12px 16px", color: "#475569" }}>
                    {l.taraNominalKg.toLocaleString("pt-BR")} kg
                  </td>
                  <td style={{ padding: "12px 16px", fontWeight: 700, color: "#0f172a" }}>
                    {l.taraMedidaKg.toLocaleString("pt-BR")} kg
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <span
                      style={{
                        fontWeight: 700,
                        color: alerta ? "#b45309" : "#15803d",
                      }}
                    >
                      {l.desvioKg > 0 ? `+${l.desvioKg}` : l.desvioKg} kg ({l.desvioPercentual}%)
                    </span>
                  </td>
                  <td style={{ padding: "12px 16px", fontSize: 12, color: "#475569" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <Camera size={14} color="#0284c7" />
                      {l.resultadoOcrLpr}
                    </div>
                  </td>
                  <td style={{ padding: "12px 16px", textAlign: "right" }}>
                    <span
                      style={{
                        background: alerta ? "#fef3c7" : "#dcfce7",
                        color: alerta ? "#92400e" : "#166534",
                        padding: "3px 8px",
                        borderRadius: 4,
                        fontWeight: 700,
                        fontSize: 11,
                        textTransform: "uppercase",
                      }}
                    >
                      {alerta ? "ANOMALIA DE TARA" : "LIBERADO CONFORME"}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PainelTorreAntifraudeErpKytto;

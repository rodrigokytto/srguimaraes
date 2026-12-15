import { Activity, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { type CalculosAreas, type CalculosLinhaBalanco, fmtNumero, type TipologiaPredial } from "./tipos-prediais";

interface PropsAbaLinhaBalanco {
  tipologia: TipologiaPredial;
  diasPorLaje: number;
  setDiasPorLaje: (d: number) => void;
  linhaBalanco: CalculosLinhaBalanco;
  areas: CalculosAreas;
}

export function AbaLinhaBalanco({
  tipologia: _tipologia,
  diasPorLaje,
  setDiasPorLaje,
  linhaBalanco,
  areas,
}: PropsAbaLinhaBalanco) {
  const [_equipeFiltro, _setEquipeFiltro] = useState<string>("todas");

  // Frentes de serviço da Linha de Balanço (Lean Construction)
  const frentesServico = [
    { id: "estrutura", nome: "1. Estrutura & Concretagem", cor: "#E0531A", avanco: 65 },
    { id: "alvenaria", nome: "2. Alvenarias & Vedações", cor: "#f59e0b", avanco: 45 },
    { id: "instalacoes", nome: "3. Prumadas & Instalações", cor: "#0284c7", avanco: 38 },
    { id: "revestimento", nome: "4. Reboco, Gesso & Pisos", cor: "#10b981", avanco: 25 },
    { id: "esquadrias", nome: "5. Fachadas & Esquadrias", cor: "#8b5cf6", avanco: 18 },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* 1. HEADER COM CONTROLE DE TAKT TIME LEAN */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "14px",
          padding: "20px 24px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "20px",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
            <span
              style={{
                background: "#E0531A",
                color: "#ffffff",
                fontSize: "10px",
                fontWeight: 800,
                padding: "2px 8px",
                borderRadius: "4px",
                textTransform: "uppercase",
              }}
            >
              Lean Construction & LOB
            </span>
            <span style={{ fontSize: "12px", color: "#64748b" }}>
              Linha de Balanço Vertical · {linhaBalanco.totalLajes} Lajes Mapeadas
            </span>
          </div>
          <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 800, color: "#0f172a" }}>
            Planejamento Rítmico de Execução de Pavimentos
          </h2>
        </div>

        {/* CONTROLE DESLIZANTE DE DIAS POR LAJE */}
        <div
          style={{
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: "10px",
            padding: "10px 18px",
            display: "flex",
            alignItems: "center",
            gap: "16px",
          }}
        >
          <div>
            <span style={{ fontSize: "11px", color: "#64748b", fontWeight: 700, display: "block" }}>
              Ritmo de Produção (Takt Time):
            </span>
            <div style={{ fontSize: "18px", fontWeight: 900, color: "#E0531A" }}>{diasPorLaje} dias úteis / laje</div>
          </div>
          <input
            type="range"
            min={6}
            max={14}
            value={diasPorLaje}
            onChange={(e) => setDiasPorLaje(Number(e.target.value))}
            style={{ width: "130px", accentColor: "#E0531A", cursor: "pointer" }}
          />
        </div>
      </div>

      {/* 2. KPIS DE TEMPO E ESTRUTURA */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: "14px",
        }}
      >
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "16px" }}>
          <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b" }}>Ciclo Operacional:</span>
          <div style={{ fontSize: "20px", fontWeight: 900, color: "#E0531A", marginTop: "4px" }}>
            {diasPorLaje} dias úteis
          </div>
          <small style={{ color: "#64748b", fontSize: "11.5px" }}>Armação, fôrmas e concretagem</small>
        </div>

        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "16px" }}>
          <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b" }}>Total de Lajes Construtivas:</span>
          <div style={{ fontSize: "20px", fontWeight: 900, color: "#0f172a", marginTop: "4px" }}>
            {linhaBalanco.totalLajes} pavimentos
          </div>
          <small style={{ color: "#64748b", fontSize: "11.5px" }}>Do subsolo inferior ao barrilete</small>
        </div>

        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "16px" }}>
          <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b" }}>Prazo Executivo Estrutura:</span>
          <div style={{ fontSize: "20px", fontWeight: 900, color: "#2563eb", marginTop: "4px" }}>
            {linhaBalanco.mesesEstimados} meses
          </div>
          <small style={{ color: "#2563eb", fontSize: "11.5px" }}>
            {linhaBalanco.diasUteisTotais} dias úteis totais
          </small>
        </div>

        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "16px" }}>
          <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b" }}>Concreto Bombeado Total:</span>
          <div style={{ fontSize: "20px", fontWeight: 900, color: "#059669", marginTop: "4px" }}>
            {fmtNumero(areas.volumeConcretoM3)} m³
          </div>
          <small style={{ color: "#059669", fontSize: "11.5px" }}>FCK 40 MPa · Bomba Schwing 36m</small>
        </div>
      </div>

      {/* 3. DIAGRAMA VISUAL DE LINHA DE BALANÇO (LOB) */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "14px",
          padding: "20px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <div>
            <h3 style={{ margin: 0, fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>
              Diagrama de Fluxo Rítmico das Equipes (Line of Balance)
            </h3>
            <span style={{ fontSize: "12px", color: "#64748b" }}>
              Avanço paralelo contínuo entre frentes de serviço sem ociosidade nem colisão de equipes
            </span>
          </div>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            {frentesServico.map((f) => (
              <span
                key={f.id}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  fontSize: "11px",
                  color: "#334155",
                  fontWeight: 600,
                }}
              >
                <span style={{ width: "8px", height: "8px", borderRadius: "2px", background: f.cor }} />
                {f.nome} ({f.avanco}%)
              </span>
            ))}
          </div>
        </div>

        {/* Gráfico SVG Linha de Balanço Minimalista */}
        <div
          style={{
            background: "#f8fafc",
            borderRadius: "10px",
            border: "1px solid #e2e8f0",
            padding: "16px",
            overflowX: "auto",
          }}
        >
          <svg
            role="img"
            aria-label="Diagrama da Linha de Balanço"
            viewBox="0 0 800 240"
            style={{ width: "100%", height: "240px", display: "block" }}
          >
            {/* Grade de fundo */}
            <defs>
              <pattern id="gridLOB" width="40" height="30" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 30" fill="none" stroke="#e2e8f0" strokeWidth="0.8" />
              </pattern>
            </defs>
            <rect width="800" height="240" fill="url(#gridLOB)" />

            {/* Eixo Y: Pavimentos */}
            <line x1="60" y1="20" x2="60" y2="210" stroke="#94a3b8" strokeWidth="1.5" />
            <text x="15" y="30" fill="#475569" fontSize="10" fontWeight="bold">
              +18 Barrilete
            </text>
            <text x="15" y="115" fill="#475569" fontSize="10" fontWeight="bold">
              +8 Tipo
            </text>
            <text x="15" y="180" fill="#475569" fontSize="10" fontWeight="bold">
              +0 Térreo
            </text>
            <text x="15" y="210" fill="#475569" fontSize="10" fontWeight="bold">
              -2 Subsolo
            </text>

            {/* Eixo X: Tempo em Meses */}
            <line x1="60" y1="210" x2="780" y2="210" stroke="#94a3b8" strokeWidth="1.5" />
            {[0, 2, 4, 6, 8, 10, 12, 14, 16, 18].map((m, i) => (
              <g key={m}>
                <line x1={80 + i * 38} y1="210" x2={80 + i * 38} y2="215" stroke="#94a3b8" strokeWidth="1" />
                <text x={75 + i * 38} y="228" fill="#64748b" fontSize="9">
                  Mês {m}
                </text>
              </g>
            ))}

            {/* 1. Linha de Estrutura (Lajes) */}
            <path
              d="M 80 205 L 120 180 L 340 30"
              fill="none"
              stroke="#E0531A"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            {/* Ponto atual de avanço da estrutura */}
            <circle cx="250" cy="95" r="5" fill="#E0531A" stroke="#ffffff" strokeWidth="2" />
            <text x="260" y="92" fill="#c2410c" fontSize="10" fontWeight="bold">
              Laje 10 em Execução (65%)
            </text>

            {/* 2. Linha de Alvenarias */}
            <path
              d="M 160 205 L 190 180 L 410 30"
              fill="none"
              stroke="#f59e0b"
              strokeWidth="2.5"
              strokeDasharray="4,2"
            />

            {/* 3. Linha de Instalações */}
            <path d="M 210 205 L 240 180 L 460 30" fill="none" stroke="#0284c7" strokeWidth="2.5" />

            {/* 4. Linha de Revestimentos */}
            <path
              d="M 270 205 L 300 180 L 520 30"
              fill="none"
              stroke="#10b981"
              strokeWidth="2.5"
              strokeDasharray="5,3"
            />

            {/* 5. Linha de Esquadrias e Pintura */}
            <path d="M 330 205 L 360 180 L 580 30" fill="none" stroke="#8b5cf6" strokeWidth="2.5" />
          </svg>
        </div>
      </div>

      {/* 4. GRID DE TABELA DE LAJES + ELEVAÇÃO DA TORRE */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.2fr 0.8fr",
          gap: "24px",
          alignItems: "flex-start",
        }}
      >
        {/* TABELA DETALHADA PAVIMENTO A PAVIMENTO */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "14px",
            padding: "20px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
            <h3 style={{ margin: 0, fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>
              Acompanhamento Físico de Lajes por Pavimento
            </h3>
            <span style={{ fontSize: "11px", color: "#64748b" }}>NBR 6118 / NBR 14931</span>
          </div>

          <div style={{ maxHeight: "520px", overflowY: "auto", border: "1px solid #e2e8f0", borderRadius: "10px" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
              <thead style={{ position: "sticky", top: 0, background: "#f8fafc", zIndex: 2 }}>
                <tr style={{ textAlign: "left", color: "#475569", borderBottom: "1px solid #e2e8f0" }}>
                  <th style={{ padding: "8px 12px" }}>Nível</th>
                  <th style={{ padding: "8px 12px" }}>Pavimento</th>
                  <th style={{ padding: "8px 12px" }}>Cota Altimétrica</th>
                  <th style={{ padding: "8px 12px" }}>Volume Concreto</th>
                  <th style={{ padding: "8px 12px" }}>Resistência</th>
                  <th style={{ padding: "8px 12px" }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {linhaBalanco.lajes.map((laje, idx) => (
                  <tr
                    key={laje.nivel}
                    style={{
                      borderBottom: "1px solid #f1f5f9",
                      background: idx % 2 === 0 ? "#ffffff" : "#fbfcfd",
                    }}
                  >
                    <td style={{ padding: "8px 12px", fontFamily: "monospace", fontWeight: 800, color: "#0f172a" }}>
                      {laje.nivel >= 0 ? `+${laje.nivel}` : laje.nivel}
                    </td>
                    <td style={{ padding: "8px 12px", fontWeight: 600, color: "#1e293b" }}>{laje.rotulo}</td>
                    <td style={{ padding: "8px 12px", color: "#64748b", fontFamily: "monospace" }}>
                      +{laje.cotaMetros.toFixed(1)}m
                    </td>
                    <td style={{ padding: "8px 12px", fontFamily: "monospace", fontWeight: 700 }}>
                      {laje.volumeM3} m³
                    </td>
                    <td style={{ padding: "8px 12px", color: "#475569" }}>fck {laje.fck} MPa</td>
                    <td style={{ padding: "8px 12px" }}>
                      {laje.status === "concluido" && (
                        <span
                          style={{
                            background: "#dcfce7",
                            color: "#15803d",
                            padding: "2px 8px",
                            borderRadius: "4px",
                            fontSize: "11px",
                            fontWeight: 700,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          <CheckCircle2 size={12} /> Concretado
                        </span>
                      )}
                      {laje.status === "em_execucao" && (
                        <span
                          style={{
                            background: "#fef3c7",
                            color: "#b45309",
                            padding: "2px 8px",
                            borderRadius: "4px",
                            fontSize: "11px",
                            fontWeight: 700,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          <Activity size={12} /> Em Armação
                        </span>
                      )}
                      {laje.status === "programado" && (
                        <span
                          style={{
                            background: "#f1f5f9",
                            color: "#64748b",
                            padding: "2px 8px",
                            borderRadius: "4px",
                            fontSize: "11px",
                          }}
                        >
                          Programado
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* CORTE VERTICAL ESQUEMÁTICO */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "14px",
            padding: "20px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
          }}
        >
          <h3 style={{ margin: "0 0 6px 0", fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>
            Corte Esquemático da Torre em Elevação
          </h3>
          <span style={{ fontSize: "12px", color: "#64748b", display: "block", marginBottom: "14px" }}>
            Visualização simplificada do avanço físico de lajes
          </span>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "3px",
              background: "#0b192c",
              padding: "14px",
              borderRadius: "10px",
              maxHeight: "520px",
              overflowY: "auto",
            }}
          >
            {[...linhaBalanco.lajes].reverse().map((laje) => {
              const cor =
                laje.status === "concluido" ? "#10b981" : laje.status === "em_execucao" ? "#f59e0b" : "#334155";
              return (
                <div
                  key={laje.nivel}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    background: "rgba(255, 255, 255, 0.05)",
                    padding: "6px 10px",
                    borderRadius: "4px",
                    borderLeft: `4px solid ${cor}`,
                  }}
                >
                  <span style={{ color: "#94a3b8", fontFamily: "monospace", fontSize: "11px", width: "30px" }}>
                    {laje.nivel >= 0 ? `+${laje.nivel}` : laje.nivel}
                  </span>
                  <span style={{ color: "#f8fafc", fontSize: "11.5px", fontWeight: 600, flex: 1 }}>{laje.rotulo}</span>
                  <span style={{ color: cor, fontSize: "11px", fontWeight: 700 }}>
                    {laje.status === "concluido" ? "100%" : laje.status === "em_execucao" ? "45%" : "0%"}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
export default AbaLinhaBalanco;

import { Cpu, FileCheck } from "lucide-react";
import TorreCanvasIsometria from "./TorreCanvasIsometria";
import type { CalculosAreas, CalculosLinhaBalanco, TipologiaPredial } from "./tipos-prediais";

interface PropsAbaBimRaioX {
  tipologia: TipologiaPredial;
  numPavimentos: number;
  numSubsolos: number;
  pavimentoSelecionado: number;
  setPavimentoSelecionado: (p: number) => void;
  linhaBalanco: CalculosLinhaBalanco;
  areas: CalculosAreas;
}

export function AbaBimRaioX({
  tipologia: _tipologia,
  numPavimentos,
  numSubsolos,
  pavimentoSelecionado,
  setPavimentoSelecionado,
  linhaBalanco,
  areas: _areas,
}: PropsAbaBimRaioX) {
  // Laje atualmente selecionada
  const fallbackLaje = linhaBalanco.lajes[0] ?? {
    nivel: 0,
    rotulo: "Térreo",
    cotaMetros: 0,
    status: "concluido" as const,
    volumeM3: 160,
    fck: 40,
    pesoAcoTon: 15.6,
  };
  const lajeAtiva =
    linhaBalanco.lajes.find((l) => l.nivel === pavimentoSelecionado) ??
    linhaBalanco.lajes[Math.min(8, linhaBalanco.lajes.length - 1)] ??
    fallbackLaje;

  // Cálculo de unidades e métricas específicas do pavimento selecionado
  const isSubsolo = lajeAtiva.nivel < 0;
  const isTerreo = lajeAtiva.nivel === 0;
  const isAtico = lajeAtiva.nivel > numPavimentos;
  const isCobertura = lajeAtiva.nivel === numPavimentos;

  const fckProjeto = lajeAtiva.fck;
  const volumeConcreto = lajeAtiva.volumeM3;
  const pesoAcoTon = Number((lajeAtiva.pesoAcoTon || volumeConcreto * 0.098).toFixed(1));

  // Simulador de maturidade IoT
  const tempConcreto = 31.8; // Clima típico de Tangará da Serra
  const fckEstimadoSensor = lajeAtiva.status === "concluido" ? fckProjeto * 1.06 : fckProjeto * 0.72;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* 1. HEADER DO RAIO-X BIM */}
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
          gap: "16px",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
            <span
              style={{
                background: "#0284c7",
                color: "#ffffff",
                fontSize: "10px",
                fontWeight: 800,
                padding: "2px 8px",
                borderRadius: "4px",
                textTransform: "uppercase",
              }}
            >
              BIM 4D & IoT Canteiro
            </span>
            <span style={{ fontSize: "12px", color: "#64748b" }}>
              Inspeção Pavimento a Pavimento · Qualidade NBR 14931 & PBQP-H
            </span>
          </div>
          <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 800, color: "#0f172a" }}>
            Raio-X Estrutural & Fatiamento da Torre
          </h2>
        </div>

        {/* Status Global da Torre */}
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div style={{ textAlign: "right", fontSize: "11px" }}>
            <span style={{ color: "#64748b" }}>Avanço Estrutural Global:</span>
            <div style={{ fontSize: "16px", fontWeight: 800, color: "#059669" }}>65% Concretado</div>
          </div>
          <span
            style={{
              background: "#dcfce7",
              color: "#15803d",
              border: "1px solid #86efac",
              padding: "4px 10px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: 800,
            }}
          >
            Laje Ativa: {lajeAtiva.rotulo}
          </span>
        </div>
      </div>

      {/* 2. GRID PRINCIPAL: 3D CANVAS + LISTA DE ANDARES + FICHA TÉCNICA */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "360px 1fr",
          gap: "24px",
          alignItems: "flex-start",
        }}
      >
        {/* COLUNA ESQUERDA: CANVAS 3D + SELETOR DE NÍVEL */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <TorreCanvasIsometria
            numPavimentos={numPavimentos}
            numSubsolos={numSubsolos}
            pavimentoSelecionado={pavimentoSelecionado}
            onSelecionarPavimento={setPavimentoSelecionado}
            lajes={linhaBalanco.lajes}
          />

          {/* LISTA RÁPIDA DE PAVIMENTOS SELECIONÁVEIS */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "14px",
              padding: "16px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
            }}
          >
            <span
              style={{
                fontSize: "11px",
                fontWeight: 800,
                color: "#64748b",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
                display: "block",
                marginBottom: "10px",
              }}
            >
              Selecione o Andar para Raio-X:
            </span>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "4px",
                maxHeight: "360px",
                overflowY: "auto",
                paddingRight: "4px",
              }}
            >
              {[...linhaBalanco.lajes].reverse().map((l) => {
                const isSel = l.nivel === pavimentoSelecionado;
                return (
                  <button
                    key={l.nivel}
                    type="button"
                    onClick={() => setPavimentoSelecionado(l.nivel)}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      border: isSel ? "1.5px solid #E0531A" : "1px solid #f1f5f9",
                      background: isSel ? "#fff7ed" : "#ffffff",
                      cursor: "pointer",
                      textAlign: "left",
                      transition: "all 0.1s ease",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span
                        style={{
                          fontFamily: "monospace",
                          fontWeight: 800,
                          fontSize: "11px",
                          color: isSel ? "#c2410c" : "#475569",
                          width: "28px",
                        }}
                      >
                        {l.nivel >= 0 ? `+${l.nivel}` : l.nivel}
                      </span>
                      <span style={{ fontSize: "12px", fontWeight: isSel ? 700 : 500, color: "#0f172a" }}>
                        {l.rotulo}
                      </span>
                    </div>

                    <span
                      style={{
                        fontSize: "10px",
                        background:
                          l.status === "concluido" ? "#dcfce7" : l.status === "em_execucao" ? "#fef3c7" : "#f1f5f9",
                        color:
                          l.status === "concluido" ? "#166534" : l.status === "em_execucao" ? "#b45309" : "#64748b",
                        padding: "1px 6px",
                        borderRadius: "4px",
                        fontWeight: 700,
                      }}
                    >
                      {l.status === "concluido" ? "Concretado" : l.status === "em_execucao" ? "Armação" : "Programado"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* COLUNA DIREITA: FICHA TÉCNICA DO PAVIMENTO SELECIONADO */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* CARTÃO PRINCIPAL DO ANDAR */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "14px",
              padding: "24px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                marginBottom: "18px",
                paddingBottom: "16px",
                borderBottom: "1px solid #f1f5f9",
                flexWrap: "wrap",
                gap: "12px",
              }}
            >
              <div>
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
                  Cota Altimétrica: +{lajeAtiva.cotaMetros.toFixed(1)} m
                </span>
                <h3 style={{ margin: "8px 0 2px 0", fontSize: "20px", fontWeight: 800, color: "#0f172a" }}>
                  {lajeAtiva.rotulo}
                </h3>
                <span style={{ fontSize: "12px", color: "#64748b" }}>
                  {isSubsolo
                    ? "Subsolo de Garagens e Vagas Demarcadas"
                    : isTerreo
                      ? "Hall Nobre Pé-Direito Duplo · Portaria Blindada · Pilotis"
                      : isCobertura
                        ? "Rooftop Gourmet com Churrasqueira, Piscina & Deck Panorâmico"
                        : isAtico
                          ? "Barrilete Técnico, Casa de Máquinas e Reservatório Superior"
                          : `Pavimento Tipo Residencial · 4 Apartamentos (Unidades ${lajeAtiva.nivel}01, ${lajeAtiva.nivel}02, ${lajeAtiva.nivel}03, ${lajeAtiva.nivel}04)`}
                </span>
              </div>

              <div style={{ textAlign: "right" }}>
                <span style={{ fontSize: "11px", color: "#64748b" }}>Status Construtivo:</span>
                <div style={{ fontSize: "14px", fontWeight: 800, color: "#059669" }}>
                  {lajeAtiva.status === "concluido"
                    ? "✓ 100% Concretado"
                    : lajeAtiva.status === "em_execucao"
                      ? "● 45% Em Armação & Fôrmas"
                      : "○ Programado"}
                </div>
              </div>
            </div>

            {/* ESPECIFICAÇÕES ESTRUTURAIS DO ANDAR */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: "12px",
                marginBottom: "20px",
              }}
            >
              <div style={{ background: "#f8fafc", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: "11px", color: "#64748b", fontWeight: 700 }}>Volume Concreto Laje:</span>
                <div style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a", marginTop: "2px" }}>
                  {volumeConcreto} m³
                </div>
                <small style={{ color: "#64748b", fontSize: "10.5px" }}>fck {fckProjeto} MPa Usinado Bombeado</small>
              </div>

              <div style={{ background: "#f8fafc", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: "11px", color: "#64748b", fontWeight: 700 }}>Armadura CA-50 / CA-60:</span>
                <div style={{ fontSize: "18px", fontWeight: 800, color: "#E0531A", marginTop: "2px" }}>
                  {pesoAcoTon} toneladas
                </div>
                <small style={{ color: "#E0531A", fontSize: "10.5px" }}>Corte e dobra Gerdau Tangará</small>
              </div>

              <div style={{ background: "#f8fafc", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: "11px", color: "#64748b", fontWeight: 700 }}>Espessura da Laje:</span>
                <div style={{ fontSize: "18px", fontWeight: 800, color: "#2563eb", marginTop: "2px" }}>
                  {isSubsolo ? "20 cm" : "18 cm"}
                </div>
                <small style={{ color: "#2563eb", fontSize: "10.5px" }}>Maciça Protendida Não-Aderente</small>
              </div>

              <div style={{ background: "#f8fafc", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: "11px", color: "#64748b", fontWeight: 700 }}>Área de Fôrmas:</span>
                <div style={{ fontSize: "18px", fontWeight: 800, color: "#059669", marginTop: "2px" }}>
                  {Math.round(volumeConcreto * 12.2)} m²
                </div>
                <small style={{ color: "#059669", fontSize: "10.5px" }}>Compensado Plastificado 18mm</small>
              </div>
            </div>

            {/* SENSOR IOT DE MATURIDADE DO CONCRETO */}
            <div
              style={{
                background: "#f0fdf4",
                border: "1px solid #bbf7d0",
                borderRadius: "10px",
                padding: "16px",
                marginBottom: "20px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "8px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <Cpu size={16} color="#16a34a" />
                  <strong style={{ fontSize: "13px", color: "#14532d" }}>
                    Sensor IoT de Maturidade & Cura Térmica (NBR 6118 / ASTM C1074)
                  </strong>
                </div>
                <span
                  style={{
                    background: "#dcfce7",
                    color: "#166534",
                    fontSize: "11px",
                    fontWeight: 700,
                    padding: "2px 8px",
                    borderRadius: "4px",
                  }}
                >
                  Conexão Sem Fio Ativa
                </span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "10px", fontSize: "12px" }}>
                <div>
                  <span style={{ color: "#166534" }}>Temperatura da Laje:</span>
                  <div style={{ fontSize: "16px", fontWeight: 800, color: "#14532d" }}>{tempConcreto}°C</div>
                </div>
                <div>
                  <span style={{ color: "#166534" }}>Resistência Estimada:</span>
                  <div style={{ fontSize: "16px", fontWeight: 800, color: "#14532d" }}>
                    {fckEstimadoSensor.toFixed(1)} MPa
                  </div>
                </div>
                <div>
                  <span style={{ color: "#166534" }}>Desforma Segura:</span>
                  <div style={{ fontSize: "16px", fontWeight: 800, color: "#15803d" }}>✓ Autorizada</div>
                </div>
              </div>
            </div>

            {/* FICHA DE INSPEÇÃO DE SERVIÇO (FVS NBR 14931) */}
            <div style={{ borderTop: "1px solid #f1f5f9", paddingTop: "16px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
                <FileCheck size={16} color="#0f172a" />
                <strong style={{ fontSize: "13px", color: "#0f172a" }}>
                  Ficha de Verificação de Serviço (FVS) · Qualidade PBQP-H
                </strong>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", fontSize: "12px" }}>
                {[
                  { item: "Locação e prumo de pilares e caixas de escada", status: "Aprovado" },
                  { item: "Cobrimento de armaduras com espaçadores plásticos (25mm)", status: "Aprovado" },
                  { item: "Embutimento de eletrodutos tigreflex e caixas 4x2", status: "Aprovado" },
                  { item: "Slump test do concreto usinado recebido em canteiro (12 ± 2 cm)", status: "Aprovado" },
                  { item: "Aplicação de desmoldante vegetal e estanqueidade das formas", status: "Aprovado" },
                  { item: "Moldagem de 6 corpos de prova para ensaio aos 3, 7 e 28 dias", status: "Aprovado" },
                ].map((fvs) => (
                  <div
                    key={fvs.item}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      background: "#f8fafc",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      border: "1px solid #e2e8f0",
                    }}
                  >
                    <span style={{ color: "#334155" }}>{fvs.item}</span>
                    <span style={{ color: "#15803d", fontWeight: 700, fontSize: "11px" }}>✓ {fvs.status}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
export default AbaBimRaioX;

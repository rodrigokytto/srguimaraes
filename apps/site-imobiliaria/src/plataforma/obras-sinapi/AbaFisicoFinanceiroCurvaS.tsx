import { Download } from "lucide-react";
import { useMemo, useState } from "react";
import { parsearDataBr } from "./motorIaPrazosCronograma";
import type { ObraConstrucao, PeriodoFisicoFinanceiro } from "./tiposObrasSinapi";

interface Props {
  obra: ObraConstrucao;
}

export default function AbaFisicoFinanceiroCurvaS({ obra }: Props) {
  const [_visaoModo, _setVisaoModo] = useState<"mensal" | "quinzenal">("mensal");
  const [_etapaSelecionada, _setEtapaSelecionada] = useState<string>("todas");

  const _servicos = obra.servicosTecnicos || [];
  const bac = obra.custoOrcadoSinapi || 1;
  const cr = obra.custoRealizado || 0;
  const avancoFisicoReal = obra.percentualConcluido;
  const avancoFisicoPrevisto = obra.percentualPrevisto;

  // Análise de Valor Agregado (EVM)
  const vp = (bac * avancoFisicoPrevisto) / 100;
  const va = (bac * avancoFisicoReal) / 100;
  const _vpr = va - vp; // Variação de Prazo (R$)
  const _vc = va - cr; // Variação de Custo (R$)
  const idp = vp > 0 ? va / vp : 1.0;
  const idc = cr > 0 ? va / cr : 1.0;
  const _eac = idc > 0 ? bac / idc : bac;
  const saldoARealizar = Math.max(0, bac - cr);

  // Calcula intervalo e períodos físicos-financeiros mensais da obra
  const periodosCalculados: PeriodoFisicoFinanceiro[] = useMemo(() => {
    const dIni = parsearDataBr(obra.dataInicio || "01/09/2026");
    const dFim = parsearDataBr(obra.previsaoTermino || "30/11/2026");

    const totalMeses = Math.max(
      3,
      (dFim.getFullYear() - dIni.getFullYear()) * 12 + (dFim.getMonth() - dIni.getMonth()) + 1,
    );

    const lista: PeriodoFisicoFinanceiro[] = [];
    let acumuladoPrev = 0;
    let acumuladoReal = 0;
    let acumuladoValorPrev = 0;
    let acumuladoValorReal = 0;

    for (let i = 0; i < totalMeses; i++) {
      const dataCur = new Date(dIni.getFullYear(), dIni.getMonth() + i, 1);
      const mesNome = dataCur
        .toLocaleDateString("pt-BR", { month: "short", year: "2-digit" })
        .toUpperCase()
        .replace(".", "");

      // Distribuição gaussiana / curva S padrão da construção civil
      const progressoNorm = (i + 1) / totalMeses;
      const pesoPeriodo = Math.sin(progressoNorm * Math.PI) + 0.3;
      const somaPesosAprox = totalMeses * 0.9;
      const prevMesPct = Number(((pesoPeriodo / somaPesosAprox) * 100).toFixed(1));

      acumuladoPrev = Math.min(100, Number((acumuladoPrev + prevMesPct).toFixed(1)));
      if (i === totalMeses - 1) acumuladoPrev = 100;

      // Realizado histórico até o ponto atual da obra
      let realMesPct = 0;
      if (i === 0) {
        realMesPct = Number((avancoFisicoReal * 0.35).toFixed(1));
      } else if (i === 1) {
        realMesPct = Number((avancoFisicoReal * 0.45).toFixed(1));
      } else if (i === 2) {
        realMesPct = Number((avancoFisicoReal - avancoFisicoReal * 0.8).toFixed(1));
      } else if (acumuladoReal < avancoFisicoReal) {
        realMesPct = Math.max(0, Number((avancoFisicoReal - acumuladoReal).toFixed(1)));
      }

      acumuladoReal = Math.min(avancoFisicoReal, Number((acumuladoReal + realMesPct).toFixed(1)));

      const valorPrevMes = Math.round((bac * prevMesPct) / 100);
      acumuladoValorPrev += valorPrevMes;

      const valorRealMes = i < 3 ? Math.round((cr * realMesPct) / Math.max(1, avancoFisicoReal)) : 0;
      acumuladoValorReal += valorRealMes;

      lista.push({
        mesAno: mesNome,
        numeroMes: i + 1,
        previstoMesPct: prevMesPct,
        previstoAcumPct: acumuladoPrev,
        realizadoMesPct: realMesPct,
        realizadoAcumPct: acumuladoReal,
        valorPrevistoMes: valorPrevMes,
        valorPrevistoAcum: Math.min(bac, acumuladoValorPrev),
        valorRealizadoMes: valorRealMes,
        valorRealizadoAcum: Math.min(cr, acumuladoValorReal),
        saldoMes: Math.max(0, valorPrevMes - valorRealMes),
      });
    }

    return lista;
  }, [obra, bac, cr, avancoFisicoReal]);

  // Lista de etapas para filtro
  const _etapasObra = obra.etapas || [];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* CABEÇALHO MINIMALISTA GUIMARÃES CONSTRUTORA */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          padding: "20px 24px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: 16,
            marginBottom: 16,
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  padding: "3px 10px",
                  borderRadius: 6,
                  background: "#fff7ed",
                  color: "#e0531a",
                  border: "1px solid #fed7aa",
                }}
              >
                CRONOGRAMA FÍSICO-FINANCEIRO & CURVA S
              </span>
              <span style={{ fontSize: 13, color: "#64748b", fontWeight: 600 }}>
                {obra.nome} · ART {obra.artNumero || "Padrão CREA-MT"}
              </span>
            </div>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "#0f172a" }}>
              Desembolso Planejado vs Realizado & Análise de Valor Agregado (EVM)
            </h2>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {/* IDP */}
            <div
              style={{
                background: idp >= 1.0 ? "#f0fdf4" : "#fffbeb",
                border: `1px solid ${idp >= 1.0 ? "#bbf7d0" : "#fde68a"}`,
                borderRadius: 8,
                padding: "8px 14px",
                minWidth: 140,
              }}
            >
              <span style={{ fontSize: 10, color: "#64748b", display: "block", fontWeight: 700 }}>
                ÍNDICE DE PRAZO (IDP)
              </span>
              <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                <strong style={{ fontSize: 18, color: idp >= 1.0 ? "#16a34a" : "#d97706" }}>{idp.toFixed(2)}</strong>
                <span style={{ fontSize: 11, fontWeight: 700, color: idp >= 1.0 ? "#16a34a" : "#d97706" }}>
                  {idp >= 1.0 ? "No Prazo / Adiantada" : "Atenção Prazo"}
                </span>
              </div>
            </div>

            {/* IDC */}
            <div
              style={{
                background: idc >= 1.0 ? "#f0fdf4" : "#fef2f2",
                border: `1px solid ${idc >= 1.0 ? "#bbf7d0" : "#fecaca"}`,
                borderRadius: 8,
                padding: "8px 14px",
                minWidth: 140,
              }}
            >
              <span style={{ fontSize: 10, color: "#64748b", display: "block", fontWeight: 700 }}>
                ÍNDICE DE CUSTO (IDC)
              </span>
              <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                <strong style={{ fontSize: 18, color: idc >= 1.0 ? "#16a34a" : "#dc2626" }}>{idc.toFixed(2)}</strong>
                <span style={{ fontSize: 11, fontWeight: 700, color: idc >= 1.0 ? "#16a34a" : "#dc2626" }}>
                  {idc >= 1.0 ? "Econômica" : "Sobrecusto"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* MÉTRICAS DE ENGENHARIA FINANCEIRA */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: 12,
            paddingTop: 16,
            borderTop: "1px solid #f1f5f9",
          }}
        >
          <div style={{ padding: "10px 14px", background: "#f8fafc", borderRadius: 8, border: "1px solid #e2e8f0" }}>
            <span style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>Orçamento Total (BAC):</span>
            <div style={{ fontSize: 17, fontWeight: 800, color: "#0f172a" }}>
              {bac.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </div>
          </div>
          <div style={{ padding: "10px 14px", background: "#eff6ff", borderRadius: 8, border: "1px solid #bfdbfe" }}>
            <span style={{ fontSize: 11, color: "#1d4ed8", fontWeight: 600 }}>Valor Planejado (VP):</span>
            <div style={{ fontSize: 17, fontWeight: 800, color: "#1e40af" }}>
              {vp.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </div>
          </div>
          <div style={{ padding: "10px 14px", background: "#f0fdf4", borderRadius: 8, border: "1px solid #bbf7d0" }}>
            <span style={{ fontSize: 11, color: "#166534", fontWeight: 600 }}>Valor Agregado (VA):</span>
            <div style={{ fontSize: 17, fontWeight: 800, color: "#16a34a" }}>
              {va.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </div>
          </div>
          <div style={{ padding: "10px 14px", background: "#fff7ed", borderRadius: 8, border: "1px solid #fed7aa" }}>
            <span style={{ fontSize: 11, color: "#c2410c", fontWeight: 600 }}>Custo Real Medido (CR):</span>
            <div style={{ fontSize: 17, fontWeight: 800, color: "#e0531a" }}>
              {cr.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </div>
          </div>
          <div style={{ padding: "10px 14px", background: "#f8fafc", borderRadius: 8, border: "1px solid #e2e8f0" }}>
            <span style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>Saldo a Realizar:</span>
            <div style={{ fontSize: 17, fontWeight: 800, color: "#334155" }}>
              {saldoARealizar.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </div>
          </div>
        </div>
      </div>

      {/* GRÁFICO DINÂMICO DA CURVA S (SVG) */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          padding: 24,
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        }}
      >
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
          <div>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0b192c" }}>
              Curva S Físico-Financeira: Planejado vs Realizado vs Projeção IA
            </h3>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "#64748b" }}>
              Trajetória acumulada do avanço físico e desembolso orçamentário ao longo dos meses de obra.
            </p>
          </div>

          {/* LEGENDA DA CURVA S */}
          <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 12, fontWeight: 700 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 18, height: 4, background: "#0b192c", borderRadius: 2 }} />
              <span style={{ color: "#0b192c" }}>Planejado (Linha de Base)</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 18, height: 4, background: "#e0531a", borderRadius: 2 }} />
              <span style={{ color: "#e0531a" }}>Realizado Medido</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 18, height: 3, borderTop: "3px dashed #10b981" }} />
              <span style={{ color: "#059669" }}>Projeção IA Término</span>
            </div>
          </div>
        </div>

        {/* CONTAINER SVG DA CURVA S */}
        <div
          style={{
            position: "relative",
            width: "100%",
            height: 260,
            background: "#f8fafc",
            borderRadius: 8,
            padding: "10px 20px",
          }}
        >
          <svg
            role="img"
            aria-label="Curva S Físico-Financeira"
            viewBox="0 0 800 220"
            style={{ width: "100%", height: "100%", overflow: "visible" }}
          >
            <title>Curva S Físico-Financeira</title>
            {/* Linhas de Grade Horizontal (0%, 25%, 50%, 75%, 100%) */}
            {[0, 25, 50, 75, 100].map((pct) => {
              const y = 200 - pct * 1.8;
              return (
                <g key={pct}>
                  <line x1="40" y1={y} x2="780" y2={y} stroke="#e2e8f0" strokeDasharray="3,3" />
                  <text x="32" y={y + 4} fill="#94a3b8" fontSize="10" textAnchor="end" fontWeight="600">
                    {pct}%
                  </text>
                </g>
              );
            })}

            {/* Traçado Curva Planejada (Azul Marinho) */}
            {(() => {
              const pontos = periodosCalculados.map((p, idx) => {
                const x = 50 + (idx / Math.max(1, periodosCalculados.length - 1)) * 710;
                const y = 200 - p.previstoAcumPct * 1.8;
                return `${x},${y}`;
              });
              const d = `M 50,200 L ${pontos.join(" L ")}`;
              return (
                <path
                  d={d}
                  fill="none"
                  stroke="#0b192c"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              );
            })()}

            {/* Traçado Curva Realizada (Cobre Guimarães) */}
            {(() => {
              const pontosReais = periodosCalculados
                .filter((p) => p.realizadoAcumPct > 0 || p.numeroMes === 1)
                .map((p, _idx, _arr) => {
                  const x = 50 + ((p.numeroMes - 1) / Math.max(1, periodosCalculados.length - 1)) * 710;
                  const y = 200 - p.realizadoAcumPct * 1.8;
                  return `${x},${y}`;
                });
              if (pontosReais.length === 0) return null;
              const d = `M 50,200 L ${pontosReais.join(" L ")}`;
              return (
                <g>
                  <path
                    d={d}
                    fill="none"
                    stroke="#e0531a"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {pontosReais.map((pt, i) => {
                    const [px, py] = pt.split(",");
                    return <circle key={i} cx={px} cy={py} r="5" fill="#e0531a" stroke="#ffffff" strokeWidth="2" />;
                  })}
                </g>
              );
            })()}

            {/* Projeção IA Pontilhada da Curva Realizada até o Término */}
            {(() => {
              const ultimoRealIdx = periodosCalculados.findIndex((p) => p.realizadoAcumPct >= avancoFisicoReal);
              if (ultimoRealIdx === -1) return null;
              const xStart = 50 + (ultimoRealIdx / Math.max(1, periodosCalculados.length - 1)) * 710;
              const yStart = 200 - avancoFisicoReal * 1.8;
              const xEnd = 760;
              const yEnd = 200 - 180; // 100%
              return (
                <line
                  x1={xStart}
                  y1={yStart}
                  x2={xEnd}
                  y2={yEnd}
                  stroke="#10b981"
                  strokeWidth="2.5"
                  strokeDasharray="5,5"
                />
              );
            })()}

            {/* Rótulos do Eixo X (Meses) */}
            {periodosCalculados.map((p, idx) => {
              const x = 50 + (idx / Math.max(1, periodosCalculados.length - 1)) * 710;
              return (
                <text key={p.mesAno} x={x} y="218" fill="#475569" fontSize="11" textAnchor="middle" fontWeight="700">
                  {p.mesAno}
                </text>
              );
            })}
          </svg>
        </div>
      </div>

      {/* TABELA DETALHADA DO CRONOGRAMA FÍSICO-FINANCEIRO */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          overflow: "hidden",
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        }}
      >
        <div
          style={{
            padding: "16px 20px",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            background: "#f8fafc",
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0b192c" }}>
              Quadro Matricial Físico-Financeiro (Mês a Mês)
            </h3>
            <p style={{ margin: "2px 0 0", fontSize: 12, color: "#64748b" }}>
              Desembolsos previstos, medições realizadas e saldo residual auditado pelo CREA-MT.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              const cabecalho =
                "Mês;Previsto Mês (%);Previsto Acum (%);Realizado Mês (%);Realizado Acum (%);Valor Previsto (R$);Valor Realizado (R$);Saldo (R$)";
              const linhas = periodosCalculados.map((p) =>
                [
                  p.mesAno,
                  p.previstoMesPct,
                  p.previstoAcumPct,
                  p.realizadoMesPct,
                  p.realizadoAcumPct,
                  p.valorPrevistoMes,
                  p.valorRealizadoMes,
                  p.saldoMes,
                ].join(";"),
              );
              const blob = new Blob([`\uFEFF${[cabecalho, ...linhas].join("\n")}`], {
                type: "text/csv;charset=utf-8;",
              });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = `Cronograma_Fisico_Financeiro_${obra.nome.replace(/\s+/g, "_")}.csv`;
              a.click();
              URL.revokeObjectURL(url);
            }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "7px 14px",
              background: "#ffffff",
              border: "1px solid #cbd5e1",
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 700,
              color: "#0b192c",
              cursor: "pointer",
            }}
          >
            <Download size={14} /> Exportar CSV Físico-Financeiro
          </button>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
            <thead>
              <tr style={{ background: "#f1f5f9", borderBottom: "2px solid #cbd5e1", color: "#334155" }}>
                <th style={{ padding: "10px 14px", textAlign: "left", fontWeight: 800 }}>Mês / Período</th>
                <th style={{ padding: "10px 14px", textAlign: "center", fontWeight: 800 }}>% Físico Previsto</th>
                <th style={{ padding: "10px 14px", textAlign: "center", fontWeight: 800 }}>% Físico Acumulado</th>
                <th style={{ padding: "10px 14px", textAlign: "center", fontWeight: 800 }}>% Físico Realizado</th>
                <th style={{ padding: "10px 14px", textAlign: "center", fontWeight: 800 }}>% Real. Acumulado</th>
                <th style={{ padding: "10px 14px", textAlign: "right", fontWeight: 800 }}>Desembolso Previsto</th>
                <th style={{ padding: "10px 14px", textAlign: "right", fontWeight: 800 }}>Desembolso Realizado</th>
                <th style={{ padding: "10px 14px", textAlign: "right", fontWeight: 800 }}>Saldo do Mês</th>
              </tr>
            </thead>
            <tbody>
              {periodosCalculados.map((p, idx) => (
                <tr
                  key={p.mesAno}
                  style={{
                    borderBottom: "1px solid #e2e8f0",
                    background: idx % 2 === 0 ? "#ffffff" : "#f8fafc",
                  }}
                >
                  <td style={{ padding: "10px 14px", fontWeight: 800, color: "#0b192c" }}>
                    Mês {p.numeroMes} · {p.mesAno}
                  </td>
                  <td style={{ padding: "10px 14px", textAlign: "center", color: "#0284c7", fontWeight: 700 }}>
                    {p.previstoMesPct}%
                  </td>
                  <td style={{ padding: "10px 14px", textAlign: "center", color: "#0369a1", fontWeight: 800 }}>
                    {p.previstoAcumPct}%
                  </td>
                  <td
                    style={{
                      padding: "10px 14px",
                      textAlign: "center",
                      color: p.realizadoMesPct > 0 ? "#e0531a" : "#94a3b8",
                      fontWeight: 700,
                    }}
                  >
                    {p.realizadoMesPct > 0 ? `${p.realizadoMesPct}%` : "—"}
                  </td>
                  <td
                    style={{
                      padding: "10px 14px",
                      textAlign: "center",
                      color: p.realizadoAcumPct > 0 ? "#c2410c" : "#94a3b8",
                      fontWeight: 800,
                    }}
                  >
                    {p.realizadoAcumPct > 0 ? `${p.realizadoAcumPct}%` : "—"}
                  </td>
                  <td style={{ padding: "10px 14px", textAlign: "right", fontWeight: 600, color: "#0b192c" }}>
                    {p.valorPrevistoMes.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </td>
                  <td
                    style={{
                      padding: "10px 14px",
                      textAlign: "right",
                      fontWeight: 700,
                      color: p.valorRealizadoMes > 0 ? "#e0531a" : "#94a3b8",
                    }}
                  >
                    {p.valorRealizadoMes > 0
                      ? p.valorRealizadoMes.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
                      : "—"}
                  </td>
                  <td style={{ padding: "10px 14px", textAlign: "right", fontWeight: 600, color: "#059669" }}>
                    {p.saldoMes.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr style={{ background: "#0b192c", color: "#ffffff", fontWeight: 800, borderTop: "2px solid #000000" }}>
                <td style={{ padding: "12px 14px" }}>TOTAL CONSOLIDADO</td>
                <td style={{ padding: "12px 14px", textAlign: "center" }}>100%</td>
                <td style={{ padding: "12px 14px", textAlign: "center" }}>100%</td>
                <td style={{ padding: "12px 14px", textAlign: "center", color: "#fdba74" }}>{avancoFisicoReal}%</td>
                <td style={{ padding: "12px 14px", textAlign: "center", color: "#fdba74" }}>{avancoFisicoReal}%</td>
                <td style={{ padding: "12px 14px", textAlign: "right", color: "#38bdf8" }}>
                  {bac.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                </td>
                <td style={{ padding: "12px 14px", textAlign: "right", color: "#fdba74" }}>
                  {cr.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                </td>
                <td style={{ padding: "12px 14px", textAlign: "right", color: "#4ade80" }}>
                  {saldoARealizar.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}

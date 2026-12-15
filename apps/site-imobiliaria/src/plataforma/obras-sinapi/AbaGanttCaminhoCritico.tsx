import { AlertTriangle, CheckCircle2, Flame, Sparkles } from "lucide-react";
import { useMemo } from "react";
import { parsearDataBr } from "./motorIaPrazosCronograma";
import type { ObraConstrucao, ServicoTecnicoObra } from "./tiposObrasSinapi";

interface Props {
  obra: ObraConstrucao;
  onRecalcularPrazosIa: () => void;
}

export default function AbaGanttCaminhoCritico({ obra, onRecalcularPrazosIa }: Props) {
  const servicos = obra.servicosTecnicos || [];
  const iaInfo = obra.iaCronogramaInfo;

  // Calcula intervalo total de datas do projeto
  const { dataMin, dataMax, totalDias } = useMemo(() => {
    let min = parsearDataBr(obra.dataInicio || "01/09/2026");
    let max = parsearDataBr(obra.previsaoTermino || "30/11/2026");

    for (const s of servicos) {
      if (s.dataInicio) {
        const dIni = parsearDataBr(s.dataInicio);
        if (dIni < min) min = dIni;
      }
      if (s.dataFim) {
        const dFim = parsearDataBr(s.dataFim);
        if (dFim > max) max = dFim;
      }
    }

    const diffMs = Math.max(1, max.getTime() - min.getTime());
    const dias = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    return { dataMin: min, dataMax: max, totalDias: dias };
  }, [obra, servicos]);

  // Calcula percentual horizontal para a barra de cada serviço
  const calcularPosicaoBarra = (s: ServicoTecnicoObra) => {
    const dIni = s.dataInicio ? parsearDataBr(s.dataInicio) : dataMin;
    const dFim = s.dataFim ? parsearDataBr(s.dataFim) : dataMax;

    const offsetDias = Math.max(0, (dIni.getTime() - dataMin.getTime()) / (1000 * 60 * 60 * 24));
    const duracaoDias = Math.max(1, (dFim.getTime() - dIni.getTime()) / (1000 * 60 * 60 * 24) + 1);

    const leftPct = (offsetDias / totalDias) * 100;
    const widthPct = Math.max(2, (duracaoDias / totalDias) * 100);

    return {
      left: `${Math.min(95, leftPct)}%`,
      width: `${Math.min(100 - leftPct, widthPct)}%`,
    };
  };

  const mesesProjeto = useMemo(() => {
    const list: string[] = [];
    const cursor = new Date(dataMin.getTime());
    cursor.setDate(1);
    while (cursor <= dataMax) {
      list.push(cursor.toLocaleDateString("pt-BR", { month: "short", year: "2-digit" }).toUpperCase().replace(".", ""));
      cursor.setMonth(cursor.getMonth() + 1);
    }
    return list;
  }, [dataMin, dataMax]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* PAINEL DE INTELIGÊNCIA ARTIFICIAL: DIAGNÓSTICO DO CRONOGRAMA */}
      <div
        style={{
          background: "linear-gradient(135deg, #fffbeb 0%, #ffffff 100%)",
          border: "1px solid #fde68a",
          borderRadius: 12,
          padding: 20,
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 8,
                background: "#d97706",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#ffffff",
              }}
            >
              <Sparkles size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 800, color: "#92400e", margin: 0 }}>
                Diagnóstico de Produtividade & Prazos da IA Copiloto
              </h3>
              <p style={{ margin: "2px 0 0", color: "#b45309", fontSize: 13 }}>
                Cálculo paramétrico de durações, folgas de rede e identificação do Caminho Crítico (CPM).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onRecalcularPrazosIa}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "7px 14px",
              borderRadius: 6,
              border: "1px solid #d97706",
              background: "#d97706",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            <Sparkles size={14} /> Recalcular Prazos
          </button>
        </div>

        {/* DETALHES DO DIAGNÓSTICO */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: 16,
            marginTop: 16,
            paddingTop: 16,
            borderTop: "1px solid #fef3c7",
          }}
        >
          {/* GARGALOS */}
          <div>
            <span
              style={{ fontSize: 12, fontWeight: 800, color: "#991b1b", display: "flex", alignItems: "center", gap: 6 }}
            >
              <Flame size={14} /> Gargalos no Caminho Crítico (Atenção):
            </span>
            <ul style={{ margin: "6px 0 0", paddingLeft: 18, fontSize: 12, color: "#334155" }}>
              {iaInfo?.gargalosIdentificados && iaInfo.gargalosIdentificados.length > 0 ? (
                iaInfo.gargalosIdentificados.map((g, i) => <li key={i}>{g}</li>)
              ) : (
                <li>Nenhum gargalo de longa duração identificado no caminho crítico.</li>
              )}
            </ul>
          </div>

          {/* ALERTAS CLIMÁTICOS */}
          <div>
            <span
              style={{ fontSize: 12, fontWeight: 800, color: "#b45309", display: "flex", alignItems: "center", gap: 6 }}
            >
              <AlertTriangle size={14} /> Fatores Regionais & Climáticos (Tangará da Serra-MT):
            </span>
            <ul style={{ margin: "6px 0 0", paddingLeft: 18, fontSize: 12, color: "#334155" }}>
              {iaInfo?.alertasRiscosClimaticos && iaInfo.alertasRiscosClimaticos.length > 0 ? (
                iaInfo.alertasRiscosClimaticos.map((a, i) => <li key={i}>{a}</li>)
              ) : (
                <li>Condições climáticas favoráveis para o ritmo de execução planejado.</li>
              )}
            </ul>
          </div>

          {/* RECOMENDAÇÕES */}
          <div>
            <span
              style={{ fontSize: 12, fontWeight: 800, color: "#166534", display: "flex", alignItems: "center", gap: 6 }}
            >
              <CheckCircle2 size={14} /> Recomendações de Engenharia da IA:
            </span>
            <ul style={{ margin: "6px 0 0", paddingLeft: 18, fontSize: 12, color: "#334155" }}>
              {iaInfo?.recomendacoesOtimizacao && iaInfo.recomendacoesOtimizacao.length > 0 ? (
                iaInfo.recomendacoesOtimizacao.map((r, i) => <li key={i}>{r}</li>)
              ) : (
                <li>Manter o dimensionamento de equipes para assegurar a entrega no prazo.</li>
              )}
            </ul>
          </div>
        </div>
      </div>

      {/* GRÁFICO DE GANTT COM VISÃO DE CAMINHO CRÍTICO */}
      <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 800, color: "#0f172a", margin: 0 }}>
              Cronograma Visual de Gantt & Interdependências
            </h3>
            <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 13 }}>
              Linha do tempo das atividades com destaque das barras vermelhas que compõem o Caminho Crítico.
            </p>
          </div>

          {/* LEGENDA */}
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 14, height: 10, background: "#dc2626", borderRadius: 2 }} />
              <strong style={{ color: "#dc2626" }}>Caminho Crítico (Folga 0)</strong>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 14, height: 10, background: "#0284c7", borderRadius: 2 }} />
              <span style={{ color: "#0369a1" }}>Atividade com Folga</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 14, height: 10, background: "#16a34a", borderRadius: 2 }} />
              <span style={{ color: "#15803d" }}>Concluído</span>
            </div>
          </div>
        </div>

        {/* CONTAINER DO GANTT COM CABEÇALHO TEMPORAL */}
        <div style={{ overflowX: "auto" }}>
          <div style={{ minWidth: 900 }}>
            {/* RÉGUA DE MESES */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: `280px 1fr`,
                borderBottom: "2px solid #e2e8f0",
                paddingBottom: 8,
                marginBottom: 10,
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 700, color: "#475569" }}>Serviço / Atividade</div>
              <div style={{ display: "flex", width: "100%", justifyContent: "space-between" }}>
                {mesesProjeto.map((m) => (
                  <div key={m} style={{ fontSize: 11, fontWeight: 800, color: "#64748b" }}>
                    {m}
                  </div>
                ))}
              </div>
            </div>

            {/* BARRAS DE CADA SERVIÇO */}
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {servicos.map((s) => {
                const pos = calcularPosicaoBarra(s);
                const corBarra = s.realizadoPct >= 100 ? "#16a34a" : s.caminhoCritico ? "#dc2626" : "#0284c7";

                return (
                  <div
                    key={s.id}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "280px 1fr",
                      alignItems: "center",
                      padding: "4px 0",
                      borderBottom: "1px solid #f8fafc",
                    }}
                  >
                    {/* TÍTULO DO SERVIÇO */}
                    <div style={{ paddingRight: 10, overflow: "hidden" }}>
                      <div
                        style={{
                          fontSize: 12,
                          fontWeight: s.caminhoCritico ? 700 : 500,
                          color: s.caminhoCritico ? "#991b1b" : "#0f172a",
                          whiteSpace: "nowrap",
                          textOverflow: "ellipsis",
                          overflow: "hidden",
                        }}
                        title={`${s.itemEap} ${s.descricao}`}
                      >
                        <span style={{ fontFamily: "monospace", fontSize: 11, marginRight: 4 }}>{s.itemEap}</span>
                        {s.descricao}
                      </div>
                      <div style={{ fontSize: 10, color: "#64748b" }}>
                        {s.duracaoDias}d úteis ({s.dataInicio} → {s.dataFim}) · {s.realizadoPct}%
                      </div>
                    </div>

                    {/* ÁREA DA BARRA TEMPORAL */}
                    <div style={{ position: "relative", height: 20, background: "#f8fafc", borderRadius: 4 }}>
                      <div
                        style={{
                          position: "absolute",
                          left: pos.left,
                          width: pos.width,
                          top: 2,
                          bottom: 2,
                          background: corBarra,
                          borderRadius: 4,
                          boxShadow: s.caminhoCritico ? "0 1px 4px rgba(220, 38, 38, 0.3)" : "none",
                          display: "flex",
                          alignItems: "center",
                          paddingLeft: 6,
                          overflow: "hidden",
                        }}
                        title={`${s.descricao}\nInício: ${s.dataInicio} | Fim: ${s.dataFim}\nDuração: ${s.duracaoDias} dias\nRealizado: ${s.realizadoPct}%`}
                      >
                        {/* Preenchimento de avanço físico real dentro da barra */}
                        <div
                          style={{
                            position: "absolute",
                            left: 0,
                            top: 0,
                            bottom: 0,
                            width: `${s.realizadoPct}%`,
                            background: "rgba(255, 255, 255, 0.35)",
                          }}
                        />
                        <span
                          style={{
                            color: "#ffffff",
                            fontSize: 10,
                            fontWeight: 800,
                            zIndex: 2,
                            whiteSpace: "nowrap",
                          }}
                        >
                          {s.duracaoDias}d
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import { ArrowDownCircle, ArrowUpCircle, CreditCard, Flag, Paperclip, Search, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { parsearDataBr } from "./motorIaPrazosCronograma";
import type { ObraConstrucao, ServicoTecnicoObra } from "./tiposObrasSinapi";

interface Props {
  obra: ObraConstrucao;
  onRecalcularPrazosIa: () => void;
  onAbrirFinanceiro?: (tipo?: "pagar" | "receber", servicoId?: string) => void;
  onAnexarComprovante?: (tituloId?: string) => void;
}

export default function AbaGanttCaminhoCritico({
  obra,
  onRecalcularPrazosIa,
  onAbrirFinanceiro,
  onAnexarComprovante,
}: Props) {
  const [escalaTempo, setEscalaTempo] = useState<"meses" | "semanas">("meses");
  const [filtroTipo, setFiltroTipo] = useState<"todos" | "criticos" | "concluidos" | "andamento">("todos");
  const [termoBusca, setTermoBusca] = useState("");

  const servicos = obra.servicosTecnicos || [];
  const _iaInfo = obra.iaCronogramaInfo;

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

  // Filtra serviços
  const servicosFiltrados = useMemo(() => {
    return servicos.filter((s) => {
      if (filtroTipo === "criticos" && !s.caminhoCritico) return false;
      if (filtroTipo === "concluidos" && s.realizadoPct < 100) return false;
      if (filtroTipo === "andamento" && (s.realizadoPct === 0 || s.realizadoPct >= 100)) return false;
      if (termoBusca.trim()) {
        const t = termoBusca.toLowerCase();
        if (
          !s.descricao.toLowerCase().includes(t) &&
          !s.itemEap.toLowerCase().includes(t) &&
          !s.codigoSinapi.toLowerCase().includes(t)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [servicos, filtroTipo, termoBusca]);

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

  // Régua temporal de meses ou semanas
  const reguaTempo = useMemo(() => {
    if (escalaTempo === "semanas") {
      const list: { label: string; sub: string }[] = [];
      const cursor = new Date(dataMin.getTime());
      let semanaNum = 1;
      while (cursor <= dataMax) {
        list.push({
          label: `Sem ${semanaNum}`,
          sub: `${cursor.getDate()}/${cursor.getMonth() + 1}`,
        });
        cursor.setDate(cursor.getDate() + 7);
        semanaNum++;
      }
      return list;
    }

    const list: { label: string; sub: string }[] = [];
    const cursor = new Date(dataMin.getTime());
    cursor.setDate(1);
    while (cursor <= dataMax) {
      list.push({
        label: cursor.toLocaleDateString("pt-BR", { month: "short" }).toUpperCase().replace(".", ""),
        sub: String(cursor.getFullYear()),
      });
      cursor.setMonth(cursor.getMonth() + 1);
    }
    return list;
  }, [dataMin, dataMax, escalaTempo]);

  // Marcos contratuais (Milestones) da obra
  const marcosObra = useMemo(() => {
    return [
      { id: "m1", titulo: "Início & Canteiro", data: obra.dataInicio || "01/09/2026", concluido: true },
      { id: "m2", titulo: "Conclusão Estrutura", data: "15/10/2026", concluido: (obra.percentualConcluido || 0) >= 50 },
      {
        id: "m3",
        titulo: "Fechamento & Fachada",
        data: "05/11/2026",
        concluido: (obra.percentualConcluido || 0) >= 80,
      },
      {
        id: "m4",
        titulo: "Habite-se & Entrega",
        data: obra.previsaoTermino || "30/11/2026",
        concluido: (obra.percentualConcluido || 0) >= 100,
      },
    ];
  }, [obra]);

  const totalCriticos = servicos.filter((s) => s.caminhoCritico).length;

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
                GANTT & CAMINHO CRÍTICO (CPM)
              </span>
              <span style={{ fontSize: 13, color: "#64748b", fontWeight: 600 }}>{obra.nome}</span>
            </div>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "#0f172a" }}>
              Linha do Tempo, Interdependências e Atividades Críticas
            </h2>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <button
              type="button"
              onClick={() => onAbrirFinanceiro?.("pagar")}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                background: "#fef2f2",
                border: "1px solid #fecaca",
                borderRadius: 8,
                color: "#b91c1c",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
              }}
              title="Cadastrar título em Contas a Pagar com baixa contábil"
            >
              <ArrowDownCircle size={15} /> Alimentar Contas a Pagar
            </button>

            <button
              type="button"
              onClick={() => onAbrirFinanceiro?.("receber")}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                background: "#f0fdf4",
                border: "1px solid #bbf7d0",
                borderRadius: 8,
                color: "#15803d",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
              }}
              title="Cadastrar medição ou aporte no Contas a Receber"
            >
              <ArrowUpCircle size={15} /> Alimentar Contas a Receber
            </button>

            <button
              type="button"
              onClick={() => onAnexarComprovante?.()}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                background: "#f8fafc",
                border: "1px solid #cbd5e1",
                borderRadius: 8,
                color: "#334155",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
              }}
              title="Anexar comprovantes bancários, NF-e ou laudos fotográficos"
            >
              <Paperclip size={15} /> Anexar Comprovante / Doc
            </button>

            <button
              type="button"
              onClick={onRecalcularPrazosIa}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "8px 16px",
                background: "#e0531a",
                border: "none",
                borderRadius: 8,
                color: "#ffffff",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
                boxShadow: "0 1px 3px rgba(224, 83, 26, 0.25)",
              }}
            >
              <Sparkles size={16} /> Recalcular Prazos com IA
            </button>
          </div>
        </div>

        {/* METRICAS DO CRONOGRAMA */}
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
            <span style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>Prazo Total de Execução:</span>
            <div style={{ fontSize: 17, fontWeight: 800, color: "#0f172a" }}>{totalDias} dias corridos</div>
          </div>
          <div style={{ padding: "10px 14px", background: "#fef2f2", borderRadius: 8, border: "1px solid #fecaca" }}>
            <span style={{ fontSize: 11, color: "#991b1b", fontWeight: 600 }}>Serviços no Caminho Crítico:</span>
            <div style={{ fontSize: 17, fontWeight: 800, color: "#dc2626" }}>
              {totalCriticos} de {servicos.length} itens (Folga 0)
            </div>
          </div>
          <div style={{ padding: "10px 14px", background: "#f0fdf4", borderRadius: 8, border: "1px solid #bbf7d0" }}>
            <span style={{ fontSize: 11, color: "#166534", fontWeight: 600 }}>Início da Obra:</span>
            <div style={{ fontSize: 17, fontWeight: 800, color: "#16a34a" }}>{obra.dataInicio || "01/09/2026"}</div>
          </div>
          <div style={{ padding: "10px 14px", background: "#f8fafc", borderRadius: 8, border: "1px solid #e2e8f0" }}>
            <span style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>Entrega Prevista (Habite-se):</span>
            <div style={{ fontSize: 17, fontWeight: 800, color: "#0f172a" }}>
              {obra.previsaoTermino || "30/11/2026"}
            </div>
          </div>
        </div>
      </div>

      {/* MARCOS CONTRATUAIS (MILESTONES) */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          padding: 16,
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
          <Flag size={16} color="#e0531a" />
          <h3 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: "#0b192c" }}>
            Marcos Contratuais da Obra (Milestones)
          </h3>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
          {marcosObra.map((m, idx) => (
            <div
              key={m.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "10px 14px",
                borderRadius: 8,
                background: m.concluido ? "#ecfdf5" : "#f8fafc",
                border: `1px solid ${m.concluido ? "#a7f3d0" : "#e2e8f0"}`,
              }}
            >
              <div
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: "50%",
                  background: m.concluido ? "#10b981" : "#cbd5e1",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#ffffff",
                  fontSize: 11,
                  fontWeight: 900,
                }}
              >
                {m.concluido ? "✓" : idx + 1}
              </div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, color: m.concluido ? "#065f46" : "#0f172a" }}>
                  {m.titulo}
                </div>
                <div style={{ fontSize: 11, color: "#64748b" }}>Data: {m.data}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* PAINEL PRINCIPAL DO GANTT COM CONTROLES */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          padding: 20,
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        }}
      >
        {/* BARRA DE CONTROLES E FILTROS */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 16,
            paddingBottom: 14,
            borderBottom: "1px solid #f1f5f9",
          }}
        >
          {/* BUSCA E FILTROS */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <div style={{ position: "relative", minWidth: 220 }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: 10, color: "#94a3b8" }} />
              <input
                type="text"
                placeholder="Buscar atividade..."
                value={termoBusca}
                onChange={(e) => setTermoBusca(e.target.value)}
                style={{
                  width: "100%",
                  padding: "7px 10px 7px 30px",
                  fontSize: 12,
                  border: "1px solid #cbd5e1",
                  borderRadius: 6,
                  outline: "none",
                }}
              />
            </div>

            <div style={{ display: "flex", gap: 4 }}>
              {[
                { id: "todos", label: "Todas" },
                { id: "criticos", label: "Apenas Caminho Crítico" },
                { id: "andamento", label: "Em Andamento" },
                { id: "concluidos", label: "Concluídas" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFiltroTipo(f.id as any)}
                  style={{
                    padding: "6px 12px",
                    borderRadius: 6,
                    fontSize: 11,
                    fontWeight: 700,
                    border: filtroTipo === f.id ? "1px solid #0b192c" : "1px solid #e2e8f0",
                    background: filtroTipo === f.id ? "#0b192c" : "#ffffff",
                    color: filtroTipo === f.id ? "#ffffff" : "#475569",
                    cursor: "pointer",
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* ZOOM / ESCALA DE TEMPO E LEGENDA */}
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ display: "flex", border: "1px solid #cbd5e1", borderRadius: 6, overflow: "hidden" }}>
              <button
                type="button"
                onClick={() => setEscalaTempo("meses")}
                style={{
                  padding: "5px 12px",
                  fontSize: 11,
                  fontWeight: 700,
                  border: "none",
                  background: escalaTempo === "meses" ? "#e0531a" : "#ffffff",
                  color: escalaTempo === "meses" ? "#ffffff" : "#475569",
                  cursor: "pointer",
                }}
              >
                Meses
              </button>
              <button
                type="button"
                onClick={() => setEscalaTempo("semanas")}
                style={{
                  padding: "5px 12px",
                  fontSize: 11,
                  fontWeight: 700,
                  border: "none",
                  background: escalaTempo === "semanas" ? "#e0531a" : "#ffffff",
                  color: escalaTempo === "semanas" ? "#ffffff" : "#475569",
                  cursor: "pointer",
                }}
              >
                Semanas
              </button>
            </div>

            {/* LEGENDA COMPACTA */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 11 }}>
              <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ width: 10, height: 10, borderRadius: 2, background: "#dc2626" }} />
                <strong style={{ color: "#dc2626" }}>Crítico</strong>
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ width: 10, height: 10, borderRadius: 2, background: "#0284c7" }} />
                <span style={{ color: "#0369a1" }}>Com Folga</span>
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ width: 10, height: 10, borderRadius: 2, background: "#16a34a" }} />
                <span style={{ color: "#15803d" }}>Concluído</span>
              </span>
            </div>
          </div>
        </div>

        {/* CONTAINER DO GANTT COM CABEÇALHO TEMPORAL */}
        <div style={{ overflowX: "auto" }}>
          <div style={{ minWidth: 950 }}>
            {/* RÉGUA DE TEMPO */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "320px 1fr",
                borderBottom: "2px solid #cbd5e1",
                paddingBottom: 8,
                marginBottom: 10,
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 800, color: "#0b192c" }}>
                Atividade / Código SINAPI ({servicosFiltrados.length} itens)
              </div>
              <div style={{ display: "flex", width: "100%", justifyContent: "space-between" }}>
                {reguaTempo.map((r, i) => (
                  <div key={i} style={{ textAlign: "center", flex: 1 }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: "#0b192c" }}>{r.label}</div>
                    <div style={{ fontSize: 9, color: "#94a3b8" }}>{r.sub}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* BARRAS DE CADA SERVIÇO */}
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {servicosFiltrados.map((s) => {
                const pos = calcularPosicaoBarra(s);
                const corBarra = s.realizadoPct >= 100 ? "#16a34a" : s.caminhoCritico ? "#dc2626" : "#0284c7";

                return (
                  <div
                    key={s.id}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "360px 1fr",
                      alignItems: "center",
                      padding: "4px 0",
                      borderBottom: "1px solid #f1f5f9",
                    }}
                  >
                    {/* TÍTULO DO SERVIÇO */}
                    <div style={{ paddingRight: 12, overflow: "hidden" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: s.caminhoCritico ? 800 : 600,
                            color: s.caminhoCritico ? "#991b1b" : "#0f172a",
                            whiteSpace: "nowrap",
                            textOverflow: "ellipsis",
                            overflow: "hidden",
                            flex: 1,
                          }}
                          title={`${s.itemEap} ${s.descricao} (${s.codigoSinapi})`}
                        >
                          <span
                            style={{
                              fontFamily: "monospace",
                              fontSize: 10,
                              padding: "1px 4px",
                              background: s.caminhoCritico ? "#fee2e2" : "#f1f5f9",
                              borderRadius: 3,
                              marginRight: 6,
                            }}
                          >
                            {s.itemEap}
                          </span>
                          {s.descricao}
                        </div>

                        {/* Botões rápidos de finanças e anexo da atividade */}
                        <div style={{ display: "flex", gap: 4, flexShrink: 0 }}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onAbrirFinanceiro?.("pagar", s.id);
                            }}
                            title="Lançar título em Contas a Pagar deste serviço"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 2,
                              padding: "2px 6px",
                              background: "#fef2f2",
                              border: "1px solid #fecaca",
                              borderRadius: 4,
                              color: "#dc2626",
                              fontSize: 10,
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            <CreditCard size={11} /> Pagar
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onAnexarComprovante?.();
                            }}
                            title="Anexar comprovante ou medição para este item"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              padding: "2px 5px",
                              background: "#f8fafc",
                              border: "1px solid #cbd5e1",
                              borderRadius: 4,
                              color: "#475569",
                              fontSize: 10,
                              cursor: "pointer",
                            }}
                          >
                            <Paperclip size={11} />
                          </button>
                        </div>
                      </div>
                      <div
                        style={{
                          fontSize: 10,
                          color: "#64748b",
                          marginTop: 2,
                          display: "flex",
                          gap: 8,
                          flexWrap: "wrap",
                        }}
                      >
                        <span>
                          {s.duracaoDias}d úteis ({s.dataInicio} → {s.dataFim})
                        </span>
                        <span>· Realiz: {s.realizadoPct}%</span>
                        <span style={{ fontWeight: 600, color: "#0f172a" }}>
                          · {s.custoTotal.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                        </span>
                      </div>
                    </div>

                    {/* ÁREA DA BARRA TEMPORAL */}
                    <div style={{ position: "relative", height: 22, background: "#f8fafc", borderRadius: 4 }}>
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
                            background: "rgba(255, 255, 255, 0.4)",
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
                          {s.duracaoDias}d ({s.realizadoPct}%)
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

import { Clock, Download, Edit2, Filter, Flame, HardHat, Plus, Search, Sparkles, Trash2, Upload } from "lucide-react";
import { useMemo, useState } from "react";
import type { ObraConstrucao, ServicoTecnicoObra } from "./tiposObrasSinapi";

interface Props {
  obra: ObraConstrucao;
  onAtualizarServicos: (novosServicos: ServicoTecnicoObra[]) => void;
  onRecalcularPrazosIa: () => void;
  onAbrirImportacao: () => void;
  onExportarCsv: () => void;
  onEditarServico: (servico: ServicoTecnicoObra) => void;
  onCriarNovoServico: () => void;
}

export default function AbaListaTecnicaEap({
  obra,
  onAtualizarServicos,
  onRecalcularPrazosIa,
  onAbrirImportacao,
  onExportarCsv,
  onEditarServico,
  onCriarNovoServico,
}: Props) {
  const [busca, setBusca] = useState("");
  const [etapaFiltro, setEtapaFiltro] = useState("todas");
  const [apenasCritico, setApenasCritico] = useState(false);

  const servicos = obra.servicosTecnicos || [];

  // Lista de etapas disponíveis para o filtro
  const etapasDisponiveis = useMemo(() => {
    const setEt = new Set<string>();
    servicos.forEach((s) => {
      if (s.etapaNome) setEt.add(s.etapaNome);
    });
    return Array.from(setEt);
  }, [servicos]);

  // Filtra serviços
  const servicosFiltrados = useMemo(() => {
    return servicos.filter((s) => {
      if (apenasCritico && !s.caminhoCritico) return false;
      if (etapaFiltro !== "todas" && s.etapaNome !== etapaFiltro) return false;
      if (busca.trim()) {
        const termo = busca.toLowerCase();
        const matchDesc = s.descricao.toLowerCase().includes(termo);
        const matchCod = s.codigoSinapi.toLowerCase().includes(termo);
        const matchEtapa = s.etapaNome.toLowerCase().includes(termo);
        const matchEap = s.itemEap.toLowerCase().includes(termo);
        if (!matchDesc && !matchCod && !matchEtapa && !matchEap) return false;
      }
      return true;
    });
  }, [servicos, busca, etapaFiltro, apenasCritico]);

  // Altera realizado % inline
  const handleAlterarRealizado = (servicoId: string, novoValorPct: number) => {
    const val = Math.min(100, Math.max(0, novoValorPct));
    const atualizados = servicos.map((s) => {
      if (s.id === servicoId) {
        const custoReal = Math.round((s.custoTotal * val) / 100);
        return {
          ...s,
          realizadoPct: val,
          custoRealizado: custoReal,
          status: (val >= 100 ? "concluido" : val > 0 ? "em_andamento" : "pendente") as ServicoTecnicoObra["status"],
        };
      }
      return s;
    });
    onAtualizarServicos(atualizados);
  };

  // Exclui serviço
  const handleExcluir = (servicoId: string, descricao: string) => {
    if (window.confirm(`Deseja remover o serviço "${descricao}" desta obra?`)) {
      const filtrados = servicos.filter((s) => s.id !== servicoId);
      onAtualizarServicos(filtrados);
    }
  };

  const totalCriticos = servicos.filter((s) => s.caminhoCritico).length;
  const totalCustoOrcado = servicos.reduce((acc, s) => acc + s.custoTotal, 0);
  const totalCustoRealizado = servicos.reduce((acc, s) => acc + s.custoRealizado, 0);
  const totalHorasHomem =
    obra.iaCronogramaInfo?.totalHorasHomem ||
    Math.round(servicos.reduce((acc, s) => acc + s.duracaoDias * 8.8 * s.equipeQtdOperarios, 0));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {/* CARDS COM MÉTRICAS DA LISTA TÉCNICA & IA */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: 14,
        }}
      >
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 10, padding: 16 }}>
          <span style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>Total de Serviços na EAP</span>
          <div style={{ fontSize: 26, fontWeight: 900, color: "#0f172a", marginTop: 4 }}>
            {servicos.length} <span style={{ fontSize: 13, fontWeight: 600, color: "#64748b" }}>itens técnicos</span>
          </div>
          <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>Composições SINAPI-MT oficiais desoneradas</div>
        </div>

        <div style={{ background: "#ffffff", border: "1px solid #fecaca", borderRadius: 10, padding: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 12, color: "#b91c1c", fontWeight: 700 }}>Caminho Crítico (CPM)</span>
            <Flame size={16} color="#dc2626" />
          </div>
          <div style={{ fontSize: 26, fontWeight: 900, color: "#dc2626", marginTop: 4 }}>
            {totalCriticos}{" "}
            <span style={{ fontSize: 13, fontWeight: 600, color: "#991b1b" }}>
              ({servicos.length > 0 ? Math.round((totalCriticos / servicos.length) * 100) : 0}%)
            </span>
          </div>
          <div style={{ fontSize: 11, color: "#b91c1c", marginTop: 4 }}>
            Zero folga: atrasos aqui postergam a entrega final
          </div>
        </div>

        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 10, padding: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>Prazo Total IA (Dias Úteis)</span>
            <Clock size={16} color="#d97706" />
          </div>
          <div style={{ fontSize: 26, fontWeight: 900, color: "#d97706", marginTop: 4 }}>
            {obra.iaCronogramaInfo?.totalDiasUteis || 64}{" "}
            <span style={{ fontSize: 13, fontWeight: 600, color: "#64748b" }}>dias úteis</span>
          </div>
          <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>
            Término previsto: <strong>{obra.previsaoTermino}</strong>
          </div>
        </div>

        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 10, padding: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>Homens-Hora (HH) Canteiro</span>
            <HardHat size={16} color="#0284c7" />
          </div>
          <div style={{ fontSize: 26, fontWeight: 900, color: "#0284c7", marginTop: 4 }}>
            {totalHorasHomem.toLocaleString("pt-BR")}{" "}
            <span style={{ fontSize: 13, fontWeight: 600, color: "#64748b" }}>HH</span>
          </div>
          <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>
            Dimensionamento por produtividade SINAPI/TCPO
          </div>
        </div>
      </div>

      {/* BARRA DE AÇÕES E FILTROS */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: 12,
          padding: "16px 20px",
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 800, color: "#0f172a", margin: 0 }}>
              Lista Técnica de Serviços & EAP Detalhada — {obra.nome}
            </h3>
            <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 13 }}>
              Composições analíticas, produtividades de campo, prazos calculados e controle físico-financeiro.
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={onRecalcularPrazosIa}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                borderRadius: 7,
                border: "1px solid #d97706",
                background: "#fffbeb",
                color: "#b45309",
                fontWeight: 700,
                fontSize: 12,
                cursor: "pointer",
              }}
              title="Recalcular durações, datas e caminho crítico usando a IA e tabelas de produtividade"
            >
              <Sparkles size={14} color="#d97706" /> Recalcular Prazos com IA
            </button>

            <button
              type="button"
              onClick={onAbrirImportacao}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                borderRadius: 7,
                border: "1px solid #cbd5e1",
                background: "#f8fafc",
                color: "#334155",
                fontWeight: 700,
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              <Upload size={14} /> Importar Planilha (Excel/CSV)
            </button>

            <button
              type="button"
              onClick={onExportarCsv}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                borderRadius: 7,
                border: "1px solid #cbd5e1",
                background: "#f8fafc",
                color: "#334155",
                fontWeight: 700,
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              <Download size={14} /> Exportar EAP
            </button>

            <button
              type="button"
              onClick={onCriarNovoServico}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                borderRadius: 7,
                border: "none",
                background: "#16a34a",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              <Plus size={14} /> + Adicionar Serviço
            </button>
          </div>
        </div>

        {/* CONTROLES DE FILTRO */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
            paddingTop: 12,
            borderTop: "1px solid #f1f5f9",
          }}
        >
          <div style={{ position: "relative", minWidth: 260, flex: 1 }}>
            <Search
              size={15}
              style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }}
            />
            <input
              type="text"
              placeholder="Buscar por descrição, código SINAPI ou EAP..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 12px 8px 32px",
                borderRadius: 6,
                border: "1px solid #cbd5e1",
                fontSize: 12,
              }}
            />
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <Filter size={14} color="#64748b" />
            <select
              value={etapaFiltro}
              onChange={(e) => setEtapaFiltro(e.target.value)}
              style={{
                padding: "8px 12px",
                borderRadius: 6,
                border: "1px solid #cbd5e1",
                fontSize: 12,
                background: "#ffffff",
                color: "#334155",
              }}
            >
              <option value="todas">Todas as Macro-Etapas ({servicos.length})</option>
              {etapasDisponiveis.map((et) => (
                <option key={et} value={et}>
                  {et}
                </option>
              ))}
            </select>
          </div>

          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontSize: 12,
              fontWeight: 700,
              color: "#dc2626",
              cursor: "pointer",
              background: apenasCritico ? "#fee2e2" : "#fef2f2",
              padding: "7px 12px",
              borderRadius: 6,
              border: "1px solid #fca5a5",
            }}
          >
            <input
              type="checkbox"
              checked={apenasCritico}
              onChange={(e) => setApenasCritico(e.target.checked)}
              style={{ cursor: "pointer" }}
            />
            Apenas Caminho Crítico (CPM)
          </label>
        </div>
      </div>

      {/* TABELA DE SERVIÇOS TÉCNICOS DETALHADA */}
      <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, minWidth: 1050 }}>
            <thead>
              <tr
                style={{
                  background: "#f8fafc",
                  textAlign: "left",
                  color: "#475569",
                  borderBottom: "1px solid #e2e8f0",
                }}
              >
                <th style={{ padding: "10px 12px", width: 60 }}>Item</th>
                <th style={{ padding: "10px 12px", width: 110 }}>Cód. SINAPI</th>
                <th style={{ padding: "10px 12px", minWidth: 260 }}>Descrição Técnica do Serviço</th>
                <th style={{ padding: "10px 12px", width: 140 }}>Macro-Etapa</th>
                <th style={{ padding: "10px 12px", width: 90, textAlign: "right" }}>Qtd / Unid</th>
                <th style={{ padding: "10px 12px", width: 100, textAlign: "right" }}>Preço Unit.</th>
                <th style={{ padding: "10px 12px", width: 105, textAlign: "right" }}>Total Orçado</th>
                <th style={{ padding: "10px 12px", width: 95, textAlign: "center" }}>Prazo IA</th>
                <th style={{ padding: "10px 12px", width: 160 }}>Período Execução</th>
                <th style={{ padding: "10px 12px", width: 85, textAlign: "center" }}>CPM</th>
                <th style={{ padding: "10px 12px", width: 130 }}>Avanço Realizado</th>
                <th style={{ padding: "10px 12px", width: 95, textAlign: "center" }}>Status</th>
                <th style={{ padding: "10px 12px", width: 70, textAlign: "center" }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {servicosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={13} style={{ textAlign: "center", padding: 36, color: "#64748b" }}>
                    Nenhum serviço técnico encontrado com os filtros aplicados.
                  </td>
                </tr>
              ) : (
                servicosFiltrados.map((s, idx) => (
                  <tr
                    key={s.id}
                    style={{
                      borderBottom: "1px solid #f1f5f9",
                      background: s.caminhoCritico ? "#fffdfa" : idx % 2 === 0 ? "#ffffff" : "#fafafa",
                    }}
                  >
                    <td style={{ padding: "10px 12px", fontWeight: 700, color: "#334155" }}>{s.itemEap}</td>
                    <td style={{ padding: "10px 12px", color: "#64748b", fontFamily: "monospace", fontSize: 11 }}>
                      {s.codigoSinapi}
                    </td>
                    <td style={{ padding: "10px 12px" }}>
                      <div style={{ fontWeight: 600, color: "#0f172a", lineHeight: 1.3 }}>{s.descricao}</div>
                      <div style={{ fontSize: 10, color: "#64748b", marginTop: 2 }}>
                        Produtividade: {s.produtividadeDiaria} {s.unidade}/dia · Equipe: {s.equipePadrao}
                      </div>
                    </td>
                    <td style={{ padding: "10px 12px", color: "#475569", fontSize: 11 }}>{s.etapaNome}</td>
                    <td style={{ padding: "10px 12px", textAlign: "right", fontWeight: 600, color: "#0f172a" }}>
                      {s.quantidade.toLocaleString("pt-BR")} <span style={{ color: "#64748b" }}>{s.unidade}</span>
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "right", color: "#475569" }}>
                      {s.custoUnitario.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "right", fontWeight: 700, color: "#0f172a" }}>
                      {s.custoTotal.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "center" }}>
                      <span
                        style={{
                          background: "#fef3c7",
                          color: "#92400e",
                          padding: "2px 7px",
                          borderRadius: 4,
                          fontWeight: 800,
                          fontSize: 11,
                        }}
                      >
                        {s.duracaoDias}d
                      </span>
                    </td>
                    <td style={{ padding: "10px 12px", fontSize: 11, color: "#475569" }}>
                      <div>
                        Início: <strong>{s.dataInicio || "-"}</strong>
                      </div>
                      <div>
                        Fim: <strong>{s.dataFim || "-"}</strong>
                      </div>
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "center" }}>
                      {s.caminhoCritico ? (
                        <span
                          style={{
                            background: "#fee2e2",
                            color: "#dc2626",
                            padding: "3px 6px",
                            borderRadius: 4,
                            fontSize: 10,
                            fontWeight: 800,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 3,
                          }}
                          title="Atividade no Caminho Crítico (Folga 0)"
                        >
                          <Flame size={11} /> CRÍTICO
                        </span>
                      ) : (
                        <span
                          style={{
                            background: "#f1f5f9",
                            color: "#64748b",
                            padding: "2px 6px",
                            borderRadius: 4,
                            fontSize: 10,
                          }}
                          title={`Folga livre: ${s.folgaDias} dias`}
                        >
                          Folga {s.folgaDias}d
                        </span>
                      )}
                    </td>
                    <td style={{ padding: "10px 12px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={s.realizadoPct}
                          onChange={(e) => handleAlterarRealizado(s.id, parseFloat(e.target.value) || 0)}
                          style={{
                            width: 50,
                            padding: "3px 4px",
                            borderRadius: 4,
                            border: "1px solid #cbd5e1",
                            fontSize: 11,
                            fontWeight: 700,
                            textAlign: "center",
                          }}
                        />
                        <span style={{ fontSize: 11, color: "#64748b" }}>%</span>
                      </div>
                      <div
                        style={{ height: 4, background: "#e2e8f0", borderRadius: 3, overflow: "hidden", marginTop: 4 }}
                      >
                        <div
                          style={{
                            height: "100%",
                            width: `${s.realizadoPct}%`,
                            background: s.realizadoPct >= 100 ? "#16a34a" : s.caminhoCritico ? "#dc2626" : "#d97706",
                          }}
                        />
                      </div>
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "center" }}>
                      <span
                        style={{
                          display: "inline-block",
                          padding: "2px 6px",
                          borderRadius: 4,
                          fontSize: 10,
                          fontWeight: 700,
                          background:
                            s.status === "concluido" ? "#dcfce7" : s.status === "em_andamento" ? "#fef08a" : "#f1f5f9",
                          color:
                            s.status === "concluido" ? "#166534" : s.status === "em_andamento" ? "#854d0e" : "#64748b",
                        }}
                      >
                        {s.status === "concluido" && "Concluído"}
                        {s.status === "em_andamento" && "Andamento"}
                        {s.status === "pendente" && "Pendente"}
                      </span>
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "center" }}>
                      <div style={{ display: "flex", justifyContent: "center", gap: 4 }}>
                        <button
                          type="button"
                          onClick={() => onEditarServico(s)}
                          style={{
                            background: "none",
                            border: "none",
                            cursor: "pointer",
                            color: "#475569",
                            padding: 2,
                          }}
                          title="Editar serviço"
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExcluir(s.id, s.descricao)}
                          style={{
                            background: "none",
                            border: "none",
                            cursor: "pointer",
                            color: "#dc2626",
                            padding: 2,
                          }}
                          title="Remover serviço"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {servicosFiltrados.length > 0 && (
              <tfoot>
                <tr style={{ background: "#f8fafc", borderTop: "2px solid #cbd5e1", fontWeight: 800 }}>
                  <td colSpan={6} style={{ padding: "12px 14px", textAlign: "right", color: "#0f172a" }}>
                    Totais Consolidados da Obra:
                  </td>
                  <td style={{ padding: "12px 14px", textAlign: "right", color: "#0f172a", fontSize: 13 }}>
                    {totalCustoOrcado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </td>
                  <td colSpan={3} style={{ padding: "12px 14px", textAlign: "center", color: "#64748b" }}>
                    {totalCriticos} itens críticos
                  </td>
                  <td style={{ padding: "12px 14px", color: "#16a34a", fontSize: 12 }}>
                    Realizado: {totalCustoRealizado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}

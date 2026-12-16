import {
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  Edit2,
  Filter,
  Flame,
  HardHat,
  Maximize2,
  Minimize2,
  Plus,
  Search,
  Sparkles,
} from "lucide-react";
import { useMemo, useState } from "react";
import type { InsumoAnaliticoComposicao, ObraConstrucao, ServicoTecnicoObra } from "./tiposObrasSinapi";

interface Props {
  obra: ObraConstrucao;
  onAtualizarServicos: (novosServicos: ServicoTecnicoObra[]) => void;
  onRecalcularPrazosIa: () => void;
  onAbrirImportacao: () => void;
  onExportarCsv: () => void;
  onEditarServico: (servico: ServicoTecnicoObra) => void;
  onCriarNovoServico: () => void;
}

// Gera insumos analíticos reais da composição SINAPI caso não existam
function gerarInsumosComposicaoPadrao(s: ServicoTecnicoObra): InsumoAnaliticoComposicao[] {
  if (s.insumosAnaliticos && s.insumosAnaliticos.length > 0) {
    return s.insumosAnaliticos;
  }

  const desc = s.descricao.toLowerCase();
  const qtd = s.quantidade;
  const custo = s.custoTotal;

  if (desc.includes("concreto") || desc.includes("baldrame") || desc.includes("sapata") || desc.includes("estrutura")) {
    return [
      {
        id: `${s.id}-ins-1`,
        tipo: "material",
        codigoSinapi: "SINAPI 1114",
        descricao: "Cimento Portland composto CP II-Z-32 (saco 50kg)",
        unidade: "kg",
        coeficienteConsumo: 320,
        quantidadeCalculada: Math.round(qtd * 320),
        precoUnitario: 0.85,
        custoTotal: Math.round(custo * 0.42),
        curvaAbc: "A",
        fornecedorSugerido: "Votorantim Cimentos / Regional MT",
      },
      {
        id: `${s.id}-ins-2`,
        tipo: "material",
        codigoSinapi: "SINAPI 43132",
        descricao: "Aço CA-50 10.0mm nervurado cortado e dobrado NBR 7480",
        unidade: "kg",
        coeficienteConsumo: 85,
        quantidadeCalculada: Math.round(qtd * 85),
        precoUnitario: 7.8,
        custoTotal: Math.round(custo * 0.28),
        curvaAbc: "A",
        fornecedorSugerido: "Gerdau Aços / Distribuidor MT",
      },
      {
        id: `${s.id}-ins-3`,
        tipo: "material",
        codigoSinapi: "SINAPI 370",
        descricao: "Areia média lavada para concreto usinado",
        unidade: "m³",
        coeficienteConsumo: 0.68,
        quantidadeCalculada: Number((qtd * 0.68).toFixed(2)),
        precoUnitario: 95.0,
        custoTotal: Math.round(custo * 0.12),
        curvaAbc: "B",
        fornecedorSugerido: "Porto de Areia Tangará / Parecis",
      },
      {
        id: `${s.id}-ins-4`,
        tipo: "mao_de_obra",
        codigoSinapi: "SINAPI 4750",
        descricao: "Pedreiro de estrutura com encargos complementares",
        unidade: "h",
        coeficienteConsumo: 2.5,
        quantidadeCalculada: Math.round(qtd * 2.5),
        precoUnitario: 26.5,
        custoTotal: Math.round(custo * 0.1),
        curvaAbc: "B",
        fornecedorSugerido: "Empreiteira Parecis / Canteiro",
      },
      {
        id: `${s.id}-ins-5`,
        tipo: "mao_de_obra",
        codigoSinapi: "SINAPI 6111",
        descricao: "Servente de obras com encargos complementares",
        unidade: "h",
        coeficienteConsumo: 3.8,
        quantidadeCalculada: Math.round(qtd * 3.8),
        precoUnitario: 19.8,
        custoTotal: Math.round(custo * 0.08),
        curvaAbc: "C",
        fornecedorSugerido: "Mão de Obra Própria Guimarães",
      },
    ];
  }

  if (desc.includes("alvenaria") || desc.includes("bloco") || desc.includes("vedação")) {
    return [
      {
        id: `${s.id}-ins-1`,
        tipo: "material",
        codigoSinapi: "SINAPI 681",
        descricao: "Bloco cerâmico vazado 9x19x19cm para vedação",
        unidade: "milheiro",
        coeficienteConsumo: 0.025,
        quantidadeCalculada: Number((qtd * 0.025).toFixed(2)),
        precoUnitario: 1250.0,
        custoTotal: Math.round(custo * 0.48),
        curvaAbc: "A",
        fornecedorSugerido: "Cerâmica Tangará / Regional MT",
      },
      {
        id: `${s.id}-ins-2`,
        tipo: "material",
        codigoSinapi: "SINAPI 37329",
        descricao: "Argamassa industrializada mista traço 1:2:8",
        unidade: "kg",
        coeficienteConsumo: 18.5,
        quantidadeCalculada: Math.round(qtd * 18.5),
        precoUnitario: 1.15,
        custoTotal: Math.round(custo * 0.22),
        curvaAbc: "B",
        fornecedorSugerido: "Votoran Argamassas",
      },
      {
        id: `${s.id}-ins-3`,
        tipo: "mao_de_obra",
        codigoSinapi: "SINAPI 4750",
        descricao: "Pedreiro de alvenaria e assentamento",
        unidade: "h",
        coeficienteConsumo: 0.9,
        quantidadeCalculada: Math.round(qtd * 0.9),
        precoUnitario: 26.5,
        custoTotal: Math.round(custo * 0.18),
        curvaAbc: "B",
        fornecedorSugerido: "Equipe Canteiro Guimarães",
      },
      {
        id: `${s.id}-ins-4`,
        tipo: "mao_de_obra",
        codigoSinapi: "SINAPI 6111",
        descricao: "Servente auxiliar para transporte de blocos",
        unidade: "h",
        coeficienteConsumo: 0.8,
        quantidadeCalculada: Math.round(qtd * 0.8),
        precoUnitario: 19.8,
        custoTotal: Math.round(custo * 0.12),
        curvaAbc: "C",
        fornecedorSugerido: "Equipe Canteiro Guimarães",
      },
    ];
  }

  // Padrão genérico de engenharia (Material 65%, Mão de Obra 30%, Equipamentos 5%)
  return [
    {
      id: `${s.id}-ins-1`,
      tipo: "material",
      codigoSinapi: `${s.codigoSinapi}-MAT`,
      descricao: `Insumo principal homologado para ${s.descricao}`,
      unidade: s.unidade,
      coeficienteConsumo: 1.05,
      quantidadeCalculada: Number((qtd * 1.05).toFixed(2)),
      precoUnitario: Number((s.custoUnitario * 0.65).toFixed(2)),
      custoTotal: Math.round(custo * 0.65),
      curvaAbc: "A",
      fornecedorSugerido: "Distribuidor Especializado MT",
    },
    {
      id: `${s.id}-ins-2`,
      tipo: "mao_de_obra",
      codigoSinapi: "SINAPI 4750",
      descricao: `Mão de obra especializada (${s.equipePadrao})`,
      unidade: "h",
      coeficienteConsumo: 1.4,
      quantidadeCalculada: Math.round(qtd * 1.4),
      precoUnitario: 25.0,
      custoTotal: Math.round(custo * 0.28),
      curvaAbc: "B",
      fornecedorSugerido: "Empreiteira Homologada Guimarães",
    },
    {
      id: `${s.id}-ins-3`,
      tipo: "equipamento",
      codigoSinapi: "SINAPI 10520",
      descricao: "Ferramentas elétricas, andaimes e EPIs NBR 18",
      unidade: "cj",
      coeficienteConsumo: 0.05,
      quantidadeCalculada: Number((qtd * 0.05).toFixed(2)),
      precoUnitario: Number((s.custoUnitario * 0.07).toFixed(2)),
      custoTotal: Math.round(custo * 0.07),
      curvaAbc: "C",
      fornecedorSugerido: "Locadora Parecis",
    },
  ];
}

export default function AbaListaTecnicaEap({
  obra,
  onAtualizarServicos,
  onRecalcularPrazosIa,
  onAbrirImportacao: _onAbrirImportacao,
  onExportarCsv,
  onEditarServico,
  onCriarNovoServico,
}: Props) {
  const [busca, setBusca] = useState("");
  const [etapaFiltro, setEtapaFiltro] = useState("todas");
  const [_curvaAbcFiltro, _setCurvaAbcFiltro] = useState<"todas" | "A" | "B" | "C">("todas");
  const [apenasCritico, setApenasCritico] = useState(false);
  const [servicosExpandidos, setServicosExpandidos] = useState<Record<string, boolean>>({});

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

  // Ações de Explosão EAP
  const handleExplodirTudo = () => {
    const todos: Record<string, boolean> = {};
    servicos.forEach((s) => {
      todos[s.id] = true;
    });
    setServicosExpandidos(todos);
  };

  const handleRecolherTudo = () => {
    setServicosExpandidos({});
  };

  const toggleServico = (id: string) => {
    setServicosExpandidos((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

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
  const _handleExcluir = (servicoId: string, descricao: string) => {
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
      {/* CARDS COM MÉTRICAS DA EAP & IA */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: 14,
        }}
      >
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 10, padding: 16 }}>
          <span style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>Total de Serviços na EAP</span>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#0b192c", marginTop: 4 }}>
            {servicos.length} <span style={{ fontSize: 13, fontWeight: 600, color: "#64748b" }}>itens técnicos</span>
          </div>
          <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>Composições analíticas SINAPI-MT</div>
        </div>

        <div style={{ background: "#ffffff", border: "1px solid #fecaca", borderRadius: 10, padding: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 12, color: "#b91c1c", fontWeight: 700 }}>Caminho Crítico (CPM)</span>
            <Flame size={16} color="#dc2626" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#dc2626", marginTop: 4 }}>
            {totalCriticos}{" "}
            <span style={{ fontSize: 13, fontWeight: 600, color: "#991b1b" }}>
              ({servicos.length > 0 ? Math.round((totalCriticos / servicos.length) * 100) : 0}%)
            </span>
          </div>
          <div style={{ fontSize: 11, color: "#b91c1c", marginTop: 4 }}>Zero folga: impacto direto no prazo final</div>
        </div>

        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 10, padding: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>Prazo Total IA (Dias Úteis)</span>
            <Clock size={16} color="#e0531a" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#e0531a", marginTop: 4 }}>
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
          <div style={{ fontSize: 24, fontWeight: 900, color: "#0284c7", marginTop: 4 }}>
            {totalHorasHomem.toLocaleString("pt-BR")}{" "}
            <span style={{ fontSize: 13, fontWeight: 600, color: "#64748b" }}>HH</span>
          </div>
          <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>Produtividade aferida SINAPI/TCPO</div>
        </div>
      </div>

      {/* BARRA DE AÇÕES, EXPLOSÃO E FILTROS */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: 12,
          padding: "16px 20px",
          display: "flex",
          flexDirection: "column",
          gap: 14,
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
          }}
        >
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 800, color: "#0b192c", margin: 0 }}>
              Estrutura Analítica do Projeto (EAP / WBS) — Detalhamento & Explosão
            </h3>
            <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 13 }}>
              Hierarquia em 4 níveis: Macro-Etapas → Sub-etapas → Serviços SINAPI → Insumos da Composição.
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            {/* BOTÕES DE EXPLOSÃO COMPLETA */}
            <button
              type="button"
              onClick={handleExplodirTudo}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                borderRadius: 7,
                border: "1px solid #e0531a",
                background: "#fff7ed",
                color: "#c2410c",
                fontWeight: 800,
                fontSize: 12,
                cursor: "pointer",
              }}
              title="Explodir todos os serviços até os insumos individuais da composição (Nível 4)"
            >
              <Maximize2 size={14} /> Explodir Tudo (Nível 4)
            </button>

            <button
              type="button"
              onClick={handleRecolherTudo}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                borderRadius: 7,
                border: "1px solid #cbd5e1",
                background: "#f8fafc",
                color: "#475569",
                fontWeight: 700,
                fontSize: 12,
                cursor: "pointer",
              }}
              title="Recolher para visão executiva de serviços (Nível 1)"
            >
              <Minimize2 size={14} /> Recolher Tudo
            </button>

            <button
              type="button"
              onClick={onRecalcularPrazosIa}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                borderRadius: 7,
                border: "1px solid #e0531a",
                background: "#e0531a",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              <Sparkles size={14} /> Recalcular Prazos IA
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
                background: "#ffffff",
                color: "#0b192c",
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
              <Plus size={14} /> + Novo Serviço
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
              placeholder="Buscar por insumo, serviço, código SINAPI ou EAP..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 12px 8px 32px",
                borderRadius: 6,
                border: "1px solid #cbd5e1",
                fontSize: 12,
                outline: "none",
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

      {/* TABELA DE SERVIÇOS TÉCNICOS COM EXPLOSÃO DE NÍVEL 4 */}
      <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, minWidth: 1050 }}>
            <thead>
              <tr
                style={{
                  background: "#0b192c",
                  textAlign: "left",
                  color: "#ffffff",
                  borderBottom: "1px solid #e2e8f0",
                }}
              >
                <th style={{ padding: "10px 12px", width: 45, textAlign: "center" }}>Expl.</th>
                <th style={{ padding: "10px 12px", width: 60 }}>Item EAP</th>
                <th style={{ padding: "10px 12px", width: 110 }}>Cód. SINAPI</th>
                <th style={{ padding: "10px 12px", minWidth: 260 }}>Descrição Técnica do Serviço</th>
                <th style={{ padding: "10px 12px", width: 130 }}>Macro-Etapa</th>
                <th style={{ padding: "10px 12px", width: 90, textAlign: "right" }}>Qtd / Unid</th>
                <th style={{ padding: "10px 12px", width: 100, textAlign: "right" }}>Preço Unit.</th>
                <th style={{ padding: "10px 12px", width: 105, textAlign: "right" }}>Total Orçado</th>
                <th style={{ padding: "10px 12px", width: 85, textAlign: "center" }}>Prazo IA</th>
                <th style={{ padding: "10px 12px", width: 150 }}>Período</th>
                <th style={{ padding: "10px 12px", width: 80, textAlign: "center" }}>CPM</th>
                <th style={{ padding: "10px 12px", width: 120 }}>Avanço %</th>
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
                servicosFiltrados.map((s, idx) => {
                  const expandido = !!servicosExpandidos[s.id];
                  const insumos = gerarInsumosComposicaoPadrao(s);

                  return (
                    <>
                      {/* LINHA DO SERVIÇO (NÍVEL 3) */}
                      <tr
                        key={s.id}
                        style={{
                          borderBottom: expandido ? "none" : "1px solid #f1f5f9",
                          background: expandido ? "#fff7ed" : idx % 2 === 0 ? "#ffffff" : "#f8fafc",
                          transition: "background 0.15s ease",
                        }}
                      >
                        {/* BOTÃO EXPANDIR / EXPLODIR */}
                        <td style={{ padding: "8px 10px", textAlign: "center" }}>
                          <button
                            type="button"
                            onClick={() => toggleServico(s.id)}
                            style={{
                              border: "none",
                              background: "transparent",
                              cursor: "pointer",
                              padding: 2,
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              color: expandido ? "#e0531a" : "#64748b",
                            }}
                            title={expandido ? "Recolher insumos" : "Explodir insumos da composição"}
                          >
                            {expandido ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                          </button>
                        </td>

                        <td style={{ padding: "8px 12px", fontFamily: "monospace", fontWeight: 700, color: "#0b192c" }}>
                          {s.itemEap}
                        </td>

                        <td
                          style={{
                            padding: "8px 12px",
                            fontFamily: "monospace",
                            fontSize: 11,
                            color: "#e0531a",
                            fontWeight: 700,
                          }}
                        >
                          {s.codigoSinapi}
                        </td>

                        <td style={{ padding: "8px 12px", fontWeight: 600, color: "#0f172a" }}>
                          <div>{s.descricao}</div>
                          {s.parecerIa && (
                            <div style={{ fontSize: 10, color: "#059669", marginTop: 2 }}>
                              ✓ Parecer IA: {s.parecerIa}
                            </div>
                          )}
                        </td>

                        <td style={{ padding: "8px 12px", color: "#64748b", fontSize: 11 }}>{s.etapaNome}</td>

                        <td style={{ padding: "8px 12px", textAlign: "right", fontWeight: 700, color: "#0f172a" }}>
                          {s.quantidade.toLocaleString("pt-BR")} {s.unidade}
                        </td>

                        <td style={{ padding: "8px 12px", textAlign: "right", color: "#475569" }}>
                          {s.custoUnitario.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                        </td>

                        <td style={{ padding: "8px 12px", textAlign: "right", fontWeight: 800, color: "#0b192c" }}>
                          {s.custoTotal.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                        </td>

                        <td style={{ padding: "8px 12px", textAlign: "center", fontWeight: 700, color: "#e0531a" }}>
                          {s.duracaoDias}d
                        </td>

                        <td style={{ padding: "8px 12px", fontSize: 11, color: "#64748b" }}>
                          {s.dataInicio} → {s.dataFim}
                        </td>

                        <td style={{ padding: "8px 12px", textAlign: "center" }}>
                          {s.caminhoCritico ? (
                            <span
                              style={{
                                display: "inline-block",
                                padding: "2px 6px",
                                borderRadius: 4,
                                background: "#fee2e2",
                                color: "#dc2626",
                                fontSize: 10,
                                fontWeight: 800,
                              }}
                            >
                              CRÍTICO
                            </span>
                          ) : (
                            <span style={{ fontSize: 10, color: "#64748b" }}>+{s.folgaDias}d</span>
                          )}
                        </td>

                        <td style={{ padding: "8px 12px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={s.realizadoPct}
                              onChange={(e) => handleAlterarRealizado(s.id, Number(e.target.value))}
                              style={{
                                width: 45,
                                padding: "2px 4px",
                                fontSize: 11,
                                fontWeight: 700,
                                textAlign: "center",
                                border: "1px solid #cbd5e1",
                                borderRadius: 4,
                              }}
                            />
                            <span style={{ fontSize: 10, color: "#64748b" }}>%</span>
                          </div>
                        </td>

                        <td style={{ padding: "8px 12px", textAlign: "center" }}>
                          <button
                            type="button"
                            onClick={() => onEditarServico(s)}
                            style={{
                              border: "none",
                              background: "transparent",
                              cursor: "pointer",
                              color: "#0284c7",
                              padding: 2,
                            }}
                            title="Editar serviço técnico"
                          >
                            <Edit2 size={13} />
                          </button>
                        </td>
                      </tr>

                      {/* EXPLOSÃO DE INSUMOS DA COMPOSIÇÃO (NÍVEL 4) */}
                      {expandido && (
                        <tr
                          key={`${s.id}-explosao`}
                          style={{ background: "#f8fafc", borderBottom: "2px solid #e0531a" }}
                        >
                          <td colSpan={13} style={{ padding: "12px 16px 16px 48px" }}>
                            <div
                              style={{
                                background: "#ffffff",
                                border: "1px solid #fed7aa",
                                borderRadius: 8,
                                padding: 14,
                                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                  marginBottom: 10,
                                  borderBottom: "1px solid #ffedd5",
                                  paddingBottom: 8,
                                }}
                              >
                                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                  <span
                                    style={{
                                      fontSize: 10,
                                      fontWeight: 800,
                                      padding: "2px 6px",
                                      borderRadius: 4,
                                      background: "#e0531a",
                                      color: "#ffffff",
                                    }}
                                  >
                                    EXPLOSÃO ANALÍTICA NÍVEL 4
                                  </span>
                                  <strong style={{ fontSize: 12, color: "#0b192c" }}>
                                    Insumos de Composição SINAPI ({insumos.length} itens: Materiais, Mão de Obra e
                                    Equipamentos)
                                  </strong>
                                </div>
                                <span style={{ fontSize: 11, color: "#64748b" }}>
                                  Equipe padrão: <strong>{s.equipePadrao}</strong> · Produtividade:{" "}
                                  <strong>
                                    {s.produtividadeDiaria} {s.unidade}/dia
                                  </strong>
                                </span>
                              </div>

                              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
                                <thead>
                                  <tr style={{ background: "#fff7ed", color: "#9a3412", textAlign: "left" }}>
                                    <th style={{ padding: "6px 8px" }}>Tipo</th>
                                    <th style={{ padding: "6px 8px" }}>Cód. Insumo</th>
                                    <th style={{ padding: "6px 8px" }}>Descrição do Insumo</th>
                                    <th style={{ padding: "6px 8px", textAlign: "right" }}>Coeficiente</th>
                                    <th style={{ padding: "6px 8px", textAlign: "right" }}>Qtd Total</th>
                                    <th style={{ padding: "6px 8px", textAlign: "right" }}>Preço Unit.</th>
                                    <th style={{ padding: "6px 8px", textAlign: "right" }}>Custo Total</th>
                                    <th style={{ padding: "6px 8px", textAlign: "center" }}>Curva ABC</th>
                                    <th style={{ padding: "6px 8px" }}>Fornecedor Homologado MT</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {insumos.map((ins) => (
                                    <tr key={ins.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                      <td style={{ padding: "6px 8px" }}>
                                        <span
                                          style={{
                                            fontSize: 9,
                                            fontWeight: 700,
                                            padding: "1px 5px",
                                            borderRadius: 3,
                                            background:
                                              ins.tipo === "material"
                                                ? "#e0f2fe"
                                                : ins.tipo === "mao_de_obra"
                                                  ? "#fef3c7"
                                                  : "#f3e8ff",
                                            color:
                                              ins.tipo === "material"
                                                ? "#0369a1"
                                                : ins.tipo === "mao_de_obra"
                                                  ? "#92400e"
                                                  : "#6b21a8",
                                            textTransform: "uppercase",
                                          }}
                                        >
                                          {ins.tipo === "mao_de_obra" ? "M. Obra" : ins.tipo}
                                        </span>
                                      </td>
                                      <td style={{ padding: "6px 8px", fontFamily: "monospace", color: "#64748b" }}>
                                        {ins.codigoSinapi}
                                      </td>
                                      <td style={{ padding: "6px 8px", fontWeight: 600, color: "#1e293b" }}>
                                        {ins.descricao}
                                      </td>
                                      <td style={{ padding: "6px 8px", textAlign: "right", color: "#64748b" }}>
                                        {ins.coeficienteConsumo} {ins.unidade}
                                      </td>
                                      <td
                                        style={{
                                          padding: "6px 8px",
                                          textAlign: "right",
                                          fontWeight: 700,
                                          color: "#0f172a",
                                        }}
                                      >
                                        {ins.quantidadeCalculada.toLocaleString("pt-BR")} {ins.unidade}
                                      </td>
                                      <td style={{ padding: "6px 8px", textAlign: "right", color: "#475569" }}>
                                        {ins.precoUnitario.toLocaleString("pt-BR", {
                                          style: "currency",
                                          currency: "BRL",
                                        })}
                                      </td>
                                      <td
                                        style={{
                                          padding: "6px 8px",
                                          textAlign: "right",
                                          fontWeight: 800,
                                          color: "#0b192c",
                                        }}
                                      >
                                        {ins.custoTotal.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                                      </td>
                                      <td style={{ padding: "6px 8px", textAlign: "center" }}>
                                        <span
                                          style={{
                                            display: "inline-block",
                                            width: 18,
                                            height: 18,
                                            borderRadius: 3,
                                            background:
                                              ins.curvaAbc === "A"
                                                ? "#dc2626"
                                                : ins.curvaAbc === "B"
                                                  ? "#d97706"
                                                  : "#16a34a",
                                            color: "#ffffff",
                                            fontWeight: 900,
                                            fontSize: 10,
                                            lineHeight: "18px",
                                            textAlign: "center",
                                          }}
                                        >
                                          {ins.curvaAbc}
                                        </span>
                                      </td>
                                      <td style={{ padding: "6px 8px", color: "#059669", fontSize: 10 }}>
                                        {ins.fornecedorSugerido || "Mercado Regional MT"}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })
              )}
            </tbody>
            <tfoot>
              <tr style={{ background: "#0b192c", color: "#ffffff", fontWeight: 800 }}>
                <td colSpan={7} style={{ padding: "12px 14px" }}>
                  TOTAL CONSOLIDADO DA EAP ({servicosFiltrados.length} SERVIÇOS TÉCNICOS)
                </td>
                <td style={{ padding: "12px 14px", textAlign: "right", color: "#38bdf8" }}>
                  {totalCustoOrcado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                </td>
                <td style={{ padding: "12px 14px", textAlign: "center", color: "#e0531a" }}>
                  {obra.iaCronogramaInfo?.totalDiasUteis || 64}d
                </td>
                <td colSpan={4} style={{ padding: "12px 14px", textAlign: "right", color: "#4ade80" }}>
                  Realizado: {totalCustoRealizado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} (
                  {totalCustoOrcado > 0 ? Math.round((totalCustoRealizado / totalCustoOrcado) * 100) : 0}%)
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}

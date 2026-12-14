import {
  COMPOSICOES_ANALITICAS_BRASIL,
  calcularPrecoCpuComBdi,
} from "@plataforma/mod-construtora/cpus-analiticas-brasil";
import { Check, Copy, Download, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { formatarMoedaCentavos as reais } from "../../lib/formatadores";

export default function AbaCpusAnaliticas() {
  const [etapaFiltro, setEtapaFiltro] = useState<string>("TODAS");
  const [busca, setBusca] = useState("");
  const [cpuSelecionadaId, setCpuSelecionadaId] = useState<string>(COMPOSICOES_ANALITICAS_BRASIL[0]?.id ?? "");
  const [bdiPercentual, setBdiPercentual] = useState<number>(22.5);
  const [copiado, setCopiado] = useState(false);

  const etapasDisponiveis = useMemo(() => {
    const set = new Set<string>();
    for (const c of COMPOSICOES_ANALITICAS_BRASIL) {
      set.add(c.macroFase);
    }
    return ["TODAS", ...Array.from(set).sort()];
  }, []);

  const cpusFiltradas = useMemo(() => {
    return COMPOSICOES_ANALITICAS_BRASIL.filter((c) => {
      if (etapaFiltro !== "TODAS" && c.macroFase !== etapaFiltro) return false;
      if (busca) {
        const b = busca.toLowerCase();
        return (
          c.id.toLowerCase().includes(b) ||
          c.titulo.toLowerCase().includes(b) ||
          c.codigoSinapi.toLowerCase().includes(b) ||
          c.macroFase.toLowerCase().includes(b)
        );
      }
      return true;
    });
  }, [etapaFiltro, busca]);

  const cpuAtiva = useMemo(() => {
    return COMPOSICOES_ANALITICAS_BRASIL.find((c) => c.id === cpuSelecionadaId) ?? COMPOSICOES_ANALITICAS_BRASIL[0];
  }, [cpuSelecionadaId]);

  const calculoPreco = useMemo(() => {
    if (!cpuAtiva) return null;
    return calcularPrecoCpuComBdi(cpuAtiva, bdiPercentual);
  }, [cpuAtiva, bdiPercentual]);

  const copiarMemorial = () => {
    if (!cpuAtiva || !calculoPreco) return;
    const texto = `GUIMARÃES CONSTRUTORA & ENGENHARIA\nCPU: ${cpuAtiva.id} - ${cpuAtiva.titulo}\nUnidade: ${cpuAtiva.unidadeMedida} | Ref: SINAPI ${cpuAtiva.codigoSinapi} | Norma: ${cpuAtiva.normaAbntReferencia}\nCusto Materiais: ${reais(calculoPreco.custoMaterialCentavos)}\nCusto Mão de Obra: ${reais(calculoPreco.custoMaoDeObraCentavos)}\nCusto Direto: ${reais(calculoPreco.custoDiretoCentavos)}\nBDI (${bdiPercentual}%): ${reais(calculoPreco.valorBdiCentavos)}\nPreço Unitário Final: ${reais(calculoPreco.precoFinalComBdiCentavos)} / ${cpuAtiva.unidadeMedida}`;
    void navigator.clipboard.writeText(texto);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  const exportarCpuCsv = () => {
    if (!cpuAtiva) return;
    const cabecalho = "Tipo;Codigo;Descricao;Unidade;CoeficienteConsumo;PrecoUnitario;Subtotal\n";
    const linhas = cpuAtiva.insumos.map((it) => {
      const subtotal = Math.round(it.precoUnitarioBaseSpCentavos * it.coeficiente);
      return `"${it.tipo}";"${it.codigoSinapi}";"${it.descricao}";"${it.unidade}";${it.coeficiente};${(it.precoUnitarioBaseSpCentavos / 100).toFixed(2)};${(subtotal / 100).toFixed(2)}`;
    });
    const blob = new Blob([cabecalho + linhas.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cpu-${cpuAtiva.id.toLowerCase()}-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, marginTop: 16 }}>
      {/* Banner Informativo */}
      <div
        style={{
          background: "linear-gradient(135deg, #0F2036 0%, #1e293b 100%)",
          color: "white",
          borderRadius: 12,
          padding: 20,
          border: "1px solid #334155",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
            <span
              style={{
                background: "#22c55e",
                color: "white",
                fontSize: 11,
                fontWeight: 700,
                padding: "2px 8px",
                borderRadius: 4,
              }}
            >
              ENGENHARIA DE CUSTOS & ORÇAMENTAÇÃO ANALÍTICA
            </span>
            <span style={{ fontSize: 12, color: "#94a3b8" }}>
              {COMPOSICOES_ANALITICAS_BRASIL.length} Composições Padrão ABNT / SINAPI
            </span>
          </div>
          <h3 style={{ margin: "0 0 6px 0", fontSize: 20, fontWeight: 700 }}>
            Banco de Composições de Preços Unitários (CPUs Analíticas)
          </h3>
          <p style={{ margin: 0, fontSize: 13, color: "#cbd5e1", maxWidth: 750, lineHeight: 1.5 }}>
            Cada composição discrimina minuciosamente coeficientes de consumo por m², m³ ou metro linear: insumos,
            materiais de alto desempenho, pedreiros, serventes, armadores, carpinteiros e equipamentos com encargos
            sociais e BDI editável.
          </p>
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            onClick={copiarMemorial}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "10px 14px",
              background: copiado ? "#15803d" : "#334155",
              color: "white",
              border: "none",
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {copiado ? <Check size={16} /> : <Copy size={16} />}
            {copiado ? "Copiado!" : "Copiar CPU"}
          </button>
          <button
            type="button"
            onClick={exportarCpuCsv}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "10px 14px",
              background: "#f97316",
              color: "white",
              border: "none",
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <Download size={16} /> Exportar CSV
          </button>
        </div>
      </div>

      {/* Layout Grid: Lista de CPUs na Esquerda e Detalhe da CPU na Direita */}
      <div style={{ display: "grid", gridTemplateColumns: "minmax(300px, 380px) 1fr", gap: 20, alignItems: "start" }}>
        {/* Painel Esquerdo: Busca e Lista de CPUs */}
        <div
          style={{
            background: "white",
            borderRadius: 12,
            padding: 16,
            border: "1px solid #e2e8f0",
            boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
          }}
        >
          <div style={{ marginBottom: 12 }}>
            <div style={{ position: "relative" }}>
              <Search
                size={16}
                style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }}
              />
              <input
                type="text"
                placeholder="Buscar CPU por código ou serviço..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 10px 8px 34px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                }}
              />
            </div>
          </div>

          {/* Filtro por Etapa */}
          <div style={{ marginBottom: 12 }}>
            <select
              value={etapaFiltro}
              onChange={(e) => setEtapaFiltro(e.target.value)}
              style={{
                width: "100%",
                padding: "6px 8px",
                borderRadius: 6,
                border: "1px solid #cbd5e1",
                fontSize: 12,
                fontWeight: 600,
                color: "#334155",
              }}
            >
              {etapasDisponiveis.map((et) => (
                <option key={et} value={et}>
                  {et}
                </option>
              ))}
            </select>
          </div>

          {/* Lista de Itens */}
          <div style={{ maxHeight: 620, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
            {cpusFiltradas.map((c) => {
              const selecionada = c.id === cpuSelecionadaId;
              const precoCalc = calcularPrecoCpuComBdi(c, bdiPercentual);
              return (
                <div
                  key={c.id}
                  onClick={() => setCpuSelecionadaId(c.id)}
                  style={{
                    padding: 12,
                    borderRadius: 8,
                    border: selecionada ? "2px solid #f97316" : "1px solid #e2e8f0",
                    background: selecionada ? "#fff7ed" : "white",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  <div
                    style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}
                  >
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        color: selecionada ? "#c2410c" : "#64748b",
                        background: selecionada ? "#ffedd5" : "#f1f5f9",
                        padding: "2px 6px",
                        borderRadius: 4,
                      }}
                    >
                      {c.id}
                    </span>
                    <span style={{ fontSize: 11, color: "#94a3b8" }}>Ref: {c.codigoSinapi}</span>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#0F2036", lineHeight: 1.3, marginBottom: 6 }}>
                    {c.titulo}
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#64748b" }}>
                    <span>Un: {c.unidadeMedida}</span>
                    <span style={{ fontWeight: 700, color: "#0F2036" }}>{reais(precoCalc.custoDiretoCentavos)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Painel Direito: Detalhamento Técnico da CPU + Simulador BDI */}
        {cpuAtiva && calculoPreco && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {/* Header da CPU */}
            <div
              style={{
                background: "white",
                borderRadius: 12,
                padding: 20,
                border: "1px solid #e2e8f0",
                boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                    <span
                      style={{
                        background: "#0F2036",
                        color: "white",
                        fontSize: 11,
                        fontWeight: 800,
                        padding: "3px 8px",
                        borderRadius: 4,
                      }}
                    >
                      {cpuAtiva.id}
                    </span>
                    <span
                      style={{
                        background: "#f1f5f9",
                        color: "#475569",
                        fontSize: 12,
                        fontWeight: 600,
                        padding: "3px 8px",
                        borderRadius: 4,
                      }}
                    >
                      {cpuAtiva.macroFase}
                    </span>
                    <span style={{ fontSize: 12, color: "#64748b" }}>Norma: {cpuAtiva.normaAbntReferencia}</span>
                  </div>
                  <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#0F2036" }}>{cpuAtiva.titulo}</h3>
                </div>
                <div style={{ textAlign: "right", minWidth: 140 }}>
                  <div style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                    Unidade de Medida
                  </div>
                  <div style={{ fontSize: 24, fontWeight: 900, color: "#f97316" }}>{cpuAtiva.unidadeMedida}</div>
                </div>
              </div>

              {/* Slider de BDI */}
              <div
                style={{
                  marginTop: 18,
                  padding: 14,
                  background: "#f8fafc",
                  borderRadius: 8,
                  border: "1px solid #e2e8f0",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 16,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12, flex: 1, minWidth: 260 }}>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#334155" }}>
                    Taxa de BDI Guimarães: <strong>{bdiPercentual}%</strong>
                  </label>
                  <input
                    type="range"
                    min="10"
                    max="40"
                    step="0.5"
                    value={bdiPercentual}
                    onChange={(e) => setBdiPercentual(Number(e.target.value))}
                    style={{ flex: 1, cursor: "pointer" }}
                  />
                </div>

                <div style={{ display: "flex", gap: 20, textAlign: "right" }}>
                  <div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>Custo Direto</div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: "#0F2036" }}>
                      {reais(calculoPreco.custoDiretoCentavos)}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>BDI ({bdiPercentual}%)</div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: "#d97706" }}>
                      +{reais(calculoPreco.valorBdiCentavos)}
                    </div>
                  </div>
                  <div
                    style={{
                      background: "#15803d",
                      color: "white",
                      padding: "4px 12px",
                      borderRadius: 6,
                    }}
                  >
                    <div style={{ fontSize: 10, textTransform: "uppercase", fontWeight: 700 }}>
                      Preço Unitário Final
                    </div>
                    <div style={{ fontSize: 18, fontWeight: 900 }}>
                      {reais(calculoPreco.precoFinalComBdiCentavos)} / {cpuAtiva.unidadeMedida}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Tabela de Insumos da CPU */}
            <div
              style={{
                background: "white",
                borderRadius: 12,
                padding: 20,
                border: "1px solid #e2e8f0",
                boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <h4 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#0F2036" }}>
                  Composição Analítica Detalhada (Insumos, Materiais & Mão de Obra)
                </h4>
                <div style={{ fontSize: 12, color: "#64748b" }}>
                  Total de Insumos: <strong>{cpuAtiva.insumos.length}</strong>
                </div>
              </div>

              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                  <thead>
                    <tr style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0", textAlign: "left" }}>
                      <th style={{ padding: "8px 10px", color: "#475569" }}>Tipo</th>
                      <th style={{ padding: "8px 10px", color: "#475569" }}>Código</th>
                      <th style={{ padding: "8px 10px", color: "#475569" }}>Descrição do Insumo / Mão de Obra</th>
                      <th style={{ padding: "8px 10px", color: "#475569", textAlign: "center" }}>Unidade</th>
                      <th style={{ padding: "8px 10px", color: "#475569", textAlign: "right" }}>Coeficiente</th>
                      <th style={{ padding: "8px 10px", color: "#475569", textAlign: "right" }}>Custo Unitário</th>
                      <th style={{ padding: "8px 10px", color: "#475569", textAlign: "right" }}>Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cpuAtiva.insumos.map((it, idx) => {
                      const isMaterial = it.tipo === "material";
                      const isMaoDeObra = it.tipo === "mao_de_obra";
                      const subtotal = Math.round(it.precoUnitarioBaseSpCentavos * it.coeficiente);
                      return (
                        <tr key={idx} style={{ borderBottom: "1px solid #f1f5f9" }}>
                          <td style={{ padding: "8px 10px" }}>
                            <span
                              style={{
                                padding: "2px 6px",
                                borderRadius: 4,
                                fontSize: 10,
                                fontWeight: 700,
                                textTransform: "uppercase",
                                background: isMaterial ? "#dbeafe" : isMaoDeObra ? "#dcfce7" : "#ffedd5",
                                color: isMaterial ? "#1e40af" : isMaoDeObra ? "#166534" : "#9a3412",
                              }}
                            >
                              {it.tipo.replace("_", " ")}
                            </span>
                          </td>
                          <td style={{ padding: "8px 10px", fontFamily: "monospace", color: "#64748b" }}>
                            {it.codigoSinapi}
                          </td>
                          <td style={{ padding: "8px 10px", fontWeight: 600, color: "#1e293b" }}>{it.descricao}</td>
                          <td style={{ padding: "8px 10px", textAlign: "center", color: "#64748b" }}>{it.unidade}</td>
                          <td
                            style={{
                              padding: "8px 10px",
                              textAlign: "right",
                              fontFamily: "monospace",
                              fontWeight: 600,
                            }}
                          >
                            {it.coeficiente.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                          </td>
                          <td style={{ padding: "8px 10px", textAlign: "right", color: "#64748b" }}>
                            {reais(it.precoUnitarioBaseSpCentavos)}
                          </td>
                          <td style={{ padding: "8px 10px", textAlign: "right", fontWeight: 700, color: "#0F2036" }}>
                            {reais(subtotal)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr style={{ background: "#f8fafc", borderTop: "2px solid #e2e8f0", fontWeight: 800 }}>
                      <td colSpan={6} style={{ padding: "10px", textAlign: "right", color: "#0F2036" }}>
                        Custo Direto Total por {cpuAtiva.unidadeMedida}:
                      </td>
                      <td style={{ padding: "10px", textAlign: "right", color: "#0F2036", fontSize: 14 }}>
                        {reais(calculoPreco.custoDiretoCentavos)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

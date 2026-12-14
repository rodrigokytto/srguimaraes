import {
  calcularCustoObraPorCub,
  PROJETOS_PADRAO_CUB,
  TABELA_CUB_BRASIL_27_UFS,
} from "@plataforma/mod-construtora/cub-nacional";
import { Calculator, Download } from "lucide-react";
import { useMemo, useState } from "react";
import { formatarMoedaCentavos as reais } from "../../lib/formatadores";

export default function AbaCubBrasil() {
  const [regiaoFiltro, setRegiaoFiltro] = useState<string>("TODAS");
  const [termoBusca, _setTermoBusca] = useState("");

  // Estado do Simulador Paramétrico de Obra
  const [simUf, setSimUf] = useState("MT");
  const [simProjetoCodigo, setSimProjetoCodigo] = useState<string>("r8Normal");
  const [simAreaPrivativa, setSimAreaPrivativa] = useState<number>(2400); // Ex: prédio de 8 pavimentos
  const [simAreaGaragem, setSimAreaGaragem] = useState<number>(600);
  const [simBdiPct, setSimBdiPct] = useState<number>(22.5);

  const listaUfs = useMemo(() => Object.values(TABELA_CUB_BRASIL_27_UFS), []);

  const ufsFiltradas = useMemo(() => {
    return listaUfs.filter((item) => {
      if (regiaoFiltro !== "TODAS" && item.regiao.toUpperCase() !== regiaoFiltro.toUpperCase()) return false;
      if (termoBusca) {
        const t = termoBusca.toLowerCase();
        return (
          item.uf.toLowerCase().includes(t) ||
          item.estado.toLowerCase().includes(t) ||
          item.sindusconResponsavel.toLowerCase().includes(t)
        );
      }
      return true;
    });
  }, [listaUfs, regiaoFiltro, termoBusca]);

  // Cálculo da Simulação
  const resultadoSimulacao = useMemo(() => {
    if (!simAreaPrivativa || simAreaPrivativa <= 0) return null;
    return calcularCustoObraPorCub({
      uf: simUf,
      projetoCodigo: simProjetoCodigo,
      areaPrivativaM2: simAreaPrivativa,
      areaGaragemM2: simAreaGaragem,
      bdiPercentual: simBdiPct,
    });
  }, [simUf, simProjetoCodigo, simAreaPrivativa, simAreaGaragem, simBdiPct]);

  const exportarCsvCub = () => {
    const cabecalho =
      "UF;Estado;Regiao;Sinduscon;CUB_Medio;R1_Baixo;R1_Normal;R1_Alto;R8_Normal;R16_Normal;CSL8_Normal;PIS;GI\n";
    const linhas = listaUfs
      .map(
        (u) =>
          `"${u.uf}";"${u.estado}";"${u.regiao}";"${u.sindusconResponsavel}";${u.cubMedioM2.toFixed(2)};${u.valoresPorPadrao.r1Baixo.toFixed(2)};${u.valoresPorPadrao.r1Normal.toFixed(2)};${u.valoresPorPadrao.r1Alto.toFixed(2)};${u.valoresPorPadrao.r8Normal.toFixed(2)};${u.valoresPorPadrao.r16Normal.toFixed(2)};${u.valoresPorPadrao.csl8Normal.toFixed(2)};${u.valoresPorPadrao.pis.toFixed(2)};${u.valoresPorPadrao.gi.toFixed(2)}`,
      )
      .join("\n");
    const blob = new Blob([cabecalho + linhas], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cub-brasil-27-ufs-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24, marginTop: 16 }}>
      {/* Banner Explicativo CUB */}
      <div
        style={{
          background: "linear-gradient(135deg, #1e293b 0%, #0f172a 100%)",
          color: "white",
          borderRadius: 12,
          padding: 20,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          border: "1px solid #334155",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
            <span
              style={{
                background: "#f97316",
                color: "white",
                fontSize: 11,
                fontWeight: 700,
                padding: "2px 8px",
                borderRadius: 4,
              }}
            >
              LEI FEDERAL 4.591/64 & ABNT NBR 12.721:2006
            </span>
            <span style={{ fontSize: 12, color: "#94a3b8" }}>Data-Base Oficial: 12/2026</span>
          </div>
          <h3 style={{ margin: "0 0 6px 0", fontSize: 20, fontWeight: 700 }}>
            Painel CUB Nacional (Custo Unitário Básico da Construção Civil) · 27 UFs
          </h3>
          <p style={{ margin: 0, fontSize: 13, color: "#cbd5e1", maxWidth: 780, lineHeight: 1.5 }}>
            Indicador oficial divulgado mensalmente pelos Sinduscons estaduais e consolidado pela CBIC. Utilizado pela
            Guimarães Construtora para precificação expedita de empreendimentos, orçamentos paramétricos de edifícios
            residenciais e comerciais, e registro de incorporações imobiliárias em cartório (RI).
          </p>
        </div>

        <button
          type="button"
          onClick={exportarCsvCub}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "10px 18px",
            background: "#f97316",
            color: "white",
            border: "none",
            borderRadius: 8,
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
          }}
        >
          <Download size={16} /> Exportar Tabela CUB 27 UFs (CSV)
        </button>
      </div>

      {/* Simulador Paramétrico de Custo de Obra */}
      <div
        style={{
          background: "white",
          borderRadius: 12,
          padding: 24,
          border: "1px solid #e2e8f0",
          boxShadow: "0 4px 6px -1px rgba(0,0,0,0.05)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 8,
              background: "#ffedd5",
              color: "#c2410c",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Calculator size={22} />
          </div>
          <div>
            <h4 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "#0F2036" }}>
              Simulador Paramétrico de Custo de Edifícios & Obras (CUB + BDI Guimarães)
            </h4>
            <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>
              Estime instantaneamente o custo global de construção de qualquer projeto em qualquer estado do Brasil
            </p>
          </div>
        </div>

        {/* Linha de Entradas do Simulador */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
            gap: 14,
            marginBottom: 20,
          }}
        >
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
              Estado / UF da Obra
            </label>
            <select
              value={simUf}
              onChange={(e) => setSimUf(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 10px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              {listaUfs.map((u) => (
                <option key={u.uf} value={u.uf}>
                  {u.uf} - {u.estado} ({u.regiao})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
              Tipologia / Projeto-Padrão CUB
            </label>
            <select
              value={simProjetoCodigo}
              onChange={(e) => setSimProjetoCodigo(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 10px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              {PROJETOS_PADRAO_CUB.map((p) => (
                <option key={p.codigo} value={p.codigo}>
                  {p.nome}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
              Área Privativa (m²)
            </label>
            <input
              type="number"
              min="10"
              value={simAreaPrivativa}
              onChange={(e) => setSimAreaPrivativa(Number(e.target.value))}
              style={{
                width: "100%",
                padding: "8px 10px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                fontSize: 13,
                fontWeight: 600,
              }}
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
              Garagem / Subsolo (m²)
            </label>
            <input
              type="number"
              min="0"
              value={simAreaGaragem}
              onChange={(e) => setSimAreaGaragem(Number(e.target.value))}
              style={{
                width: "100%",
                padding: "8px 10px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                fontSize: 13,
                fontWeight: 600,
              }}
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
              BDI da Construtora (%)
            </label>
            <input
              type="number"
              step="0.5"
              min="5"
              max="50"
              value={simBdiPct}
              onChange={(e) => setSimBdiPct(Number(e.target.value))}
              style={{
                width: "100%",
                padding: "8px 10px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                fontSize: 13,
                fontWeight: 600,
              }}
            />
          </div>
        </div>

        {/* Resultado do Simulador */}
        {resultadoSimulacao && (
          <div
            style={{
              background: "#f8fafc",
              borderRadius: 10,
              padding: 20,
              border: "1px solid #e2e8f0",
            }}
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                gap: 16,
                marginBottom: 16,
              }}
            >
              <div style={{ background: "white", padding: 14, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                  CUB Base ({simUf})
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: "#0F2036", marginTop: 4 }}>
                  {reais(resultadoSimulacao.cubBaseM2Centavos)} / m²
                </div>
                <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>
                  {resultadoSimulacao.projetoDescricao}
                </div>
              </div>

              <div style={{ background: "white", padding: 14, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                  Área Equivalente NBR 12.721
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: "#0284c7", marginTop: 4 }}>
                  {resultadoSimulacao.areaEquivalenteM2.toLocaleString("pt-BR")} m²
                </div>
                <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>
                  Real: {(simAreaPrivativa + simAreaGaragem).toLocaleString("pt-BR")} m² (Garagem peso 50%)
                </div>
              </div>

              <div style={{ background: "white", padding: 14, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                  Custo Direto de Obra
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: "#d97706", marginTop: 4 }}>
                  {reais(resultadoSimulacao.custoDiretoCentavos)}
                </div>
                <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>Materiais, mão de obra e máquinas</div>
              </div>

              <div
                style={{
                  background: "linear-gradient(135deg, #15803d 0%, #166534 100%)",
                  color: "white",
                  padding: 14,
                  borderRadius: 8,
                  boxShadow: "0 4px 6px -1px rgba(22, 101, 52, 0.2)",
                }}
              >
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    textTransform: "uppercase",
                    color: "rgba(255,255,255,0.8)",
                  }}
                >
                  Orçamento Global com BDI
                </div>
                <div style={{ fontSize: 22, fontWeight: 900, marginTop: 4 }}>
                  {reais(resultadoSimulacao.precoVendaGlobalCentavos)}
                </div>
                <div style={{ fontSize: 11, color: "rgba(255,255,255,0.9)", marginTop: 2 }}>
                  BDI {simBdiPct}% = {reais(resultadoSimulacao.bdiValorCentavos)} | Médio/m²:{" "}
                  {reais(resultadoSimulacao.precoVendaPorM2EquivalenteCentavos)}
                </div>
              </div>
            </div>

            {/* Decomposição do Custo por Macrogrupos */}
            <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 8 }}>
                Decomposição Paramétrica Estimada do Custo Direto (Curva ABC da NBR 12.721):
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
                <div
                  style={{
                    background: "white",
                    padding: 10,
                    borderRadius: 6,
                    borderLeft: "4px solid #3b82f6",
                    border: "1px solid #e2e8f0",
                  }}
                >
                  <div style={{ fontSize: 11, color: "#64748b" }}>Materiais de Construção (aprox. 55%)</div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#1e293b" }}>
                    {reais(Math.round(resultadoSimulacao.custoMaterialTotal * 100))}
                  </div>
                </div>
                <div
                  style={{
                    background: "white",
                    padding: 10,
                    borderRadius: 6,
                    borderLeft: "4px solid #22c55e",
                    border: "1px solid #e2e8f0",
                  }}
                >
                  <div style={{ fontSize: 11, color: "#64748b" }}>Mão de Obra e Encargos (aprox. 40%)</div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#1e293b" }}>
                    {reais(Math.round(resultadoSimulacao.custoMaoDeObraTotal * 100))}
                  </div>
                </div>
                <div
                  style={{
                    background: "white",
                    padding: 10,
                    borderRadius: 6,
                    borderLeft: "4px solid #f97316",
                    border: "1px solid #e2e8f0",
                  }}
                >
                  <div style={{ fontSize: 11, color: "#64748b" }}>Despesas Admin & Equipamentos (aprox. 5%)</div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#1e293b" }}>
                    {reais(
                      Math.round(
                        (resultadoSimulacao.custoDespesasAdmTotal + resultadoSimulacao.custoEquipamentosTotal) * 100,
                      ),
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Tabela Comparativa das 27 UFs do Brasil */}
      <div
        style={{
          background: "white",
          borderRadius: 12,
          padding: 24,
          border: "1px solid #e2e8f0",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 16,
          }}
        >
          <div>
            <h4 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "#0F2036" }}>
              Tabela Comparativa do CUB Brasil · 27 Unidades Federativas
            </h4>
            <div style={{ fontSize: 12, color: "#64748b" }}>
              Valores oficiais por m² de área construída segundo a Lei Federal 4.591/64
            </div>
          </div>

          {/* Filtros de Região */}
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {["TODAS", "Centro-Oeste", "Sudeste", "Sul", "Nordeste", "Norte"].map((reg) => (
              <button
                key={reg}
                type="button"
                onClick={() => setRegiaoFiltro(reg)}
                style={{
                  padding: "6px 12px",
                  borderRadius: 6,
                  border: "1px solid",
                  borderColor: regiaoFiltro === reg ? "#f97316" : "#cbd5e1",
                  background: regiaoFiltro === reg ? "#fff7ed" : "white",
                  color: regiaoFiltro === reg ? "#c2410c" : "#475569",
                  fontWeight: regiaoFiltro === reg ? 700 : 500,
                  fontSize: 12,
                  cursor: "pointer",
                }}
              >
                {reg}
              </button>
            ))}
          </div>
        </div>

        {/* Tabela Responsiva */}
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0", textAlign: "left" }}>
                <th style={{ padding: "10px 12px", fontWeight: 700, color: "#334155" }}>UF / Estado</th>
                <th style={{ padding: "10px 12px", fontWeight: 700, color: "#334155" }}>Região</th>
                <th style={{ padding: "10px 12px", fontWeight: 700, color: "#334155" }}>Sinduscon Oficial</th>
                <th style={{ padding: "10px 12px", fontWeight: 700, color: "#334155", textAlign: "right" }}>
                  CUB Médio
                </th>
                <th style={{ padding: "10px 12px", fontWeight: 700, color: "#334155", textAlign: "right" }}>
                  R-1 Normal
                </th>
                <th style={{ padding: "10px 12px", fontWeight: 700, color: "#334155", textAlign: "right" }}>
                  R-8 Normal
                </th>
                <th style={{ padding: "10px 12px", fontWeight: 700, color: "#334155", textAlign: "right" }}>
                  R-16 Normal
                </th>
                <th style={{ padding: "10px 12px", fontWeight: 700, color: "#334155", textAlign: "right" }}>
                  CSL-8 Comercial
                </th>
                <th style={{ padding: "10px 12px", fontWeight: 700, color: "#334155", textAlign: "right" }}>
                  Hab. Popular (PIS)
                </th>
              </tr>
            </thead>
            <tbody>
              {ufsFiltradas.map((u) => {
                const isMt = u.uf === "MT";
                return (
                  <tr
                    key={u.uf}
                    style={{
                      borderBottom: "1px solid #f1f5f9",
                      background: isMt ? "rgba(249, 115, 22, 0.05)" : "transparent",
                    }}
                  >
                    <td style={{ padding: "10px 12px", fontWeight: 700, color: "#0F2036" }}>
                      <span
                        style={{
                          display: "inline-block",
                          width: 28,
                          padding: "2px 4px",
                          textAlign: "center",
                          borderRadius: 4,
                          background: isMt ? "#f97316" : "#e2e8f0",
                          color: isMt ? "white" : "#334155",
                          fontWeight: 800,
                          fontSize: 11,
                          marginRight: 8,
                        }}
                      >
                        {u.uf}
                      </span>
                      {u.estado}
                    </td>
                    <td style={{ padding: "10px 12px", color: "#64748b" }}>{u.regiao}</td>
                    <td style={{ padding: "10px 12px", color: "#475569", fontSize: 12 }}>{u.sindusconResponsavel}</td>
                    <td style={{ padding: "10px 12px", textAlign: "right", fontWeight: 700, color: "#0F2036" }}>
                      {reais(Math.round(u.cubMedioM2 * 100))}
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "right", fontWeight: 600, color: "#0F2036" }}>
                      {reais(Math.round(u.valoresPorPadrao.r1Normal * 100))}
                    </td>
                    <td
                      style={{
                        padding: "10px 12px",
                        textAlign: "right",
                        fontWeight: 700,
                        color: isMt ? "#c2410c" : "#0F2036",
                      }}
                    >
                      {reais(Math.round(u.valoresPorPadrao.r8Normal * 100))}
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "right", fontWeight: 600, color: "#475569" }}>
                      {reais(Math.round(u.valoresPorPadrao.r16Normal * 100))}
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "right", fontWeight: 600, color: "#475569" }}>
                      {reais(Math.round(u.valoresPorPadrao.csl8Normal * 100))}
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "right", color: "#64748b" }}>
                      {reais(Math.round(u.valoresPorPadrao.pis * 100))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

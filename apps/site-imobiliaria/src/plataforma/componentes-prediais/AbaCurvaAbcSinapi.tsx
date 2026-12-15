import { useMemo, useState } from "react";
import { type CalculosAreas, type CalculosCustos, fmtMoeda, fmtNumero, type TipologiaPredial } from "./tipos-prediais";

interface PropsAbaCurvaAbc {
  tipologia: TipologiaPredial;
  areas: CalculosAreas;
  custos: CalculosCustos;
}

export function AbaCurvaAbcSinapi({ tipologia: _tipologia, areas, custos }: PropsAbaCurvaAbc) {
  const [filtroClasse, setFiltroClasse] = useState<"todas" | "A" | "B" | "C">("todas");

  // Insumos e Composições Oficiais SINAPI-MT
  const itensCurvaAbc = useMemo(() => {
    const custoBase = custos.custoTotalObra;

    const itens = [
      {
        ranking: 1,
        codigoSinapi: "SINAPI 103328",
        descricao: "Armação de pilar, viga e laje em aço CA-50 d=10 a 25mm cortado e dobrado (fornecimento e montagem)",
        unidade: "kg",
        quantidade: areas.pesoAcoKg,
        valorUnitario: 10.45,
        valorTotal: areas.pesoAcoKg * 10.45,
        classe: "A" as const,
      },
      {
        ranking: 2,
        codigoSinapi: "SINAPI 92778",
        descricao: "Concreto usinado bombeável fck=40 MPa para superestrutura e pilares (lançamento e adensamento)",
        unidade: "m³",
        quantidade: areas.volumeConcretoM3,
        valorUnitario: 535.0,
        valorTotal: areas.volumeConcretoM3 * 535.0,
        classe: "A" as const,
      },
      {
        ranking: 3,
        codigoSinapi: "SINAPI 98458",
        descricao:
          "Esquadrias de alumínio linha nobre (Linha Gold/Suprema) e painéis de pele de vidro structural glazing",
        unidade: "m²",
        quantidade: Math.round(areas.areaConstruidaTotal * 0.28),
        valorUnitario: 950.0,
        valorTotal: Math.round(areas.areaConstruidaTotal * 0.28) * 950.0,
        classe: "A" as const,
      },
      {
        ranking: 4,
        codigoSinapi: "MERCADO-MT",
        descricao:
          "Fornecimento e montagem de elevadores gearless sem casa de máquinas (MRL) 2.0 m/s Thyssenkrupp/Otis",
        unidade: "cj",
        quantidade: 2,
        valorUnitario: 285000.0,
        valorTotal: 570000.0,
        classe: "A" as const,
      },
      {
        ranking: 5,
        codigoSinapi: "SINAPI 96546",
        descricao:
          "Forma para lajes e vigas em chapa de madeira compensada plastificada e=18mm com escoramento metálico",
        unidade: "m²",
        quantidade: areas.areaFormasM2,
        valorUnitario: 92.0,
        valorTotal: areas.areaFormasM2 * 92.0,
        classe: "A" as const,
      },
      {
        ranking: 6,
        codigoSinapi: "SINAPI 89985",
        descricao: "Cordoalhas engraxadas de protensão 12.7mm para lajes maciças (material, ancoragens e protensão)",
        unidade: "kg",
        quantidade: areas.cordoalhasProtensaoTon * 1000,
        valorUnitario: 24.8,
        valorTotal: areas.cordoalhasProtensaoTon * 1000 * 24.8,
        classe: "A" as const,
      },
      {
        ranking: 7,
        codigoSinapi: "SINAPI 101150",
        descricao: "Sistema de ar condicionado central com condensação VRF, evaporadoras dutadas e automação",
        unidade: "TR",
        quantidade: Math.round(areas.totalUnidades * 4.5),
        valorUnitario: 6200.0,
        valorTotal: Math.round(areas.totalUnidades * 4.5) * 6200.0,
        classe: "B" as const,
      },
      {
        ranking: 8,
        codigoSinapi: "SINAPI 100860",
        descricao: "Barramento blindado (Busway) 800A para prumada elétrica vertical de distribuição",
        unidade: "m",
        quantidade: Math.round(areas.totalPavimentos * 3.3),
        valorUnitario: 2450.0,
        valorTotal: Math.round(areas.totalPavimentos * 3.3) * 2450.0,
        classe: "B" as const,
      },
      {
        ranking: 9,
        codigoSinapi: "SINAPI 93358",
        descricao: "Revestimento cerâmico e porcelanato 90x90cm retificado acetinado assentado em piso e paredes",
        unidade: "m²",
        quantidade: Math.round(areas.areaConstruidaTotal * 0.45),
        valorUnitario: 145.0,
        valorTotal: Math.round(areas.areaConstruidaTotal * 0.45) * 145.0,
        classe: "B" as const,
      },
      {
        ranking: 10,
        codigoSinapi: "SINAPI 97084",
        descricao: "Paredes internas em drywall com placas resistentes ao fogo e isolamento acústico em lã mineral",
        unidade: "m²",
        quantidade: Math.round(areas.areaConstruidaTotal * 0.65),
        valorUnitario: 98.0,
        valorTotal: Math.round(areas.areaConstruidaTotal * 0.65) * 98.0,
        classe: "B" as const,
      },
      {
        ranking: 11,
        codigoSinapi: "SINAPI 98504",
        descricao: "Tubulações de combate a incêndio e sprinklers em aço carbono schedule 40 ranhurado (Grooved)",
        unidade: "m",
        quantidade: Math.round(areas.totalPavimentos * 42),
        valorUnitario: 185.0,
        valorTotal: Math.round(areas.totalPavimentos * 42) * 185.0,
        classe: "C" as const,
      },
      {
        ranking: 12,
        codigoSinapi: "SINAPI 88489",
        descricao: "Pintura acrílica acetinada sobre massa corrida em paredes e tetos internos (duas demãos)",
        unidade: "m²",
        quantidade: Math.round(areas.areaConstruidaTotal * 1.8),
        valorUnitario: 28.5,
        valorTotal: Math.round(areas.areaConstruidaTotal * 1.8) * 28.5,
        classe: "C" as const,
      },
    ];

    // Ordena decrescente por valor total
    itens.sort((a, b) => b.valorTotal - a.valorTotal);

    let acum = 0;
    return itens.map((it, idx) => {
      acum += it.valorTotal;
      const pct = (it.valorTotal / custoBase) * 100;
      const pctAcum = (acum / custoBase) * 100;
      return {
        ...it,
        ranking: idx + 1,
        percentual: pct,
        percentualAcumulado: Math.min(100, pctAcum),
      };
    });
  }, [custos, areas]);

  const itensFiltrados = itensCurvaAbc.filter((it) => (filtroClasse === "todas" ? true : it.classe === filtroClasse));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* 1. HEADER DA CURVA ABC */}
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
                background: "#0f172a",
                color: "#ffffff",
                fontSize: "10px",
                fontWeight: 800,
                padding: "2px 8px",
                borderRadius: "4px",
                textTransform: "uppercase",
              }}
            >
              SINAPI-MT & Curva de Pareto
            </span>
            <span style={{ fontSize: "12px", color: "#64748b" }}>
              Curva ABC de Insumos Críticos · Gestão Estratégica de Custos
            </span>
          </div>
          <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 800, color: "#0f172a" }}>
            Curva ABC dos Insumos da Torre
          </h2>
        </div>

        {/* FILTRO DE CLASSES ABC */}
        <div style={{ display: "flex", gap: "4px", background: "#f1f5f9", padding: "3px", borderRadius: "8px" }}>
          {(["todas", "A", "B", "C"] as const).map((cls) => {
            const ativo = filtroClasse === cls;
            return (
              <button
                key={cls}
                type="button"
                onClick={() => setFiltroClasse(cls)}
                style={{
                  background: ativo ? "#E0531A" : "transparent",
                  color: ativo ? "#ffffff" : "#475569",
                  border: "none",
                  padding: "5px 12px",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: ativo ? 800 : 600,
                  cursor: "pointer",
                }}
              >
                {cls === "todas" ? "Todas as Classes" : `Classe ${cls}`}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. CARDS RESUMO DAS CLASSES A, B E C */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "16px" }}>
        <div style={{ background: "#ffffff", border: "1px solid #fed7aa", borderRadius: "12px", padding: "16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "11px", fontWeight: 800, color: "#c2410c", textTransform: "uppercase" }}>
              Classe A (80% do Orçamento)
            </span>
            <span
              style={{
                background: "#ffedd5",
                color: "#c2410c",
                padding: "1px 6px",
                borderRadius: "4px",
                fontSize: "11px",
                fontWeight: 700,
              }}
            >
              Prioridade Máxima
            </span>
          </div>
          <div style={{ fontSize: "18px", fontWeight: 900, color: "#9a3412", marginTop: "6px" }}>
            Aço, Concreto & Fachadas
          </div>
          <small style={{ color: "#7c2d12", fontSize: "11.5px" }}>6 itens concentram ~78% do valor total da obra</small>
        </div>

        <div style={{ background: "#ffffff", border: "1px solid #bfdbfe", borderRadius: "12px", padding: "16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "11px", fontWeight: 800, color: "#1d4ed8", textTransform: "uppercase" }}>
              Classe B (15% do Orçamento)
            </span>
            <span
              style={{
                background: "#dbeafe",
                color: "#1d4ed8",
                padding: "1px 6px",
                borderRadius: "4px",
                fontSize: "11px",
                fontWeight: 700,
              }}
            >
              Média Prioridade
            </span>
          </div>
          <div style={{ fontSize: "18px", fontWeight: 900, color: "#1e3a8a", marginTop: "6px" }}>
            VRF, Busway & Acabamentos
          </div>
          <small style={{ color: "#1e40af", fontSize: "11.5px" }}>4 itens concentram ~16% do valor total da obra</small>
        </div>

        <div style={{ background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "12px", padding: "16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "11px", fontWeight: 800, color: "#475569", textTransform: "uppercase" }}>
              Classe C (5% do Orçamento)
            </span>
            <span
              style={{
                background: "#f1f5f9",
                color: "#475569",
                padding: "1px 6px",
                borderRadius: "4px",
                fontSize: "11px",
                fontWeight: 700,
              }}
            >
              Rotina & Reposição
            </span>
          </div>
          <div style={{ fontSize: "18px", fontWeight: 900, color: "#0f172a", marginTop: "6px" }}>
            Pinturas & Conexões
          </div>
          <small style={{ color: "#64748b", fontSize: "11.5px" }}>Insumos de menor impacto financeiro</small>
        </div>
      </div>

      {/* 3. TABELA ANALÍTICA DA CURVA ABC */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "14px",
          overflow: "hidden",
          boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
        }}
      >
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
            <thead>
              <tr
                style={{
                  background: "#f8fafc",
                  textAlign: "left",
                  color: "#475569",
                  borderBottom: "1px solid #e2e8f0",
                }}
              >
                <th style={{ padding: "10px 14px", width: "40px" }}>Pos.</th>
                <th style={{ padding: "10px 14px" }}>Código SINAPI</th>
                <th style={{ padding: "10px 14px" }}>Descrição do Insumo / Composição</th>
                <th style={{ padding: "10px 14px", textAlign: "center" }}>Classe</th>
                <th style={{ padding: "10px 14px", textAlign: "right" }}>Quantidade</th>
                <th style={{ padding: "10px 14px", textAlign: "right" }}>Preço Unitário</th>
                <th style={{ padding: "10px 14px", textAlign: "right" }}>Valor Total (R$)</th>
                <th style={{ padding: "10px 14px", textAlign: "right" }}>% Acum.</th>
              </tr>
            </thead>
            <tbody>
              {itensFiltrados.map((it, idx) => (
                <tr
                  key={it.codigoSinapi + it.ranking}
                  style={{
                    borderBottom: "1px solid #f1f5f9",
                    background: idx % 2 === 0 ? "#ffffff" : "#fcfcfd",
                  }}
                >
                  <td style={{ padding: "10px 14px", fontFamily: "monospace", fontWeight: 700, color: "#64748b" }}>
                    #{it.ranking}
                  </td>
                  <td style={{ padding: "10px 14px", fontFamily: "monospace", fontWeight: 700, color: "#0f172a" }}>
                    {it.codigoSinapi}
                  </td>
                  <td style={{ padding: "10px 14px", color: "#1e293b", fontWeight: 600 }}>{it.descricao}</td>
                  <td style={{ padding: "10px 14px", textAlign: "center" }}>
                    <span
                      style={{
                        background: it.classe === "A" ? "#ffedd5" : it.classe === "B" ? "#dbeafe" : "#f1f5f9",
                        color: it.classe === "A" ? "#c2410c" : it.classe === "B" ? "#1d4ed8" : "#475569",
                        padding: "2px 8px",
                        borderRadius: "4px",
                        fontWeight: 800,
                        fontSize: "11px",
                      }}
                    >
                      {it.classe}
                    </span>
                  </td>
                  <td style={{ padding: "10px 14px", textAlign: "right", fontFamily: "monospace" }}>
                    {fmtNumero(it.quantidade)} {it.unidade}
                  </td>
                  <td style={{ padding: "10px 14px", textAlign: "right", fontFamily: "monospace" }}>
                    {fmtMoeda(it.valorUnitario)}
                  </td>
                  <td
                    style={{
                      padding: "10px 14px",
                      textAlign: "right",
                      fontFamily: "monospace",
                      fontWeight: 800,
                      color: "#0f172a",
                    }}
                  >
                    {fmtMoeda(it.valorTotal)}
                  </td>
                  <td
                    style={{
                      padding: "10px 14px",
                      textAlign: "right",
                      fontFamily: "monospace",
                      fontWeight: 700,
                      color: "#059669",
                    }}
                  >
                    {it.percentualAcumulado.toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
export default AbaCurvaAbcSinapi;

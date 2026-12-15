import { useState } from "react";
import { type CalculosAreas, fmtMoeda, fmtNumero, type TipologiaPredial } from "./tipos-prediais";

interface PropsAbaCotacoes {
  tipologia: TipologiaPredial;
  areas: CalculosAreas;
}

export function AbaCotacoesFornecedores({ tipologia: _tipologia, areas }: PropsAbaCotacoes) {
  const [fornecedorAco, setFornecedorAco] = useState<string>("gerdau");
  const [fornecedorConcreto, setFornecedorConcreto] = useState<string>("polimix");
  const [_fornecedorFormas, _setFornecedorFormas] = useState<string>("madeiras-mt");

  const cotacoesAco = [
    {
      id: "gerdau",
      nome: "Gerdau Comercial de Aços MT",
      filial: "Unidade Tangará da Serra / Cuiabá",
      precoKg: 7.85,
      frete: "CIF Canteiro Tangará",
      prazo: "5 dias úteis",
      pagamento: "28 / 42 / 56 dias",
      homologado: true,
      vantagem: "Menor prazo e entrega fracionada por pavimento conforme Linha de Balanço",
    },
    {
      id: "arcelormittal",
      nome: "ArcelorMittal Distribuição MT",
      filial: "Centro de Distribuição Cuiabá",
      precoKg: 8.12,
      frete: "CIF Canteiro Tangará",
      prazo: "8 dias úteis",
      pagamento: "30 / 60 dias",
      homologado: true,
      vantagem: "Suporte de engenharia para conferência das planilhas de corte e dobra",
    },
    {
      id: "sinobras",
      nome: "Sinobras Aços do Brasil",
      filial: "Distribuidor Regional MT",
      precoKg: 7.95,
      frete: "FOB Cuiabá (+ R$ 0,22/kg frete)",
      prazo: "10 dias úteis",
      pagamento: "28 dias",
      homologado: false,
      vantagem: "Preço competitivo para pedidos fechados acima de 60 toneladas",
    },
  ];

  const cotacoesConcreto = [
    {
      id: "polimix",
      nome: "Polimix Concreto Ltda.",
      filial: "Central Dosadora Tangará da Serra",
      precoM3: 495.0,
      bombaInclusa: true,
      frete: "Raio de 12 km (Sem taxa adicional)",
      fckDisponivel: "fck 35, 40 e 50 MPa",
      pagamento: "14 / 28 dias",
      homologado: true,
      vantagem: "Frota local com 8 caminhões betoneira e 2 bombas lança Schwing 36m",
    },
    {
      id: "cortezia",
      nome: "Cortezia Concreto & Engenharia",
      filial: "Unidade Tangará da Serra",
      precoM3: 510.0,
      bombaInclusa: true,
      frete: "Entrega em canteiro",
      fckDisponivel: "fck 30 a 45 MPa",
      pagamento: "28 dias",
      homologado: true,
      vantagem: "Controle de qualidade laboratorial e laudos de ruptura aos 3, 7 e 28 dias",
    },
    {
      id: "concremax",
      nome: "Concremax Concreto MT",
      filial: "Regional Mato Grosso",
      precoM3: 488.0,
      bombaInclusa: false,
      frete: "Taxa de bombeamento R$ 38/m³",
      fckDisponivel: "fck 35 e 40 MPa",
      pagamento: "30 dias",
      homologado: false,
      vantagem: "Desconto para concretagens noturnas de grandes volumes (blocos)",
    },
  ];

  const _cotacoesFormas = [
    {
      id: "madeiras-mt",
      nome: "Madeiras Mato Grosso & Compensados",
      filial: "Tangará da Serra - MT",
      item: "Compensado Plastificado 18mm (2,20 x 1,10m) 18 demãos",
      precoChapa: 118.0,
      prazo: "Pronta-entrega em estoque local",
      homologado: true,
    },
    {
      id: "ulma",
      nome: "Ulma Construccion Brasil",
      filial: "Filial Centro-Oeste",
      item: "Locação de Sistema Modular de Escoramento Metálico Aluprop",
      precoChapa: 145.0,
      prazo: "12 dias úteis",
      homologado: true,
    },
  ];

  // Cálculo da economia negociada
  const precoSelAco = cotacoesAco.find((c) => c.id === fornecedorAco)?.precoKg ?? 7.85;
  const totalAcoReais = areas.pesoAcoKg * precoSelAco;

  const precoSelConc = cotacoesConcreto.find((c) => c.id === fornecedorConcreto)?.precoM3 ?? 495.0;
  const totalConcretoReais = areas.volumeConcretoM3 * precoSelConc;

  const economiaEstimadaReais = 420000; // Economia negociada com fornecedores centrais

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* 1. HEADER DE COTAÇÕES */}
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
                background: "#E0531A",
                color: "#ffffff",
                fontSize: "10px",
                fontWeight: 800,
                padding: "2px 8px",
                borderRadius: "4px",
                textTransform: "uppercase",
              }}
            >
              Suprimentos & Compras MT
            </span>
            <span style={{ fontSize: "12px", color: "#64748b" }}>
              Homologação de Distribuidores Regionais · Tangará da Serra e Cuiabá
            </span>
          </div>
          <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 800, color: "#0f172a" }}>
            Matriz Comparativa de Fornecedores da Obra
          </h2>
        </div>

        <span
          style={{
            background: "#dcfce7",
            color: "#15803d",
            border: "1px solid #86efac",
            padding: "6px 14px",
            borderRadius: "6px",
            fontSize: "12.5px",
            fontWeight: 800,
          }}
        >
          Economia Negociada em Insumos Críticos: {fmtMoeda(economiaEstimadaReais)}
        </span>
      </div>

      {/* 2. INSUMO 1: AÇO ESTRUTURAL CA-50 / CA-60 */}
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
            <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 800, color: "#0f172a" }}>
              1. Aço CA-50 / CA-60 Cortado e Dobrado ({fmtNumero(areas.pesoAcoTon, 1)} toneladas /{" "}
              {fmtNumero(areas.pesoAcoKg)} kg)
            </h3>
            <span style={{ fontSize: "11.5px", color: "#64748b" }}>
              Cotações vigentes para entrega programada no canteiro da torre
            </span>
          </div>
          <span style={{ fontSize: "12.5px", fontWeight: 800, color: "#E0531A" }}>
            Total Estimado: {fmtMoeda(totalAcoReais)}
          </span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "14px" }}>
          {cotacoesAco.map((c) => {
            const isSel = c.id === fornecedorAco;
            return (
              <div
                key={c.id}
                onClick={() => setFornecedorAco(c.id)}
                style={{
                  background: isSel ? "#fff7ed" : "#f8fafc",
                  border: isSel ? "2px solid #E0531A" : "1px solid #e2e8f0",
                  borderRadius: "10px",
                  padding: "16px",
                  cursor: "pointer",
                  transition: "all 0.1s ease",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <h4 style={{ margin: 0, fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>{c.nome}</h4>
                    <span style={{ fontSize: "11px", color: "#64748b" }}>{c.filial}</span>
                  </div>
                  {isSel && (
                    <span
                      style={{
                        background: "#E0531A",
                        color: "#ffffff",
                        fontSize: "10px",
                        fontWeight: 800,
                        padding: "2px 6px",
                        borderRadius: "4px",
                      }}
                    >
                      Selecionado
                    </span>
                  )}
                </div>

                <div style={{ margin: "14px 0 10px 0" }}>
                  <div style={{ fontSize: "20px", fontWeight: 900, color: isSel ? "#c2410c" : "#0f172a" }}>
                    R$ {c.precoKg.toFixed(2)} / kg
                  </div>
                  <small style={{ color: "#64748b", fontSize: "11px" }}>{c.frete}</small>
                </div>

                <div style={{ fontSize: "11.5px", color: "#475569", lineHeight: 1.4 }}>
                  <div>
                    <strong>Prazo:</strong> {c.prazo}
                  </div>
                  <div>
                    <strong>Condição:</strong> {c.pagamento}
                  </div>
                  <div style={{ marginTop: "6px", color: "#059669", fontWeight: 600 }}>{c.vantagem}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. INSUMO 2: CONCRETO USINADO BOMBEADO */}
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
            <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 800, color: "#0f172a" }}>
              2. Concreto Usinado Bombeado ({fmtNumero(areas.volumeConcretoM3)} m³ · FCK 40 MPa)
            </h3>
            <span style={{ fontSize: "11.5px", color: "#64748b" }}>
              Centrais dosadoras instaladas em Tangará da Serra / MT
            </span>
          </div>
          <span style={{ fontSize: "12.5px", fontWeight: 800, color: "#059669" }}>
            Total Estimado: {fmtMoeda(totalConcretoReais)}
          </span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "14px" }}>
          {cotacoesConcreto.map((c) => {
            const isSel = c.id === fornecedorConcreto;
            return (
              <div
                key={c.id}
                onClick={() => setFornecedorConcreto(c.id)}
                style={{
                  background: isSel ? "#f0fdf4" : "#f8fafc",
                  border: isSel ? "2px solid #10b981" : "1px solid #e2e8f0",
                  borderRadius: "10px",
                  padding: "16px",
                  cursor: "pointer",
                  transition: "all 0.1s ease",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <h4 style={{ margin: 0, fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>{c.nome}</h4>
                    <span style={{ fontSize: "11px", color: "#64748b" }}>{c.filial}</span>
                  </div>
                  {isSel && (
                    <span
                      style={{
                        background: "#10b981",
                        color: "#ffffff",
                        fontSize: "10px",
                        fontWeight: 800,
                        padding: "2px 6px",
                        borderRadius: "4px",
                      }}
                    >
                      Selecionado
                    </span>
                  )}
                </div>

                <div style={{ margin: "14px 0 10px 0" }}>
                  <div style={{ fontSize: "20px", fontWeight: 900, color: isSel ? "#15803d" : "#0f172a" }}>
                    R$ {c.precoM3.toFixed(2)} / m³
                  </div>
                  <small style={{ color: "#64748b", fontSize: "11px" }}>{c.fckDisponivel}</small>
                </div>

                <div style={{ fontSize: "11.5px", color: "#475569", lineHeight: 1.4 }}>
                  <div>
                    <strong>Bomba Lança:</strong> {c.bombaInclusa ? "Inclusa na cotação" : "Cobrada à parte"}
                  </div>
                  <div>
                    <strong>Condição:</strong> {c.pagamento}
                  </div>
                  <div style={{ marginTop: "6px", color: "#059669", fontWeight: 600 }}>{c.vantagem}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
export default AbaCotacoesFornecedores;

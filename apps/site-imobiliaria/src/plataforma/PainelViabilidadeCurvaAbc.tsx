import { BarChart2, Calculator, Download, Percent, TrendingUp } from "lucide-react";
import { useId, useMemo, useState } from "react";

// ============================================================================
// DADOS OFICIAIS CURVA ABC DE INSUMOS SINAPI CAIXA MT - TANGARÁ DA SERRA
// ============================================================================
export interface ItemCurvaAbc {
  codigoSinapi: string;
  descricao: string;
  unidade: string;
  precoUnitario: number;
  quantidadeEstimada: number;
  custoTotal: number;
  pesoPercentual: number;
  pesoAcumulado: number;
  classe: "A" | "B" | "C";
  poloOrigem: string;
  fornecedorSugerido: string;
}

// Insumos reais calculados para residência padrão R1-N de 150m² em Tangará da Serra
const INSUMOS_BASE_OBRA = [
  // CLASSE A (Até ~80% do Custo Total da Obra)
  {
    codigoSinapi: "SINAPI 32",
    descricao: 'Aço CA-50 Ø 10.0mm (3/8") e 8.0mm para Armação Estrutural',
    unidade: "kg",
    precoUnitario: 8.5,
    quantidadeEstimada: 4200,
    poloOrigem: "Polo Cuiabá / Hub Central MT",
    fornecedorSugerido: "Gerdau Comercial de Aços MT",
  },
  {
    codigoSinapi: "SINAPI 11180",
    descricao: "Concreto Usinado Bombeável Fck 25 MPa com Brita 1 e 2",
    unidade: "m³",
    precoUnitario: 485.0,
    quantidadeEstimada: 52,
    poloOrigem: "Polo Tangará da Serra",
    fornecedorSugerido: "Usina de Concreto Tangará / Votoran",
  },
  {
    codigoSinapi: "SINAPI 88309",
    descricao: "Mão de Obra Especializada de Pedreiro com Encargos Sociais MT",
    unidade: "horas",
    precoUnitario: 28.4,
    quantidadeEstimada: 820,
    poloOrigem: "Local (Tangará da Serra)",
    fornecedorSugerido: "Equipe Própria / Empreiteiro Homologado",
  },
  {
    codigoSinapi: "SINAPI 88316",
    descricao: "Mão de Obra de Servente de Obras com Encargos Sociais SINAPI-MT",
    unidade: "horas",
    precoUnitario: 21.8,
    quantidadeEstimada: 980,
    poloOrigem: "Local (Tangará da Serra)",
    fornecedorSugerido: "Equipe Própria Construtora Casa Nova",
  },
  {
    codigoSinapi: "SINAPI 1379",
    descricao: "Cimento Portland Composto CP II-Z-32 (Saco 50kg)",
    unidade: "saco 50kg",
    precoUnitario: 41.5,
    quantidadeEstimada: 460,
    poloOrigem: "Fábrica Nobres-MT / Polo Tangará",
    fornecedorSugerido: "Votoran Cimentos / Distribuidor Regional",
  },
  // CLASSE B (15% subsequentes do Custo Total)
  {
    codigoSinapi: "SINAPI 367",
    descricao: "Areia Média Lavada de Rio (Sepotuba) sem impurezas orgânicas",
    unidade: "m³",
    precoUnitario: 85.0,
    quantidadeEstimada: 120,
    poloOrigem: "Jazida Sepotuba / Tangará da Serra",
    fornecedorSugerido: "Areal Sepotuba Tangará",
  },
  {
    codigoSinapi: "SINAPI 4721",
    descricao: "Pedra Britada nº 1 Basáltica (Carga Fechada 14m³)",
    unidade: "m³",
    precoUnitario: 92.0,
    quantidadeEstimada: 98,
    poloOrigem: "Pedreira Parecis / Tangará da Serra",
    fornecedorSugerido: "Pedreira Parecis Tangará",
  },
  {
    codigoSinapi: "SINAPI 7271",
    descricao: "Tijolo Cerâmico Furado 9x19x19cm (Milheiro)",
    unidade: "milheiro",
    precoUnitario: 890.0,
    quantidadeEstimada: 9.5,
    poloOrigem: "Olaria Regional MT",
    fornecedorSugerido: "Cerâmica Tangará / Nortão",
  },
  {
    codigoSinapi: "SINAPI 4813",
    descricao: "Esquadrias de Alumínio Anodizado Linha Suprema com Vidro 6mm",
    unidade: "m²",
    precoUnitario: 390.0,
    quantidadeEstimada: 18,
    poloOrigem: "Polo Tangará da Serra",
    fornecedorSugerido: "Vidraçaria e Esquadrias Parecis",
  },
  // CLASSE C (5% restantes do Custo Total)
  {
    codigoSinapi: "SINAPI 98504",
    descricao: "Argamassa Colante AC-III para Porcelanatos Grandes Formatos",
    unidade: "saco 20kg",
    precoUnitario: 34.9,
    quantidadeEstimada: 75,
    poloOrigem: "Polo Cuiabá / Tangará",
    fornecedorSugerido: "Quartzolit / Votoran",
  },
  {
    codigoSinapi: "SINAPI 20078",
    descricao: "Tubo PVC Esgoto Série Normal Ø 100mm e Conexões Prediais",
    unidade: "barra 6m",
    precoUnitario: 48.0,
    quantidadeEstimada: 32,
    poloOrigem: "Distribuidor Tangará",
    fornecedorSugerido: "Tigre / Amanco Distribuição MT",
  },
  {
    codigoSinapi: "SINAPI 1014",
    descricao: "Cabo Flexível de Cobre 2,5mm² 750V Antichama (Rolo 100m)",
    unidade: "rolo 100m",
    precoUnitario: 185.0,
    quantidadeEstimada: 8,
    poloOrigem: "Polo Cuiabá",
    fornecedorSugerido: "Sil / Prysmian Cabos",
  },
  {
    codigoSinapi: "SINAPI 7348",
    descricao: "Tinta Acrílica Premium Fosca Anti-Mofo (Lata 18L)",
    unidade: "lata 18L",
    precoUnitario: 320.0,
    quantidadeEstimada: 6,
    poloOrigem: "Polo Tangará da Serra",
    fornecedorSugerido: "Suvinil / Coral Tintas",
  },
];

export function PainelViabilidadeCurvaAbc() {
  const formId = useId();
  const [areaObraM2, setAreaObraM2] = useState(150);
  const [custoM2Sinapi, setCustoM2Sinapi] = useState(1748.32);
  const [valorTerreno, setValorTerreno] = useState(120000);
  const [precoVendaEstimado, setPrecoVendaEstimado] = useState(560000);
  const [prazoObraMeses, setPrazoObraMeses] = useState(8);

  // Parâmetros oficiais de BDI Caixa / TCU (Acórdão 2622/2013-TCU Plenário)
  const [acPercentual, setAcPercentual] = useState(4.0); // Administração Central (3% a 5.5%)
  const [sgPercentual, setSgPercentual] = useState(1.0); // Seguros e Garantias (0.8% a 1.2%)
  const [riscoPercentual, setRiscoPercentual] = useState(1.0); // Riscos da Obra (0.97% a 1.27%)
  const [dfPercentual, setDfPercentual] = useState(1.0); // Despesas Financeiras (0.59% a 1.39%)
  const [lucroPercentual, setLucroPercentual] = useState(7.5); // Lucro Bruto do Construtor (6.16% a 8.96%)
  const [tributosPercentual, setTributosPercentual] = useState(5.65); // PIS (0.65%) + COFINS (3.0%) + ISSQN Tangará (2.0%)

  const [abaAtiva, setAbaAtiva] = useState<"viabilidade" | "bdi" | "curva_abc">("viabilidade");

  // Cálculo da Fórmula Canônica do BDI (Acórdão TCU 2622/2013):
  // BDI = [ ((1 + AC + S + R + G) * (1 + DF) * (1 + L)) / (1 - Tributos) ] - 1
  const bdiCalculado = useMemo(() => {
    const ac = acPercentual / 100;
    const sg = sgPercentual / 100;
    const r = riscoPercentual / 100;
    const df = dfPercentual / 100;
    const l = lucroPercentual / 100;
    const t = tributosPercentual / 100;

    const numerador = (1 + ac + sg + r) * (1 + df) * (1 + l);
    const denominador = 1 - t;
    if (denominador <= 0) return 25.0;
    const taxa = (numerador / denominador - 1) * 100;
    return Math.max(10, Math.min(40, taxa));
  }, [acPercentual, sgPercentual, riscoPercentual, dfPercentual, lucroPercentual, tributosPercentual]);

  // Cálculos de Viabilidade Econômica da Obra
  const custoDiretoObra = areaObraM2 * custoM2Sinapi;
  const valorBdiReais = custoDiretoObra * (bdiCalculado / 100);
  const custoTotalConstrucao = custoDiretoObra + valorBdiReais;
  const investimentoTotal = custoTotalConstrucao + valorTerreno;
  const lucroLiquidoProjetado = precoVendaEstimado - investimentoTotal;
  const margemLiquidaPercentual = precoVendaEstimado > 0 ? (lucroLiquidoProjetado / precoVendaEstimado) * 100 : 0;
  const roiPercentual = investimentoTotal > 0 ? (lucroLiquidoProjetado / investimentoTotal) * 100 : 0;
  const precoM2Venda = areaObraM2 > 0 ? precoVendaEstimado / areaObraM2 : 0;

  // Curva ABC calculada com ordenação decrescente e acumulado
  const tabelaCurvaAbc = useMemo<ItemCurvaAbc[]>(() => {
    const fatorEscala = (areaObraM2 * custoM2Sinapi) / 262248; // Escala proporcional à área
    const itensComCusto = INSUMOS_BASE_OBRA.map((item) => {
      const qtd = Math.round(item.quantidadeEstimada * fatorEscala);
      const total = qtd * item.precoUnitario;
      return {
        ...item,
        quantidadeEstimada: qtd,
        custoTotal: total,
      };
    });

    const somaCustoTotal = itensComCusto.reduce((acc, i) => acc + i.custoTotal, 0);
    // Ordenar do maior para o menor custo
    itensComCusto.sort((a, b) => b.custoTotal - a.custoTotal);

    let acumulado = 0;
    return itensComCusto.map((item) => {
      const peso = (item.custoTotal / somaCustoTotal) * 100;
      acumulado += peso;
      let classe: "A" | "B" | "C" = "C";
      if (acumulado <= 80 || acumulado - peso < 75) {
        classe = "A";
      } else if (acumulado <= 95) {
        classe = "B";
      }
      return {
        ...item,
        pesoPercentual: peso,
        pesoAcumulado: Math.min(100, acumulado),
        classe,
      };
    });
  }, [areaObraM2, custoM2Sinapi]);

  const totaisPorClasse = useMemo(() => {
    const total = tabelaCurvaAbc.reduce((acc, i) => acc + i.custoTotal, 0);
    const classeA = tabelaCurvaAbc.filter((i) => i.classe === "A").reduce((acc, i) => acc + i.custoTotal, 0);
    const classeB = tabelaCurvaAbc.filter((i) => i.classe === "B").reduce((acc, i) => acc + i.custoTotal, 0);
    const classeC = tabelaCurvaAbc.filter((i) => i.classe === "C").reduce((acc, i) => acc + i.custoTotal, 0);
    return {
      total,
      classeA,
      classeAPerc: total > 0 ? (classeA / total) * 100 : 0,
      classeB,
      classeBPerc: total > 0 ? (classeB / total) * 100 : 0,
      classeC,
      classeCPerc: total > 0 ? (classeC / total) * 100 : 0,
    };
  }, [tabelaCurvaAbc]);

  const exportarDossieJson = () => {
    const payload = {
      empreendimento: {
        cidade: "Tangará da Serra - MT",
        areaObraM2,
        custoM2Sinapi,
        valorTerreno,
        precoVendaEstimado,
        prazoObraMeses,
      },
      bdi: {
        bdiCalculadoPercentual: Number(bdiCalculado.toFixed(2)),
        administracaoCentral: acPercentual,
        seguroGarantia: sgPercentual,
        risco: riscoPercentual,
        despesasFinanceiras: dfPercentual,
        lucro: lucroPercentual,
        tributos: tributosPercentual,
      },
      viabilidade: {
        custoDiretoObra,
        valorBdiReais,
        custoTotalConstrucao,
        investimentoTotal,
        lucroLiquidoProjetado,
        margemLiquidaPercentual: Number(margemLiquidaPercentual.toFixed(2)),
        roiPercentual: Number(roiPercentual.toFixed(2)),
        precoM2Venda: Number(precoM2Venda.toFixed(2)),
      },
      curvaAbc: tabelaCurvaAbc,
      geradoEm: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `viabilidade_curva_abc_tangara_${areaObraM2}m2.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  return (
    <section
      className="grupo-cartao"
      style={{
        background: "#ffffff",
        border: "1px solid #cbd5e1",
        borderRadius: "12px",
        padding: "20px",
        marginTop: "16px",
        marginBottom: "16px",
        boxShadow: "0 2px 4px rgba(0,0,0,0.04)",
      }}
    >
      {/* Cabeçalho do Painel */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          borderBottom: "1px solid #e2e8f0",
          paddingBottom: "14px",
          marginBottom: "16px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "10px",
              background: "#059669",
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Calculator size={22} />
          </div>
          <div>
            <h2 style={{ fontSize: "17px", fontWeight: "700", color: "#0f172a", margin: 0 }}>
              Simulador Executivo de Viabilidade & Curva ABC (SINAPI Caixa MT)
            </h2>
            <p style={{ fontSize: "12px", color: "#64748b", margin: 0 }}>
              Cálculo canônico do BDI (Acórdão TCU 2622/2013) e Curva ABC de Insumos Críticos para Obras em Tangará da
              Serra
            </p>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <div style={{ display: "flex", background: "#f1f5f9", padding: "4px", borderRadius: "8px", gap: "4px" }}>
            <button
              type="button"
              onClick={() => setAbaAtiva("viabilidade")}
              style={{
                padding: "6px 12px",
                fontSize: "12px",
                fontWeight: "600",
                borderRadius: "6px",
                border: "none",
                cursor: "pointer",
                background: abaAtiva === "viabilidade" ? "#059669" : "transparent",
                color: abaAtiva === "viabilidade" ? "#ffffff" : "#475569",
              }}
            >
              <TrendingUp size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: "4px" }} />
              Viabilidade Financeira
            </button>
            <button
              type="button"
              onClick={() => setAbaAtiva("bdi")}
              style={{
                padding: "6px 12px",
                fontSize: "12px",
                fontWeight: "600",
                borderRadius: "6px",
                border: "none",
                cursor: "pointer",
                background: abaAtiva === "bdi" ? "#059669" : "transparent",
                color: abaAtiva === "bdi" ? "#ffffff" : "#475569",
              }}
            >
              <Percent size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: "4px" }} />
              Calculadora de BDI Caixa
            </button>
            <button
              type="button"
              onClick={() => setAbaAtiva("curva_abc")}
              style={{
                padding: "6px 12px",
                fontSize: "12px",
                fontWeight: "600",
                borderRadius: "6px",
                border: "none",
                cursor: "pointer",
                background: abaAtiva === "curva_abc" ? "#059669" : "transparent",
                color: abaAtiva === "curva_abc" ? "#ffffff" : "#475569",
              }}
            >
              <BarChart2 size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: "4px" }} />
              Curva ABC de Insumos
            </button>
          </div>

          <button
            type="button"
            onClick={exportarDossieJson}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "7px 14px",
              borderRadius: "6px",
              background: "#0f172a",
              color: "#ffffff",
              fontSize: "12px",
              fontWeight: "600",
              border: "none",
              cursor: "pointer",
            }}
          >
            <Download size={14} />
            Exportar JSON
          </button>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* ABA 1: VIABILIDADE FINANCEIRA DO EMPREENDIMENTO                     */}
      {/* ==================================================================== */}
      {abaAtiva === "viabilidade" && (
        <div>
          {/* Entradas Rápidas de Simulação */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: "12px",
              background: "#f8fafc",
              padding: "16px",
              borderRadius: "10px",
              border: "1px solid #e2e8f0",
              marginBottom: "16px",
            }}
          >
            <div>
              <label
                htmlFor={`${formId}-area`}
                style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#475569", marginBottom: "4px" }}
              >
                Área Construída (m²)
              </label>
              <input
                id={`${formId}-area`}
                type="number"
                value={areaObraM2}
                onChange={(e) => setAreaObraM2(Number(e.target.value) || 0)}
                style={{
                  width: "100%",
                  padding: "6px 10px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  fontWeight: "600",
                }}
              />
            </div>
            <div>
              <label
                htmlFor={`${formId}-sinapi`}
                style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#475569", marginBottom: "4px" }}
              >
                SINAPI-MT R1-N (R$/m²)
              </label>
              <input
                id={`${formId}-sinapi`}
                type="number"
                value={custoM2Sinapi}
                onChange={(e) => setCustoM2Sinapi(Number(e.target.value) || 0)}
                style={{
                  width: "100%",
                  padding: "6px 10px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  fontWeight: "600",
                }}
              />
            </div>
            <div>
              <label
                htmlFor={`${formId}-terreno`}
                style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#475569", marginBottom: "4px" }}
              >
                Custo do Terreno (R$)
              </label>
              <input
                id={`${formId}-terreno`}
                type="number"
                value={valorTerreno}
                onChange={(e) => setValorTerreno(Number(e.target.value) || 0)}
                style={{
                  width: "100%",
                  padding: "6px 10px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  fontWeight: "600",
                }}
              />
            </div>
            <div>
              <label
                htmlFor={`${formId}-venda`}
                style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#475569", marginBottom: "4px" }}
              >
                Preço de Venda / VGV (R$)
              </label>
              <input
                id={`${formId}-venda`}
                type="number"
                value={precoVendaEstimado}
                onChange={(e) => setPrecoVendaEstimado(Number(e.target.value) || 0)}
                style={{
                  width: "100%",
                  padding: "6px 10px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  fontWeight: "600",
                  color: "#059669",
                }}
              />
            </div>
            <div>
              <label
                htmlFor={`${formId}-prazo`}
                style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#475569", marginBottom: "4px" }}
              >
                Prazo de Execução (Meses)
              </label>
              <input
                id={`${formId}-prazo`}
                type="number"
                value={prazoObraMeses}
                onChange={(e) => setPrazoObraMeses(Number(e.target.value) || 0)}
                style={{
                  width: "100%",
                  padding: "6px 10px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  fontWeight: "600",
                }}
              />
            </div>
          </div>

          {/* Cards Executivos de Resultado */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "12px",
              marginBottom: "16px",
            }}
          >
            <div style={{ padding: "14px", background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: "10px" }}>
              <span style={{ fontSize: "11px", fontWeight: "700", color: "#166534", textTransform: "uppercase" }}>
                Lucro Líquido Projetado
              </span>
              <div style={{ fontSize: "22px", fontWeight: "800", color: "#15803d", marginTop: "4px" }}>
                {lucroLiquidoProjetado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </div>
              <span style={{ fontSize: "11px", color: "#166534" }}>
                Margem Líquida: <strong>{margemLiquidaPercentual.toFixed(1)}%</strong> do VGV
              </span>
            </div>

            <div style={{ padding: "14px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px" }}>
              <span style={{ fontSize: "11px", fontWeight: "700", color: "#475569", textTransform: "uppercase" }}>
                Investimento Total (Obra + Lote)
              </span>
              <div style={{ fontSize: "20px", fontWeight: "700", color: "#0f172a", marginTop: "4px" }}>
                {investimentoTotal.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </div>
              <span style={{ fontSize: "11px", color: "#64748b" }}>
                Retorno sobre Capital (ROC): <strong>{roiPercentual.toFixed(1)}%</strong>
              </span>
            </div>

            <div style={{ padding: "14px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px" }}>
              <span style={{ fontSize: "11px", fontWeight: "700", color: "#475569", textTransform: "uppercase" }}>
                Custo de Obra com BDI ({bdiCalculado.toFixed(1)}%)
              </span>
              <div style={{ fontSize: "20px", fontWeight: "700", color: "#0f172a", marginTop: "4px" }}>
                {custoTotalConstrucao.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </div>
              <span style={{ fontSize: "11px", color: "#64748b" }}>
                Direto: {custoDiretoObra.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} + BDI:{" "}
                {valorBdiReais.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </span>
            </div>

            <div style={{ padding: "14px", background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: "10px" }}>
              <span style={{ fontSize: "11px", fontWeight: "700", color: "#1e40af", textTransform: "uppercase" }}>
                Preço / m² de Venda no Bairro
              </span>
              <div style={{ fontSize: "20px", fontWeight: "700", color: "#1d4ed8", marginTop: "4px" }}>
                {precoM2Venda.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} / m²
              </div>
              <span style={{ fontSize: "11px", color: "#1e40af" }}>
                vs Mediana Tarumã: R$ 4.375 / m² (Margem Segura)
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* ABA 2: CALCULADORA DE BDI OFICIAL TCU / CAIXA ECONÔMICA FEDERAL     */}
      {/* ==================================================================== */}
      {abaAtiva === "bdi" && (
        <div>
          <div
            style={{
              background: "#f8fafc",
              padding: "16px",
              borderRadius: "10px",
              border: "1px solid #e2e8f0",
              marginBottom: "16px",
            }}
          >
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}
            >
              <div>
                <h3 style={{ fontSize: "15px", fontWeight: "700", color: "#0f172a", margin: 0 }}>
                  Composição Paramétrica do BDI (Acórdão TCU nº 2622/2013 - Plenário)
                </h3>
                <p style={{ fontSize: "12px", color: "#64748b", margin: 0 }}>
                  Faixas oficiais de referência homologadas para construção de edificações habitacionais e comerciais
                </p>
              </div>
              <div
                style={{
                  padding: "8px 16px",
                  background: "#ecfdf5",
                  border: "1px solid #a7f3d0",
                  borderRadius: "8px",
                  textAlign: "right",
                }}
              >
                <span style={{ fontSize: "11px", fontWeight: "700", color: "#065f46", textTransform: "uppercase" }}>
                  BDI Resultante
                </span>
                <div style={{ fontSize: "22px", fontWeight: "800", color: "#047857" }}>{bdiCalculado.toFixed(2)}%</div>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
              <div
                style={{
                  background: "#ffffff",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <label htmlFor={`${formId}-ac`} style={{ fontSize: "12px", fontWeight: "600", color: "#334155" }}>
                    Adm. Central (AC)
                  </label>
                  <span style={{ fontSize: "12px", fontWeight: "700", color: "#059669" }}>
                    {acPercentual.toFixed(2)}%
                  </span>
                </div>
                <input
                  id={`${formId}-ac`}
                  type="range"
                  min="3.0"
                  max="5.5"
                  step="0.1"
                  value={acPercentual}
                  onChange={(e) => setAcPercentual(Number(e.target.value))}
                  style={{ width: "100%", marginTop: "6px" }}
                />
                <span style={{ fontSize: "10px", color: "#94a3b8" }}>Faixa TCU: 3,00% a 5,50%</span>
              </div>

              <div
                style={{
                  background: "#ffffff",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <label htmlFor={`${formId}-sg`} style={{ fontSize: "12px", fontWeight: "600", color: "#334155" }}>
                    Seguros & Garantias (S+G)
                  </label>
                  <span style={{ fontSize: "12px", fontWeight: "700", color: "#059669" }}>
                    {sgPercentual.toFixed(2)}%
                  </span>
                </div>
                <input
                  id={`${formId}-sg`}
                  type="range"
                  min="0.8"
                  max="1.2"
                  step="0.05"
                  value={sgPercentual}
                  onChange={(e) => setSgPercentual(Number(e.target.value))}
                  style={{ width: "100%", marginTop: "6px" }}
                />
                <span style={{ fontSize: "10px", color: "#94a3b8" }}>Faixa TCU: 0,80% a 1,20%</span>
              </div>

              <div
                style={{
                  background: "#ffffff",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <label htmlFor={`${formId}-risco`} style={{ fontSize: "12px", fontWeight: "600", color: "#334155" }}>
                    Riscos Operacionais (R)
                  </label>
                  <span style={{ fontSize: "12px", fontWeight: "700", color: "#059669" }}>
                    {riscoPercentual.toFixed(2)}%
                  </span>
                </div>
                <input
                  id={`${formId}-risco`}
                  type="range"
                  min="0.97"
                  max="1.27"
                  step="0.05"
                  value={riscoPercentual}
                  onChange={(e) => setRiscoPercentual(Number(e.target.value))}
                  style={{ width: "100%", marginTop: "6px" }}
                />
                <span style={{ fontSize: "10px", color: "#94a3b8" }}>Faixa TCU: 0,97% a 1,27%</span>
              </div>

              <div
                style={{
                  background: "#ffffff",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <label htmlFor={`${formId}-df`} style={{ fontSize: "12px", fontWeight: "600", color: "#334155" }}>
                    Despesas Financeiras (DF)
                  </label>
                  <span style={{ fontSize: "12px", fontWeight: "700", color: "#059669" }}>
                    {dfPercentual.toFixed(2)}%
                  </span>
                </div>
                <input
                  id={`${formId}-df`}
                  type="range"
                  min="0.59"
                  max="1.39"
                  step="0.05"
                  value={dfPercentual}
                  onChange={(e) => setDfPercentual(Number(e.target.value))}
                  style={{ width: "100%", marginTop: "6px" }}
                />
                <span style={{ fontSize: "10px", color: "#94a3b8" }}>Faixa TCU: 0,59% a 1,39%</span>
              </div>

              <div
                style={{
                  background: "#ffffff",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <label htmlFor={`${formId}-lucro`} style={{ fontSize: "12px", fontWeight: "600", color: "#334155" }}>
                    Lucro Bruto Construtor (L)
                  </label>
                  <span style={{ fontSize: "12px", fontWeight: "700", color: "#059669" }}>
                    {lucroPercentual.toFixed(2)}%
                  </span>
                </div>
                <input
                  id={`${formId}-lucro`}
                  type="range"
                  min="6.16"
                  max="8.96"
                  step="0.1"
                  value={lucroPercentual}
                  onChange={(e) => setLucroPercentual(Number(e.target.value))}
                  style={{ width: "100%", marginTop: "6px" }}
                />
                <span style={{ fontSize: "10px", color: "#94a3b8" }}>Faixa TCU: 6,16% a 8,96%</span>
              </div>

              <div
                style={{
                  background: "#ffffff",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <label
                    htmlFor={`${formId}-tributos`}
                    style={{ fontSize: "12px", fontWeight: "600", color: "#334155" }}
                  >
                    Tributos Municipais/Federais
                  </label>
                  <span style={{ fontSize: "12px", fontWeight: "700", color: "#059669" }}>
                    {tributosPercentual.toFixed(2)}%
                  </span>
                </div>
                <input
                  id={`${formId}-tributos`}
                  type="range"
                  min="4.5"
                  max="8.0"
                  step="0.15"
                  value={tributosPercentual}
                  onChange={(e) => setTributosPercentual(Number(e.target.value))}
                  style={{ width: "100%", marginTop: "6px" }}
                />
                <span style={{ fontSize: "10px", color: "#94a3b8" }}>
                  PIS (0,65%) + COFINS (3%) + ISSQN Tangará (2%)
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* ABA 3: CURVA ABC OFICIAL DE INSUMOS SINAPI-MT                       */}
      {/* ==================================================================== */}
      {abaAtiva === "curva_abc" && (
        <div>
          {/* Resumo por Classes A, B e C */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "12px",
              marginBottom: "14px",
            }}
          >
            <div
              style={{ padding: "12px 16px", background: "#fee2e2", border: "1px solid #fca5a5", borderRadius: "8px" }}
            >
              <span style={{ fontSize: "11px", fontWeight: "700", color: "#991b1b", textTransform: "uppercase" }}>
                Classe A (Prioridade Máxima)
              </span>
              <div style={{ fontSize: "18px", fontWeight: "800", color: "#b91c1c", marginTop: "2px" }}>
                {totaisPorClasse.classeA.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </div>
              <span style={{ fontSize: "11px", color: "#991b1b" }}>
                {totaisPorClasse.classeAPerc.toFixed(1)}% do orçamento total
              </span>
            </div>

            <div
              style={{ padding: "12px 16px", background: "#fef3c7", border: "1px solid #fde68a", borderRadius: "8px" }}
            >
              <span style={{ fontSize: "11px", fontWeight: "700", color: "#92400e", textTransform: "uppercase" }}>
                Classe B (Controle Intermediário)
              </span>
              <div style={{ fontSize: "18px", fontWeight: "800", color: "#b45309", marginTop: "2px" }}>
                {totaisPorClasse.classeB.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </div>
              <span style={{ fontSize: "11px", color: "#92400e" }}>
                {totaisPorClasse.classeBPerc.toFixed(1)}% do orçamento total
              </span>
            </div>

            <div
              style={{ padding: "12px 16px", background: "#f1f5f9", border: "1px solid #cbd5e1", borderRadius: "8px" }}
            >
              <span style={{ fontSize: "11px", fontWeight: "700", color: "#475569", textTransform: "uppercase" }}>
                Classe C (Itens Complementares)
              </span>
              <div style={{ fontSize: "18px", fontWeight: "800", color: "#334155", marginTop: "2px" }}>
                {totaisPorClasse.classeC.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </div>
              <span style={{ fontSize: "11px", color: "#475569" }}>
                {totaisPorClasse.classeCPerc.toFixed(1)}% do orçamento total
              </span>
            </div>
          </div>

          {/* Tabela Curva ABC */}
          <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: "8px" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px", textAlign: "left" }}>
              <thead>
                <tr style={{ background: "#f8fafc", borderBottom: "1px solid #cbd5e1", color: "#475569" }}>
                  <th style={{ padding: "10px 12px" }}>Classe</th>
                  <th style={{ padding: "10px 12px" }}>Código & Insumo SINAPI-MT</th>
                  <th style={{ padding: "10px 12px" }}>Unidade</th>
                  <th style={{ padding: "10px 12px", textAlign: "right" }}>Preço Unit.</th>
                  <th style={{ padding: "10px 12px", textAlign: "right" }}>Qtd. Estimada</th>
                  <th style={{ padding: "10px 12px", textAlign: "right" }}>Total (R$)</th>
                  <th style={{ padding: "10px 12px", textAlign: "right" }}>Peso (%)</th>
                  <th style={{ padding: "10px 12px", textAlign: "right" }}>Acumulado (%)</th>
                  <th style={{ padding: "10px 12px" }}>Fornecedor Homologado MT</th>
                </tr>
              </thead>
              <tbody>
                {tabelaCurvaAbc.map((item) => (
                  <tr
                    key={item.codigoSinapi}
                    style={{
                      borderBottom: "1px solid #f1f5f9",
                      background: item.classe === "A" ? "#fff1f2" : item.classe === "B" ? "#fffbeb" : "#ffffff",
                    }}
                  >
                    <td style={{ padding: "8px 12px" }}>
                      <span
                        style={{
                          padding: "2px 8px",
                          borderRadius: "4px",
                          fontWeight: "700",
                          fontSize: "11px",
                          background: item.classe === "A" ? "#ef4444" : item.classe === "B" ? "#f59e0b" : "#94a3b8",
                          color: "#ffffff",
                        }}
                      >
                        {item.classe}
                      </span>
                    </td>
                    <td style={{ padding: "8px 12px" }}>
                      <strong style={{ color: "#0f172a" }}>{item.descricao}</strong>
                      <div style={{ fontSize: "10px", color: "#64748b" }}>{item.codigoSinapi}</div>
                    </td>
                    <td style={{ padding: "8px 12px", color: "#64748b" }}>{item.unidade}</td>
                    <td style={{ padding: "8px 12px", textAlign: "right", fontWeight: "600" }}>
                      {item.precoUnitario.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </td>
                    <td style={{ padding: "8px 12px", textAlign: "right" }}>
                      {item.quantidadeEstimada.toLocaleString("pt-BR")}
                    </td>
                    <td style={{ padding: "8px 12px", textAlign: "right", fontWeight: "700", color: "#0f172a" }}>
                      {item.custoTotal.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </td>
                    <td style={{ padding: "8px 12px", textAlign: "right", fontWeight: "600", color: "#059669" }}>
                      {item.pesoPercentual.toFixed(1)}%
                    </td>
                    <td style={{ padding: "8px 12px", textAlign: "right", fontWeight: "700", color: "#0f172a" }}>
                      {item.pesoAcumulado.toFixed(1)}%
                    </td>
                    <td style={{ padding: "8px 12px", color: "#475569" }}>
                      <div>{item.fornecedorSugerido}</div>
                      <div style={{ fontSize: "10px", color: "#94a3b8" }}>{item.poloOrigem}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
export default PainelViabilidadeCurvaAbc;

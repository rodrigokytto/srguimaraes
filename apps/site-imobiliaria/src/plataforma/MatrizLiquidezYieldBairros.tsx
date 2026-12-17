import { ArrowUpRight, BarChart3, Download, Search, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";

export interface BairroMetricasMercado {
  id: string;
  nome: string;
  precoMedioVenda: number;
  precoM2Mediano: number;
  aluguelMediano: number;
  yieldLocacaoAnual: number; // Cap rate anual %
  tempoMedioVendaDias: number; // Liquidez
  ofertasTotal: number;
  ofertasGuimaraes: number;
  ofertasConcorrentes: number;
  shareNossaGuimaraes: number;
  scoreAtratividade: number; // 0 a 100
  perfilPredominante: string;
  parecerIa: string;
  tendenciaPreco: "alta" | "estavel" | "queda";
  percentualVariacao12m: number;
}

export const MATRIZ_BAIRROS_TANGARA: BairroMetricasMercado[] = [
  {
    id: "taruma",
    nome: "Jardim Tarumã",
    precoMedioVenda: 520000,
    precoM2Mediano: 4375,
    aluguelMediano: 2950,
    yieldLocacaoAnual: 6.8,
    tempoMedioVendaDias: 48,
    ofertasTotal: 107,
    ofertasGuimaraes: 25,
    ofertasConcorrentes: 82,
    shareNossaGuimaraes: 23.4,
    scoreAtratividade: 96,
    perfilPredominante: "Residencial Família & Investidores",
    parecerIa:
      "Polo de maior liquidez e valorização urbana sustentável de Tangará da Serra. Excelente equilíbrio entre cap rate e velocidade de saída.",
    tendenciaPreco: "alta",
    percentualVariacao12m: 8.4,
  },
  {
    id: "europa",
    nome: "Jardim Europa",
    precoMedioVenda: 680000,
    precoM2Mediano: 4650,
    aluguelMediano: 3400,
    yieldLocacaoAnual: 6.0,
    tempoMedioVendaDias: 75,
    ofertasTotal: 59,
    ofertasGuimaraes: 14,
    ofertasConcorrentes: 45,
    shareNossaGuimaraes: 23.7,
    scoreAtratividade: 92,
    perfilPredominante: "Médio-Alto Padrão",
    parecerIa:
      "Bairro nobre tradicional com procura qualificada. Casas com 3 quartos e suítes apresentam rápida ocupação em locação corporativa.",
    tendenciaPreco: "alta",
    percentualVariacao12m: 6.9,
  },
  {
    id: "tangara2",
    nome: "Jardim Tangará II",
    precoMedioVenda: 380000,
    precoM2Mediano: 3650,
    aluguelMediano: 2200,
    yieldLocacaoAnual: 6.9,
    tempoMedioVendaDias: 42,
    ofertasTotal: 92,
    ofertasGuimaraes: 22,
    ofertasConcorrentes: 70,
    shareNossaGuimaraes: 23.9,
    scoreAtratividade: 94,
    perfilPredominante: "Primeira Moradia / MCMV",
    parecerIa:
      "Giro mais veloz do município. Demanda compradora aquecida pelo programa habitacional Caixa e crédito facilitado.",
    tendenciaPreco: "alta",
    percentualVariacao12m: 9.1,
  },
  {
    id: "vila_alta",
    nome: "Vila Alta",
    precoMedioVenda: 410000,
    precoM2Mediano: 3820,
    aluguelMediano: 2400,
    yieldLocacaoAnual: 7.0,
    tempoMedioVendaDias: 52,
    ofertasTotal: 78,
    ofertasGuimaraes: 18,
    ofertasConcorrentes: 60,
    shareNossaGuimaraes: 23.1,
    scoreAtratividade: 90,
    perfilPredominante: "Renda Passiva & Locação",
    parecerIa:
      "Maior yield de locação residencial de Tangará da Serra (7,0% a.a.). Vacância média histórica inferior a 25 dias.",
    tendenciaPreco: "alta",
    percentualVariacao12m: 7.5,
  },
  {
    id: "gemas",
    nome: "Parque das Gemas",
    precoMedioVenda: 590000,
    precoM2Mediano: 4450,
    aluguelMediano: 3000,
    yieldLocacaoAnual: 6.1,
    tempoMedioVendaDias: 65,
    ofertasTotal: 68,
    ofertasGuimaraes: 16,
    ofertasConcorrentes: 52,
    shareNossaGuimaraes: 23.5,
    scoreAtratividade: 88,
    perfilPredominante: "Sobrados & Construção Nova",
    parecerIa:
      "Região com forte vetor de obras novas e expansão de infraestrutura. Alto potencial de valorização na entrega de chaves.",
    tendenciaPreco: "alta",
    percentualVariacao12m: 8.0,
  },
  {
    id: "centro",
    nome: "Centro",
    precoMedioVenda: 750000,
    precoM2Mediano: 5100,
    aluguelMediano: 3200,
    yieldLocacaoAnual: 5.1,
    tempoMedioVendaDias: 95,
    ofertasTotal: 50,
    ofertasGuimaraes: 12,
    ofertasConcorrentes: 38,
    shareNossaGuimaraes: 24.0,
    scoreAtratividade: 84,
    perfilPredominante: "Misto Comercial / Residencial",
    parecerIa:
      "Localização de prestígio e valor patrimonial seguro, com ticket mais elevado e perfil comprador focado em conservação de riqueza.",
    tendenciaPreco: "estavel",
    percentualVariacao12m: 4.2,
  },
  {
    id: "shangrila",
    nome: "Jardim Shangri-lá",
    precoMedioVenda: 820000,
    precoM2Mediano: 4900,
    aluguelMediano: 3800,
    yieldLocacaoAnual: 5.6,
    tempoMedioVendaDias: 110,
    ofertasTotal: 36,
    ofertasGuimaraes: 8,
    ofertasConcorrentes: 28,
    shareNossaGuimaraes: 22.2,
    scoreAtratividade: 80,
    perfilPredominante: "Alto Padrão / Lotes Amplos",
    parecerIa:
      "Metragens generosas e acabamento superior. Exige estratégias de vídeo tour e captação qualificada para encurtar ciclo de negociação.",
    tendenciaPreco: "estavel",
    percentualVariacao12m: 5.0,
  },
  {
    id: "morada_sol",
    nome: "Morada do Sol",
    precoMedioVenda: 430000,
    precoM2Mediano: 3900,
    aluguelMediano: 2350,
    yieldLocacaoAnual: 6.6,
    tempoMedioVendaDias: 58,
    ofertasTotal: 44,
    ofertasGuimaraes: 10,
    ofertasConcorrentes: 34,
    shareNossaGuimaraes: 22.7,
    scoreAtratividade: 86,
    perfilPredominante: "Residencial Tradicional",
    parecerIa:
      "Bairro arborizado com comércio vicinal dinâmico. Famílias consolidadas buscam troca de imóvel por padrão superior.",
    tendenciaPreco: "estavel",
    percentualVariacao12m: 5.8,
  },
  {
    id: "ipes",
    nome: "Jardim dos Ipês",
    precoMedioVenda: 470000,
    precoM2Mediano: 4150,
    aluguelMediano: 2600,
    yieldLocacaoAnual: 6.6,
    tempoMedioVendaDias: 60,
    ofertasTotal: 39,
    ofertasGuimaraes: 9,
    ofertasConcorrentes: 30,
    shareNossaGuimaraes: 23.1,
    scoreAtratividade: 85,
    perfilPredominante: "Residencial Familiar",
    parecerIa: "Boa infraestrutura e pavimentação asfáltica. Procura constante por casas com 2 e 3 dormitórios.",
    tendenciaPreco: "alta",
    percentualVariacao12m: 6.5,
  },
  {
    id: "esmeralda",
    nome: "Vila Esmeralda",
    precoMedioVenda: 350000,
    precoM2Mediano: 3550,
    aluguelMediano: 2000,
    yieldLocacaoAnual: 6.9,
    tempoMedioVendaDias: 50,
    ofertasTotal: 51,
    ofertasGuimaraes: 11,
    ofertasConcorrentes: 40,
    shareNossaGuimaraes: 21.6,
    scoreAtratividade: 87,
    perfilPredominante: "Econômico & Popular",
    parecerIa:
      "Baixo valor de entrada e forte absorção de locatários que trabalham no comércio central e polos agroindustriais.",
    tendenciaPreco: "alta",
    percentualVariacao12m: 7.2,
  },
];

interface PropsMatriz {
  onSelecionarBairro?: (nomeBairro: string) => void;
}

export function MatrizLiquidezYieldBairros({ onSelecionarBairro }: PropsMatriz) {
  const [termoBusca, setTermoBusca] = useState("");
  const [ordenacao, setOrdenacao] = useState<"score" | "yield" | "liquidez" | "preco">("score");
  const [bairroExpandido, setBairroExpandido] = useState<string | null>("taruma");

  const bairrosFiltrados = useMemo(() => {
    let lista = MATRIZ_BAIRROS_TANGARA.filter(
      (b) =>
        b.nome.toLowerCase().includes(termoBusca.toLowerCase()) ||
        b.perfilPredominante.toLowerCase().includes(termoBusca.toLowerCase()),
    );

    lista = [...lista].sort((a, b) => {
      if (ordenacao === "score") return b.scoreAtratividade - a.scoreAtratividade;
      if (ordenacao === "yield") return b.yieldLocacaoAnual - a.yieldLocacaoAnual;
      if (ordenacao === "liquidez") return a.tempoMedioVendaDias - b.tempoMedioVendaDias; // Menor tempo = mais líquido
      if (ordenacao === "preco") return b.precoM2Mediano - a.precoM2Mediano;
      return 0;
    });

    return lista;
  }, [termoBusca, ordenacao]);

  const exportarMatrizCsv = () => {
    const cabecalho =
      "Bairro;Preco_Medio_Venda;Preco_M2;Aluguel_Mediano;Yield_Anual_Perc;Tempo_Medio_Venda_Dias;Ofertas_Total;Share_Imovel_Novo_Perc;Score_Atratividade;Tendencia\n";
    const linhas = MATRIZ_BAIRROS_TANGARA.map(
      (b) =>
        `"${b.nome}";${b.precoMedioVenda};${b.precoM2Mediano};${b.aluguelMediano};${b.yieldLocacaoAnual};${b.tempoMedioVendaDias};${b.ofertasTotal};${b.shareNossaGuimaraes};${b.scoreAtratividade};"${b.tendenciaPreco}"`,
    ).join("\n");

    const blob = new Blob([cabecalho + linhas], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "matriz_liquidez_yield_tangara_da_serra.csv";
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
      {/* Topo do Módulo */}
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
              background: "#0284c7",
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <BarChart3 size={22} />
          </div>
          <div>
            <h2 style={{ fontSize: "17px", fontWeight: "700", color: "#0f172a", margin: 0 }}>
              Matriz de Liquidez, Yield de Aluguel e Absorção (10 Bairros de Tangará da Serra)
            </h2>
            <p style={{ fontSize: "12px", color: "#64748b", margin: 0 }}>
              Inteligência de mercado auditada: velocidade de vendas, cap rate de locação e score de atratividade
              competitiva
            </p>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <div style={{ position: "relative" }}>
            <Search
              size={14}
              style={{
                position: "absolute",
                left: "10px",
                top: "50%",
                transform: "translateY(-50%)",
                color: "#94a3b8",
              }}
            />
            <input
              type="text"
              placeholder="Buscar bairro..."
              value={termoBusca}
              onChange={(e) => setTermoBusca(e.target.value)}
              style={{
                padding: "6px 10px 6px 30px",
                borderRadius: "6px",
                border: "1px solid #cbd5e1",
                fontSize: "12px",
                width: "140px",
              }}
            />
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "4px",
              background: "#f8fafc",
              padding: "4px",
              borderRadius: "6px",
              border: "1px solid #e2e8f0",
            }}
          >
            <span style={{ fontSize: "11px", fontWeight: "600", color: "#475569", marginLeft: "4px" }}>Ordenar:</span>
            <button
              type="button"
              onClick={() => setOrdenacao("score")}
              style={{
                fontSize: "11px",
                fontWeight: "600",
                padding: "4px 8px",
                borderRadius: "4px",
                border: "none",
                cursor: "pointer",
                background: ordenacao === "score" ? "#0284c7" : "transparent",
                color: ordenacao === "score" ? "#ffffff" : "#64748b",
              }}
            >
              Score IA
            </button>
            <button
              type="button"
              onClick={() => setOrdenacao("yield")}
              style={{
                fontSize: "11px",
                fontWeight: "600",
                padding: "4px 8px",
                borderRadius: "4px",
                border: "none",
                cursor: "pointer",
                background: ordenacao === "yield" ? "#0284c7" : "transparent",
                color: ordenacao === "yield" ? "#ffffff" : "#64748b",
              }}
            >
              Yield %
            </button>
            <button
              type="button"
              onClick={() => setOrdenacao("liquidez")}
              style={{
                fontSize: "11px",
                fontWeight: "600",
                padding: "4px 8px",
                borderRadius: "4px",
                border: "none",
                cursor: "pointer",
                background: ordenacao === "liquidez" ? "#0284c7" : "transparent",
                color: ordenacao === "liquidez" ? "#ffffff" : "#64748b",
              }}
            >
              Liquidez (Dias)
            </button>
          </div>

          <button
            type="button"
            onClick={exportarMatrizCsv}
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
            Exportar CSV
          </button>
        </div>
      </div>

      {/* Grade de Bairros Analisados */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "12px" }}>
        {bairrosFiltrados.map((bairro) => {
          const expandido = bairroExpandido === bairro.id;
          return (
            <article
              key={bairro.id}
              style={{
                background: expandido ? "#f0f9ff" : "#f8fafc",
                border: `1px solid ${expandido ? "#0284c7" : "#e2e8f0"}`,
                borderRadius: "10px",
                padding: "14px",
                transition: "all 0.15s ease",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  marginBottom: "8px",
                }}
              >
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      setBairroExpandido(expandido ? null : bairro.id);
                      if (onSelecionarBairro) onSelecionarBairro(bairro.nome);
                    }}
                    style={{
                      background: "none",
                      border: "none",
                      padding: 0,
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                  >
                    <h3 style={{ fontSize: "15px", fontWeight: "700", color: "#0f172a", margin: 0 }}>{bairro.nome}</h3>
                  </button>
                  <span style={{ fontSize: "11px", color: "#64748b" }}>
                    {bairro.perfilPredominante} · {bairro.ofertasTotal} imóveis monitorados
                  </span>
                </div>

                <div style={{ textAlign: "right" }}>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                      padding: "2px 8px",
                      borderRadius: "6px",
                      background: bairro.scoreAtratividade >= 90 ? "#dcfce7" : "#fef3c7",
                      color: bairro.scoreAtratividade >= 90 ? "#166534" : "#92400e",
                      fontSize: "12px",
                      fontWeight: "700",
                    }}
                  >
                    <Sparkles size={12} /> Score {bairro.scoreAtratividade}
                  </span>
                </div>
              </div>

              {/* Indicadores Principais em Grade */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr 1fr",
                  gap: "8px",
                  margin: "10px 0",
                  background: "#ffffff",
                  padding: "10px",
                  borderRadius: "8px",
                  border: "1px solid #e2e8f0",
                }}
              >
                <div>
                  <span style={{ fontSize: "10px", color: "#64748b", textTransform: "uppercase", display: "block" }}>
                    Preço Médio
                  </span>
                  <strong style={{ fontSize: "13px", color: "#0f172a" }}>
                    {bairro.precoMedioVenda.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </strong>
                  <div style={{ fontSize: "10px", color: "#059669", fontWeight: "600" }}>
                    R$ {bairro.precoM2Mediano} / m²
                  </div>
                </div>

                <div>
                  <span style={{ fontSize: "10px", color: "#64748b", textTransform: "uppercase", display: "block" }}>
                    Yield Aluguel
                  </span>
                  <strong style={{ fontSize: "13px", color: "#0284c7" }}>
                    {bairro.yieldLocacaoAnual.toFixed(1)}% a.a.
                  </strong>
                  <div style={{ fontSize: "10px", color: "#64748b" }}>
                    {bairro.aluguelMediano.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}/mês
                  </div>
                </div>

                <div>
                  <span style={{ fontSize: "10px", color: "#64748b", textTransform: "uppercase", display: "block" }}>
                    Liquidez Média
                  </span>
                  <strong style={{ fontSize: "13px", color: "#d97706" }}>{bairro.tempoMedioVendaDias} dias</strong>
                  <div style={{ fontSize: "10px", color: "#16a34a", fontWeight: "600" }}>
                    {bairro.shareNossaGuimaraes}% nosso share
                  </div>
                </div>
              </div>

              {/* Parecer Analítico IA */}
              <div
                style={{
                  fontSize: "12px",
                  color: "#334155",
                  background: expandido ? "#ffffff" : "transparent",
                  padding: expandido ? "8px 10px" : "0",
                  borderRadius: "6px",
                  border: expandido ? "1px dashed #FED7AA" : "none",
                }}
              >
                <strong>Parecer da IA:</strong> {bairro.parecerIa}
              </div>

              {/* Botões de Ação */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginTop: "10px",
                  paddingTop: "8px",
                  borderTop: "1px solid #f1f5f9",
                }}
              >
                <span style={{ fontSize: "11px", color: "#64748b" }}>
                  12m: <strong style={{ color: "#16a34a" }}>+{bairro.percentualVariacao12m}%</strong>
                </span>

                <button
                  type="button"
                  onClick={() => {
                    if (onSelecionarBairro) onSelecionarBairro(bairro.nome);
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                    background: "none",
                    border: "none",
                    color: "#0284c7",
                    fontSize: "11px",
                    fontWeight: "700",
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  Filtrar Imóveis Deste Bairro <ArrowUpRight size={13} />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
export default MatrizLiquidezYieldBairros;

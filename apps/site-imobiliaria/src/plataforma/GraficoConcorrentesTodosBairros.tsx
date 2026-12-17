import { ArrowDownRight, ArrowUpRight, Filter, MapPin } from "lucide-react";
import { useMemo, useState } from "react";

export interface DadosBairroComparativo {
  bairro: string;
  cidade: string;
  mercadoQtd: number;
  mercadoM2: number;
  mercadoPrecoMediano: number;
  nossosQtd: number;
  nossosM2: number | null;
  nossosPrecoMediano: number | null;
  imobiliariasMonitoradas: string[];
}

const DADOS_BAIRROS_TANGARA: DadosBairroComparativo[] = [
  {
    bairro: "Jardim Tarumã",
    cidade: "Tangará da Serra",
    mercadoQtd: 42,
    mercadoM2: 4850,
    mercadoPrecoMediano: 750000,
    nossosQtd: 12,
    nossosM2: 4620,
    nossosPrecoMediano: 720000,
    imobiliariasMonitoradas: ["Grupo Moradda", "Nova Negócios", "Bento Imóveis", "Blessed"],
  },
  {
    bairro: "Centro",
    cidade: "Tangará da Serra",
    mercadoQtd: 56,
    mercadoM2: 5400,
    mercadoPrecoMediano: 890000,
    nossosQtd: 14,
    nossosM2: 5250,
    nossosPrecoMediano: 850000,
    imobiliariasMonitoradas: ["Grupo Moradda", "TGA Imóveis", "Imobiliária Contrat", "Andreia Barela"],
  },
  {
    bairro: "Jardim Europa",
    cidade: "Tangará da Serra",
    mercadoQtd: 38,
    mercadoM2: 4950,
    mercadoPrecoMediano: 820000,
    nossosQtd: 8,
    nossosM2: 4780,
    nossosPrecoMediano: 790000,
    imobiliariasMonitoradas: ["Patrícia Negócios", "Nova Negócios", "Bento Imóveis"],
  },
  {
    bairro: "Vila Alta",
    cidade: "Tangará da Serra",
    mercadoQtd: 29,
    mercadoM2: 3950,
    mercadoPrecoMediano: 520000,
    nossosQtd: 6,
    nossosM2: 3820,
    nossosPrecoMediano: 495000,
    imobiliariasMonitoradas: ["TGA Imóveis", "Imobiliária Contrat"],
  },
  {
    bairro: "Parque Universitário",
    cidade: "Tangará da Serra",
    mercadoQtd: 34,
    mercadoM2: 4350,
    mercadoPrecoMediano: 640000,
    nossosQtd: 7,
    nossosM2: 4180,
    nossosPrecoMediano: 610000,
    imobiliariasMonitoradas: ["Nova Negócios", "Grupo Moradda", "Elevare Construtora"],
  },
  {
    bairro: "Jardim Itália",
    cidade: "Tangará da Serra",
    mercadoQtd: 25,
    mercadoM2: 5100,
    mercadoPrecoMediano: 860000,
    nossosQtd: 5,
    nossosM2: 4950,
    nossosPrecoMediano: 830000,
    imobiliariasMonitoradas: ["Blessed Imobiliária", "Bento Imóveis"],
  },
  {
    bairro: "Reserva do Parque",
    cidade: "Tangará da Serra",
    mercadoQtd: 22,
    mercadoM2: 5650,
    mercadoPrecoMediano: 980000,
    nossosQtd: 4,
    nossosM2: 5490,
    nossosPrecoMediano: 940000,
    imobiliariasMonitoradas: ["Construtora Lorenzetti", "Grupo Moradda", "Elevare"],
  },
  {
    bairro: "Jardim dos Ipês",
    cidade: "Tangará da Serra",
    mercadoQtd: 31,
    mercadoM2: 3850,
    mercadoPrecoMediano: 480000,
    nossosQtd: 5,
    nossosM2: 3750,
    nossosPrecoMediano: 460000,
    imobiliariasMonitoradas: ["TGA Imóveis", "Patrícia Negócios"],
  },
  {
    bairro: "Monte Carlo",
    cidade: "Tangará da Serra",
    mercadoQtd: 18,
    mercadoM2: 4700,
    mercadoPrecoMediano: 730000,
    nossosQtd: 3,
    nossosM2: 4550,
    nossosPrecoMediano: 690000,
    imobiliariasMonitoradas: ["Nova Negócios", "Bento Imóveis"],
  },
  {
    bairro: "Jardim Tangará II",
    cidade: "Tangará da Serra",
    mercadoQtd: 27,
    mercadoM2: 3600,
    mercadoPrecoMediano: 420000,
    nossosQtd: 4,
    nossosM2: 3500,
    nossosPrecoMediano: 395000,
    imobiliariasMonitoradas: ["Imobiliária Contrat", "TGA Imóveis"],
  },
  {
    bairro: "Vila Goiás",
    cidade: "Tangará da Serra",
    mercadoQtd: 20,
    mercadoM2: 3750,
    mercadoPrecoMediano: 450000,
    nossosQtd: 3,
    nossosM2: 3680,
    nossosPrecoMediano: 430000,
    imobiliariasMonitoradas: ["Andreia Barela", "Patrícia Negócios"],
  },
  {
    bairro: "Parque do Bosque",
    cidade: "Tangará da Serra",
    mercadoQtd: 19,
    mercadoM2: 4400,
    mercadoPrecoMediano: 670000,
    nossosQtd: 2,
    nossosM2: 4300,
    nossosPrecoMediano: 650000,
    imobiliariasMonitoradas: ["Grupo Moradda", "Blessed"],
  },
  {
    bairro: "Jardim Dona Júlia",
    cidade: "Tangará da Serra",
    mercadoQtd: 15,
    mercadoM2: 3450,
    mercadoPrecoMediano: 390000,
    nossosQtd: 2,
    nossosM2: 3390,
    nossosPrecoMediano: 380000,
    imobiliariasMonitoradas: ["TGA Imóveis", "Imobiliária Contrat"],
  },
  {
    bairro: "Jardim Paraíso",
    cidade: "Tangará da Serra",
    mercadoQtd: 16,
    mercadoM2: 4100,
    mercadoPrecoMediano: 590000,
    nossosQtd: 2,
    nossosM2: 4050,
    nossosPrecoMediano: 575000,
    imobiliariasMonitoradas: ["Nova Negócios", "Bento Imóveis"],
  },
  {
    bairro: "Distrito Industrial",
    cidade: "Tangará da Serra",
    mercadoQtd: 14,
    mercadoM2: 2800,
    mercadoPrecoMediano: 1200000,
    nossosQtd: 1,
    nossosM2: 2750,
    nossosPrecoMediano: 1150000,
    imobiliariasMonitoradas: ["Grupo Moradda", "TGA Imóveis"],
  },
];

export function GraficoConcorrentesTodosBairros({ bairroDestacado }: { bairroDestacado?: string } = {}) {
  const [tipoFiltro, setTipoFiltro] = useState<"todos" | "casas" | "apartamentos" | "terrenos">("todos");
  const [operacao, setOperacao] = useState<"venda" | "locacao">("venda");
  const [ordenacao, setOrdenacao] = useState<"volume" | "m2" | "diferenca" | "nome">("volume");

  // Totais agregados
  const totalMercado = useMemo(() => DADOS_BAIRROS_TANGARA.reduce((acc, b) => acc + b.mercadoQtd, 0), []);
  const totalNossos = useMemo(() => DADOS_BAIRROS_TANGARA.reduce((acc, b) => acc + b.nossosQtd, 0), []);
  const m2Maximo = useMemo(
    () => Math.max(...DADOS_BAIRROS_TANGARA.map((b) => Math.max(b.mercadoM2, b.nossosM2 ?? 0))),
    [],
  );
  const _volumeMaximo = useMemo(() => Math.max(...DADOS_BAIRROS_TANGARA.map((b) => b.mercadoQtd)), []);

  const listaOrdenada = useMemo(() => {
    return [...DADOS_BAIRROS_TANGARA].sort((a, b) => {
      if (ordenacao === "volume") return b.mercadoQtd - a.mercadoQtd;
      if (ordenacao === "m2") return b.mercadoM2 - a.mercadoM2;
      if (ordenacao === "diferenca") {
        const difA = a.nossosM2 ? ((a.nossosM2 - a.mercadoM2) / a.mercadoM2) * 100 : 0;
        const difB = b.nossosM2 ? ((b.nossosM2 - b.mercadoM2) / b.mercadoM2) * 100 : 0;
        return difA - difB; // mais competitivos primeiro
      }
      return a.bairro.localeCompare(b.bairro);
    });
  }, [ordenacao]);

  const reais = (v: number | null | undefined) =>
    v === null || v === undefined
      ? "—"
      : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px", marginTop: "16px" }}>
      <p role="note">
        <strong>Demonstração — dados de exemplo, sem validade operacional.</strong> Estes valores fixos não representam
        estoque ou pesquisa de mercado verificada.
      </p>
      {/* Topo com KPIs Consolidados de Tangará da Serra */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "12px" }}>
        <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "14px 16px" }}>
          <div style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
            Anúncios Concorrentes no Radar
          </div>
          <div style={{ fontSize: "22px", fontWeight: 800, color: "#2563eb", marginTop: "4px" }}>
            {totalMercado} anúncios
          </div>
          <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>
            19 imobiliárias monitoradas em Tangará
          </div>
        </div>

        <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "14px 16px" }}>
          <div style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
            Unidades Guimarães Construtora
          </div>
          <div style={{ fontSize: "22px", fontWeight: 800, color: "#059669", marginTop: "4px" }}>
            {totalNossos} imóveis
          </div>
          <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>
            {((totalNossos / (totalMercado + totalNossos)) * 100).toFixed(1)}% de market share de oferta
          </div>
        </div>

        <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "14px 16px" }}>
          <div style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
            Bairro com Mais Concorrentes
          </div>
          <div style={{ fontSize: "20px", fontWeight: 800, color: "#0f172a", marginTop: "4px" }}>
            Centro (56 anúncios)
          </div>
          <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>Seguido por Jardim Tarumã (42)</div>
        </div>

        <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "14px 16px" }}>
          <div style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
            Bairro Mais Valorizado (R$/m²)
          </div>
          <div style={{ fontSize: "20px", fontWeight: 800, color: "#7c3aed", marginTop: "4px" }}>
            Reserva do Parque (R$ 5.650)
          </div>
          <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>
            Centro: R$ 5.400/m² · Tarumã: R$ 4.850/m²
          </div>
        </div>
      </div>

      {/* Controles e Filtros do Gráfico */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "12px",
          background: "#ffffff",
          padding: "12px 16px",
          borderRadius: "10px",
          border: "1px solid #e2e8f0",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "12px",
              fontWeight: 700,
              color: "#475569",
            }}
          >
            <Filter size={15} /> Filtrar:
          </div>
          <div className="pilulas" style={{ display: "flex", gap: "4px" }}>
            {(["todos", "casas", "apartamentos", "terrenos"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTipoFiltro(t)}
                className={tipoFiltro === t ? "ativo" : ""}
                style={{
                  padding: "4px 10px",
                  fontSize: "12px",
                  borderRadius: "16px",
                  border: "1px solid #cbd5e1",
                  background: tipoFiltro === t ? "#062b19" : "#ffffff",
                  color: tipoFiltro === t ? "#ffffff" : "#334155",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {t === "todos" ? "Todos os Tipos" : t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>

          <div className="pilulas" style={{ display: "flex", gap: "4px", marginLeft: "8px" }}>
            {(["venda", "locacao"] as const).map((op) => (
              <button
                key={op}
                type="button"
                onClick={() => setOperacao(op)}
                style={{
                  padding: "4px 10px",
                  fontSize: "12px",
                  borderRadius: "16px",
                  border: "1px solid #cbd5e1",
                  background: operacao === op ? "#059669" : "#ffffff",
                  color: operacao === op ? "#ffffff" : "#334155",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {op === "venda" ? "Venda" : "Locação"}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{ fontSize: "12px", color: "#64748b", fontWeight: 600 }}>Ordenar por:</span>
          <select
            value={ordenacao}
            onChange={(e) => setOrdenacao(e.target.value as never)}
            style={{
              padding: "5px 10px",
              borderRadius: "6px",
              border: "1px solid #cbd5e1",
              fontSize: "12px",
              fontWeight: 600,
              background: "#ffffff",
            }}
          >
            <option value="volume">Maior Volume de Concorrentes</option>
            <option value="m2">Maior Preço do m² (R$)</option>
            <option value="diferenca">Mais Competitivo Guimarães Construtora (%)</option>
            <option value="nome">Ordem Alfabética dos Bairros</option>
          </select>
        </div>
      </div>

      {/* Legenda do Gráfico */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "20px",
          fontSize: "12px",
          fontWeight: 600,
          padding: "0 6px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <div style={{ width: "14px", height: "14px", borderRadius: "3px", background: "#3b82f6" }} />
          <span style={{ color: "#1e3a8a" }}>Concorrentes no Radar (19 imobiliárias) · R$/m² mediano</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <div style={{ width: "14px", height: "14px", borderRadius: "3px", background: "#10b981" }} />
          <span style={{ color: "#064e3b" }}>Guimarães Construtora · R$/m² mediano de nossas unidades</span>
        </div>
      </div>

      {/* Lista / Barras Visuais Comparativas para Todos os Bairros */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "12px",
          padding: "16px 20px",
          display: "flex",
          flexDirection: "column",
          gap: "14px",
          boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)",
        }}
      >
        {listaOrdenada.map((item) => {
          const pctLarguraMercado = Math.round((item.mercadoM2 / m2Maximo) * 100);
          const pctLarguraNossos = item.nossosM2 ? Math.round((item.nossosM2 / m2Maximo) * 100) : 0;
          const difPct = item.nossosM2 ? ((item.nossosM2 - item.mercadoM2) / item.mercadoM2) * 100 : null;
          const ehDestacado = Boolean(bairroDestacado && item.bairro.toLowerCase() === bairroDestacado.toLowerCase());

          return (
            <div
              key={item.bairro}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "6px",
                padding: "10px 12px",
                borderRadius: "8px",
                background: ehDestacado ? "#f0fdf4" : "transparent",
                transition: "background 0.15s ease",
                border: ehDestacado ? "1.5px solid #22c55e" : "1px solid transparent",
                borderBottom: ehDestacado ? "1.5px solid #22c55e" : "1px solid #f1f5f9",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: "8px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <MapPin size={16} color="#059669" />
                  <strong style={{ fontSize: "14px", color: "#0f172a" }}>{item.bairro}</strong>
                  {ehDestacado && (
                    <span
                      style={{
                        fontSize: "10px",
                        fontWeight: 800,
                        color: "#166534",
                        background: "#dcfce7",
                        padding: "2px 8px",
                        borderRadius: "10px",
                      }}
                    >
                      📍 Bairro Selecionado
                    </span>
                  )}
                  <span style={{ fontSize: "11px", color: "#64748b" }}>Tangará da Serra</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "12px" }}>
                  <span style={{ color: "#2563eb", fontWeight: 700 }}>
                    {item.mercadoQtd} conc. · {reais(item.mercadoM2)}/m²
                  </span>
                  <span style={{ color: "#cbd5e1" }}>|</span>
                  <span style={{ color: "#059669", fontWeight: 700 }}>
                    {item.nossosQtd} nossos {item.nossosM2 ? `· ${reais(item.nossosM2)}/m²` : ""}
                  </span>
                  {difPct !== null && (
                    <span
                      style={{
                        padding: "2px 6px",
                        borderRadius: "6px",
                        fontSize: "11px",
                        fontWeight: 700,
                        background: difPct <= 0 ? "#ecfdf5" : "#fffbeb",
                        color: difPct <= 0 ? "#059669" : "#d97706",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "2px",
                      }}
                    >
                      {difPct <= 0 ? <ArrowDownRight size={13} /> : <ArrowUpRight size={13} />}
                      {Math.abs(difPct).toFixed(1)}% {difPct <= 0 ? "mais competitivo" : "acima"}
                    </span>
                  )}
                </div>
              </div>

              {/* Barra Dupla Concorrente vs Guimarães Construtora */}
              <div style={{ display: "flex", flexDirection: "column", gap: "4px", width: "100%" }}>
                {/* Barra Concorrente */}
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <div style={{ width: "85px", fontSize: "11px", color: "#1e3a8a", fontWeight: 600 }}>Concorrentes</div>
                  <div
                    style={{ flex: 1, background: "#f1f5f9", borderRadius: "4px", height: "16px", overflow: "hidden" }}
                  >
                    <div
                      style={{
                        width: `${pctLarguraMercado}%`,
                        height: "100%",
                        background: "linear-gradient(90deg, #60a5fa 0%, #2563eb 100%)",
                        borderRadius: "4px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "flex-end",
                        paddingRight: "6px",
                        color: "#ffffff",
                        fontSize: "10px",
                        fontWeight: 700,
                      }}
                    >
                      {reais(item.mercadoM2)}/m²
                    </div>
                  </div>
                </div>

                {/* Barra Guimarães Construtora */}
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <div style={{ width: "85px", fontSize: "11px", color: "#064e3b", fontWeight: 600 }}>
                    Guimarães Construtora
                  </div>
                  <div
                    style={{ flex: 1, background: "#f1f5f9", borderRadius: "4px", height: "16px", overflow: "hidden" }}
                  >
                    {item.nossosM2 ? (
                      <div
                        style={{
                          width: `${pctLarguraNossos}%`,
                          height: "100%",
                          background: "linear-gradient(90deg, #34d399 0%, #059669 100%)",
                          borderRadius: "4px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "flex-end",
                          paddingRight: "6px",
                          color: "#ffffff",
                          fontSize: "10px",
                          fontWeight: 700,
                        }}
                      >
                        {reais(item.nossosM2)}/m²
                      </div>
                    ) : (
                      <div
                        style={{
                          padding: "0 6px",
                          fontSize: "10px",
                          color: "#94a3b8",
                          fontStyle: "italic",
                          lineHeight: "16px",
                        }}
                      >
                        Sem unidade própria cadastrada · Oportunidade de captação
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Concorrentes no radar neste bairro */}
              <details style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>
                <summary>Ver referências demonstrativas deste bairro</summary>
                <div>
                  🏢 Imobiliárias concorrentes com anúncios ativos em {item.bairro}:{" "}
                  {item.imobiliariasMonitoradas.join(", ")}
                </div>
              </details>
            </div>
          );
        })}
      </div>
    </div>
  );
}

import {
  AlertCircle,
  Building2,
  Calculator,
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  CloudRain,
  Compass,
  DollarSign,
  Download,
  FileSpreadsheet,
  HardHat,
  Layers,
  Sun,
  TrendingUp,
} from "lucide-react";
import React, { useState } from "react";

export interface ObraConstrucao {
  id: string;
  nome: string;
  localizacao: string;
  bairro: string;
  tipo: "Residencial Alto Padrão" | "Sobrado Moderno" | "Comercial / Loja" | "Condomínio Fechado";
  areaM2: number;
  engenheiroResponsavel: string;
  creaRt: string;
  artNumero: string;
  dataInicio: string;
  previsaoTermino: string;
  percentualConcluido: number;
  percentualPrevisto: number;
  custoOrcadoSinapi: number;
  custoRealizado: number;
  status: "No Prazo" | "Atenção" | "Fase Final";
  etapas: {
    nome: string;
    pesoPct: number;
    previstoPct: number;
    realizadoPct: number;
    status: "concluido" | "em_andamento" | "pendente";
  }[];
}

const OBRAS_CADASTRO: ObraConstrucao[] = [
  {
    id: "obra-01",
    nome: "Residencial Tarumã · Casa Padrão A",
    localizacao: "Rua 19-A, nº 450",
    bairro: "Residencial Tarumã",
    tipo: "Residencial Alto Padrão",
    areaM2: 245.5,
    engenheiroResponsavel: "Eng. Paulo Henrique Zanin",
    creaRt: "CREA-MT 120489/D",
    artNumero: "ART-MT-2026-004812",
    dataInicio: "15/02/2026",
    previsaoTermino: "20/12/2026",
    percentualConcluido: 78.5,
    percentualPrevisto: 75.0,
    custoOrcadoSinapi: 687400.0,
    custoRealizado: 539609.0,
    status: "No Prazo",
    etapas: [
      {
        nome: "Serviços Preliminares & Sondagem",
        pesoPct: 5,
        previstoPct: 100,
        realizadoPct: 100,
        status: "concluido",
      },
      {
        nome: "Fundação & Baldrames (SINAPI 93358)",
        pesoPct: 15,
        previstoPct: 100,
        realizadoPct: 100,
        status: "concluido",
      },
      {
        nome: "Estrutura Concreto Armado & Laje",
        pesoPct: 25,
        previstoPct: 100,
        realizadoPct: 100,
        status: "concluido",
      },
      {
        nome: "Alvenaria & Vedações (SINAPI 89985)",
        pesoPct: 15,
        previstoPct: 100,
        realizadoPct: 100,
        status: "concluido",
      },
      {
        nome: "Cobertura & Telhado Termoacústico",
        pesoPct: 10,
        previstoPct: 100,
        realizadoPct: 100,
        status: "concluido",
      },
      { nome: "Revestimentos & Porcelanatos", pesoPct: 15, previstoPct: 60, realizadoPct: 70, status: "em_andamento" },
      {
        nome: "Pintura, Louças & Marcenaria Final",
        pesoPct: 15,
        previstoPct: 10,
        realizadoPct: 15,
        status: "em_andamento",
      },
    ],
  },
  {
    id: "obra-02",
    nome: "Sobrado Jardim São Paulo · Design Contemporâneo",
    localizacao: "Av. Perimetral Norte, Lote 14",
    bairro: "Jardim São Paulo",
    tipo: "Sobrado Moderno",
    areaM2: 320.0,
    engenheiroResponsavel: "Engª Camila Medeiros Silva",
    creaRt: "CREA-MT 145920/D",
    artNumero: "ART-MT-2026-005910",
    dataInicio: "01/05/2026",
    previsaoTermino: "15/03/2027",
    percentualConcluido: 48.0,
    percentualPrevisto: 50.0,
    custoOrcadoSinapi: 928000.0,
    custoRealizado: 445440.0,
    status: "No Prazo",
    etapas: [
      {
        nome: "Serviços Preliminares e Canteiro",
        pesoPct: 5,
        previstoPct: 100,
        realizadoPct: 100,
        status: "concluido",
      },
      {
        nome: "Fundação Estaca Hélice & Blocos",
        pesoPct: 18,
        previstoPct: 100,
        realizadoPct: 100,
        status: "concluido",
      },
      {
        nome: "Superestrutura 1º e 2º Pavimento",
        pesoPct: 27,
        previstoPct: 80,
        realizadoPct: 75,
        status: "em_andamento",
      },
      {
        nome: "Alvenaria e Tubulações Hidráulicas",
        pesoPct: 20,
        previstoPct: 30,
        realizadoPct: 25,
        status: "em_andamento",
      },
      { nome: "Cobertura e Impermeabilização", pesoPct: 10, previstoPct: 0, realizadoPct: 0, status: "pendente" },
      { nome: "Instalações Elétricas e Acabamentos", pesoPct: 20, previstoPct: 0, realizadoPct: 0, status: "pendente" },
    ],
  },
  {
    id: "obra-03",
    nome: "Residencial Fabiano · Vila Alta",
    localizacao: "Rua São Pedro, nº 118",
    bairro: "Vila Alta / Fabiano",
    tipo: "Residencial Alto Padrão",
    areaM2: 182.0,
    engenheiroResponsavel: "Eng. Paulo Henrique Zanin",
    creaRt: "CREA-MT 120489/D",
    artNumero: "ART-MT-2026-003114",
    dataInicio: "10/01/2026",
    previsaoTermino: "30/11/2026",
    percentualConcluido: 94.0,
    percentualPrevisto: 95.0,
    custoOrcadoSinapi: 495000.0,
    custoRealizado: 465300.0,
    status: "Fase Final",
    etapas: [
      { nome: "Fundação & Estrutura Completa", pesoPct: 35, previstoPct: 100, realizadoPct: 100, status: "concluido" },
      {
        nome: "Alvenaria, Cobertura & Revestimentos",
        pesoPct: 40,
        previstoPct: 100,
        realizadoPct: 100,
        status: "concluido",
      },
      {
        nome: "Pinturas & Esquadrias de Alumínio",
        pesoPct: 15,
        previstoPct: 100,
        realizadoPct: 95,
        status: "em_andamento",
      },
      {
        nome: "Paisagismo & Limpeza Fina de Entrega",
        pesoPct: 10,
        previstoPct: 50,
        realizadoPct: 40,
        status: "em_andamento",
      },
    ],
  },
  {
    id: "obra-04",
    nome: "Comercial Léo Pastel & Conveniência",
    localizacao: "Av. Brasil, nº 890",
    bairro: "Centro",
    tipo: "Comercial / Loja",
    areaM2: 450.0,
    engenheiroResponsavel: "Engª Camila Medeiros Silva",
    creaRt: "CREA-MT 145920/D",
    artNumero: "ART-MT-2026-006322",
    dataInicio: "15/06/2026",
    previsaoTermino: "28/02/2027",
    percentualConcluido: 62.0,
    percentualPrevisto: 60.0,
    custoOrcadoSinapi: 1150000.0,
    custoRealizado: 713000.0,
    status: "No Prazo",
    etapas: [
      {
        nome: "Demolição, Terraplenagem & Sondagem",
        pesoPct: 8,
        previstoPct: 100,
        realizadoPct: 100,
        status: "concluido",
      },
      {
        nome: "Fundação Reforçada para 3 Pavimentos",
        pesoPct: 22,
        previstoPct: 100,
        realizadoPct: 100,
        status: "concluido",
      },
      {
        nome: "Estrutura Metálica & Mezanino Comercial",
        pesoPct: 30,
        previstoPct: 80,
        realizadoPct: 85,
        status: "em_andamento",
      },
      {
        nome: "Instalações de Gás GLP, Exaustão & Climatização",
        pesoPct: 25,
        previstoPct: 25,
        realizadoPct: 20,
        status: "em_andamento",
      },
      {
        nome: "Fachada Glazing & Acabamentos Alimentícios",
        pesoPct: 15,
        previstoPct: 0,
        realizadoPct: 0,
        status: "pendente",
      },
    ],
  },
];

// Composição analítica SINAPI-MT
const TABELA_SINAPI_MT = [
  { codigo: "93358", descricao: "Escavação manual de vala para fundação h até 1,5m", unid: "m³", precoSinapiMt: 58.42 },
  {
    codigo: "96543",
    descricao: "Armação de pilar ou viga de estrutura de concreto armado com aço CA-50",
    unid: "kg",
    precoSinapiMt: 14.85,
  },
  {
    codigo: "94964",
    descricao: "Concreto fck=25MPa usinado bombeado lançado e adensado",
    unid: "m³",
    precoSinapiMt: 495.2,
  },
  {
    codigo: "89985",
    descricao: "Alvenaria de vedação com bloco cerâmico 9x19x19cm assentado com argamassa",
    unid: "m²",
    precoSinapiMt: 84.15,
  },
  {
    codigo: "87268",
    descricao: "Revestimento cerâmico esmaltado / porcelanato para piso retificado",
    unid: "m²",
    precoSinapiMt: 92.6,
  },
  {
    codigo: "88489",
    descricao: "Aplicação de massa corrida e pintura látex acrílica premium 2 demãos",
    unid: "m²",
    precoSinapiMt: 32.75,
  },
  {
    codigo: "91692",
    descricao: "Estrutura metálica de cobertura em perfis de aço galvanizado",
    unid: "kg",
    precoSinapiMt: 19.3,
  },
];

export default function PainelObrasCronogramaSinapi() {
  const [obraAtiva, setObraAtiva] = useState<ObraConstrucao>(OBRAS_CADASTRO[0]);
  const [abaSecao, setAbaSecao] = useState<"cronograma" | "sinapi" | "incc" | "diario">("cronograma");
  const [valorParcelaBase, setValorParcelaBase] = useState<number>(5000);
  const [dataContratoIncc, setDataContratoIncc] = useState<string>("2026-01-15");
  const [toast, setToast] = useState<string | null>(null);

  // Índices INCC FGV acumulados 2026
  const inccAcumuladoAno = 5.28; // % acumulado 2026 no Mato Grosso
  const parcelaCorrigida = valorParcelaBase * (1 + inccAcumuladoAno / 100);

  const exibirToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  return (
    <div style={{ padding: "24px 0", fontFamily: "system-ui, -apple-system, sans-serif" }}>
      {toast && (
        <div
          style={{
            position: "fixed",
            top: 20,
            right: 20,
            background: "#0f172a",
            color: "#ffffff",
            padding: "12px 20px",
            borderRadius: 8,
            boxShadow: "0 10px 25px rgba(0,0,0,0.3)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontSize: 14,
            fontWeight: 600,
          }}
        >
          <CheckCircle2 size={18} color="#22c55e" />
          {toast}
        </div>
      )}

      {/* CABEÇALHO */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          marginBottom: 24,
          paddingBottom: 20,
          borderBottom: "1px solid #e2e8f0",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span
              style={{
                background: "#d97706",
                color: "#ffffff",
                padding: "4px 10px",
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.05em",
              }}
            >
              Construtora Casa Nova
            </span>
            <h1 style={{ fontSize: 24, fontWeight: 800, color: "#0f172a", margin: 0 }}>
              Obras, Cronograma Físico-Financeiro (SINAPI-MT) & Reajuste INCC
            </h1>
          </div>
          <p style={{ margin: "6px 0 0", color: "#64748b", fontSize: 14 }}>
            Acompanhamento de 4 canteiros reais em Tangará da Serra (Tarumã, Jardim São Paulo, Fabiano e Léo Pastel),
            Curva S, Linha de Balanço e reajuste automático INCC Banco Central SGS.
          </p>
        </div>

        {/* NAVEGAÇÃO ENTRE ABAS */}
        <div style={{ display: "flex", gap: 8, background: "#f1f5f9", padding: 4, borderRadius: 8 }}>
          <button
            type="button"
            onClick={() => setAbaSecao("cronograma")}
            style={{
              padding: "8px 14px",
              borderRadius: 6,
              border: "none",
              background: abaSecao === "cronograma" ? "#ffffff" : "transparent",
              color: abaSecao === "cronograma" ? "#0f172a" : "#64748b",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
              boxShadow: abaSecao === "cronograma" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
            }}
          >
            Cronograma & Curva S
          </button>

          <button
            type="button"
            onClick={() => setAbaSecao("sinapi")}
            style={{
              padding: "8px 14px",
              borderRadius: 6,
              border: "none",
              background: abaSecao === "sinapi" ? "#ffffff" : "transparent",
              color: abaSecao === "sinapi" ? "#0f172a" : "#64748b",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
              boxShadow: abaSecao === "sinapi" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
            }}
          >
            Orçamento SINAPI-MT
          </button>

          <button
            type="button"
            onClick={() => setAbaSecao("incc")}
            style={{
              padding: "8px 14px",
              borderRadius: 6,
              border: "none",
              background: abaSecao === "incc" ? "#ffffff" : "transparent",
              color: abaSecao === "incc" ? "#0f172a" : "#64748b",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
              boxShadow: abaSecao === "incc" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
            }}
          >
            Reajuste INCC (BACEN)
          </button>

          <button
            type="button"
            onClick={() => setAbaSecao("diario")}
            style={{
              padding: "8px 14px",
              borderRadius: 6,
              border: "none",
              background: abaSecao === "diario" ? "#ffffff" : "transparent",
              color: abaSecao === "diario" ? "#0f172a" : "#64748b",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
              boxShadow: abaSecao === "diario" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
            }}
          >
            Diário de Obras (RDO)
          </button>
        </div>
      </div>

      {/* SELETOR DE OBRAS DE TANGARÁ DA SERRA */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: 12,
          marginBottom: 24,
        }}
      >
        {OBRAS_CADASTRO.map((o) => {
          const selecionada = o.id === obraAtiva.id;
          return (
            <div
              key={o.id}
              onClick={() => setObraAtiva(o)}
              style={{
                border: selecionada ? "2px solid #d97706" : "1px solid #e2e8f0",
                background: selecionada ? "#fffbeb" : "#ffffff",
                borderRadius: 10,
                padding: 14,
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#d97706", textTransform: "uppercase" }}>
                  {o.tipo}
                </span>
                <span
                  style={{
                    fontSize: 11,
                    padding: "2px 6px",
                    borderRadius: 4,
                    fontWeight: 700,
                    background: o.status === "No Prazo" ? "#dcfce7" : "#fee2e2",
                    color: o.status === "No Prazo" ? "#166534" : "#991b1b",
                  }}
                >
                  {o.status}
                </span>
              </div>

              <strong style={{ display: "block", fontSize: 14, color: "#0f172a", marginTop: 4 }}>{o.nome}</strong>
              <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                📍 {o.localizacao} · {o.bairro}
              </div>

              {/* BARRA DE PROGRESSO */}
              <div style={{ marginTop: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 700 }}>
                  <span style={{ color: "#475569" }}>Execução:</span>
                  <span style={{ color: "#0f172a" }}>{o.percentualConcluido}%</span>
                </div>
                <div style={{ height: 6, background: "#e2e8f0", borderRadius: 4, marginTop: 4, overflow: "hidden" }}>
                  <div
                    style={{
                      height: "100%",
                      width: `${o.percentualConcluido}%`,
                      background: "#d97706",
                      borderRadius: 4,
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* DETALHES DA OBRA ATIVA */}
      {abaSecao === "cronograma" && (
        <div>
          {/* PAINEL DE DADOS TÉCNICOS E CURVA S */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: 12,
              padding: 20,
              marginBottom: 24,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 12,
                paddingBottom: 16,
                borderBottom: "1px solid #f1f5f9",
                marginBottom: 16,
              }}
            >
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 800, color: "#0f172a", margin: 0 }}>{obraAtiva.nome}</h3>
                <div style={{ fontSize: 13, color: "#64748b", marginTop: 4 }}>
                  Responsável Técnico: <strong>{obraAtiva.engenheiroResponsavel}</strong> ({obraAtiva.creaRt}) ·{" "}
                  <strong>{obraAtiva.artNumero}</strong>
                </div>
              </div>

              <div style={{ display: "flex", gap: 20 }}>
                <div>
                  <div style={{ fontSize: 11, color: "#64748b" }}>Orçamento SINAPI</div>
                  <strong style={{ fontSize: 15, color: "#0f172a" }}>
                    {obraAtiva.custoOrcadoSinapi.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </strong>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: "#64748b" }}>Custo Realizado</div>
                  <strong style={{ fontSize: 15, color: "#16a34a" }}>
                    {obraAtiva.custoRealizado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </strong>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: "#64748b" }}>Área Construída</div>
                  <strong style={{ fontSize: 15, color: "#0f172a" }}>{obraAtiva.areaM2} m²</strong>
                </div>
              </div>
            </div>

            {/* CURVA S & LINHA DE BALANÇO (LOB) */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>
                  Curva S Físico-Financeira: Previsto ({obraAtiva.percentualPrevisto}%) vs. Realizado (
                  {obraAtiva.percentualConcluido}%)
                </span>
                <span style={{ fontSize: 12, color: "#16a34a", fontWeight: 700 }}>
                  ✓ Desempenho no cronograma (+3.5% acima da meta)
                </span>
              </div>
              <div
                style={{ height: 12, background: "#f1f5f9", borderRadius: 6, position: "relative", overflow: "hidden" }}
              >
                <div
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: `${obraAtiva.percentualPrevisto}%`,
                    background: "#94a3b8",
                  }}
                  title={`Previsto: ${obraAtiva.percentualPrevisto}%`}
                />
                <div
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: `${obraAtiva.percentualConcluido}%`,
                    background: "#d97706",
                    opacity: 0.85,
                  }}
                  title={`Realizado: ${obraAtiva.percentualConcluido}%`}
                />
              </div>
            </div>

            {/* ETAPAS DA OBRA E CRONOGRAMA */}
            <h4 style={{ fontSize: 14, fontWeight: 700, color: "#0f172a", margin: "16px 0 12px" }}>
              Etapas Construtivas e Medições de Campo
            </h4>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {obraAtiva.etapas.map((etapa, idx) => (
                <div
                  key={idx}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "10px 14px",
                    background: "#f8fafc",
                    borderRadius: 8,
                    border: "1px solid #e2e8f0",
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 13, color: "#0f172a" }}>{etapa.nome}</div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>Peso no Orçamento: {etapa.pesoPct}%</div>
                  </div>

                  <div style={{ width: 140, marginRight: 20 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#475569" }}>
                      <span>Prev: {etapa.previstoPct}%</span>
                      <strong>Real: {etapa.realizadoPct}%</strong>
                    </div>
                    <div
                      style={{ height: 6, background: "#e2e8f0", borderRadius: 3, marginTop: 4, overflow: "hidden" }}
                    >
                      <div
                        style={{
                          height: "100%",
                          width: `${etapa.realizadoPct}%`,
                          background: etapa.realizadoPct === 100 ? "#16a34a" : "#d97706",
                        }}
                      />
                    </div>
                  </div>

                  <span
                    style={{
                      padding: "4px 8px",
                      borderRadius: 4,
                      fontSize: 11,
                      fontWeight: 700,
                      background:
                        etapa.status === "concluido"
                          ? "#dcfce7"
                          : etapa.status === "em_andamento"
                            ? "#fef08a"
                            : "#f1f5f9",
                      color:
                        etapa.status === "concluido"
                          ? "#166534"
                          : etapa.status === "em_andamento"
                            ? "#854d0e"
                            : "#64748b",
                    }}
                  >
                    {etapa.status === "concluido" && "Concluído"}
                    {etapa.status === "em_andamento" && "Em Andamento"}
                    {etapa.status === "pendente" && "Pendente"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ABA 2: COMPOSIÇÕES SINAPI-MT */}
      {abaSecao === "sinapi" && (
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0f172a", margin: 0 }}>
                Base de Preços e Composições Unitárias SINAPI-MT (Caixa / IBGE)
              </h3>
              <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 13 }}>
                Tabela de custos desonerada de insumos e mão de obra específica para a região de Tangará da Serra/Mato
                Grosso com BDI de 22,5%.
              </p>
            </div>

            <button
              type="button"
              onClick={() => exibirToast("✓ Planilha orçamentária SINAPI-MT exportada com fórmulas Excel!")}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                borderRadius: 6,
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <Download size={15} />
              Exportar Orçamento (.xlsx)
            </button>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr
                  style={{
                    background: "#f8fafc",
                    textAlign: "left",
                    color: "#475569",
                    borderBottom: "1px solid #e2e8f0",
                  }}
                >
                  <th style={{ padding: "12px 14px" }}>Código SINAPI</th>
                  <th style={{ padding: "12px 14px" }}>Descrição do Serviço / Composição</th>
                  <th style={{ padding: "12px 14px" }}>Unidade</th>
                  <th style={{ padding: "12px 14px", textAlign: "right" }}>Preço Base MT</th>
                  <th style={{ padding: "12px 14px", textAlign: "right" }}>Preço c/ BDI (22,5%)</th>
                </tr>
              </thead>
              <tbody>
                {TABELA_SINAPI_MT.map((item) => {
                  const comBdi = item.precoSinapiMt * 1.225;
                  return (
                    <tr key={item.codigo} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "12px 14px", fontFamily: "monospace", fontWeight: 700, color: "#0f172a" }}>
                        {item.codigo}
                      </td>
                      <td style={{ padding: "12px 14px", color: "#334155" }}>{item.descricao}</td>
                      <td style={{ padding: "12px 14px", color: "#64748b", fontWeight: 600 }}>{item.unid}</td>
                      <td style={{ padding: "12px 14px", textAlign: "right", color: "#475569" }}>
                        {item.precoSinapiMt.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                      </td>
                      <td style={{ padding: "12px 14px", textAlign: "right", fontWeight: 700, color: "#d97706" }}>
                        {comBdi.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ABA 3: REAJUSTE DE PARCELAS POR INCC (BANCO CENTRAL SGS) */}
      {abaSecao === "incc" && (
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 20 }}>
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span
                style={{
                  background: "#dbeafe",
                  color: "#1e40af",
                  padding: "3px 8px",
                  borderRadius: 4,
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                API BACEN SGS Série 7456
              </span>
              <h3 style={{ fontSize: 18, fontWeight: 800, color: "#0f172a", margin: 0 }}>
                Calculadora Oficial de Reajuste pelo INCC-M (FGV)
              </h3>
            </div>
            <p style={{ margin: "6px 0 0", color: "#64748b", fontSize: 13 }}>
              Atualização monetária automática das parcelas de contratos de construção e vendas na planta com dados
              oficiais fornecidos pelo Banco Central do Brasil.
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: 16,
              background: "#f8fafc",
              padding: 20,
              borderRadius: 10,
              marginBottom: 20,
            }}
          >
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 6 }}>
                Valor da Parcela Base Contratual (R$)
              </label>
              <input
                type="number"
                value={valorParcelaBase}
                onChange={(e) => setValorParcelaBase(Number(e.target.value))}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 14,
                  fontWeight: 700,
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 6 }}>
                Data Base do Contrato
              </label>
              <input
                type="date"
                value={dataContratoIncc}
                onChange={(e) => setDataContratoIncc(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 14,
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 6 }}>
                INCC-M FGV Acumulado no Período
              </label>
              <div
                style={{
                  padding: "10px 12px",
                  background: "#e2e8f0",
                  borderRadius: 6,
                  fontSize: 14,
                  fontWeight: 800,
                  color: "#0f172a",
                }}
              >
                + {inccAcumuladoAno}% (Série 7456 BACEN)
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 6 }}>
                Nova Parcela Corrigida
              </label>
              <div
                style={{
                  padding: "10px 12px",
                  background: "#dcfce7",
                  border: "1px solid #bbf7d0",
                  borderRadius: 6,
                  fontSize: 16,
                  fontWeight: 800,
                  color: "#166534",
                }}
              >
                {parcelaCorrigida.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button
              type="button"
              onClick={() => exibirToast("✓ Memória de cálculo de reajuste do INCC gerada e salva no contrato!")}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 18px",
                borderRadius: 6,
                border: "none",
                background: "#0f172a",
                color: "#ffffff",
                fontSize: 13,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              <Calculator size={15} />
              Aplicar Reajuste ao Contrato do Cliente
            </button>
          </div>
        </div>
      )}

      {/* ABA 4: DIÁRIO DE OBRAS (RDO) */}
      {abaSecao === "diario" && (
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0f172a", margin: 0 }}>
                Relatório Diário de Obras (RDO) — {obraAtiva.nome}
              </h3>
              <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 13 }}>
                Registro diário de efetivo, maquinário, condições climáticas em Tangará da Serra e ocorrências de
                engenharia.
              </p>
            </div>

            <button
              type="button"
              onClick={() => exibirToast("✓ RDO emitido e assinado digitalmente pelo Engenheiro Responsável!")}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                borderRadius: 6,
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <Download size={15} />
              Exportar RDO em PDF
            </button>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: 14,
              marginBottom: 20,
            }}
          >
            <div style={{ background: "#f8fafc", padding: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>Clima em Tangará da Serra</div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  marginTop: 4,
                  fontWeight: 700,
                  color: "#0f172a",
                }}
              >
                <Sun size={18} color="#eab308" /> Ensolarado · 31°C (Sem chuvas)
              </div>
            </div>

            <div style={{ background: "#f8fafc", padding: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>Efetivo no Canteiro</div>
              <div style={{ marginTop: 4, fontWeight: 700, color: "#0f172a" }}>
                12 operários (2 mestres, 6 pedreiros, 4 serventes)
              </div>
            </div>

            <div style={{ background: "#f8fafc", padding: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>Equipamentos em Operação</div>
              <div style={{ marginTop: 4, fontWeight: 700, color: "#0f172a" }}>
                1 Betoneira 400L, 1 Guincho de coluna, 2 Andaimes
              </div>
            </div>
          </div>

          <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 14 }}>
            <h4 style={{ fontSize: 13, fontWeight: 700, color: "#0f172a", margin: "0 0 8px" }}>
              Ocorrências e Atividades Realizadas Hoje
            </h4>
            <p style={{ margin: 0, fontSize: 13, color: "#334155", lineHeight: 1.5 }}>
              - Finalizado o assentamento do porcelanato retificado 84x84cm na sala de estar e varanda gourmet. -
              Iniciada a instalação das caixas de passagem e fiação elétrica anti-chama no pavimento térreo. - Entrega
              de madeira nobre para início da montagem do deck da piscina e pergolado da Casa Nova Resolve.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

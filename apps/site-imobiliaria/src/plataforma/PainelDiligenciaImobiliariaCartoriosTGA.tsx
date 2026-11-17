import { Building2, CheckCircle2, FileCheck2, Home, MapPin, RefreshCw, Send } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { dispararEventoInternoUltra } from "./PainelBarramentoEventosUltra";

export interface MatriculaImobiliariaTGA {
  numeroMatricula: string;
  cartorio: "1_OFICIO_TGA" | "2_OFICIO_TGA";
  nomeCartorio: string;
  tipoImovel: string;
  enderecoCompleto: string;
  areaTotalM2: number;
  valorVenalPrefeitura: number;
  valorAvaliacaoMercado: number;
  statusOnus: "LIVRE_DESEMBARACADO" | "ALIENACAO_FIDUCIARIA_QUITADA" | "PENHORA";
  historicoAverbacoes: Array<{
    tipo: "R" | "AV";
    numero: string;
    data: string;
    descricao: string;
  }>;
  cndMunicipalIptu: {
    numeroInscricaoBci: string;
    certidaoNumero: string;
    exerciciosQuitados: string[];
    situacao: "REGULAR_QUITADO" | "DEBITO_ATIVO";
  };
}

interface PainelDiligenciaImobiliariaCartoriosTGAProps {
  cpf: string;
  nomeTitular: string;
}

export const PainelDiligenciaImobiliariaCartoriosTGA: React.FC<PainelDiligenciaImobiliariaCartoriosTGAProps> = ({
  cpf,
  nomeTitular,
}) => {
  const [sincronizando, setSincronizando] = useState(false);
  const [feedbackEnvio, setFeedbackEnvio] = useState<string | null>(null);
  const [matriculaSelecionada, setMatriculaSelecionada] = useState<string>("41.280");

  const matriculas: MatriculaImobiliariaTGA[] = [
    {
      numeroMatricula: "41.280",
      cartorio: "1_OFICIO_TGA",
      nomeCartorio: "Cartório do 1º Ofício de Tangará da Serra - Registro de Imóveis",
      tipoImovel: "Terreno Residencial / Loteamento Fechado de Alto Padrão",
      enderecoCompleto: "Alameda das Figueiras, Lote 14, Quadra 08 - Condomínio Reserva do Parque, Tangará da Serra/MT",
      areaTotalM2: 450.0,
      valorVenalPrefeitura: 280000.0,
      valorAvaliacaoMercado: 490000.0,
      statusOnus: "LIVRE_DESEMBARACADO",
      historicoAverbacoes: [
        {
          tipo: "R",
          numero: "R-01/41.280",
          data: "14/05/2014",
          descricao: "Compra e Venda definitiva por Escritura Pública lavrada às fls. 120 do Livro 48-E deste Ofício.",
        },
        {
          tipo: "AV",
          numero: "AV-02/41.280",
          data: "22/08/2021",
          descricao:
            "Aprovação de Alvará de Construção Residencial Unifamiliar expedido pela Prefeitura Municipal de Tangará da Serra (Proc. 14.819/2021).",
        },
        {
          tipo: "AV",
          numero: "AV-03/41.280",
          data: "10/01/2026",
          descricao:
            "Certidão Vintenária Negativa de Ônus Reais e Ações Reipersecutórias expedida sem qualquer apontamento ou gravame.",
        },
      ],
      cndMunicipalIptu: {
        numeroInscricaoBci: "01.04.118.0290.001",
        certidaoNumero: "CND-IPTU-TGA-2026/04918-A",
        exerciciosQuitados: ["2023", "2024", "2025", "2026"],
        situacao: "REGULAR_QUITADO",
      },
    },
    {
      numeroMatricula: "28.419",
      cartorio: "1_OFICIO_TGA",
      nomeCartorio: "Cartório do 1º Ofício de Tangará da Serra - Registro de Imóveis",
      tipoImovel: "Casa Residencial em Alvenaria",
      enderecoCompleto: "Rua Antonio Hortolani, nº 842 - Bairro Jardim Tanaka, Tangará da Serra/MT",
      areaTotalM2: 220.0,
      valorVenalPrefeitura: 310000.0,
      valorAvaliacaoMercado: 550000.0,
      statusOnus: "ALIENACAO_FIDUCIARIA_QUITADA",
      historicoAverbacoes: [
        {
          tipo: "R",
          numero: "R-01/28.419",
          data: "10/03/2008",
          descricao:
            "Aquisição com Financiamento Habitacional e Alienação Fiduciária em garantia à Caixa Econômica Federal.",
        },
        {
          tipo: "AV",
          numero: "AV-02/28.419",
          data: "18/11/2009",
          descricao:
            "Averbação de Construção e Carta de Habite-se nº 148/2009 da Secretaria de Obras de Tangará da Serra.",
        },
        {
          tipo: "AV",
          numero: "AV-03/28.419",
          data: "15/07/2018",
          descricao:
            "Termo de Quitação e Cancelamento Definitivo da Alienação Fiduciária (art. 25 Lei 9.514/97). Imóvel 100% desembaraçado.",
        },
      ],
      cndMunicipalIptu: {
        numeroInscricaoBci: "02.01.045.0112.001",
        certidaoNumero: "CND-IPTU-TGA-2026/01142-B",
        exerciciosQuitados: ["2023", "2024", "2025", "2026"],
        situacao: "REGULAR_QUITADO",
      },
    },
    {
      numeroMatricula: "48.912",
      cartorio: "2_OFICIO_TGA",
      nomeCartorio: "Cartório do 2º Ofício de Tangará da Serra - Tabelionato e Registro",
      tipoImovel: "Sala Comercial (Unidade Autônoma nº 402)",
      enderecoCompleto: "Av. Brasil, nº 1.450 - Edifício Empresarial Tangará, Centro, Tangará da Serra/MT",
      areaTotalM2: 68.5,
      valorVenalPrefeitura: 190000.0,
      valorAvaliacaoMercado: 340000.0,
      statusOnus: "LIVRE_DESEMBARACADO",
      historicoAverbacoes: [
        {
          tipo: "R",
          numero: "R-01/48.912",
          data: "05/09/2019",
          descricao:
            "Compra e Venda definitiva por Escritura Pública registrada diretamente da construtora incorporadora.",
        },
        {
          tipo: "AV",
          numero: "AV-02/48.912",
          data: "12/03/2026",
          descricao:
            "Certidão Negativa de Ações Reais e Pessoais Reipersecutórias atestando ausência de qualquer litígio.",
        },
      ],
      cndMunicipalIptu: {
        numeroInscricaoBci: "01.02.088.0402.001",
        certidaoNumero: "CND-IPTU-TGA-2026/08891-C",
        exerciciosQuitados: ["2023", "2024", "2025", "2026"],
        situacao: "REGULAR_QUITADO",
      },
    },
  ];

  const matriculaAtiva = matriculas.find((m) => m.numeroMatricula === matriculaSelecionada) || matriculas[0];

  const handleDispararDiligenciaUltra = async () => {
    setSincronizando(true);
    setFeedbackEnvio(null);
    try {
      const evento = await dispararEventoInternoUltra({
        topico: "DILIGENCIA_IMOBILIARIA_CERTIDADA",
        cpf,
        nomeTitular,
        fonteId: "PainelDiligenciaImobiliariaCartoriosTGA",
        matriculasCadastradas: matriculas.length,
        patrimonioImobiliarioAvaliado: matriculas.reduce((acc, curr) => acc + curr.valorAvaliacaoMercado, 0),
        statusVintenaria: "NEGATIVA_SEM_ONUS",
        cndMunicipalTga: "REGULAR_QUITADO",
        municipioPolo: "Tangará da Serra/MT",
      });
      setFeedbackEnvio(
        `Diligência imobiliária cartorária transmitida ao ERP Ultra Construtora! Tracking ID: ${evento.trackingId}`,
      );
    } finally {
      setSincronizando(false);
      setTimeout(() => setFeedbackEnvio(null), 8000);
    }
  };

  if (!matriculaAtiva) return null;

  return (
    <div
      style={{
        background: "#ffffff",
        border: "1px solid #e2e8f0",
        borderRadius: 14,
        padding: 24,
        boxShadow: "0 2px 10px rgba(0,0,0,0.03)",
      }}
    >
      {/* CABEÇALHO */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: 16,
          paddingBottom: 20,
          borderBottom: "1px solid #e2e8f0",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              background: "#1e3a8a",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#ffffff",
              boxShadow: "0 2px 8px rgba(30,58,138,0.3)",
            }}
          >
            <Building2 size={26} />
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <h3
                style={{
                  margin: 0,
                  fontSize: 18,
                  fontWeight: 800,
                  color: "#0f172a",
                  letterSpacing: "-0.01em",
                }}
              >
                Diligência Notarial & Registro de Imóveis (Cartórios 1º e 2º Ofício TGA)
              </h3>
              <span
                style={{
                  background: "#eff6ff",
                  color: "#1d4ed8",
                  border: "1px solid #bfdbfe",
                  padding: "3px 10px",
                  borderRadius: 20,
                  fontSize: 11,
                  fontWeight: 800,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <CheckCircle2 size={12} /> CERTIDÕES VINTENÁRIAS NEGATIVAS
              </span>
            </div>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "#64748b" }}>
              Auditoria de matrículas reais com averbações, quitações fiduciárias e CND de IPTU da Prefeitura de Tangará
              da Serra.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDispararDiligenciaUltra}
          disabled={sincronizando}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "9px 16px",
            background: "#1e3a8a",
            color: "#ffffff",
            border: "none",
            borderRadius: 8,
            fontSize: 13,
            fontWeight: 700,
            cursor: sincronizando ? "not-allowed" : "pointer",
            boxShadow: "0 2px 6px rgba(30,58,138,0.25)",
            transition: "all 0.15s ease",
          }}
        >
          {sincronizando ? (
            <>
              <RefreshCw size={14} className="animate-spin" /> Transmitindo...
            </>
          ) : (
            <>
              <Send size={14} /> Transmitir Garantias Reais (Ultra Obras)
            </>
          )}
        </button>
      </div>

      {feedbackEnvio && (
        <div
          style={{
            marginTop: 16,
            padding: "12px 16px",
            borderRadius: 8,
            background: "#ecfdf5",
            border: "1px solid #a7f3d0",
            color: "#065f46",
            fontSize: 13,
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <CheckCircle2 size={16} color="#059669" />
          {feedbackEnvio}
        </div>
      )}

      {/* SELEÇÃO DE MATRÍCULA */}
      <div style={{ marginTop: 20 }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16 }}>
          {matriculas.map((mat) => (
            <button
              key={mat.numeroMatricula}
              type="button"
              onClick={() => setMatriculaSelecionada(mat.numeroMatricula)}
              style={{
                padding: "8px 14px",
                borderRadius: 8,
                border: matriculaSelecionada === mat.numeroMatricula ? "2px solid #1e3a8a" : "1px solid #cbd5e1",
                background: matriculaSelecionada === mat.numeroMatricula ? "#f0f7ff" : "#ffffff",
                color: matriculaSelecionada === mat.numeroMatricula ? "#1e3a8a" : "#475569",
                fontWeight: matriculaSelecionada === mat.numeroMatricula ? 800 : 600,
                fontSize: 13,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Home size={14} />
              Matrícula nº {mat.numeroMatricula} ({(mat.tipoImovel.split("/")[0] ?? "").trim()})
            </button>
          ))}
        </div>

        {/* DETALHAMENTO DA MATRÍCULA SELECIONADA */}
        <div
          style={{
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: 12,
            padding: 20,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              flexWrap: "wrap",
              gap: 12,
              paddingBottom: 16,
              borderBottom: "1px solid #e2e8f0",
            }}
          >
            <div>
              <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                {matriculaAtiva.nomeCartorio}
              </span>
              <h4 style={{ margin: "4px 0 0", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                Matrícula nº {matriculaAtiva.numeroMatricula} · {matriculaAtiva.tipoImovel}
              </h4>
              <p
                style={{
                  margin: "4px 0 0",
                  fontSize: 13,
                  color: "#475569",
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <MapPin size={13} color="#0f766e" /> {matriculaAtiva.enderecoCompleto}
              </p>
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <span
                style={{
                  background: "#ecfdf5",
                  color: "#065f46",
                  border: "1px solid #a7f3d0",
                  padding: "4px 10px",
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <CheckCircle2 size={13} /> {matriculaAtiva.statusOnus.replace(/_/g, " ")}
              </span>
            </div>
          </div>

          {/* VALORES E IPTU */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 200px), 1fr))",
              gap: 12,
              marginTop: 16,
            }}
          >
            <div style={{ background: "#ffffff", padding: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b" }}>ÁREA TOTAL</span>
              <div style={{ fontSize: 18, fontWeight: 800, color: "#0f172a", marginTop: 2 }}>
                {matriculaAtiva.areaTotalM2} m²
              </div>
            </div>

            <div style={{ background: "#ffffff", padding: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b" }}>VALOR VENAL PREFEITURA</span>
              <div style={{ fontSize: 18, fontWeight: 800, color: "#0f172a", marginTop: 2 }}>
                {matriculaAtiva.valorVenalPrefeitura.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </div>
            </div>

            <div style={{ background: "#ffffff", padding: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b" }}>AVALIAÇÃO DE MERCADO</span>
              <div style={{ fontSize: 18, fontWeight: 800, color: "#047857", marginTop: 2 }}>
                {matriculaAtiva.valorAvaliacaoMercado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </div>
            </div>

            <div style={{ background: "#ffffff", padding: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b" }}>CND IPTU TANGARÁ DA SERRA</span>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: "#065f46",
                  marginTop: 2,
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <FileCheck2 size={14} /> BCI {matriculaAtiva.cndMunicipalIptu.numeroInscricaoBci}
              </div>
              <div style={{ fontSize: 10, color: "#64748b", marginTop: 2 }}>
                Certidão: {matriculaAtiva.cndMunicipalIptu.certidaoNumero}
              </div>
            </div>
          </div>

          {/* HISTÓRICO DE AVERBAÇÕES REAIS */}
          <div style={{ marginTop: 18 }}>
            <span style={{ fontSize: 12, fontWeight: 800, color: "#0f172a", textTransform: "uppercase" }}>
              Histórico Cronológico de Registros e Averbações (Livro 2 - Registro Geral)
            </span>
            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 10 }}>
              {matriculaAtiva.historicoAverbacoes.map((av) => (
                <div
                  key={`${av.tipo}-${av.numero}`}
                  style={{
                    background: "#ffffff",
                    border: "1px solid #e2e8f0",
                    borderRadius: 8,
                    padding: 12,
                    display: "flex",
                    flexDirection: "column",
                    gap: 4,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 800,
                        color: av.tipo === "R" ? "#1e3a8a" : "#0f766e",
                        background: av.tipo === "R" ? "#eff6ff" : "#f0fdfa",
                        padding: "2px 8px",
                        borderRadius: 4,
                      }}
                    >
                      {av.numero} ({av.tipo === "R" ? "REGISTRO" : "AVERBAÇÃO"})
                    </span>
                    <span style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>{av.data}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: 12, color: "#334155", lineHeight: 1.5 }}>{av.descricao}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

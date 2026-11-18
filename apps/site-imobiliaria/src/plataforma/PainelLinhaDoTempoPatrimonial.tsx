import {
  Briefcase,
  Building,
  Car,
  CheckCircle2,
  FileCheck,
  History,
  Home,
  MapPin,
  RefreshCw,
  Send,
} from "lucide-react";
import type React from "react";
import { useState } from "react";
import { dispararEventoInternoUltra } from "./PainelBarramentoEventosUltra";

export interface MarcoHistoricoPatrimonial {
  ano: number;
  dataCompleta: string;
  categoria: "PROFISSIONAL" | "IMOBILIARIO" | "SOCIETARIO" | "VEICULO" | "JURIDICO";
  titulo: string;
  localidade: string;
  resumo: string;
  orgaoValidador: string;
  documentoRef?: string;
  impactoScore: string;
}

export interface PainelLinhaDoTempoPatrimonialProps {
  cpf: string;
  nomeTitular: string;
  onSincronizarBarramento?: () => void;
}

export const PainelLinhaDoTempoPatrimonial: React.FC<PainelLinhaDoTempoPatrimonialProps> = ({
  cpf,
  nomeTitular,
  onSincronizarBarramento,
}) => {
  const [sincronizando, setSincronizando] = useState(false);
  const [feedback, setFeedback] = useState<{ sucesso: boolean; mensagem: string; trackingId: string } | null>(null);
  const [filtroCategoria, setFiltroCategoria] = useState<string>("TODOS");

  const marcos: MarcoHistoricoPatrimonial[] = [
    {
      ano: 2004,
      dataCompleta: "12/03/2004",
      categoria: "PROFISSIONAL",
      titulo: "Abertura de Conta Corrente e Primeiro Vínculo CLT",
      localidade: "Tangará da Serra/MT",
      resumo:
        "Início de histórico bancário no Banco do Brasil (Agência 0841 Centro) e primeiro registro em carteira profissional no Polo Médio-Norte de MT.",
      orgaoValidador: "Banco do Brasil & Ministério do Trabalho (RAIS)",
      documentoRef: "Conta Corrente Individual nº 14.891-2",
      impactoScore: "+45 pts (Bancarização sólida)",
    },
    {
      ano: 2010,
      dataCompleta: "18/06/2010",
      categoria: "IMOBILIARIO",
      titulo: "Aquisição do Primeiro Imóvel Residencial — Jardim Tanaka",
      localidade: "Tangará da Serra/MT",
      resumo:
        "Compra de casa residencial com 3 quartos e suíte no Jardim Tanaka. Escritura pública lavrada e quitada sem ônus hipotecário.",
      orgaoValidador: "1º Ofício de Registro de Imóveis de Tangará da Serra",
      documentoRef: "Matrícula Imobiliária nº 28.140",
      impactoScore: "+110 pts (Patrimônio imobiliário próprio)",
    },
    {
      ano: 2012,
      dataCompleta: "05/01/2012",
      categoria: "PROFISSIONAL",
      titulo: "Ingresso no Grupo Empresa Fictícia (Diretório Interno RH)",
      localidade: "Nova Olímpia / Tangará da Serra/MT",
      resumo:
        "Admissão formal em cargo executivo de liderança operacional na Usina Itamarati S.A. (Empresa Fictícia). Vínculo ininterrupto há 14 anos.",
      orgaoValidador: "Diretório Interno RH / e-Social MTE",
      documentoRef: "Matrícula Funcional Empresa Fictícia nº 049812",
      impactoScore: "+130 pts (Estabilidade salarial executiva)",
    },
    {
      ano: 2014,
      dataCompleta: "22/10/2014",
      categoria: "JURIDICO",
      titulo: "Casamento Civil com Comunhão Parcial de Bens",
      localidade: "Tangará da Serra/MT",
      resumo:
        "Registro notarial no 2º Serviço Notarial e Registral de Tangará da Serra. Matrícula Nacional SIRC emitida sob Provimentos CNJ.",
      orgaoValidador: "SIRC / CRC Nacional (CNJ)",
      documentoRef: "Termo nº 14.892, Livro B-42, Fls 118",
      impactoScore: "+50 pts (Capacidade civil e regularidade familiar)",
    },
    {
      ano: 2017,
      dataCompleta: "14/08/2017",
      categoria: "SOCIETARIO",
      titulo: "Constituição Empresarial na JUCEMAT (E. P. de Souza Ltda)",
      localidade: "Tangará da Serra/MT",
      resumo:
        "Registro societário da empresa com foco em consultoria, engenharia agrícola e serviços imobiliários. Capital social integralizado de R$ 150.000.",
      orgaoValidador: "Junta Comercial do Estado de Mato Grosso (JUCEMAT)",
      documentoRef: "NIRE 51.200.419.821 / CNPJ Ativo",
      impactoScore: "+90 pts (Renda de pró-labore e dividendos)",
    },
    {
      ano: 2021,
      dataCompleta: "15/07/2021",
      categoria: "IMOBILIARIO",
      titulo: "Aquisição de Terreno no Residencial Reserva do Parque",
      localidade: "Tangará da Serra/MT",
      resumo:
        "Compra de lote de 360 m² (Lote 14, Qd 08) em loteamento fechado de alto padrão. Registro definitivo no 1º Ofício RI sob Matrícula nº 41.280.",
      orgaoValidador: "1º Ofício RI de TGA & Prefeitura Municipal",
      documentoRef: "Matrícula nº 41.280 (Avaliação: R$ 380.000)",
      impactoScore: "+120 pts (Expansão patrimonial residencial)",
    },
    {
      ano: 2024,
      dataCompleta: "10/04/2024",
      categoria: "IMOBILIARIO",
      titulo: "Aquisição de Sala Comercial na Avenida Brasil",
      localidade: "Tangará da Serra/MT",
      resumo:
        "Imóvel comercial de 85 m² para locação corporativa. Renda de aluguel ativa comprovada em DIRPF e contrato de locação formal.",
      orgaoValidador: "1º Ofício RI de Tangará da Serra",
      documentoRef: "Matrícula nº 48.912 (Avaliação: R$ 645.000)",
      impactoScore: "+140 pts (Renda passiva imobiliária recorrente)",
    },
    {
      ano: 2024,
      dataCompleta: "28/11/2024",
      categoria: "VEICULO",
      titulo: "Aquisição de Ford Ranger Limited 3.0 V6 4x4",
      localidade: "Tangará da Serra/MT",
      resumo:
        "Veículo utilitário nacional quitado, sem gravame ou alienação fiduciária perante o SNG. Licenciamento e IPVA 2026 100% quitados.",
      orgaoValidador: "DETRAN-MT / Senatran",
      documentoRef: "Renavam 01429810482 / Placa RRA-9D42",
      impactoScore: "+60 pts (Patrimônio móvel de liquidez imediata)",
    },
    {
      ano: 2026,
      dataCompleta: "16/11/2026",
      categoria: "JURIDICO",
      titulo: "Auditoria 360: Emissão de Certidões Negativas Unificadas e Pré-Aprovação",
      localidade: "Tangará da Serra / Brasília/DF",
      resumo:
        "Emissão sem apontamentos de TCU, TCE-MT, CNJ BNMP 3.0, CNIA, PGFN Regularize, TRT-23 CNDT, CENSEC Notarial e CAR SEMA-MT. Dossiê apto para financiamento habitacional na Ultra Construtora.",
      orgaoValidador: "Conselho Nacional de Justiça & Casa Nova Imóveis",
      documentoRef: "Dossiê DPO-LGPD-2026-AUTENTICADO",
      impactoScore: "RATING FINAL: AA (Score 892/1000)",
    },
  ];

  const marcosFiltrados = filtroCategoria === "TODOS" ? marcos : marcos.filter((m) => m.categoria === filtroCategoria);

  const getCategoriaBadge = (cat: MarcoHistoricoPatrimonial["categoria"]) => {
    switch (cat) {
      case "IMOBILIARIO":
        return { label: "IMÓVEL", bg: "#f0fdf4", color: "#166534", border: "#bbf7d0", icon: Home };
      case "PROFISSIONAL":
        return { label: "CARREIRA", bg: "#eff6ff", color: "#1d4ed8", border: "#bfdbfe", icon: Briefcase };
      case "SOCIETARIO":
        return { label: "EMPRESA", bg: "#fdf4ff", color: "#7e22ce", border: "#f5d0fe", icon: Building };
      case "VEICULO":
        return { label: "VEÍCULO", bg: "#fffbeb", color: "#b45309", border: "#fde68a", icon: Car };
      default:
        return { label: "JURÍDICO", bg: "#f8fafc", color: "#334155", border: "#cbd5e1", icon: FileCheck };
    }
  };

  const handleSincronizarLinhaDoTempo = async () => {
    setSincronizando(true);

    try {
      const payloadEvento = {
        topico: "patrimonio.linha_tempo.sincronizada",
        cpf,
        nomeTitular,
        totalMarcos: marcos.length,
        anoPrimeiroMarco: marcos[0]?.ano ?? 2004,
        anoUltimoMarco: marcos[marcos.length - 1]?.ano ?? 2026,
        patrimonioAcumuladoEstimado: 1475000,
        timestamp: new Date().toISOString(),
        autenticador: "LINHA_DO_TEMPO_360_ENGINE",
      };

      const resultado = await dispararEventoInternoUltra(payloadEvento);

      setFeedback({
        sucesso: true,
        mensagem:
          "Linha do tempo patrimonial e profissional sincronizada com Ultra Construtora e Diretório Interno via barramento EDA!",
        trackingId: resultado.trackingId,
      });

      if (onSincronizarBarramento) {
        onSincronizarBarramento();
      }
    } catch {
      setFeedback({
        sucesso: false,
        mensagem: "Falha na sincronização via barramento. Tente novamente.",
        trackingId: "",
      });
    } finally {
      setSincronizando(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* HEADER DA LINHA DO TEMPO */}
      <div
        style={{
          background: "linear-gradient(135deg, #09090b 0%, #27272a 60%, #09090b 100%)",
          color: "#ffffff",
          padding: "20px 24px",
          borderRadius: 12,
          boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
          border: "1px solid #3f3f46",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 16,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                padding: 12,
                background: "rgba(255, 255, 255, 0.1)",
                borderRadius: 10,
                border: "1px solid rgba(255, 255, 255, 0.2)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <History size={26} color="#f4f4f5" />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, letterSpacing: "-0.01em" }}>
                  Linha do Tempo Patrimonial & Evolução Histórica (2004 — 2026)
                </h3>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 800,
                    background: "rgba(255, 255, 255, 0.2)",
                    color: "#f4f4f5",
                    padding: "2px 8px",
                    borderRadius: 12,
                    border: "1px solid rgba(255, 255, 255, 0.3)",
                    textTransform: "uppercase",
                  }}
                >
                  22 Anos de Rastreabilidade Georreferenciada
                </span>
              </div>
              <p style={{ margin: "4px 0 0", fontSize: 13, color: "#d4d4d8" }}>
                Auditoria cronológica da vida patrimonial, profissional e notarial do proponente no polo Tangará da
                Serra e Mato Grosso.
              </p>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ textAlign: "right" }}>
              <span style={{ fontSize: 11, color: "#a1a1aa", display: "block" }}>Patrimônio Líquido Acumulado</span>
              <strong style={{ fontSize: 16, color: "#ffffff" }}>R$ 1.475.000,00</strong>
              <span style={{ fontSize: 11, color: "#34d399", display: "block" }}>0 apontamentos desfavoráveis</span>
            </div>
            <button
              type="button"
              disabled={sincronizando}
              onClick={handleSincronizarLinhaDoTempo}
              style={{
                padding: "8px 16px",
                background: "#0d9488",
                color: "#ffffff",
                border: "none",
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 700,
                cursor: sincronizando ? "wait" : "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
              }}
            >
              {sincronizando ? (
                <>
                  <RefreshCw size={14} className="animate-spin" />
                  Sincronizando...
                </>
              ) : (
                <>
                  <Send size={14} />
                  Sincronizar Barramento Ultra
                </>
              )}
            </button>
          </div>
        </div>

        {/* FEEDBACK */}
        {feedback && (
          <div
            style={{
              marginTop: 14,
              padding: "10px 14px",
              borderRadius: 8,
              fontSize: 12,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              background: feedback.sucesso ? "#ecfdf5" : "#fef2f2",
              color: feedback.sucesso ? "#065f46" : "#991b1b",
              border: feedback.sucesso ? "1px solid #a7f3d0" : "1px solid #fecaca",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <CheckCircle2 size={16} color="#059669" />
              <span>{feedback.mensagem}</span>
            </div>
            {feedback.trackingId && (
              <span
                style={{
                  fontFamily: "monospace",
                  fontSize: 11,
                  background: "#ffffff",
                  padding: "2px 8px",
                  borderRadius: 4,
                  border: "1px solid #a7f3d0",
                  fontWeight: 700,
                }}
              >
                {feedback.trackingId}
              </span>
            )}
          </div>
        )}

        {/* FILTROS DA LINHA DO TEMPO */}
        <div
          style={{
            display: "flex",
            gap: 8,
            marginTop: 18,
            paddingTop: 14,
            borderTop: "1px solid rgba(255, 255, 255, 0.15)",
            flexWrap: "wrap",
          }}
        >
          {["TODOS", "IMOBILIARIO", "PROFISSIONAL", "SOCIETARIO", "VEICULO", "JURIDICO"].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFiltroCategoria(cat)}
              style={{
                padding: "6px 12px",
                borderRadius: 6,
                fontSize: 11,
                fontWeight: 700,
                border: "none",
                cursor: "pointer",
                background: filtroCategoria === cat ? "#ffffff" : "rgba(255, 255, 255, 0.1)",
                color: filtroCategoria === cat ? "#18181b" : "#f4f4f5",
              }}
            >
              {cat === "TODOS"
                ? `Todos os Marcos (${marcos.length})`
                : cat === "IMOBILIARIO"
                  ? "🏠 Imóveis"
                  : cat === "PROFISSIONAL"
                    ? "💼 Carreira / Empresa Fictícia"
                    : cat === "SOCIETARIO"
                      ? "🏢 Empresas"
                      : cat === "VEICULO"
                        ? "🚗 Veículos"
                        : "⚖️ Jurídico & Certidões"}
            </button>
          ))}
        </div>
      </div>

      {/* TIMELINE VISUAL CRONOLÓGICA */}
      <div style={{ position: "relative", paddingLeft: 24 }}>
        {/* LINHA VERTICAL CENTRAL */}
        <div
          style={{
            position: "absolute",
            left: 8,
            top: 10,
            bottom: 10,
            width: 2,
            background: "#e4e4e7",
          }}
        />

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {marcosFiltrados.map((marco) => {
            const badge = getCategoriaBadge(marco.categoria);
            const Icon = badge.icon;

            return (
              <div key={`${marco.ano}-${marco.titulo}`} style={{ position: "relative" }}>
                {/* PONTO NO EIXO */}
                <div
                  style={{
                    position: "absolute",
                    left: -20,
                    top: 16,
                    width: 12,
                    height: 12,
                    borderRadius: "50%",
                    background: "#0d9488",
                    border: "3px solid #ffffff",
                    boxShadow: "0 0 0 2px #0d9488",
                  }}
                />

                <div
                  style={{
                    background: "#ffffff",
                    borderRadius: 10,
                    border: "1px solid #e4e4e7",
                    padding: 16,
                    boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 8,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 800,
                          background: "#18181b",
                          color: "#ffffff",
                          padding: "2px 8px",
                          borderRadius: 6,
                          fontFamily: "monospace",
                        }}
                      >
                        {marco.ano}
                      </span>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 800,
                          background: badge.bg,
                          color: badge.color,
                          border: `1px solid ${badge.border}`,
                          padding: "2px 8px",
                          borderRadius: 12,
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        <Icon size={11} /> {badge.label}
                      </span>
                      <span style={{ fontSize: 11, color: "#71717a" }}>{marco.dataCompleta}</span>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, color: "#71717a" }}>
                      <MapPin size={12} color="#0d9488" />
                      <span>{marco.localidade}</span>
                    </div>
                  </div>

                  <h4 style={{ margin: "2px 0 0", fontSize: 14, fontWeight: 700, color: "#09090b" }}>{marco.titulo}</h4>

                  <p style={{ margin: 0, fontSize: 12, color: "#3f3f46", lineHeight: 1.5 }}>{marco.resumo}</p>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      paddingTop: 8,
                      borderTop: "1px dashed #e4e4e7",
                      fontSize: 11,
                      flexWrap: "wrap",
                      gap: 6,
                    }}
                  >
                    <div style={{ color: "#71717a" }}>
                      Fonte Comprobatória: <strong style={{ color: "#27272a" }}>{marco.orgaoValidador}</strong>
                      {marco.documentoRef && <span> ({marco.documentoRef})</span>}
                    </div>
                    <span
                      style={{
                        fontWeight: 700,
                        color: "#059669",
                        background: "#ecfdf5",
                        padding: "2px 8px",
                        borderRadius: 4,
                        border: "1px solid #a7f3d0",
                      }}
                    >
                      {marco.impactoScore}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

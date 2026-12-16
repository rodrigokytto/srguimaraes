import { CheckCircle2, Crown, Plus, TrendingUp, X } from "lucide-react";
import { useState } from "react";
import { formatarMoedaCentavos } from "../../lib/formatadores";
import type { SugestaoInovacaoLuxo } from "./tiposKyttoIaPerguntas";

interface Props {
  sugestoes: SugestaoInovacaoLuxo[];
  onAdicionarSugestao: (sugestao: SugestaoInovacaoLuxo) => void;
  onRejeitarSugestao: (id: string) => void;
}

const reais = (centavos: number) => formatarMoedaCentavos(centavos);

export default function KyttoIaSugestoesInovacaoLuxo({ sugestoes, onAdicionarSugestao, onRejeitarSugestao }: Props) {
  const [filtroCategoria, setFiltroCategoria] = useState<string>("TODAS");

  const sugestoesFiltradas = sugestoes.filter((s) => {
    if (filtroCategoria === "TODAS") return true;
    return s.categoria === filtroCategoria;
  });

  const totalIncorporadas = sugestoes.filter((s) => s.adicionada).length;
  const valorTotalIncorporado = sugestoes
    .filter((s) => s.adicionada)
    .reduce(
      (acc, s) => acc + (s.totalCentavos ?? s.materiaisCentavos + s.servicosCentavos + s.freteEstimadoCentavos),
      0,
    );

  return (
    <div
      style={{
        background: "#ffffff",
        borderRadius: 12,
        border: "1px solid #E2E8F0",
        padding: "20px 22px",
        boxShadow: "0 2px 10px rgba(15, 32, 54, 0.05)",
        display: "flex",
        flexDirection: "column",
        gap: 16,
      }}
    >
      {/* Cabeçalho de Inovações & Luxo */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: 12,
          borderBottom: "1px solid #F1F5F9",
          paddingBottom: 14,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: 10,
              background: "linear-gradient(135deg, #B85828 0%, #C5A059 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#ffffff",
              boxShadow: "0 2px 8px rgba(184, 88, 40, 0.3)",
            }}
          >
            <Crown size={22} color="#ffffff" />
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span
                style={{
                  fontSize: "0.74rem",
                  fontWeight: 800,
                  letterSpacing: 1.2,
                  color: "#B85828",
                  textTransform: "uppercase",
                }}
              >
                PROPOSTAS DE VALORIZAÇÃO & TENDÊNCIAS 2026/2027
              </span>
              <span
                style={{
                  fontSize: "0.72rem",
                  padding: "2px 8px",
                  borderRadius: 10,
                  background: totalIncorporadas > 0 ? "#DCFCE7" : "#F1F5F9",
                  color: totalIncorporadas > 0 ? "#166534" : "#475569",
                  fontWeight: 700,
                }}
              >
                {totalIncorporadas} de {sugestoes.length} inovações incorporadas (+ {reais(valorTotalIncorporado)})
              </span>
            </div>
            <h3 style={{ margin: "2px 0 0 0", fontSize: "1.18rem", color: "#0F2036", fontWeight: 800 }}>
              Sugestões KyttoIA: Inovações, Artigos de Luxo & Tendências de Arquitetura
            </h3>
          </div>
        </div>

        {/* Filtro por Categoria */}
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => setFiltroCategoria("TODAS")}
            style={{
              padding: "4px 10px",
              borderRadius: 6,
              border: filtroCategoria === "TODAS" ? "1px solid #B85828" : "1px solid #CBD5E1",
              background: filtroCategoria === "TODAS" ? "#FFFBEB" : "#FFFFFF",
              color: filtroCategoria === "TODAS" ? "#B85828" : "#475569",
              fontSize: "0.76rem",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Todas ({sugestoes.length})
          </button>
          <button
            type="button"
            onClick={() => setFiltroCategoria("AUTOMACAO_IOT")}
            style={{
              padding: "4px 10px",
              borderRadius: 6,
              border: filtroCategoria === "AUTOMACAO_IOT" ? "1px solid #B85828" : "1px solid #CBD5E1",
              background: filtroCategoria === "AUTOMACAO_IOT" ? "#FFFBEB" : "#FFFFFF",
              color: filtroCategoria === "AUTOMACAO_IOT" ? "#B85828" : "#475569",
              fontSize: "0.76rem",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Automação & IoT
          </button>
          <button
            type="button"
            onClick={() => setFiltroCategoria("ENERGIA_SUSTENTAVEL")}
            style={{
              padding: "4px 10px",
              borderRadius: 6,
              border: filtroCategoria === "ENERGIA_SUSTENTAVEL" ? "1px solid #B85828" : "1px solid #CBD5E1",
              background: filtroCategoria === "ENERGIA_SUSTENTAVEL" ? "#FFFBEB" : "#FFFFFF",
              color: filtroCategoria === "ENERGIA_SUSTENTAVEL" ? "#B85828" : "#475569",
              fontSize: "0.76rem",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Energia & Sustentabilidade
          </button>
          <button
            type="button"
            onClick={() => setFiltroCategoria("ACABAMENTO_NOBRE")}
            style={{
              padding: "4px 10px",
              borderRadius: 6,
              border: filtroCategoria === "ACABAMENTO_NOBRE" ? "1px solid #B85828" : "1px solid #CBD5E1",
              background: filtroCategoria === "ACABAMENTO_NOBRE" ? "#FFFBEB" : "#FFFFFF",
              color: filtroCategoria === "ACABAMENTO_NOBRE" ? "#B85828" : "#475569",
              fontSize: "0.76rem",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Acabamentos Nobres
          </button>
        </div>
      </div>

      <p style={{ margin: 0, fontSize: "0.85rem", color: "#475569", lineHeight: 1.5 }}>
        A KyttoIA analisou a tipologia da obra e preparou propostas exclusivas de inovação e artigos de alto padrão para
        elevar a liquidez e sofisticação do projeto. Você pode incorporar cada sugestão diretamente no escopo e no
        cálculo orçamentário por fase com 1 clique.
      </p>

      {/* Grid de Cards de Inovações de Luxo */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 14 }}>
        {sugestoesFiltradas.map((sug) => {
          return (
            <div
              key={sug.id}
              style={{
                borderRadius: 10,
                border: sug.adicionada
                  ? "2px solid #166534"
                  : sug.rejeitada
                    ? "1px solid #E2E8F0"
                    : "1px solid #CBD5E1",
                background: sug.adicionada ? "#F0FDF4" : sug.rejeitada ? "#F8FAFC" : "#FFFFFF",
                padding: "16px 18px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: 12,
                boxShadow: sug.adicionada ? "0 4px 12px rgba(22, 101, 52, 0.12)" : "0 2px 6px rgba(0,0,0,0.03)",
                opacity: sug.rejeitada ? 0.6 : 1,
                transition: "all 0.2s ease",
              }}
            >
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    marginBottom: 6,
                  }}
                >
                  <span
                    style={{
                      fontSize: "0.72rem",
                      fontWeight: 800,
                      padding: "2px 8px",
                      borderRadius: 4,
                      background: "#EDE9FE",
                      color: "#6D28D9",
                      textTransform: "uppercase",
                    }}
                  >
                    {sug.etapaNome}
                  </span>
                  {sug.adicionada && (
                    <span
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 4,
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        color: "#166534",
                      }}
                    >
                      <CheckCircle2 size={14} /> Incorporada à Obra
                    </span>
                  )}
                </div>

                <h4 style={{ margin: "0 0 6px 0", fontSize: "0.96rem", color: "#0F2036", fontWeight: 800 }}>
                  {sug.titulo}
                </h4>

                <p style={{ margin: "0 0 10px 0", fontSize: "0.82rem", color: "#475569", lineHeight: 1.45 }}>
                  {sug.descricao}
                </p>

                {/* Por que vale a pena e Valorização */}
                <div
                  style={{
                    background: sug.adicionada ? "#DCFCE7" : "#F8FAFC",
                    borderRadius: 6,
                    padding: "8px 10px",
                    display: "flex",
                    flexDirection: "column",
                    gap: 4,
                    fontSize: "0.78rem",
                  }}
                >
                  <div style={{ color: "#0F2036" }}>
                    <strong>Benefício:</strong> {sug.porQueValeAPena}
                  </div>
                  <div style={{ color: "#B85828", display: "flex", alignItems: "center", gap: 4, fontWeight: 700 }}>
                    <TrendingUp size={13} /> Valorização Estimada: {sug.valorizacaoEstimada}
                  </div>
                </div>

                {/* Marcas Homologadas */}
                <div style={{ marginTop: 8, fontSize: "0.75rem", color: "#64748B" }}>
                  <strong>Marcas Homologadas:</strong> {sug.marcasSugeridas.join(" · ")}
                </div>
              </div>

              {/* Custos e Ação */}
              <div
                style={{
                  borderTop: "1px solid #E2E8F0",
                  paddingTop: 10,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 8,
                }}
              >
                <div>
                  <span style={{ fontSize: "0.72rem", color: "#64748B", textTransform: "uppercase", display: "block" }}>
                    Investimento Estimado
                  </span>
                  <span style={{ fontSize: "1.05rem", fontWeight: 800, color: "#0F2036" }}>
                    {reais(
                      sug.totalCentavos ?? sug.materiaisCentavos + sug.servicosCentavos + sug.freteEstimadoCentavos,
                    )}
                  </span>
                  <span style={{ fontSize: "0.72rem", color: "#64748B", display: "block" }}>
                    Materiais: {reais(sug.materiaisCentavos)} + Mão de Obra: {reais(sug.servicosCentavos)}
                  </span>
                </div>

                <div style={{ display: "flex", gap: 6 }}>
                  {sug.adicionada ? (
                    <button
                      type="button"
                      onClick={() => onRejeitarSugestao(sug.id)}
                      style={{
                        padding: "6px 12px",
                        borderRadius: 6,
                        border: "1px solid #CBD5E1",
                        background: "#ffffff",
                        color: "#DC2626",
                        fontSize: "0.76rem",
                        fontWeight: 700,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <X size={13} /> Remover
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onRejeitarSugestao(sug.id)}
                        style={{
                          padding: "6px 10px",
                          borderRadius: 6,
                          border: "1px solid #E2E8F0",
                          background: "#F8FAFC",
                          color: "#64748B",
                          fontSize: "0.76rem",
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        Dispensar
                      </button>
                      <button
                        type="button"
                        onClick={() => onAdicionarSugestao(sug)}
                        style={{
                          padding: "6px 14px",
                          borderRadius: 6,
                          border: "none",
                          background: "linear-gradient(135deg, #0F2036 0%, #B85828 100%)",
                          color: "#ffffff",
                          fontSize: "0.76rem",
                          fontWeight: 700,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: 4,
                          boxShadow: "0 2px 6px rgba(184, 88, 40, 0.25)",
                        }}
                      >
                        <Plus size={14} /> Incorporar ao Projeto
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

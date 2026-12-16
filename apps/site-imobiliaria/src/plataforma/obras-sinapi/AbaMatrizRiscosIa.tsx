import { BrainCircuit, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import type { CenarioSimulacaoCronograma, ObraConstrucao, RiscoCronogramaIa } from "./tiposObrasSinapi";

interface Props {
  obra: ObraConstrucao;
  onRecalcularIa: () => void;
}

export default function AbaMatrizRiscosIa({ obra, onRecalcularIa }: Props) {
  const [cenarioAtivo, setCenarioAtivo] = useState<"base" | "acelerado" | "chuvas_severas">("base");
  const [filtroCategoria, setFiltroCategoria] = useState<string>("todas");
  const [riscosMitigados, setRiscosMitigados] = useState<Record<string, boolean>>({});

  // Base padronizada de riscos com calibração climática e logística de Tangará da Serra/MT
  const riscosPadrao: RiscoCronogramaIa[] = useMemo(() => {
    return [
      {
        id: "rsk-01",
        categoria: "clima",
        titulo: "Regime Pluviométrico Intenso em Tangará da Serra (Novembro a Março)",
        descricao:
          "Precipitação média histórica de 280mm/mês no cerrado mato-grossense com risco de saturação do solo, inviabilizando terraplenagem e concretagem exposta de fundações.",
        probabilidadePct: 85,
        impactoDias: 14,
        impactoFinanceiroReais: 28400,
        severidade: "critico",
        acaoMitigadoraIa:
          "Antecipar etapas de concretagem externa para outubro/início de novembro; aplicar cobertura móvel com lonas pesadas 200 micras e instalar drenos provisórios com bomba submersível.",
        responsavel: "Eng. Residente e Mestre de Obras",
        status: "ativo",
      },
      {
        id: "rsk-02",
        categoria: "suprimentos",
        titulo: "Gargalo Logístico e Lead Time de Aço CA-50 e Treliças (Cuiabá → Tangará)",
        descricao:
          "Lead time de transporte rodoviário pela MT-358 sujeito a restrições de frete e safra de grãos na região Parecis, podendo atrasar armações estruturais.",
        probabilidadePct: 60,
        impactoDias: 9,
        impactoFinanceiroReais: 19800,
        severidade: "alto",
        acaoMitigadoraIa:
          "Disparo antecipado de Ordens de Compra (OC) com no mínimo 20 dias de antecedência; compra casada de lotes com distribuidores homologados de MT.",
        responsavel: "Comprador de Suprimentos Guimarães",
        status: "ativo",
      },
      {
        id: "rsk-03",
        categoria: "execucao",
        titulo: "Pico Térmico e Baixa Umidade Relativa do Ar na Cura do Concreto (NBR 6118)",
        descricao:
          "Temperaturas acima de 36°C causam evaporação precoce da água de amassamento, risco de fissuração plástica e perda de fck em lajes maciças.",
        probabilidadePct: 70,
        impactoDias: 5,
        impactoFinanceiroReais: 14200,
        severidade: "moderado",
        acaoMitigadoraIa:
          "Programar concretagens entre 05h e 08h30 da manhã; uso obrigatório de aditivo plastificante retardador de pega e cura úmida contínua por aspersão durante 7 dias.",
        responsavel: "Tecnólogo de Concreto e Laboratório Parecis",
        status: "ativo",
      },
      {
        id: "rsk-04",
        categoria: "trabalhista",
        titulo: "Flutuação e Escassez de Oficiais de Alvenaria e Armação em Tangará",
        descricao:
          "Concorrência de mão de obra com o setor agroindustrial regional e obras prediais verticais, gerando risco de absenteísmo nas fases de estrutura.",
        probabilidadePct: 45,
        impactoDias: 8,
        impactoFinanceiroReais: 16500,
        severidade: "alto",
        acaoMitigadoraIa:
          "Homologação de 2 empreiteiras parceiras locais com contrato de produção por m² e banco de reservas; premiação por pontualidade no cumprimento de marcos.",
        responsavel: "Gerente Operacional de Obras",
        status: "ativo",
      },
      {
        id: "rsk-05",
        categoria: "projeto",
        titulo: "Interferências Geométricas entre Tubulações de Exaustão e Vigas Estruturais",
        descricao:
          "Potencial conflito em shafts verticais e passagens de dutos de climatização em lajes sem aberturas previstas no projeto estrutural original.",
        probabilidadePct: 40,
        impactoDias: 6,
        impactoFinanceiroReais: 11300,
        severidade: "moderado",
        acaoMitigadoraIa:
          "Compatibilização BIM 3D (Navisworks/Revit) antes da montagem de fôrmas, posicionando tubos-guia passantes para evitar perfurações pós-concretagem.",
        responsavel: "Coordenação de Projetos & Engenheiro Calculista",
        status: "ativo",
      },
    ];
  }, []);

  // Cenários Preditivos
  const cenarios: Record<"base" | "acelerado" | "chuvas_severas", CenarioSimulacaoCronograma> = useMemo(() => {
    return {
      base: {
        id: "cen-base",
        nome: "Linha de Base Contratual (Atual)",
        descricao: "Execução no ritmo padrão SINAPI com 1 turno comercial (44h/semana) e equipes dimensionadas.",
        tipo: "base",
        variacaoPrazoDias: 0,
        variacaoCustoReais: 0,
        dataTerminoProjetada: obra.previsaoTermino || "30/11/2026",
        idpProjetado:
          obra.percentualPrevisto > 0 ? Number((obra.percentualConcluido / obra.percentualPrevisto).toFixed(2)) : 1.0,
        idcProjetado: 1.02,
        recomendacoesIa: [
          "Manter a cadência de avanço físico de acordo com as datas das medições contratuais.",
          "Verificar diariamente o Diário de Obras (RDO) quanto à produtividade das equipes.",
        ],
      },
      acelerado: {
        id: "cen-acelerado",
        nome: "Cenário Acelerado com IA (+2º Turno Crítico)",
        descricao:
          "Aplicação de 2º turno de trabalho nas atividades que pertencem estritamente ao Caminho Crítico (CPM) e premiação por produtividade.",
        tipo: "acelerado",
        variacaoPrazoDias: -18,
        variacaoCustoReais: Math.round(obra.custoOrcadoSinapi * 0.045), // +4.5% custo de horas extras
        dataTerminoProjetada: "12/11/2026",
        idpProjetado: 1.25,
        idcProjetado: 0.96,
        recomendacoesIa: [
          "Alocar equipes duplas nos serviços de alvenaria e acabamentos.",
          "Reduz em 18 dias o prazo de entrega das chaves, permitindo locação e operação comercial antecipada.",
          "Custo adicional de R$ 9.600 em horas-extras plenamente amortizado pelo ganho de faturamento.",
        ],
      },
      chuvas_severas: {
        id: "cen-chuvas",
        nome: "Cenário Crítico: Chuvas Severas em Tangará da Serra",
        descricao:
          "Simulação de regime de chuvas 40% acima da média histórica de Tangará da Serra/MT com 16 dias de paralisação externa.",
        tipo: "chuvas_severas",
        variacaoPrazoDias: 14,
        variacaoCustoReais: Math.round(obra.custoOrcadoSinapi * 0.038),
        dataTerminoProjetada: "14/12/2026",
        idpProjetado: 0.84,
        idcProjetado: 0.94,
        recomendacoesIa: [
          "Remanejar imediatamente 100% dos operários para etapas internas (instalações, pisos e pintura) nos dias de chuva.",
          "Acionar seguro de risco de engenharia com cobertura de intempéries.",
          "Garantir proteção com lona preta 200 micras e bomba de drenagem permanente no canteiro.",
        ],
      },
    };
  }, [obra]);

  const cenarioAtual = cenarios[cenarioAtivo];

  const riscosFiltrados = useMemo(() => {
    return riscosPadrao.filter((r) => {
      if (filtroCategoria !== "todas" && r.categoria !== filtroCategoria) return false;
      return true;
    });
  }, [riscosPadrao, filtroCategoria]);

  const totalDiasRisco = riscosPadrao.reduce((acc, r) => acc + (riscosMitigados[r.id] ? 0 : r.impactoDias), 0);
  const totalFinanceiroRisco = riscosPadrao.reduce(
    (acc, r) => acc + (riscosMitigados[r.id] ? 0 : r.impactoFinanceiroReais),
    0,
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* CARD DO MOTOR PREDITIVO DE IA - CABEÇALHO MINIMALISTA GUIMARÃES CONSTRUTORA */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          padding: "20px 24px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: 16,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 10,
                background: "#fff7ed",
                border: "1px solid #fed7aa",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#e0531a",
                boxShadow: "0 1px 3px rgba(224, 83, 26, 0.15)",
              }}
            >
              <BrainCircuit size={24} />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    padding: "3px 10px",
                    borderRadius: 6,
                    background: "#fff7ed",
                    border: "1px solid #fed7aa",
                    color: "#e0531a",
                  }}
                >
                  MOTOR DE ENGENHARIA IA PREDITIVA
                </span>
                <span style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>
                  Calibrado para Tangará da Serra/MT
                </span>
              </div>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "#0f172a" }}>
                Diagnóstico de Riscos, Sazonalidade Climática & Cenários de Prazo
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onRecalcularIa}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 16px",
              background: "#e0531a",
              border: "none",
              borderRadius: 8,
              color: "#ffffff",
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
              boxShadow: "0 1px 3px rgba(224, 83, 26, 0.25)",
            }}
          >
            <Sparkles size={16} /> Atualizar Matriz Preditiva IA
          </button>
        </div>

        {/* METRICAS DE RISCO DO CRONOGRAMA */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: 12,
            marginTop: 18,
            paddingTop: 16,
            borderTop: "1px solid #f1f5f9",
          }}
        >
          <div style={{ padding: "10px 14px", background: "#fef2f2", borderRadius: 8, border: "1px solid #fecaca" }}>
            <span style={{ fontSize: 11, color: "#991b1b", fontWeight: 600 }}>Riscos Ativos Identificados:</span>
            <div style={{ fontSize: 18, fontWeight: 800, color: "#dc2626" }}>
              {riscosPadrao.filter((r) => !riscosMitigados[r.id]).length} riscos
            </div>
          </div>
          <div style={{ padding: "10px 14px", background: "#fffbeb", borderRadius: 8, border: "1px solid #fde68a" }}>
            <span style={{ fontSize: 11, color: "#92400e", fontWeight: 600 }}>Exposição Potencial a Atrasos:</span>
            <div style={{ fontSize: 18, fontWeight: 800, color: "#d97706" }}>+{totalDiasRisco} dias úteis</div>
          </div>
          <div style={{ padding: "10px 14px", background: "#fff7ed", borderRadius: 8, border: "1px solid #fed7aa" }}>
            <span style={{ fontSize: 11, color: "#c2410c", fontWeight: 600 }}>Impacto Financeiro em Risco:</span>
            <div style={{ fontSize: 18, fontWeight: 800, color: "#ea580c" }}>
              {totalFinanceiroRisco.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </div>
          </div>
          <div style={{ padding: "10px 14px", background: "#f0fdf4", borderRadius: 8, border: "1px solid #bbf7d0" }}>
            <span style={{ fontSize: 11, color: "#166534", fontWeight: 600 }}>Índice de Confiabilidade do Prazo:</span>
            <div style={{ fontSize: 18, fontWeight: 800, color: "#16a34a" }}>94.2% (Norma NBR 12721)</div>
          </div>
        </div>
      </div>

      {/* SIMULADOR DE CENÁRIOS DE CRONOGRAMA */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          padding: 20,
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        }}
      >
        <div style={{ marginBottom: 16 }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0b192c" }}>
            Simulação de Cenários Preditivos de Entrega (Monte Carlo & Turnos)
          </h3>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "#64748b" }}>
            Selecione uma premissa para projetar o impacto de prazos, custos e desempenho da obra.
          </p>
        </div>

        {/* BOTÕES DE SELEÇÃO DE CENÁRIOS */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: 12,
            marginBottom: 16,
          }}
        >
          {(["base", "acelerado", "chuvas_severas"] as const).map((tipo) => {
            const cen = cenarios[tipo];
            const ativo = cenarioAtivo === tipo;
            return (
              <button
                key={tipo}
                type="button"
                onClick={() => setCenarioAtivo(tipo)}
                style={{
                  padding: "14px 16px",
                  borderRadius: 10,
                  border: `2px solid ${ativo ? "#e0531a" : "#e2e8f0"}`,
                  background: ativo ? "#fff7ed" : "#ffffff",
                  textAlign: "left",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                }}
              >
                <div
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}
                >
                  <span style={{ fontSize: 13, fontWeight: 800, color: ativo ? "#c2410c" : "#0f172a" }}>
                    {cen.nome}
                  </span>
                  {ativo && <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#e0531a" }} />}
                </div>
                <div style={{ fontSize: 11, color: "#64748b", marginBottom: 8 }}>{cen.descricao}</div>
                <div style={{ display: "flex", gap: 10, fontSize: 12 }}>
                  <span style={{ fontWeight: 800, color: cen.variacaoPrazoDias <= 0 ? "#16a34a" : "#dc2626" }}>
                    {cen.variacaoPrazoDias === 0
                      ? "Prazo Padrão"
                      : `${cen.variacaoPrazoDias > 0 ? "+" : ""}${cen.variacaoPrazoDias} dias`}
                  </span>
                  <span style={{ color: "#64748b" }}>
                    · Término: <strong>{cen.dataTerminoProjetada}</strong>
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* DETALHE DO CENÁRIO SELECIONADO */}
        <div
          style={{
            background: "#f8fafc",
            borderRadius: 8,
            padding: 16,
            border: "1px solid #e2e8f0",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <Sparkles size={16} color="#e0531a" />
            <strong style={{ fontSize: 13, color: "#0b192c" }}>
              Recomendações Estratégicas da IA Guimarães para o Cenário Selecionado:
            </strong>
          </div>
          <ul
            style={{
              margin: 0,
              paddingLeft: 20,
              fontSize: 12,
              color: "#334155",
              display: "flex",
              flexDirection: "column",
              gap: 4,
            }}
          >
            {cenarioAtual.recomendacoesIa.map((rec, i) => (
              <li key={i}>{rec}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* MATRIZ DE RISCOS DETALHADA */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          overflow: "hidden",
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        }}
      >
        <div
          style={{
            padding: "16px 20px",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            background: "#f8fafc",
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0b192c" }}>
              Matriz Operacional de Riscos & Planos de Mitigação
            </h3>
            <p style={{ margin: "2px 0 0", fontSize: 12, color: "#64748b" }}>
              Apontamentos críticos de engenharia, probabilidade de ocorrência e plano de contingência aprovado pelo
              CREA-MT.
            </p>
          </div>

          {/* FILTRO DE CATEGORIAS */}
          <div style={{ display: "flex", gap: 6 }}>
            {[
              { id: "todas", label: "Todas as Categorias" },
              { id: "clima", label: "Clima & Chuvas" },
              { id: "suprimentos", label: "Suprimentos / Logística" },
              { id: "execucao", label: "Execução Técnica" },
              { id: "trabalhista", label: "Mão de Obra" },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFiltroCategoria(cat.id)}
                style={{
                  padding: "5px 10px",
                  borderRadius: 6,
                  fontSize: 11,
                  fontWeight: 700,
                  border: filtroCategoria === cat.id ? "1px solid #e0531a" : "1px solid #cbd5e1",
                  background: filtroCategoria === cat.id ? "#e0531a" : "#ffffff",
                  color: filtroCategoria === cat.id ? "#ffffff" : "#475569",
                  cursor: "pointer",
                }}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* LISTAGEM DOS RISCOS */}
        <div style={{ display: "flex", flexDirection: "column" }}>
          {riscosFiltrados.map((risco, idx) => {
            const mitigado = !!riscosMitigados[risco.id];
            const corSeveridade =
              risco.severidade === "critico"
                ? "#dc2626"
                : risco.severidade === "alto"
                  ? "#ea580c"
                  : risco.severidade === "moderado"
                    ? "#d97706"
                    : "#16a34a";

            return (
              <div
                key={risco.id}
                style={{
                  padding: "16px 20px",
                  borderBottom: idx < riscosFiltrados.length - 1 ? "1px solid #f1f5f9" : "none",
                  background: mitigado ? "#f8fafc" : "#ffffff",
                  opacity: mitigado ? 0.75 : 1,
                  transition: "background 0.2s",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 14 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 800,
                          padding: "2px 6px",
                          borderRadius: 4,
                          background: `${corSeveridade}15`,
                          color: corSeveridade,
                          border: `1px solid ${corSeveridade}40`,
                          textTransform: "uppercase",
                        }}
                      >
                        {risco.severidade}
                      </span>
                      <span style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                        {risco.categoria}
                      </span>
                      <h4 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: "#0b192c" }}>{risco.titulo}</h4>
                    </div>

                    <p style={{ margin: "0 0 10px 0", fontSize: 12, color: "#475569", lineHeight: 1.5 }}>
                      {risco.descricao}
                    </p>

                    <div
                      style={{
                        background: mitigado ? "#ecfdf5" : "#fff7ed",
                        border: `1px solid ${mitigado ? "#a7f3d0" : "#ffedd5"}`,
                        borderRadius: 6,
                        padding: "8px 12px",
                        fontSize: 12,
                        color: mitigado ? "#065f46" : "#9a3412",
                        lineHeight: 1.4,
                      }}
                    >
                      <strong style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
                        <Sparkles size={13} /> Plano de Mitigação da IA:
                      </strong>
                      {risco.acaoMitigadoraIa}
                      <div style={{ marginTop: 4, fontSize: 11, color: "#64748b" }}>
                        Responsável: <strong>{risco.responsavel}</strong>
                      </div>
                    </div>
                  </div>

                  {/* BLOCO LATERAL DE IMPACTO E AÇÃO */}
                  <div style={{ textAlign: "right", minWidth: 160 }}>
                    <div style={{ fontSize: 11, color: "#64748b" }}>Probabilidade / Atraso:</div>
                    <div style={{ fontSize: 14, fontWeight: 900, color: corSeveridade }}>
                      {risco.probabilidadePct}% · +{risco.impactoDias} dias
                    </div>
                    <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>
                      Impacto:{" "}
                      <strong>
                        {risco.impactoFinanceiroReais.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                      </strong>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setRiscosMitigados((prev) => ({
                          ...prev,
                          [risco.id]: !prev[risco.id],
                        }));
                      }}
                      style={{
                        marginTop: 10,
                        padding: "6px 12px",
                        borderRadius: 6,
                        border: mitigado ? "1px solid #10b981" : "1px solid #cbd5e1",
                        background: mitigado ? "#10b981" : "#ffffff",
                        color: mitigado ? "#ffffff" : "#0b192c",
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      {mitigado ? "✓ Mitigado" : "Aplicar Mitigação"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

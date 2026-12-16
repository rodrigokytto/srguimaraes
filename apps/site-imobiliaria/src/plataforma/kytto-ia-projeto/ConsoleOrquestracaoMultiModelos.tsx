import {
  CheckCircle2,
  Cpu,
  Download,
  FileSpreadsheet,
  FileText,
  Layers,
  Printer,
  RefreshCw,
  Terminal,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

export interface ModeloIaEngenharia {
  id: string;
  nome: string;
  versao: string;
  familia: "NEURAL_ESPECIALIZADO" | "MULTIMODAL_ENGENHARIA" | "OPEN_SOURCE" | "PROPRIETARIO_MULTIMODAL";
  papelEngenharia: string;
  especialidade: string;
  normasAtendidas: string[];
  status: "AGUARDANDO" | "EXECUTANDO" | "CONCLUIDO";
  progressoPct: number;
  entregavel: string;
}

export function criarModelosIaIniciais(): ModeloIaEngenharia[] {
  return [
    {
      id: "kytto-estrutural",
      nome: "KyttoIA Estrutural & Fundações",
      versao: "Engine Neural v4.2",
      familia: "NEURAL_ESPECIALIZADO",
      papelEngenharia: "Raciocínio Estrutural & Fundações Profundas",
      especialidade: "Cálculo de cargas axiais, armaduras CA-50/60, fck e verificação de deformações",
      normasAtendidas: ["NBR 6118", "NBR 6122", "NBR 8681"],
      status: "AGUARDANDO",
      progressoPct: 0,
      entregavel: "Memorial de Cálculo e Dimensionamento de Pilares, Vigas e Sapatas",
    },
    {
      id: "kytto-geometria",
      nome: "KyttoIA Geometria & Planta Executiva",
      versao: "Engine Neural v3.8",
      familia: "NEURAL_ESPECIALIZADO",
      papelEngenharia: "Geometria, Ambientes & Alvenaria Estrutural",
      especialidade: "Cálculo de áreas úteis, vãos de esquadrias, pé-direito e espessura de paredes",
      normasAtendidas: ["NBR 15575", "Código de Obras", "Plano Diretor"],
      status: "AGUARDANDO",
      progressoPct: 0,
      entregavel: "Quadro de Áreas, Compatibilização de Ambientes e Planta Executiva",
    },
    {
      id: "kytto-custos-sinapi",
      nome: "KyttoIA Custos & SINAPI-MT",
      versao: "Engine Neural v5.0",
      familia: "NEURAL_ESPECIALIZADO",
      papelEngenharia: "Engenharia de Custos, SINAPI-MT & Curva ABC",
      especialidade: "Explosão de insumos, pareamento SINAPI-MT 2026, cálculo de BDI e Curva ABC 80/20",
      normasAtendidas: ["NBR 12721", "Tabelas SINAPI-MT", "IBRAOP"],
      status: "AGUARDANDO",
      progressoPct: 0,
      entregavel: "Lista Técnica BOM Completa, Matriz de Custos e Curva ABC 80/20",
    },
    {
      id: "kytto-memoriais",
      nome: "KyttoIA Memoriais & Especificações",
      versao: "Engine Neural v3.5",
      familia: "NEURAL_ESPECIALIZADO",
      papelEngenharia: "Memoriais Descritivos, Esquadrias & Acessibilidade",
      especialidade: "Redação de especificações técnicas de materiais, tintas, caixilhos e pisos",
      normasAtendidas: ["NBR 9050", "NBR 15575", "NBR 10821"],
      status: "AGUARDANDO",
      progressoPct: 0,
      entregavel: "Memorial Descritivo de Acabamentos e Caderno de Esquadrias",
    },
    {
      id: "kytto-visao-ocr",
      nome: "KyttoIA Visão Computacional & Pranchas",
      versao: "Engine Multimodal v4.5",
      familia: "MULTIMODAL_ENGENHARIA",
      papelEngenharia: "Visão Computacional de Plantas & Pranchas",
      especialidade: "Reconhecimento ótico de cotas, eixos, linhas de corte, simbologia e hachuras",
      normasAtendidas: ["NBR 6492", "ASBEA", "BIM Fórum"],
      status: "AGUARDANDO",
      progressoPct: 0,
      entregavel: "Vetorização de Pranchas, Detalhes Construtivos e Reconhecimento Ótico",
    },
    {
      id: "kytto-bim-clash",
      nome: "KyttoIA Compatibilização BIM & MEP",
      versao: "Engine Multimodal v3.9",
      familia: "MULTIMODAL_ENGENHARIA",
      papelEngenharia: "Compatibilização BIM & Clash Detection",
      especialidade: "Detecção de colisões entre tubulações hidrossanitárias, vigas e eletrodutos",
      normasAtendidas: ["NBR 5626", "NBR 8160", "NBR 5410", "ISO 19650"],
      status: "AGUARDANDO",
      progressoPct: 0,
      entregavel: "Matriz de Interferências MEP e Compatibilização Hidrossanitária",
    },
    {
      id: "kytto-sintese-dossie",
      nome: "KyttoIA Síntese Executiva & 22 Cadernos",
      versao: "Engine Multimodal v5.2",
      familia: "MULTIMODAL_ENGENHARIA",
      papelEngenharia: "Síntese dos 22 Cadernos Técnicos Oficiais",
      especialidade: "Consolidação e redação executiva completa em Word (.doc) e PDF A4",
      normasAtendidas: ["ABNT", "CREA-MT", "Manual do Proprietário"],
      status: "AGUARDANDO",
      progressoPct: 0,
      entregavel: "22 Cadernos Técnicos Oficiais Formatados e Dossiê Completo da Obra",
    },
  ];
}

interface Props {
  visivel: boolean;
  executando: boolean;
  progressoGlobal: number;
  modelos: ModeloIaEngenharia[];
  logsTecnicos: string[];
  nomeObra: string;
  areaConstruidaM2: number;
  nomeArquivoBase: string;
  marcasEspecificadas: {
    aco: string;
    cimento: string;
    tubos: string;
    loucas: string;
    pisos: string;
    tintas: string;
    esquadrias: string;
    eletrica: string;
  };
  marcasAprovadas?: boolean;
  pendenciaMedicao?: string;
  totalCadernosGerados: number;
  concluido: boolean;
  onVerCadernos: () => void;
  onVerBom: () => void;
  onImprimirDossiePdf: () => void;
  onBaixarDossieWord: () => void;
  onReexecutar?: () => void;
}

export default function ConsoleOrquestracaoMultiModelos({
  visivel,
  executando,
  progressoGlobal,
  modelos,
  logsTecnicos,
  nomeObra,
  areaConstruidaM2,
  nomeArquivoBase,
  marcasEspecificadas,
  marcasAprovadas = true,
  pendenciaMedicao,
  totalCadernosGerados,
  concluido,
  onVerCadernos,
  onVerBom,
  onImprimirDossiePdf,
  onBaixarDossieWord,
  onReexecutar,
}: Props) {
  const terminalRef = useRef<HTMLDivElement>(null);
  const [filtroCluster, setFiltroCluster] = useState<"TODOS" | "NEURAL" | "MULTIMODAL">("TODOS");

  // Rola logs do terminal automaticamente para o fim
  // biome-ignore lint/correctness/useExhaustiveDependencies: rolar terminal a cada novo log recebido
  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [logsTecnicos]);

  const modelosFiltrados = useMemo(() => {
    if (filtroCluster === "NEURAL") {
      return modelos.filter((m) => m.familia === "NEURAL_ESPECIALIZADO" || (m.familia as string) === "OPEN_SOURCE");
    }
    if (filtroCluster === "MULTIMODAL") {
      return modelos.filter(
        (m) => m.familia === "MULTIMODAL_ENGENHARIA" || (m.familia as string) === "PROPRIETARIO_MULTIMODAL",
      );
    }
    return modelos;
  }, [modelos, filtroCluster]);

  const totalNeurais = useMemo(
    () => modelos.filter((m) => m.familia === "NEURAL_ESPECIALIZADO" || (m.familia as string) === "OPEN_SOURCE").length,
    [modelos],
  );
  const totalMultimodal = useMemo(
    () =>
      modelos.filter(
        (m) => m.familia === "MULTIMODAL_ENGENHARIA" || (m.familia as string) === "PROPRIETARIO_MULTIMODAL",
      ).length,
    [modelos],
  );

  if (!visivel) return null;

  return (
    <div
      style={{
        background: "linear-gradient(145deg, #0b192c 0%, #10233b 60%, #152d4c 100%)",
        border: "1px solid rgba(197, 160, 89, 0.4)",
        borderRadius: "14px",
        boxShadow: "0 12px 36px rgba(11, 25, 44, 0.35)",
        color: "#ffffff",
        padding: "24px",
        marginTop: "20px",
        marginBottom: "24px",
        transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
      }}
    >
      {/* Topo do Orquestrador Multi-Modelos */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: "16px",
          paddingBottom: "18px",
          borderBottom: "1px solid rgba(255, 255, 255, 0.12)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <div
            style={{
              width: "48px",
              height: "48px",
              borderRadius: "12px",
              background: "linear-gradient(135deg, #e0531a 0%, #b85828 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 4px 14px rgba(224, 83, 26, 0.4)",
              flexShrink: 0,
            }}
          >
            <Cpu size={24} color="#ffffff" className={executando ? "animate-pulse" : ""} />
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <h3
                style={{
                  fontSize: "1.2rem",
                  fontWeight: 800,
                  margin: 0,
                  letterSpacing: "-0.01em",
                  color: "#ffffff",
                }}
              >
                Cluster de Engenharia KyttoIA · Orquestração de Agentes Especializados
              </h3>
              <span
                style={{
                  background: concluido ? "rgba(16, 185, 129, 0.2)" : "rgba(224, 83, 26, 0.25)",
                  color: concluido ? "#34d399" : "#fb923c",
                  border: `1px solid ${concluido ? "rgba(16, 185, 129, 0.4)" : "rgba(224, 83, 26, 0.5)"}`,
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  padding: "3px 9px",
                  borderRadius: "20px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                }}
              >
                {executando ? (
                  <>
                    <RefreshCw size={11} className="animate-spin" />
                    Engenharia em Execução ({progressoGlobal}%)
                  </>
                ) : concluido ? (
                  <>
                    <CheckCircle2 size={12} />
                    Processamento Concluído com Sucesso
                  </>
                ) : (
                  <>
                    <Zap size={11} />
                    {modelos.length} Agentes KyttoIA Prontos para Executar
                  </>
                )}
              </span>
            </div>
            <p
              style={{
                fontSize: "0.84rem",
                color: "#94a3b8",
                margin: "4px 0 0 0",
                maxWidth: "850px",
                lineHeight: "1.45",
              }}
            >
              Pipeline colaborativo e proprietário KyttoIA: os motores de inteligência trabalham de forma sincronizada
              em paralelo analisando a geometria da planta, dimensionando armaduras, quantitativos e gerando todos os
              documentos executivos solicitados.
            </p>
          </div>
        </div>

        {/* Resumo do Projeto em Execução */}
        <div
          style={{
            background: "rgba(255, 255, 255, 0.06)",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            borderRadius: "10px",
            padding: "10px 14px",
            fontSize: "0.80rem",
            display: "flex",
            flexDirection: "column",
            gap: "4px",
            minWidth: "220px",
          }}
        >
          <div style={{ color: "#cbd5e1" }}>
            <strong>Projeto:</strong> {nomeObra || "Projeto Selecionado"}
          </div>
          <div style={{ color: "#94a3b8" }}>
            <strong>Arquivo:</strong> {nomeArquivoBase || "projeto_base.pdf"}
          </div>
          <div style={{ color: "#e0531a", fontWeight: 700 }}>
            Área Mapeada: {areaConstruidaM2 > 0 ? `${areaConstruidaM2.toFixed(1)} m²` : "Área do Projeto"}
          </div>
          {pendenciaMedicao && (
            <div style={{ color: "#fbbf24", fontSize: "0.72rem", fontWeight: 600 }}>⚠️ {pendenciaMedicao}</div>
          )}
          {marcasEspecificadas && (
            <div
              style={{
                color: "#cbd5e1",
                fontSize: "0.74rem",
                borderTop: "1px dashed rgba(255,255,255,0.15)",
                paddingTop: "4px",
                marginTop: "2px",
              }}
            >
              <strong>{marcasAprovadas ? "Marcas Aprovadas:" : "Marcas Sugeridas SINAPI:"}</strong> Aço{" "}
              {marcasEspecificadas.aco} · Cimento {marcasEspecificadas.cimento} · Tubos {marcasEspecificadas.tubos}
            </div>
          )}
        </div>
      </div>

      {/* Barra de Progresso Global */}
      <div style={{ marginTop: "16px", marginBottom: "20px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: "0.78rem",
            color: "#cbd5e1",
            marginBottom: "6px",
          }}
        >
          <span>Progresso do Pipeline de Engenharia</span>
          <strong style={{ color: "#e0531a" }}>{progressoGlobal}%</strong>
        </div>
        <div
          style={{
            width: "100%",
            height: "10px",
            background: "rgba(255, 255, 255, 0.1)",
            borderRadius: "8px",
            overflow: "hidden",
            position: "relative",
          }}
        >
          <div
            style={{
              width: `${progressoGlobal}%`,
              height: "100%",
              background: "linear-gradient(90deg, #e0531a 0%, #c5a059 70%, #10b981 100%)",
              borderRadius: "8px",
              transition: "width 0.4s ease-out",
              boxShadow: "0 0 12px rgba(224, 83, 26, 0.5)",
            }}
          />
        </div>
      </div>

      {/* Filtros de Clusters de IA */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "10px",
          marginBottom: "14px",
        }}
      >
        <div style={{ display: "flex", gap: "8px" }}>
          <button
            type="button"
            onClick={() => setFiltroCluster("TODOS")}
            style={{
              padding: "6px 12px",
              borderRadius: "6px",
              border: "1px solid",
              borderColor: filtroCluster === "TODOS" ? "#e0531a" : "rgba(255, 255, 255, 0.15)",
              background: filtroCluster === "TODOS" ? "#e0531a" : "rgba(255, 255, 255, 0.05)",
              color: "#ffffff",
              fontSize: "0.76rem",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Todos os Agentes KyttoIA ({modelos.length})
          </button>
          <button
            type="button"
            onClick={() => setFiltroCluster("NEURAL")}
            style={{
              padding: "6px 12px",
              borderRadius: "6px",
              border: "1px solid",
              borderColor: filtroCluster === "NEURAL" ? "#0284c7" : "rgba(255, 255, 255, 0.15)",
              background: filtroCluster === "NEURAL" ? "#0284c7" : "rgba(255, 255, 255, 0.05)",
              color: "#ffffff",
              fontSize: "0.76rem",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            KyttoIA Motores Neurais ({totalNeurais})
          </button>
          <button
            type="button"
            onClick={() => setFiltroCluster("MULTIMODAL")}
            style={{
              padding: "6px 12px",
              borderRadius: "6px",
              border: "1px solid",
              borderColor: filtroCluster === "MULTIMODAL" ? "#7c3aed" : "rgba(255, 255, 255, 0.15)",
              background: filtroCluster === "MULTIMODAL" ? "#7c3aed" : "rgba(255, 255, 255, 0.05)",
              color: "#ffffff",
              fontSize: "0.76rem",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            KyttoIA Visão & Síntese ({totalMultimodal})
          </button>
        </div>

        <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>
          {modelos.filter((m) => m.status === "CONCLUIDO").length} de {modelos.length} tarefas finalizadas
        </span>
      </div>

      {/* Grade de Modelos em Execução */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: "12px",
          marginBottom: "18px",
        }}
      >
        {modelosFiltrados.map((m) => {
          const isNeural = m.familia === "NEURAL_ESPECIALIZADO" || (m.familia as string) === "OPEN_SOURCE";
          return (
            <div
              key={m.id}
              style={{
                background: "rgba(255, 255, 255, 0.04)",
                border: "1px solid",
                borderColor:
                  m.status === "EXECUTANDO"
                    ? "#e0531a"
                    : m.status === "CONCLUIDO"
                      ? "rgba(16, 185, 129, 0.3)"
                      : "rgba(255, 255, 255, 0.08)",
                borderRadius: "10px",
                padding: "14px 16px",
                display: "flex",
                flexDirection: "column",
                gap: "8px",
                position: "relative",
                transition: "all 0.2s ease",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px" }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                    <strong style={{ fontSize: "0.88rem", color: "#ffffff" }}>{m.nome}</strong>
                    <span
                      style={{
                        fontSize: "0.65rem",
                        padding: "1px 6px",
                        borderRadius: "4px",
                        fontWeight: 700,
                        background: isNeural ? "rgba(2, 132, 199, 0.25)" : "rgba(124, 58, 237, 0.25)",
                        color: isNeural ? "#38bdf8" : "#c084fc",
                        border: `1px solid ${isNeural ? "rgba(2, 132, 199, 0.4)" : "rgba(124, 58, 237, 0.4)"}`,
                      }}
                    >
                      {isNeural ? "KYTTO NEURAL" : "KYTTO MULTIMODAL"}
                    </span>
                  </div>
                  <div style={{ fontSize: "0.75rem", color: "#e0531a", fontWeight: 600, marginTop: "2px" }}>
                    {m.papelEngenharia}
                  </div>
                </div>

                {/* Status do Modelo */}
                <div style={{ flexShrink: 0 }}>
                  {m.status === "CONCLUIDO" ? (
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                        fontSize: "0.72rem",
                        fontWeight: 700,
                        color: "#34d399",
                        background: "rgba(16, 185, 129, 0.15)",
                        padding: "3px 8px",
                        borderRadius: "6px",
                      }}
                    >
                      <CheckCircle2 size={12} /> Concluído
                    </span>
                  ) : m.status === "EXECUTANDO" ? (
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                        fontSize: "0.72rem",
                        fontWeight: 700,
                        color: "#fb923c",
                        background: "rgba(224, 83, 26, 0.2)",
                        padding: "3px 8px",
                        borderRadius: "6px",
                      }}
                    >
                      <RefreshCw size={11} className="animate-spin" /> Analisando…
                    </span>
                  ) : (
                    <span
                      style={{
                        fontSize: "0.72rem",
                        color: "#94a3b8",
                        background: "rgba(255, 255, 255, 0.05)",
                        padding: "3px 8px",
                        borderRadius: "6px",
                      }}
                    >
                      Aguardando
                    </span>
                  )}
                </div>
              </div>

              <p style={{ margin: 0, fontSize: "0.78rem", color: "#cbd5e1", lineHeight: "1.4" }}>{m.especialidade}</p>

              {/* Entregável / Resultado Gerado */}
              <div
                style={{
                  background: "rgba(0, 0, 0, 0.2)",
                  padding: "6px 10px",
                  borderRadius: "6px",
                  fontSize: "0.73rem",
                  color: m.status === "CONCLUIDO" ? "#34d399" : "#94a3b8",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Layers size={12} />
                <span>
                  <strong>Entregável:</strong> {m.entregavel}
                </span>
              </div>

              {/* Normas Técnicas Atendidas */}
              <div style={{ display: "flex", gap: "4px", flexWrap: "wrap", marginTop: "2px" }}>
                {m.normasAtendidas.map((norma) => (
                  <span
                    key={norma}
                    style={{
                      fontSize: "0.64rem",
                      color: "#94a3b8",
                      background: "rgba(255, 255, 255, 0.05)",
                      padding: "1px 5px",
                      borderRadius: "3px",
                    }}
                  >
                    {norma}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Terminal de Logs Técnicos em Tempo Real */}
      <div
        style={{
          background: "#050c17",
          border: "1px solid rgba(255, 255, 255, 0.1)",
          borderRadius: "10px",
          padding: "14px 18px",
          fontFamily: "'Fira Code', 'Courier New', Courier, monospace",
          fontSize: "0.78rem",
          marginBottom: "20px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            paddingBottom: "8px",
            borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
            marginBottom: "8px",
            color: "#64748b",
            fontSize: "0.72rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <Terminal size={14} color="#e0531a" />
            <span style={{ color: "#cbd5e1", fontWeight: 700 }}>Console de Execução KyttoIA (Logs ao Vivo)</span>
          </div>
          <span>Ambiente: Tangará da Serra/MT · SINAPI Oficial</span>
        </div>

        <div
          ref={terminalRef}
          style={{
            maxHeight: "140px",
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: "4px",
          }}
        >
          {logsTecnicos.map((log, idx) => (
            <div
              key={`${log}-${idx}`}
              style={{
                color:
                  log.includes("✓") || log.includes("concluído") || log.includes("sucesso")
                    ? "#34d399"
                    : log.includes("Erro") || log.includes("Falha")
                      ? "#f87171"
                      : log.includes("[KyttoIA Estrutural") || log.includes("[DeepSeek")
                        ? "#38bdf8"
                        : log.includes("[KyttoIA Geometria") || log.includes("[Llama")
                          ? "#a78bfa"
                          : log.includes("[KyttoIA Custos") || log.includes("[Qwen")
                            ? "#fde047"
                            : log.includes("[KyttoIA Síntese") || log.includes("[Claude")
                              ? "#fdba74"
                              : log.includes("[KyttoIA Visão") || log.includes("[OpenAI")
                                ? "#67e8f9"
                                : log.includes("[KyttoIA Compatibilização") || log.includes("[Gemini")
                                  ? "#c084fc"
                                  : log.includes("[KyttoIA Memoriais") || log.includes("[Mistral")
                                    ? "#f472b6"
                                    : "#94a3b8",
                lineHeight: "1.45",
              }}
            >
              {log}
            </div>
          ))}
          {executando && (
            <div style={{ color: "#fb923c", display: "flex", alignItems: "center", gap: "6px" }}>
              <RefreshCw size={11} className="animate-spin" />
              <span>Orquestrando requisições assíncronas de engenharia...</span>
            </div>
          )}
        </div>
      </div>

      {/* Painel de Conclusão & Ações Rápidas de Geração Completa */}
      {concluido && (
        <div
          style={{
            background: "linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(11, 25, 44, 0.6) 100%)",
            border: "1px solid #10b981",
            borderRadius: "12px",
            padding: "18px 22px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "16px",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <CheckCircle2 size={20} color="#34d399" />
              <h4 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 800, color: "#ffffff" }}>
                Todos os {totalCadernosGerados} Cadernos Técnicos e Projetos Executivos Foram Gerados!
              </h4>
            </div>
            <p style={{ margin: "4px 0 0 0", fontSize: "0.82rem", color: "#cbd5e1", maxWidth: "750px" }}>
              Memoriais descritivos, cadernos de caixilhos, ar-condicionado, tomadas, interruptores, luminotécnico,
              paginação de pisos, hidráulica, estrutural e Curva ABC estão prontos para visualização e download em Word
              (.docx) e PDF A4.
            </p>
          </div>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={onVerCadernos}
              style={{
                background: "#e0531a",
                color: "#ffffff",
                border: "none",
                borderRadius: "8px",
                padding: "10px 18px",
                fontSize: "0.85rem",
                fontWeight: 700,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                boxShadow: "0 4px 12px rgba(224, 83, 26, 0.35)",
              }}
            >
              <FileText size={16} /> Ver 22 Cadernos Técnicos
            </button>

            <button
              type="button"
              onClick={onImprimirDossiePdf}
              style={{
                background: "rgba(255, 255, 255, 0.12)",
                color: "#ffffff",
                border: "1px solid rgba(255, 255, 255, 0.25)",
                borderRadius: "8px",
                padding: "10px 16px",
                fontSize: "0.85rem",
                fontWeight: 600,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Printer size={16} /> Dossiê Completo (PDF A4)
            </button>

            <button
              type="button"
              onClick={onBaixarDossieWord}
              style={{
                background: "rgba(255, 255, 255, 0.12)",
                color: "#ffffff",
                border: "1px solid rgba(255, 255, 255, 0.25)",
                borderRadius: "8px",
                padding: "10px 16px",
                fontSize: "0.85rem",
                fontWeight: 600,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Download size={16} /> Baixar Todos em Word
            </button>

            <button
              type="button"
              onClick={onVerBom}
              style={{
                background: "rgba(255, 255, 255, 0.08)",
                color: "#cbd5e1",
                border: "1px solid rgba(255, 255, 255, 0.15)",
                borderRadius: "8px",
                padding: "10px 14px",
                fontSize: "0.82rem",
                fontWeight: 600,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <FileSpreadsheet size={15} /> Ver Lista BOM
            </button>

            {onReexecutar && (
              <button
                type="button"
                onClick={onReexecutar}
                style={{
                  background: "rgba(255, 255, 255, 0.08)",
                  color: "#cbd5e1",
                  border: "1px solid rgba(255, 255, 255, 0.15)",
                  borderRadius: "8px",
                  padding: "10px 14px",
                  fontSize: "0.82rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <RefreshCw size={14} /> Reexecutar Análise
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

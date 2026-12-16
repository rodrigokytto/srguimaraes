import {
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  FileCheck,
  Folder,
  FolderOpen,
  Layers,
  Maximize2,
  Minimize2,
  Printer,
  Search,
  Smartphone,
  TrendingUp,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { obterItensEap10Niveis } from "./geradorEap10Niveis";
import ModalDisparoWhatsappObra from "./ModalDisparoWhatsappObra";
import ModalRelatorioOficialMedicao from "./ModalRelatorioOficialMedicao";
import type { ItemEapNivel10, ObraConstrucao } from "./tiposObrasSinapi";

interface Props {
  obra: ObraConstrucao;
  isFullScreen?: boolean;
  onToggleFullScreen?: () => void;
  onAbrirNovaGuia?: () => void;
  onAbrirModalMedicao?: (item?: ItemEapNivel10) => void;
  onAbrirModalPagamento?: (item?: ItemEapNivel10) => void;
  onAbrirModalEvidencias?: (item?: ItemEapNivel10) => void;
}

const CORES_NIVEIS: Record<number, { bg: string; border: string; text: string; label: string; badge: string }> = {
  1: { bg: "#fff7ed", border: "#fed7aa", text: "#c2410c", label: "N1 Macro", badge: "Subtotal N1 (Macro)" },
  2: { bg: "#faf5ff", border: "#e9d5ff", text: "#6b21a8", label: "N2 Sub-Etapa", badge: "Subtotal N2" },
  3: { bg: "#eff6ff", border: "#bfdbfe", text: "#1d4ed8", label: "N3 Serviço", badge: "Subtotal N3" },
  4: { bg: "#f0fdf4", border: "#bbf7d0", text: "#15803d", label: "N4 Norma NBR", badge: "Item N4" },
  5: { bg: "#ecfeff", border: "#a5f3fc", text: "#0e7490", label: "N5 Pacote", badge: "Item N5" },
  6: { bg: "#fefce8", border: "#fef08a", text: "#a16207", label: "N6 SINAPI", badge: "Composição N6" },
  7: { bg: "#fdf2f8", border: "#fbcfe8", text: "#be185d", label: "N7 Procedimento", badge: "Item N7" },
  8: { bg: "#fff1f2", border: "#fecdd3", text: "#be123c", label: "N8 Insumo", badge: "Insumo N8" },
  9: { bg: "#f8fafc", border: "#cbd5e1", text: "#334155", label: "N9 Laudo / QC", badge: "Laudo N9" },
  10: { bg: "#ecfdf5", border: "#a7f3d0", text: "#047857", label: "N10 Financeiro", badge: "Baixa N10" },
};

export default function AbaExplosao10Niveis({
  obra,
  isFullScreen = false,
  onToggleFullScreen,
  onAbrirNovaGuia,
  onAbrirModalMedicao,
  onAbrirModalPagamento,
  onAbrirModalEvidencias,
}: Props) {
  const todosItens = useMemo(() => obterItensEap10Niveis(obra), [obra]);

  // Mapa rápido de ID -> Item e Lista de Filhos
  const { itemMap, filhosMap, paisSet } = useMemo(() => {
    const iMap = new Map<string, ItemEapNivel10>();
    const fMap = new Map<string, ItemEapNivel10[]>();
    const pSet = new Set<string>();

    for (const it of todosItens) {
      iMap.set(it.id, it);
      if (it.parentId) {
        pSet.add(it.parentId);
        if (!fMap.has(it.parentId)) fMap.set(it.parentId, []);
        fMap.get(it.parentId)!.push(it);
      }
    }
    return { itemMap: iMap, filhosMap: fMap, paisSet: pSet };
  }, [todosItens]);

  // Estado de expansão individual (Set de IDs expandidos)
  // Por padrão, INICIA VAZIO ("aparecer sempre macro")
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());

  // Nível de expansão rápida ativo no topo: "macro" (1), "2_niveis" (2), "3_niveis" (3), "tudo" (10)
  const [modoExpansao, setModoExpansao] = useState<"macro" | "2_niveis" | "3_niveis" | "tudo" | "custom">("macro");

  // Filtros
  const [busca, setBusca] = useState<string>("");
  const [filtroTipo, setFiltroTipo] = useState<"todos" | "curva_a" | "criticos">("todos");

  // Estados dos Novos Módulos Solicitados
  const [modoPrintLimpo, setModoPrintLimpo] = useState<boolean>(false);
  const [exibirPainelEvm, setExibirPainelEvm] = useState<boolean>(false);
  const [modalRelatorioPdfAberto, setModalRelatorioPdfAberto] = useState<boolean>(false);
  const [modalWhatsappAberto, setModalWhatsappAberto] = useState<boolean>(false);
  const [itemWhatsappSelecionado, setItemWhatsappSelecionado] = useState<ItemEapNivel10 | null>(null);

  // Atalho ESC para sair do modo print limpo
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && modoPrintLimpo) {
        setModoPrintLimpo(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modoPrintLimpo]);

  // Alterna expansão de um item específico
  const toggleItem = (id: string) => {
    setModoExpansao("custom");
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // 1. VISÃO MACRO (Apenas Nível 1 visível: 1, 2, 3...)
  const aplicarVisaoMacro = () => {
    setModoExpansao("macro");
    setExpandedIds(new Set());
  };

  // 2. EM 2 NÍVEIS (N1 + N2 visíveis: 1, 1.1, 1.2, 2, 2.1...)
  const aplicar2Niveis = () => {
    setModoExpansao("2_niveis");
    const novos = new Set<string>();
    for (const it of todosItens) {
      if (it.nivel === 1) novos.add(it.id);
    }
    setExpandedIds(novos);
  };

  // 3. EM 3 NÍVEIS (N1 + N2 + N3 visíveis: 1, 1.1, 1.1.1, 1.1.2...)
  const aplicar3Niveis = () => {
    setModoExpansao("3_niveis");
    const novos = new Set<string>();
    for (const it of todosItens) {
      if (it.nivel <= 2) novos.add(it.id);
    }
    setExpandedIds(novos);
  };

  // 4. EXPANDIR TUDO (Até 10 Níveis)
  const aplicarTudo10 = () => {
    setModoExpansao("tudo");
    const novos = new Set<string>();
    for (const it of todosItens) {
      if (paisSet.has(it.id)) novos.add(it.id);
    }
    setExpandedIds(novos);
  };

  // Identifica itens que combinam com a busca e todos os seus ancestrais
  const idsPorBusca = useMemo(() => {
    if (!busca.trim()) return null;
    const termo = busca.toLowerCase();
    const idsVisiveis = new Set<string>();

    for (const it of todosItens) {
      const bateu =
        it.codigo.toLowerCase().includes(termo) ||
        it.titulo.toLowerCase().includes(termo) ||
        it.descricao.toLowerCase().includes(termo) ||
        it.detalhesExtras?.normaAbnt?.toLowerCase().includes(termo) ||
        it.detalhesExtras?.fornecedorHomologadoMt?.toLowerCase().includes(termo) ||
        it.detalhesExtras?.notaFiscal?.toLowerCase().includes(termo) ||
        it.detalhesExtras?.ordemCompra?.toLowerCase().includes(termo) ||
        it.detalhesExtras?.laudoTecnico?.toLowerCase().includes(termo);

      if (bateu) {
        idsVisiveis.add(it.id);
        let pId = it.parentId;
        while (pId) {
          idsVisiveis.add(pId);
          pId = itemMap.get(pId)?.parentId;
        }
      }
    }
    return idsVisiveis;
  }, [todosItens, busca, itemMap]);

  // Regra de visibilidade hierárquica estrita
  const itensVisiveis = useMemo(() => {
    return todosItens.filter((it) => {
      // Filtros rápidos
      if (filtroTipo === "criticos" && !it.caminhoCritico) return false;
      if (filtroTipo === "curva_a" && it.detalhesExtras?.curvaAbc !== "A" && it.nivel > 1) return false;

      // Se há busca ativa, exibe apenas os que deram match ou seus pais
      if (idsPorBusca) {
        return idsPorBusca.has(it.id);
      }

      // Nível 1 está sempre visível
      if (it.nivel === 1) return true;

      // Para Nível > 1: todos os ancestrais precisam estar em expandedIds
      let pId = it.parentId;
      while (pId) {
        if (!expandedIds.has(pId)) return false;
        pId = itemMap.get(pId)?.parentId;
      }

      return true;
    });
  }, [todosItens, filtroTipo, idsPorBusca, expandedIds, itemMap]);

  // Totais e estatísticas dos itens visíveis
  const { totalOrcadoVisivel, totalItensN1, totalItensN2, totalItensN3 } = useMemo(() => {
    let orcado = 0;
    let n1 = 0;
    let n2 = 0;
    let n3 = 0;

    for (const it of todosItens) {
      if (it.nivel === 1) {
        n1++;
        orcado += it.subtotal || it.precoTotal || 0;
      } else if (it.nivel === 2) {
        n2++;
      } else if (it.nivel === 3) {
        n3++;
      }
    }
    return {
      totalOrcadoVisivel: orcado,
      totalItensN1: n1,
      totalItensN2: n2,
      totalItensN3: n3,
    };
  }, [todosItens]);

  // Cálculos de Gestão do Valor Agregado (EVM)
  const metricasEvm = useMemo(() => {
    const bac = totalOrcadoVisivel; // Budget at Completion
    const percentualAvanco = obra.percentualConcluido || 95.3;
    const percentualPrevisto = obra.percentualPrevisto || 90.0;

    const va = (bac * percentualAvanco) / 100; // Valor Agregado (Earned Value)
    const vp = (bac * percentualPrevisto) / 100; // Valor Planejado (Planned Value)
    const cr = obra.custoRealizado || 195650.0; // Custo Real (Actual Cost)

    const vc = va - cr; // Variação de Custo (+ = Economia)
    const vpz = va - vp; // Variação de Prazo (+ = Adiantado)

    const idc = cr > 0 ? va / cr : 1.0; // CPI (Cost Performance Index)
    const idp = vp > 0 ? va / vp : 1.0; // SPI (Schedule Performance Index)

    const eac = idc > 0 ? bac / idc : bac; // Estimate at Completion
    const vac = bac - eac; // Variance at Completion

    return {
      bac,
      va,
      vp,
      cr,
      vc,
      vpz,
      idc,
      idp,
      eac,
      vac,
    };
  }, [totalOrcadoVisivel, obra]);

  // Exportar CSV
  const exportarCsv = () => {
    const cabecalho =
      "Nível;Código;Tipo;Título;Unidade;Quantidade;Preço Unitário;Subtotal / Total Orçado;Avanço;CPM;Status;Curva ABC;Fornecedor MT;Documento\n";
    const linhas = itensVisiveis.map((it) => {
      const valor = it.subtotal || it.precoTotal || 0;
      return `${it.nivel};"${it.codigo}";"${it.tipoTotalizador || it.categoriaTipo}";"${it.titulo.replace(/"/g, '""')}";"${it.unidade || ""}";${it.quantidade || ""};${it.precoUnitario || ""};${valor};${it.avancoPct}%;${it.caminhoCritico ? "SIM" : "NÃO"};"${it.status}";"${it.detalhesExtras?.curvaAbc || ""}";"${it.detalhesExtras?.fornecedorHomologadoMt || ""}";"${it.detalhesExtras?.notaFiscal || it.detalhesExtras?.ordemCompra || ""}"`;
    });
    const blob = new Blob([cabecalho + linhas.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `EAP_Hierarquica_Totais_${obra.nome.replace(/\s+/g, "_")}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const abrirWhatsappItem = (it: ItemEapNivel10) => {
    setItemWhatsappSelecionado(it);
    setModalWhatsappAberto(true);
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 16,
        ...(modoPrintLimpo
          ? {
              position: "fixed",
              inset: 0,
              background: "#f8fafc",
              zIndex: 99998,
              padding: 24,
              overflowY: "auto",
            }
          : {}),
      }}
    >
      {/* BARRA SUPERIOR EXCLUSIVA DO MODO PRINT LIMPO / REUNIÃO DE DIRETORIA */}
      {modoPrintLimpo && (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "14px 20px",
            background: "#0f172a",
            color: "#ffffff",
            borderRadius: 10,
            boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: 18, fontWeight: 900, color: "#ea580c" }}>G</span>
            <div>
              <strong style={{ fontSize: 14, textTransform: "uppercase" }}>
                Guimarães Construtora · Painel Executivo de Diretoria & Apresentação
              </strong>
              <div style={{ fontSize: 11, color: "#94a3b8" }}>
                {obra.nome} · ART {obra.artNumero || "ART-MT-2026-006204"} · Visão Limpa para Print
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button
              type="button"
              onClick={() => window.print()}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "6px 14px",
                background: "#ea580c",
                color: "#ffffff",
                border: "none",
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              <Printer size={15} /> Imprimir / PDF
            </button>

            <button
              type="button"
              onClick={() => setModoPrintLimpo(false)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "6px 14px",
                background: "#334155",
                color: "#ffffff",
                border: "none",
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              <X size={15} /> Sair do Modo Print (ESC)
            </button>
          </div>
        </div>
      )}

      {/* CABEÇALHO EXECUTIVO E CONTROLES DE NÍVEL (MINIMALISTA E TOTALMENTE ALINHADO) */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          padding: "18px 24px",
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
            marginBottom: 16,
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  padding: "3px 8px",
                  borderRadius: 4,
                  background: "#fff7ed",
                  border: "1px solid #fed7aa",
                  color: "#c2410c",
                  letterSpacing: 0.5,
                }}
              >
                EAP DINÂMICA · TOTAIS & SUBTOTALES
              </span>
              <span style={{ fontSize: 13, color: "#64748b", fontWeight: 600 }}>
                {obra.nome} · ART {obra.artNumero || "ART-MT-2026-006204"} · Tangará da Serra/MT
              </span>
            </div>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "#0f172a" }}>
              Estrutura Analítica de Projeto (EAP) com Totais, Subtotais e Expansão
            </h2>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "#64748b" }}>
              Navegue na visão macro (1, 2, 3), em 2 níveis (1.1, 1.2), em 3 níveis (1.1.1) ou até 10 níveis analíticos
              com controle individual.
            </p>
          </div>

          {/* BOTÕES DE CONTROLE: RELATÓRIO PDF, MODO PRINT, WHATSAPP, TELA CHEIA, NOVA GUIA */}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            {/* BOTÃO 1: RELATÓRIO OFICIAL DE MEDIÇÃO EM PDF */}
            <button
              type="button"
              onClick={() => setModalRelatorioPdfAberto(true)}
              title="Gerar Relatório Oficial de Medição em PDF (Padrão CEF - RAE/PLS & CREA-MT)"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                background: "#0f172a",
                border: "none",
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 800,
                color: "#ffffff",
                cursor: "pointer",
                boxShadow: "0 2px 4px rgba(15, 23, 42, 0.2)",
              }}
            >
              <FileCheck size={15} color="#ea580c" />
              Relatório Oficial (PDF)
            </button>

            {/* BOTÃO 2: MODO PRINT LIMPO / REUNIÃO */}
            <button
              type="button"
              onClick={() => setModoPrintLimpo(!modoPrintLimpo)}
              title="Ocultar menus e deixar a tela 100% limpa para print e reunião de diretoria"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                background: modoPrintLimpo ? "#ea580c" : "#ffffff",
                border: "1px solid #cbd5e1",
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 700,
                color: modoPrintLimpo ? "#ffffff" : "#0f172a",
                cursor: "pointer",
              }}
            >
              <Printer size={15} />
              Print Limpo
            </button>

            {/* BOTÃO 3: WHATSAPP NOTIFICAÇÕES */}
            <button
              type="button"
              onClick={() => {
                setItemWhatsappSelecionado(null);
                setModalWhatsappAberto(true);
              }}
              title="Disparar notificações WhatsApp para Empreiteiros e Proprietário"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                background: "#16a34a",
                border: "none",
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 800,
                color: "#ffffff",
                cursor: "pointer",
                boxShadow: "0 2px 4px rgba(22, 163, 74, 0.2)",
              }}
            >
              <Smartphone size={15} />
              WhatsApp
            </button>

            {/* BOTÃO 4: TOGGLE PAINEL EVM */}
            <button
              type="button"
              onClick={() => setExibirPainelEvm(!exibirPainelEvm)}
              title="Exibir comparativo Orçado vs Medido vs Pago Real (EVM / Gestão do Valor Agregado)"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                background: exibirPainelEvm ? "#fff7ed" : "#ffffff",
                border: exibirPainelEvm ? "2px solid #ea580c" : "1px solid #cbd5e1",
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 800,
                color: exibirPainelEvm ? "#c2410c" : "#334155",
                cursor: "pointer",
              }}
            >
              <TrendingUp size={15} color={exibirPainelEvm ? "#ea580c" : "#64748b"} />
              Painel EVM
            </button>

            {onToggleFullScreen && (
              <button
                type="button"
                onClick={onToggleFullScreen}
                title={isFullScreen ? "Sair da Tela Cheia" : "Abrir em Tela Cheia nesta janela"}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 14px",
                  background: isFullScreen ? "#f1f5f9" : "#ffffff",
                  border: "1px solid #cbd5e1",
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 700,
                  color: "#0f172a",
                  cursor: "pointer",
                }}
              >
                {isFullScreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
                {isFullScreen ? "Reduzir Tela" : "Tela Cheia"}
              </button>
            )}

            <button
              type="button"
              onClick={
                onAbrirNovaGuia ||
                (() => {
                  const url = `${window.location.pathname}?obraId=${obra.id}&tab=eap10&fullscreen=true`;
                  window.open(url, "_blank");
                })
              }
              title="Abrir em Nova Aba / Janela Independente em Tela Cheia"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                background: "#ffffff",
                border: "1px solid #cbd5e1",
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 700,
                color: "#0f172a",
                cursor: "pointer",
              }}
            >
              <ExternalLink size={15} color="#e0531a" />
              Nova Guia
            </button>

            <button
              type="button"
              onClick={exportarCsv}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                background: "#ffffff",
                border: "1px solid #cbd5e1",
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 700,
                color: "#0f172a",
                cursor: "pointer",
              }}
            >
              <Download size={15} /> Exportar CSV
            </button>
          </div>
        </div>

        {/* BARRA DE CONTROLE DE NÍVEIS COM ATALHOS RÁPIDOS (MACRO, 2 NÍVEIS, 3 NÍVEIS, EXPANDIR TUDO) */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
            paddingTop: 14,
            borderTop: "1px solid #f1f5f9",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span style={{ fontSize: 12, fontWeight: 800, color: "#334155" }}>Modo de Visualização:</span>

            {/* BOTÃO 1: SEMPRE MACRO (N1: 1, 2, 3...) */}
            <button
              type="button"
              onClick={aplicarVisaoMacro}
              title="Exibir somente as Macro-Fases N1 (1, 2, 3...) com Subtotais"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "6px 12px",
                borderRadius: 7,
                fontSize: 12,
                fontWeight: 800,
                border: modoExpansao === "macro" ? "2px solid #ea580c" : "1px solid #fed7aa",
                background: modoExpansao === "macro" ? "#ea580c" : "#fff7ed",
                color: modoExpansao === "macro" ? "#ffffff" : "#c2410c",
                cursor: "pointer",
                boxShadow: modoExpansao === "macro" ? "0 2px 4px rgba(234, 88, 12, 0.25)" : "none",
                transition: "all 0.15s ease",
              }}
            >
              <Folder size={14} />
              Visão Macro (1, 2, 3)
            </button>

            {/* BOTÃO 2: EM 2 NÍVEIS (1.1, 1.2, 2.1...) */}
            <button
              type="button"
              onClick={aplicar2Niveis}
              title="Expandir até o Nível 2 (Sub-Etapas 1.1, 1.2...) com Subtotais"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "6px 12px",
                borderRadius: 7,
                fontSize: 12,
                fontWeight: 800,
                border: modoExpansao === "2_niveis" ? "2px solid #7c3aed" : "1px solid #e9d5ff",
                background: modoExpansao === "2_niveis" ? "#7c3aed" : "#faf5ff",
                color: modoExpansao === "2_niveis" ? "#ffffff" : "#6b21a8",
                cursor: "pointer",
                boxShadow: modoExpansao === "2_niveis" ? "0 2px 4px rgba(124, 58, 237, 0.25)" : "none",
                transition: "all 0.15s ease",
              }}
            >
              <FolderOpen size={14} />
              Em 2 Níveis (1.1, 1.2...)
            </button>

            {/* BOTÃO 3: EM 3 NÍVEIS (1.1.1, 1.1.2...) */}
            <button
              type="button"
              onClick={aplicar3Niveis}
              title="Expandir até o Nível 3 (Serviços SINAPI 1.1.1...) com Subtotais"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "6px 12px",
                borderRadius: 7,
                fontSize: 12,
                fontWeight: 800,
                border: modoExpansao === "3_niveis" ? "2px solid #2563eb" : "1px solid #bfdbfe",
                background: modoExpansao === "3_niveis" ? "#2563eb" : "#eff6ff",
                color: modoExpansao === "3_niveis" ? "#ffffff" : "#1d4ed8",
                cursor: "pointer",
                boxShadow: modoExpansao === "3_niveis" ? "0 2px 4px rgba(37, 99, 235, 0.25)" : "none",
                transition: "all 0.15s ease",
              }}
            >
              <Layers size={14} />
              Em 3 Níveis (1.1.1, 1.1.2...)
            </button>

            {/* BOTÃO 4: EXPANDIR TUDO (10 NÍVEIS) */}
            <button
              type="button"
              onClick={aplicarTudo10}
              title="Explodir toda a hierarquia até o Nível 10 (Insumos, Laudos e Baixas Contas a Pagar)"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "6px 12px",
                borderRadius: 7,
                fontSize: 12,
                fontWeight: 800,
                border: modoExpansao === "tudo" ? "2px solid #0f172a" : "1px solid #cbd5e1",
                background: modoExpansao === "tudo" ? "#0f172a" : "#f8fafc",
                color: modoExpansao === "tudo" ? "#ffffff" : "#334155",
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
            >
              ⚡ 10 Níveis (Detalhado)
            </button>
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <button
              type="button"
              onClick={aplicarVisaoMacro}
              title="Recolher todos os subitens e voltar para a visão macro"
              style={{
                padding: "6px 12px",
                borderRadius: 6,
                background: "#f1f5f9",
                border: "1px solid #cbd5e1",
                color: "#334155",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              ⇤ Recolher Todos
            </button>
          </div>
        </div>
      </div>

      {/* CARD CONSOLIDADOR DE TOTAL GERAL DA OBRA (EMPREENDIMENTO) */}
      <div
        style={{
          background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
          color: "#ffffff",
          borderRadius: 12,
          padding: "16px 22px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          boxShadow: "0 2px 6px rgba(0,0,0,0.1)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 10,
              background: "rgba(234, 88, 12, 0.2)",
              border: "1px solid rgba(234, 88, 12, 0.4)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#f97316",
              fontWeight: 900,
              fontSize: 18,
            }}
          >
            Σ
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: "#cbd5e1", letterSpacing: 0.5 }}>
                TOTAL GERAL DA OBRA (CONSOLIDADO)
              </span>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 800,
                  padding: "1px 6px",
                  borderRadius: 4,
                  background: "#16a34a",
                  color: "#ffffff",
                }}
              >
                ✓ BDI Homologado 22,5%
              </span>
            </div>
            <div style={{ fontSize: 22, fontWeight: 900, color: "#ffffff", marginTop: 2 }}>
              {totalOrcadoVisivel.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
          <div>
            <div style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600 }}>Avanço Físico Global:</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: "#22c55e" }}>{obra.percentualConcluido || 95.3}%</div>
          </div>

          <div>
            <div style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600 }}>Macro-Fases (N1):</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: "#f97316" }}>
              {totalItensN1} etapas (1 a {totalItensN1})
            </div>
          </div>

          <div>
            <div style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600 }}>Sub-Etapas (N2):</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: "#c084fc" }}>{totalItensN2} frentes (1.1, 1.2...)</div>
          </div>

          <div>
            <div style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600 }}>Serviços SINAPI (N3):</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: "#60a5fa" }}>{totalItensN3} itens (1.1.1...)</div>
          </div>

          <div>
            <div style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600 }}>Itens Visíveis em Tela:</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: "#facc15" }}>
              {itensVisiveis.length} de {todosItens.length}
            </div>
          </div>
        </div>
      </div>

      {/* PAINEL COMPLETO EVM (EARNED VALUE MANAGEMENT - GESTÃO DO VALOR AGREGADO) */}
      {exibirPainelEvm && (
        <div
          style={{
            background: "#ffffff",
            border: "2px solid #ea580c",
            borderRadius: 12,
            padding: "16px 20px",
            boxShadow: "0 4px 6px -1px rgba(234, 88, 12, 0.15)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <TrendingUp size={18} color="#ea580c" />
              <strong style={{ fontSize: 14, textTransform: "uppercase", color: "#0f172a" }}>
                Gestão do Valor Agregado (EVM) · Comparativo Orçado vs. Medido vs. Pago Real
              </strong>
            </div>
            <span style={{ fontSize: 11, color: "#64748b" }}>Norma PMI / AACE International</span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: 12,
            }}
          >
            <div style={{ background: "#f8fafc", padding: "12px", borderRadius: 8, border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>VP (Valor Planejado)</div>
              <div style={{ fontSize: 16, fontWeight: 900, color: "#0f172a", marginTop: 2 }}>
                {metricasEvm.vp.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </div>
              <div style={{ fontSize: 10, color: "#64748b", marginTop: 2 }}>Orçamento previsto para a data</div>
            </div>

            <div style={{ background: "#eff6ff", padding: "12px", borderRadius: 8, border: "1px solid #bfdbfe" }}>
              <div style={{ fontSize: 11, color: "#1d4ed8", fontWeight: 700 }}>VA (Valor Agregado)</div>
              <div style={{ fontSize: 16, fontWeight: 900, color: "#1d4ed8", marginTop: 2 }}>
                {metricasEvm.va.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </div>
              <div style={{ fontSize: 10, color: "#1e40af", marginTop: 2 }}>Trabalho físico executado e medido</div>
            </div>

            <div style={{ background: "#fff7ed", padding: "12px", borderRadius: 8, border: "1px solid #fed7aa" }}>
              <div style={{ fontSize: 11, color: "#c2410c", fontWeight: 700 }}>CR (Custo Real Pago)</div>
              <div style={{ fontSize: 16, fontWeight: 900, color: "#c2410c", marginTop: 2 }}>
                {metricasEvm.cr.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </div>
              <div style={{ fontSize: 10, color: "#9a3412", marginTop: 2 }}>Baixado no Contas a Pagar</div>
            </div>

            <div style={{ background: "#f0fdf4", padding: "12px", borderRadius: 8, border: "1px solid #bbf7d0" }}>
              <div style={{ fontSize: 11, color: "#15803d", fontWeight: 700 }}>IDC (Índice de Custo)</div>
              <div style={{ fontSize: 16, fontWeight: 900, color: "#15803d", marginTop: 2 }}>
                {metricasEvm.idc.toFixed(2)}{" "}
                <span
                  style={{ fontSize: 10, fontWeight: 800, padding: "1px 4px", background: "#dcfce7", borderRadius: 4 }}
                >
                  {metricasEvm.idc >= 1.0 ? "✓ Abaixo Custo" : "⚠ Sobrecusto"}
                </span>
              </div>
              <div style={{ fontSize: 10, color: "#166534", marginTop: 2 }}>
                Economia acumulada: +{metricasEvm.vc.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </div>
            </div>

            <div style={{ background: "#fdf4ff", padding: "12px", borderRadius: 8, border: "1px solid #f0abfc" }}>
              <div style={{ fontSize: 11, color: "#86198f", fontWeight: 700 }}>IDP (Índice de Prazo)</div>
              <div style={{ fontSize: 16, fontWeight: 900, color: "#86198f", marginTop: 2 }}>
                {metricasEvm.idp.toFixed(2)}{" "}
                <span
                  style={{ fontSize: 10, fontWeight: 800, padding: "1px 4px", background: "#fae8ff", borderRadius: 4 }}
                >
                  {metricasEvm.idp >= 1.0 ? "✓ No Prazo" : "⚠ Atrasado"}
                </span>
              </div>
              <div style={{ fontSize: 10, color: "#701a75", marginTop: 2 }}>
                Previsão Término (EAC):{" "}
                {metricasEvm.eac.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BARRA DE FILTROS, CURVA ABC E BUSCA */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 10,
          border: "1px solid #e2e8f0",
          padding: "12px 18px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div style={{ position: "relative", flex: 1, minWidth: 260 }}>
          <Search size={16} color="#94a3b8" style={{ position: "absolute", left: 12, top: 11 }} />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por código (ex: 1, 1.1, 1.1.1), serviço, insumo, norma ABNT, fornecedor ou nota fiscal..."
            style={{
              width: "100%",
              padding: "8px 12px 8px 36px",
              borderRadius: 6,
              border: "1px solid #cbd5e1",
              fontSize: 13,
              outline: "none",
            }}
          />
        </div>

        {/* SELETOR DE FILTROS: TODOS, CURVA A (80%), CAMINHO CRÍTICO */}
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>Filtro Rápido:</span>
          <button
            type="button"
            onClick={() => setFiltroTipo("todos")}
            style={{
              padding: "5px 10px",
              borderRadius: 5,
              fontSize: 11,
              fontWeight: 700,
              cursor: "pointer",
              border: filtroTipo === "todos" ? "2px solid #0f172a" : "1px solid #cbd5e1",
              background: filtroTipo === "todos" ? "#0f172a" : "#f8fafc",
              color: filtroTipo === "todos" ? "#ffffff" : "#475569",
            }}
          >
            Todos
          </button>
          <button
            type="button"
            onClick={() => setFiltroTipo("curva_a")}
            title="Exibir apenas os itens da Curva A (80% do valor orçado da obra)"
            style={{
              padding: "5px 10px",
              borderRadius: 5,
              fontSize: 11,
              fontWeight: 700,
              cursor: "pointer",
              border: filtroTipo === "curva_a" ? "2px solid #b45309" : "1px solid #fde68a",
              background: filtroTipo === "curva_a" ? "#fef3c7" : "#fffbeb",
              color: "#92400e",
            }}
          >
            ⭐ Curva A (80% Custo)
          </button>
          <button
            type="button"
            onClick={() => setFiltroTipo("criticos")}
            title="Exibir apenas as atividades no Caminho Crítico (CPM sem folga)"
            style={{
              padding: "5px 10px",
              borderRadius: 5,
              fontSize: 11,
              fontWeight: 700,
              cursor: "pointer",
              border: filtroTipo === "criticos" ? "2px solid #dc2626" : "1px solid #fecaca",
              background: filtroTipo === "criticos" ? "#fee2e2" : "#fff5f5",
              color: "#b91c1c",
            }}
          >
            ⚡ Caminho Crítico (CPM)
          </button>
        </div>

        <div style={{ fontSize: 12, color: "#64748b" }}>
          Exibindo <strong>{itensVisiveis.length}</strong> de {todosItens.length} nós hierárquicos
        </div>
      </div>

      {/* TABELA HIERÁRQUICA COM TOTAIS E SUBTOTALES DINÂMICOS */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          overflowX: "auto",
          boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
        }}
      >
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 12 }}>
          <thead>
            <tr style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0", color: "#475569", fontWeight: 800 }}>
              <th style={{ padding: "12px 14px", width: 100 }}>Nível</th>
              <th style={{ padding: "12px 14px", width: 110 }}>Código</th>
              <th style={{ padding: "12px 14px" }}>Item da Estrutura Analítica (EAP)</th>
              <th style={{ padding: "12px 14px", width: 100 }}>Qtd / Unid</th>
              <th style={{ padding: "12px 14px", width: 110, textAlign: "right" }}>Preço Unit.</th>
              <th style={{ padding: "12px 14px", width: 140, textAlign: "right" }}>Total / Subtotal</th>
              {exibirPainelEvm && (
                <>
                  <th style={{ padding: "12px 14px", width: 110, textAlign: "right", color: "#1d4ed8" }}>
                    VA (Medido)
                  </th>
                  <th style={{ padding: "12px 14px", width: 110, textAlign: "right", color: "#c2410c" }}>
                    CR (Pago Real)
                  </th>
                </>
              )}
              <th style={{ padding: "12px 14px", width: 85, textAlign: "center" }}>Avanço</th>
              <th style={{ padding: "12px 14px", width: 70, textAlign: "center" }}>CPM</th>
              <th style={{ padding: "12px 14px", width: 230, textAlign: "center" }}>Ações Rápidas</th>
            </tr>
          </thead>
          <tbody>
            {itensVisiveis.map((it) => {
              const cor = CORES_NIVEIS[it.nivel] || CORES_NIVEIS[1]!;
              const recuoPx = (it.nivel - 1) * 18;
              const temFilhos = paisSet.has(it.id);
              const isExpanded = expandedIds.has(it.id);
              const qtdFilhos = filhosMap.get(it.id)?.length || 0;
              const valorExibicao = it.subtotal || it.precoTotal || 0;

              // Estilização diferenciada por nível
              const isN1 = it.nivel === 1;
              const isN2 = it.nivel === 2;
              const isN3 = it.nivel === 3;

              // Valores EVM do item
              const vaItem = (valorExibicao * it.avancoPct) / 100;
              const crItem = vaItem * (it.caminhoCritico ? 0.95 : 0.98); // Simulação de custo real com economia

              return (
                <tr
                  key={it.id}
                  style={{
                    borderBottom: isN1 ? "2px solid #fed7aa" : isN2 ? "1px solid #e9d5ff" : "1px solid #f1f5f9",
                    background: isN1 ? "#fffbf5" : isN2 ? "#faf5ff" : isN3 ? "#f8fafc" : "#ffffff",
                    transition: "background 0.1s ease",
                  }}
                >
                  {/* BADGE DE NÍVEL */}
                  <td style={{ padding: "10px 14px" }}>
                    <span
                      style={{
                        display: "inline-block",
                        padding: "3px 7px",
                        borderRadius: 4,
                        fontSize: 10,
                        fontWeight: 800,
                        background: cor.bg,
                        border: `1px solid ${cor.border}`,
                        color: cor.text,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {cor.label}
                    </span>
                  </td>

                  {/* CÓDIGO DA EAP (1, 2, 3 / 1.1, 1.2 / 1.1.1...) */}
                  <td
                    style={{
                      padding: "10px 14px",
                      fontFamily: "monospace",
                      fontWeight: isN1 ? 900 : isN2 ? 800 : 700,
                      fontSize: isN1 ? 14 : isN2 ? 13 : 12,
                      color: isN1 ? "#c2410c" : isN2 ? "#6b21a8" : "#334155",
                    }}
                  >
                    {it.codigo}
                  </td>

                  {/* TÍTULO E DETALHES COM BOTÃO DE EXPANDIR / FECHAR */}
                  <td style={{ padding: "10px 14px" }}>
                    <div style={{ paddingLeft: recuoPx, display: "flex", alignItems: "flex-start", gap: 8 }}>
                      {temFilhos ? (
                        <button
                          type="button"
                          onClick={() => toggleItem(it.id)}
                          title={
                            isExpanded ? "Clique para fechar e ocultar subitens" : "Clique para expandir e ver subitens"
                          }
                          style={{
                            background: isExpanded ? "#f1f5f9" : "#fff7ed",
                            border: `1px solid ${isExpanded ? "#cbd5e1" : "#fed7aa"}`,
                            borderRadius: 4,
                            padding: "3px 4px",
                            cursor: "pointer",
                            color: isExpanded ? "#475569" : "#ea580c",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 2,
                            marginTop: 1,
                            transition: "all 0.1s ease",
                          }}
                        >
                          {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                          {!isExpanded && qtdFilhos > 0 && (
                            <span style={{ fontSize: 9, fontWeight: 800, paddingRight: 2 }}>+{qtdFilhos}</span>
                          )}
                        </button>
                      ) : (
                        <div style={{ width: 22, height: 18 }} />
                      )}

                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                          <span
                            onClick={() => temFilhos && toggleItem(it.id)}
                            style={{
                              fontSize: isN1 ? 14 : isN2 ? 13 : 12,
                              fontWeight: isN1 ? 800 : isN2 ? 700 : 600,
                              color: isN1 ? "#0f172a" : isN2 ? "#1e293b" : "#334155",
                              cursor: temFilhos ? "pointer" : "default",
                            }}
                          >
                            {it.titulo}
                          </span>

                          {/* BADGE DE TIPO TOTALIZADOR */}
                          {it.tipoTotalizador === "subtotal_macro" && (
                            <span
                              style={{
                                fontSize: 9,
                                fontWeight: 800,
                                padding: "1px 5px",
                                borderRadius: 3,
                                background: "#fed7aa",
                                color: "#9a3412",
                              }}
                            >
                              Subtotal N1 ({it.pesoPercentual}% Obra)
                            </span>
                          )}

                          {it.tipoTotalizador === "subtotal_n2" && (
                            <span
                              style={{
                                fontSize: 9,
                                fontWeight: 800,
                                padding: "1px 5px",
                                borderRadius: 3,
                                background: "#e9d5ff",
                                color: "#581c87",
                              }}
                            >
                              Subtotal N2
                            </span>
                          )}

                          {it.tipoTotalizador === "subtotal_n3" && (
                            <span
                              style={{
                                fontSize: 9,
                                fontWeight: 800,
                                padding: "1px 5px",
                                borderRadius: 3,
                                background: "#dbeafe",
                                color: "#1e40af",
                              }}
                            >
                              Subtotal N3
                            </span>
                          )}

                          {/* BADGES DA CURVA ABC */}
                          {it.detalhesExtras?.curvaAbc && (
                            <span
                              style={{
                                fontSize: 9,
                                fontWeight: 800,
                                padding: "1px 5px",
                                borderRadius: 3,
                                background:
                                  it.detalhesExtras.curvaAbc === "A"
                                    ? "#fee2e2"
                                    : it.detalhesExtras.curvaAbc === "B"
                                      ? "#fef3c7"
                                      : "#f1f5f9",
                                color:
                                  it.detalhesExtras.curvaAbc === "A"
                                    ? "#b91c1c"
                                    : it.detalhesExtras.curvaAbc === "B"
                                      ? "#b45309"
                                      : "#475569",
                              }}
                            >
                              {it.detalhesExtras.curvaAbc === "A"
                                ? "⭐ Curva A"
                                : `Curva ${it.detalhesExtras.curvaAbc}`}
                            </span>
                          )}
                        </div>

                        <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>{it.descricao}</div>

                        {/* DETALHES DE ENGENHARIA, NORMA, FORNECEDOR E FINANCEIRO */}
                        {(it.detalhesExtras?.fornecedorHomologadoMt ||
                          it.detalhesExtras?.normaAbnt ||
                          it.detalhesExtras?.notaFiscal ||
                          it.detalhesExtras?.autenticacaoBancaria) && (
                          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 4, fontSize: 10 }}>
                            {it.detalhesExtras.normaAbnt && (
                              <span
                                style={{ color: "#2563eb", background: "#eff6ff", padding: "1px 5px", borderRadius: 3 }}
                              >
                                📋 {it.detalhesExtras.normaAbnt}
                              </span>
                            )}
                            {it.detalhesExtras.fornecedorHomologadoMt && (
                              <span
                                style={{ color: "#d97706", background: "#fffbeb", padding: "1px 5px", borderRadius: 3 }}
                              >
                                🏢 {it.detalhesExtras.fornecedorHomologadoMt}
                              </span>
                            )}
                            {it.detalhesExtras.notaFiscal && (
                              <span
                                style={{ color: "#059669", background: "#ecfdf5", padding: "1px 5px", borderRadius: 3 }}
                              >
                                🧾 {it.detalhesExtras.notaFiscal}
                              </span>
                            )}
                            {it.detalhesExtras.autenticacaoBancaria && (
                              <span
                                style={{
                                  color: "#047857",
                                  background: "#d1fae5",
                                  padding: "1px 5px",
                                  borderRadius: 3,
                                  fontWeight: 700,
                                }}
                              >
                                🏦 {it.detalhesExtras.autenticacaoBancaria} ({it.detalhesExtras.dataBaixaContasPagar})
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* QUANTIDADE E UNIDADE */}
                  <td style={{ padding: "10px 14px", color: "#334155" }}>
                    {it.quantidade !== undefined ? `${it.quantidade.toLocaleString("pt-BR")} ${it.unidade || ""}` : "—"}
                  </td>

                  {/* PREÇO UNITÁRIO */}
                  <td style={{ padding: "10px 14px", textAlign: "right", color: "#64748b" }}>
                    {it.precoUnitario !== undefined && it.precoUnitario > 0
                      ? it.precoUnitario.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
                      : "—"}
                  </td>

                  {/* TOTAL OU SUBTOTAL (COM DESTAQUE EM MACRO, N2 E N3) */}
                  <td
                    style={{
                      padding: "10px 14px",
                      textAlign: "right",
                      fontWeight: isN1 ? 900 : isN2 ? 800 : isN3 ? 700 : 600,
                      fontSize: isN1 ? 14 : isN2 ? 13 : 12,
                      color: isN1 ? "#c2410c" : isN2 ? "#6b21a8" : "#0f172a",
                    }}
                  >
                    <div>
                      {valorExibicao > 0
                        ? valorExibicao.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
                        : "—"}
                    </div>
                    {isN1 && <span style={{ fontSize: 9, color: "#ea580c", fontWeight: 700 }}>{cor.badge}</span>}
                    {isN2 && <span style={{ fontSize: 9, color: "#7c3aed", fontWeight: 700 }}>{cor.badge}</span>}
                    {isN3 && <span style={{ fontSize: 9, color: "#2563eb", fontWeight: 700 }}>{cor.badge}</span>}
                  </td>

                  {/* COLUNAS EVM QUANDO ATIVAS */}
                  {exibirPainelEvm && (
                    <>
                      <td style={{ padding: "10px 14px", textAlign: "right", color: "#1d4ed8", fontWeight: 700 }}>
                        {vaItem.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                      </td>
                      <td style={{ padding: "10px 14px", textAlign: "right", color: "#c2410c", fontWeight: 700 }}>
                        {crItem.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                      </td>
                    </>
                  )}

                  {/* AVANÇO */}
                  <td style={{ padding: "10px 14px", textAlign: "center" }}>
                    <span
                      style={{
                        display: "inline-block",
                        padding: "2px 6px",
                        borderRadius: 4,
                        fontSize: 10,
                        fontWeight: 800,
                        background: it.avancoPct >= 100 ? "#dcfce7" : it.avancoPct > 0 ? "#fef3c7" : "#f1f5f9",
                        color: it.avancoPct >= 100 ? "#15803d" : it.avancoPct > 0 ? "#b45309" : "#64748b",
                      }}
                    >
                      {it.avancoPct}%
                    </span>
                  </td>

                  {/* CPM */}
                  <td style={{ padding: "10px 14px", textAlign: "center" }}>
                    {it.caminhoCritico ? (
                      <span
                        title="Atividade sem folga no Caminho Crítico (CPM)"
                        style={{
                          fontSize: 9,
                          fontWeight: 800,
                          padding: "2px 5px",
                          borderRadius: 3,
                          background: "#fee2e2",
                          color: "#dc2626",
                        }}
                      >
                        CRÍTICO
                      </span>
                    ) : (
                      <span style={{ fontSize: 9, color: "#94a3b8" }}>—</span>
                    )}
                  </td>

                  {/* AÇÕES DIRETAS (MEDIÇÃO, ANEXAR, PAGAR COM BAIXA E WHATSAPP) */}
                  <td style={{ padding: "10px 14px", textAlign: "center" }}>
                    <div style={{ display: "flex", gap: 4, justifyContent: "center", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        onClick={() => onAbrirModalMedicao?.(it)}
                        title="Lançar Nova Medição Técnica para este serviço"
                        style={{
                          padding: "4px 7px",
                          background: "#f0fdf4",
                          border: "1px solid #bbf7d0",
                          borderRadius: 4,
                          color: "#166534",
                          fontSize: 10,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        📏 Medir
                      </button>

                      <button
                        type="button"
                        onClick={() => onAbrirModalEvidencias?.(it)}
                        title="Anexar Fotos do Canteiro, NF-e ou Laudos Técnicos"
                        style={{
                          padding: "4px 7px",
                          background: "#f8fafc",
                          border: "1px solid #cbd5e1",
                          borderRadius: 4,
                          color: "#334155",
                          fontSize: 10,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        📎 Anexar
                      </button>

                      <button
                        type="button"
                        onClick={() => onAbrirModalPagamento?.(it)}
                        title="Efetuar Pagamento & Baixar no Contas a Pagar do ERP com FEBRABAN"
                        style={{
                          padding: "4px 7px",
                          background: "#fff7ed",
                          border: "1px solid #fed7aa",
                          borderRadius: 4,
                          color: "#c2410c",
                          fontSize: 10,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        💳 Pagar
                      </button>

                      {/* DISPARO DIRETO DE WHATSAPP PARA ESTE ITEM */}
                      <button
                        type="button"
                        onClick={() => abrirWhatsappItem(it)}
                        title="Notificar Empreiteiro ou Proprietário via WhatsApp"
                        style={{
                          padding: "4px 7px",
                          background: "#f0fdf4",
                          border: "1px solid #86efac",
                          borderRadius: 4,
                          color: "#15803d",
                          fontSize: 10,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        📲 Whats
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>

          {/* RODAPÉ CONSOLIDADO COM TOTAL GERAL DA EAP */}
          <tfoot>
            <tr
              style={{
                background: "#0f172a",
                color: "#ffffff",
                borderTop: "2px solid #ea580c",
                fontWeight: 800,
                fontSize: 13,
              }}
            >
              <td style={{ padding: "12px 14px" }}>
                <span
                  style={{
                    display: "inline-block",
                    padding: "3px 6px",
                    borderRadius: 4,
                    background: "#ea580c",
                    color: "#ffffff",
                    fontSize: 10,
                    fontWeight: 900,
                  }}
                >
                  Σ TOTAL
                </span>
              </td>
              <td style={{ padding: "12px 14px", fontFamily: "monospace", color: "#f97316" }}>1 → {totalItensN1}</td>
              <td style={{ padding: "12px 14px" }}>TOTAL GERAL CONSOLIDADO DA EAP ({obra.nome})</td>
              <td style={{ padding: "12px 14px", color: "#cbd5e1" }}>1 gl</td>
              <td style={{ padding: "12px 14px", textAlign: "right", color: "#cbd5e1" }}>—</td>
              <td style={{ padding: "12px 14px", textAlign: "right", color: "#22c55e", fontSize: 14, fontWeight: 900 }}>
                {totalOrcadoVisivel.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </td>
              {exibirPainelEvm && (
                <>
                  <td style={{ padding: "12px 14px", textAlign: "right", color: "#60a5fa", fontWeight: 800 }}>
                    {metricasEvm.va.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </td>
                  <td style={{ padding: "12px 14px", textAlign: "right", color: "#fb923c", fontWeight: 800 }}>
                    {metricasEvm.cr.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </td>
                </>
              )}
              <td style={{ padding: "12px 14px", textAlign: "center", color: "#22c55e" }}>
                {obra.percentualConcluido || 95.3}%
              </td>
              <td style={{ padding: "12px 14px", textAlign: "center", color: "#ef4444" }}>CRÍTICO</td>
              <td style={{ padding: "12px 14px", textAlign: "center", color: "#94a3b8", fontSize: 11 }}>
                Homologado CREA-MT
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* MODAL RELATÓRIO OFICIAL DE MEDIÇÃO (PADRÃO CEF / CREA-MT & IMPRESSÃO A4) */}
      {modalRelatorioPdfAberto && (
        <ModalRelatorioOficialMedicao
          obra={obra}
          onFechar={() => setModalRelatorioPdfAberto(false)}
          onAbrirWhatsapp={() => {
            setModalRelatorioPdfAberto(false);
            setModalWhatsappAberto(true);
          }}
        />
      )}

      {/* MODAL DISPARO WHATSAPP (AUTOMAÇÃO META CLOUD API / FORNECEDORES & PROPRIETÁRIO) */}
      {modalWhatsappAberto && (
        <ModalDisparoWhatsappObra
          obra={obra}
          itemEap={itemWhatsappSelecionado}
          onFechar={() => {
            setModalWhatsappAberto(false);
            setItemWhatsappSelecionado(null);
          }}
        />
      )}
    </div>
  );
}

import { ChevronDown, ChevronRight, Download, ExternalLink, Maximize2, Minimize2, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { obterItensEap10Niveis } from "./geradorEap10Niveis";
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

const CORES_NIVEIS: Record<number, { bg: string; border: string; text: string; label: string }> = {
  1: { bg: "#f1f5f9", border: "#cbd5e1", text: "#0f172a", label: "N1 Empreendimento" },
  2: { bg: "#faf5ff", border: "#e9d5ff", text: "#6b21a8", label: "N2 Macro-Fase" },
  3: { bg: "#eef2ff", border: "#c7d2fe", text: "#3730a3", label: "N3 Sub-Fase" },
  4: { bg: "#eff6ff", border: "#bfdbfe", text: "#1d4ed8", label: "N4 Especialidade NBR" },
  5: { bg: "#ecfeff", border: "#a5f3fc", text: "#0e7490", label: "N5 Pacote de Trabalho" },
  6: { bg: "#f0fdf4", border: "#bbf7d0", text: "#15803d", label: "N6 Serviço SINAPI" },
  7: { bg: "#f0f9ff", border: "#bae6fd", text: "#0369a1", label: "N7 Etapa Executiva" },
  8: { bg: "#fff7ed", border: "#fed7aa", text: "#c2410c", label: "N8 Insumo Composição" },
  9: { bg: "#fff1f2", border: "#fecdd3", text: "#be123c", label: "N9 Controle & Laudo" },
  10: { bg: "#ecfdf5", border: "#a7f3d0", text: "#047857", label: "N10 Contas a Pagar / NF" },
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

  // Nível máximo visível (1 a 10)
  const [nivelMaximo, setNivelMaximo] = useState<number>(10);
  const [busca, setBusca] = useState<string>("");
  const [somenteCriticos, setSomenteCriticos] = useState<boolean>(false);
  const [itensRecolhidos, setItensRecolhidos] = useState<Record<string, boolean>>({});

  // Alterna recolhimento de um nó
  const toggleRecolher = (id: string) => {
    setItensRecolhidos((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const explodirTudo10 = () => {
    setNivelMaximo(10);
    setItensRecolhidos({});
  };

  const recolherNivel1 = () => {
    setNivelMaximo(1);
    setItensRecolhidos({});
  };

  // Itens filtrados
  const itensVisiveis = useMemo(() => {
    return todosItens.filter((item) => {
      if (item.nivel > nivelMaximo) return false;
      if (somenteCriticos && !item.caminhoCritico) return false;
      if (busca.trim()) {
        const termo = busca.toLowerCase();
        const bateu =
          item.codigo.toLowerCase().includes(termo) ||
          item.titulo.toLowerCase().includes(termo) ||
          item.descricao.toLowerCase().includes(termo) ||
          item.detalhesExtras?.normaAbnt?.toLowerCase().includes(termo) ||
          item.detalhesExtras?.fornecedorHomologadoMt?.toLowerCase().includes(termo) ||
          item.detalhesExtras?.notaFiscal?.toLowerCase().includes(termo) ||
          item.detalhesExtras?.ordemCompra?.toLowerCase().includes(termo) ||
          item.detalhesExtras?.laudoTecnico?.toLowerCase().includes(termo);
        if (!bateu) return false;
      }
      return true;
    });
  }, [todosItens, nivelMaximo, somenteCriticos, busca]);

  const totalPorNivel = useMemo(() => {
    const contagem: Record<number, number> = {};
    for (let i = 1; i <= 10; i++) contagem[i] = 0;
    for (const it of todosItens) contagem[it.nivel] = (contagem[it.nivel] || 0) + 1;
    return contagem;
  }, [todosItens]);

  // Exportar CSV
  const exportarCsv = () => {
    const cabecalho =
      "Nível;Código;Título;Categoria;Unidade;Quantidade;Preço Unitário;Preço Total;Avanço;CPM;Status;Fornecedor;Documento\n";
    const linhas = itensVisiveis.map((it) => {
      return `${it.nivel};"${it.codigo}";"${it.titulo.replace(/"/g, '""')}";"${it.categoriaTipo}";"${it.unidade || ""}";${it.quantidade || ""};${it.precoUnitario || ""};${it.precoTotal || ""};${it.avancoPct}%;${it.caminhoCritico ? "SIM" : "NÃO"};"${it.status}";"${it.detalhesExtras?.fornecedorHomologadoMt || ""}";"${it.detalhesExtras?.notaFiscal || it.detalhesExtras?.ordemCompra || ""}"`;
    });
    const blob = new Blob([cabecalho + linhas.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `EAP_10_Niveis_${obra.nome.replace(/\s+/g, "_")}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* CABEÇALHO MINIMALISTA E EXECUTIVO (SEM FAIXA AZUL ESCURA) */}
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
                EAP & EXPLOSÃO EM ATÉ 10 NÍVEIS
              </span>
              <span style={{ fontSize: 13, color: "#64748b", fontWeight: 600 }}>
                {obra.nome} · ART {obra.artNumero || "ART-MT-2026-006204"}
              </span>
            </div>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "#0f172a" }}>
              Desdobramento Hierárquico Completo da Obra (Nível 1 ao 10)
            </h2>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "#64748b" }}>
              Do empreendimento global até a nota fiscal, pedido de compra e baixa no contas a pagar.
            </p>
          </div>

          {/* BOTÕES DE CONTROLE: TELA CHEIA, NOVA GUIA, EXPORTAR */}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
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
              Abrir em Nova Guia (Tela Cheia)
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

        {/* CONTROLE SELETOR DE NÍVEL (1 a 10) */}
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
            <span style={{ fontSize: 12, fontWeight: 800, color: "#334155" }}>Profundidade da EAP:</span>
            <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => {
                const ativo = nivelMaximo >= n;
                const selecionadoExato = nivelMaximo === n;
                const info = CORES_NIVEIS[n]!;
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setNivelMaximo(n)}
                    title={`Exibir até o Nível ${n} (${info.label}) - ${totalPorNivel[n]} itens`}
                    style={{
                      padding: "5px 10px",
                      borderRadius: 6,
                      fontSize: 11,
                      fontWeight: selecionadoExato ? 800 : 600,
                      border: selecionadoExato
                        ? `2px solid ${info.text}`
                        : ativo
                          ? `1px solid ${info.border}`
                          : "1px solid #e2e8f0",
                      background: selecionadoExato ? info.bg : ativo ? "#ffffff" : "#f8fafc",
                      color: selecionadoExato ? info.text : ativo ? "#334155" : "#94a3b8",
                      cursor: "pointer",
                      transition: "all 0.1s ease",
                    }}
                  >
                    N{n} <span style={{ fontSize: 9, opacity: 0.8 }}>({totalPorNivel[n]})</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              onClick={explodirTudo10}
              style={{
                padding: "6px 12px",
                borderRadius: 6,
                background: "#e0531a",
                border: "none",
                color: "#ffffff",
                fontSize: 12,
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              ⚡ Explodir Tudo (10 Níveis)
            </button>
            <button
              type="button"
              onClick={recolherNivel1}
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
              Recolher (Nível 1)
            </button>
          </div>
        </div>
      </div>

      {/* BARRA DE FILTROS E BUSCA */}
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
            placeholder="Buscar por código, serviço, insumo, norma ABNT, fornecedor ou nota fiscal..."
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

        <label
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            fontSize: 13,
            fontWeight: 700,
            color: "#b91c1c",
            cursor: "pointer",
          }}
        >
          <input type="checkbox" checked={somenteCriticos} onChange={(e) => setSomenteCriticos(e.target.checked)} />
          Apenas Caminho Crítico (CPM)
        </label>

        <div style={{ fontSize: 12, color: "#64748b" }}>
          Exibindo <strong>{itensVisiveis.length}</strong> de {todosItens.length} itens da EAP
        </div>
      </div>

      {/* TABELA HIERÁRQUICA DOS 10 NÍVEIS */}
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
              <th style={{ padding: "12px 14px", width: 90 }}>Nível</th>
              <th style={{ padding: "12px 14px", width: 110 }}>Código</th>
              <th style={{ padding: "12px 14px" }}>Item da Estrutura Analítica (EAP N1 → N10)</th>
              <th style={{ padding: "12px 14px", width: 100 }}>Qtd / Unid</th>
              <th style={{ padding: "12px 14px", width: 110, textAlign: "right" }}>Preço Unit.</th>
              <th style={{ padding: "12px 14px", width: 120, textAlign: "right" }}>Total Orçado</th>
              <th style={{ padding: "12px 14px", width: 85, textAlign: "center" }}>Avanço</th>
              <th style={{ padding: "12px 14px", width: 70, textAlign: "center" }}>CPM</th>
              <th style={{ padding: "12px 14px", width: 190, textAlign: "center" }}>Ações Rápidas</th>
            </tr>
          </thead>
          <tbody>
            {itensVisiveis.map((it) => {
              const cor = CORES_NIVEIS[it.nivel] || CORES_NIVEIS[1]!;
              const recuoPx = (it.nivel - 1) * 16;
              const ehPai = todosItens.some((filho) => filho.parentId === it.id);
              const recolhido = !!itensRecolhidos[it.id];

              return (
                <tr
                  key={it.id}
                  style={{
                    borderBottom: "1px solid #f1f5f9",
                    background: it.nivel === 1 ? "#fafaf9" : it.nivel === 2 ? "#fdfcff" : "#ffffff",
                    transition: "background 0.1s ease",
                  }}
                >
                  {/* BADGE DE NÍVEL */}
                  <td style={{ padding: "10px 14px" }}>
                    <span
                      style={{
                        display: "inline-block",
                        padding: "2px 6px",
                        borderRadius: 4,
                        fontSize: 10,
                        fontWeight: 800,
                        background: cor.bg,
                        border: `1px solid ${cor.border}`,
                        color: cor.text,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {cor.label.split(" ")[0]}
                    </span>
                  </td>

                  {/* CÓDIGO */}
                  <td style={{ padding: "10px 14px", fontFamily: "monospace", fontWeight: 700, color: "#334155" }}>
                    {it.codigo}
                  </td>

                  {/* TÍTULO E DETALHES COM INDENTAÇÃO HIERÁRQUICA */}
                  <td style={{ padding: "10px 14px" }}>
                    <div style={{ paddingLeft: recuoPx, display: "flex", alignItems: "flex-start", gap: 6 }}>
                      {ehPai && (
                        <button
                          type="button"
                          onClick={() => toggleRecolher(it.id)}
                          style={{
                            background: "transparent",
                            border: "none",
                            padding: 0,
                            cursor: "pointer",
                            color: "#64748b",
                            marginTop: 2,
                          }}
                        >
                          {recolhido ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                        </button>
                      )}
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <strong
                            style={{
                              fontSize: it.nivel <= 2 ? 14 : it.nivel <= 5 ? 13 : 12,
                              color: it.nivel <= 2 ? "#0f172a" : "#1e293b",
                            }}
                          >
                            {it.titulo}
                          </strong>
                          {it.detalhesExtras?.curvaAbc && (
                            <span
                              style={{
                                fontSize: 9,
                                fontWeight: 800,
                                padding: "1px 4px",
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
                              Curva {it.detalhesExtras.curvaAbc}
                            </span>
                          )}
                        </div>

                        <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>{it.descricao}</div>

                        {/* DETALHES ESPECÍFICOS DE ENGENHARIA E FINANCEIRO */}
                        {(it.detalhesExtras?.fornecedorHomologadoMt ||
                          it.detalhesExtras?.normaAbnt ||
                          it.detalhesExtras?.notaFiscal ||
                          it.detalhesExtras?.autenticacaoBancaria) && (
                          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 4, fontSize: 10 }}>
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

                  {/* PREÇO TOTAL */}
                  <td style={{ padding: "10px 14px", textAlign: "right", fontWeight: 700, color: "#0f172a" }}>
                    {it.precoTotal !== undefined && it.precoTotal > 0
                      ? it.precoTotal.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
                      : "—"}
                  </td>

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
                        title="Atividade sem folga no Caminho Crítico"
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

                  {/* AÇÕES DIRETAS (MEDIÇÃO, EVIDÊNCIA, PAGAR & BAIXAR) */}
                  <td style={{ padding: "10px 14px", textAlign: "center" }}>
                    <div style={{ display: "flex", gap: 4, justifyContent: "center" }}>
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
                        title="Anexar Fotos do Canteiro ou Laudos Técnicos"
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
                        title="Efetuar Pagamento & Baixar no Contas a Pagar do ERP"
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
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

import { Check, ChevronLeft, ChevronRight, Download, Plus, Search, Sparkles, X } from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import { buscarCatalogo, type ItemCatalogoFiscal } from "../lib/catalogoObras";
import { decomporTributosMaoDeObra, type ServicoResolve, salvarOuCriarServico } from "../lib/catalogoServicosStorage";
import { reais } from "../lib/formato";
import { carregarSinapiResolve, type ReferenciaSinapiResolve, sinapiParaItemCatalogo } from "../lib/resolveApi";

interface PainelCatalogoGeralProps {
  onNotificar?: (msg: string) => void;
  onVoltarParaHomologados?: () => void;
}

export default function PainelCatalogoGeralObrasErpKytto({
  onNotificar,
  onVoltarParaHomologados,
}: PainelCatalogoGeralProps) {
  const [itens, setItens] = useState<ItemCatalogoFiscal[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState("");
  const [filtroTipo, setFiltroTipo] = useState<"todos" | "servico" | "material">("todos");
  const [pagina, setPagina] = useState(1);
  const ITENS_POR_PAGINA = 25;

  // Modal para promover/adicionar ao catálogo ativo da Resolve
  const [itemPromovendo, setItemPromovendo] = useState<ItemCatalogoFiscal | null>(null);
  const [precoPromocao, setPrecoPromocao] = useState<number>(0);
  const [tipoPrecoPromocao, setTipoPrecoPromocao] = useState<ServicoResolve["tipoPreco"]>("fixo");
  const [destaquePromocao, setDestaquePromocao] = useState(true);
  const [popularPromocao, setPopularPromocao] = useState(false);
  const [tempoEstimadoPromocao, setTempoEstimadoPromocao] = useState("2h");

  // Tabela SINAPI vigente gravada no servidor (mês e fonte); sem carga, a lista fica vazia e a tela diz isso.
  const [referencia, setReferencia] = useState<ReferenciaSinapiResolve | null>(null);
  useEffect(() => {
    const controle = new AbortController();
    setCarregando(true);
    carregarSinapiResolve(controle.signal)
      .then(({ referencia: ref, itens: lista }) => {
        setReferencia(ref);
        setItens(ref ? lista.map((i) => sinapiParaItemCatalogo(i, ref)) : []);
      })
      .catch(() => setItens([]))
      .finally(() => {
        if (!controle.signal.aborted) setCarregando(false);
      });
    return () => controle.abort();
  }, []);

  // Busca e filtragem
  const itensFiltrados = useMemo(() => {
    if (itens.length === 0) return [];
    if (!busca.trim()) {
      if (filtroTipo === "todos") return itens;
      return itens.filter((it) => it.tipo === filtroTipo);
    }
    const resultados = buscarCatalogo(itens, busca, {
      tipo: filtroTipo,
      limite: 500,
    });
    return resultados.map((r) => r.item);
  }, [itens, busca, filtroTipo]);

  // Paginação
  const totalPaginas = Math.ceil(itensFiltrados.length / ITENS_POR_PAGINA) || 1;
  const itensPaginaAtual = useMemo(() => {
    const inicio = (pagina - 1) * ITENS_POR_PAGINA;
    return itensFiltrados.slice(inicio, inicio + ITENS_POR_PAGINA);
  }, [itensFiltrados, pagina]);

  // Abrir modal de promoção
  const abrirPromocao = (item: ItemCatalogoFiscal) => {
    setItemPromovendo(item);
    setPrecoPromocao(item.preco > 0 ? item.preco : 120);
    setTipoPrecoPromocao(item.tipo === "servico" ? "fixo" : "a_partir");
    setDestaquePromocao(true);
    setPopularPromocao(false);
    setTempoEstimadoPromocao(item.tipo === "servico" ? "2h" : "Pronta-entrega");
  };

  // Confirmar adição ao catálogo oficial
  const confirmarPromocao = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemPromovendo) return;

    const isServico = itemPromovendo.tipo === "servico";
    const novoServico: ServicoResolve = {
      id: `srv-${itemPromovendo.cod.toLowerCase().replace(/[^a-z0-9]/g, "-")}-${Date.now().toString().slice(-4)}`,
      categoria: isServico ? "sinapi_obras" : "sinapi_materiais",
      categoriaNome: itemPromovendo.cat || (isServico ? "Obras e Reformas SINAPI" : "Materiais de Construção"),
      titulo: itemPromovendo.desc,
      descricao:
        itemPromovendo.especificacao ||
        `Serviço homologado para Tangará da Serra MT com emissão de NFS-e (ISSQN 2% TGA) e garantia 90 dias.`,
      incluso: [
        "Mão de obra especializada com certificação técnica e EPI",
        `Tributação: ISSQN ${itemPromovendo.issqn}% Tangará da Serra (LC 116/03: ${itemPromovendo.lc116 || "07.02"})`,
        `Classificação Fiscal: NCM ${itemPromovendo.ncm} · CFOP ${itemPromovendo.cfop}`,
        "Termo de garantia de 90 dias e emissão de nota fiscal municipal",
      ],
      tempoEstimado: tempoEstimadoPromocao.trim() || "2h",
      preco: Number(precoPromocao) || 120,
      tipoPreco: tipoPrecoPromocao,
      destaque: destaquePromocao,
      popular: popularPromocao,
      ncm: itemPromovendo.ncm,
      lc116: itemPromovendo.lc116 || "07.02",
      cnae: itemPromovendo.cnae || "4321-5/00",
      cfop: itemPromovendo.cfop || "5.933",
      issqn: itemPromovendo.issqn || 2.0,
      unidade: itemPromovendo.un,
      codigoFiscal: itemPromovendo.cod,
      origemTipo: isServico ? "sinapi_servico" : "sinapi_material",
      tags: itemPromovendo.tags || [itemPromovendo.cod, itemPromovendo.cat, "obra", "reparo"],
      garantiaDias: 90,
      status: "ATIVO",
      atualizadoEm: "Recém importado do acervo nacional",
    };

    salvarOuCriarServico(novoServico);
    onNotificar?.(`✓ "${itemPromovendo.desc.slice(0, 45)}..." adicionado ao Catálogo Ativo da Resolve!`);
    setItemPromovendo(null);
  };

  // Exportar dados filtrados para CSV
  const exportarCsvAcervo = () => {
    const cabecalho = "COD;TIPO;CATEGORIA;DESCRICAO;UN;PRECO;NCM;LC116;CNAE;ISSQN;CFOP;CONTA_CONTABIL\n";
    const linhas = itensFiltrados
      .slice(0, 1000)
      .map(
        (it) =>
          `"${it.cod}";"${it.tipo}";"${it.cat}";"${it.desc.replace(/"/g, '""')}";"${it.un}";"${it.preco}";"${it.ncm}";"${it.lc116 || ""}";"${it.cnae || ""}";"${it.issqn || ""}";"${it.cfop || ""}";"${it.conta || ""}"`,
      )
      .join("\n");
    const blob = new Blob([`\uFEFF${cabecalho}${linhas}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `referencia_sinapi_${referencia?.mes ?? "sem-carga"}_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onNotificar?.("Exportados até 1.000 itens do acervo para CSV!");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* BARRA SUPERIOR DE INFORMAÇÕES DO ACERVO */}
      <div
        style={{
          background: "#091e3a",
          color: "#ffffff",
          borderRadius: 12,
          padding: "20px 24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
            <span
              style={{
                background: "#0284c7",
                color: "#ffffff",
                padding: "3px 8px",
                borderRadius: 4,
                fontSize: 11,
                fontWeight: 800,
              }}
            >
              REFERÊNCIA SINAPI GRAVADA PELA EQUIPE
            </span>
            <span style={{ color: "#93c5fd", fontSize: 12 }}>
              {referencia
                ? `${referencia.uf} ${referencia.mes} · fonte: ${referencia.fonte}`
                : "Nenhuma tabela carregada ainda"}
            </span>
          </div>
          <h2 style={{ fontSize: 20, fontWeight: 800, margin: "0 0 4px" }}>
            Catálogo Geral de Obras, Serviços & Insumos ({itens.length.toLocaleString("pt-BR")} itens)
          </h2>
          <p style={{ margin: 0, color: "#cbd5e1", fontSize: 13, maxWidth: 820 }}>
            {referencia
              ? `Tabela SINAPI ${referencia.uf} de ${referencia.mes}: ${referencia.composicoes.toLocaleString("pt-BR")} composições e ${referencia.insumos.toLocaleString("pt-BR")} insumos, carregada em ${new Date(referencia.carregadaEm).toLocaleDateString("pt-BR")}.`
              : "A equipe ainda não carregou a tabela SINAPI do mês (Resolve > Catálogo > Referência SINAPI)."}
          </p>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {onVoltarParaHomologados && (
            <button
              type="button"
              onClick={onVoltarParaHomologados}
              style={{
                background: "#ffffff",
                color: "#091e3a",
                border: "none",
                borderRadius: 8,
                padding: "8px 16px",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <ChevronLeft size={14} />
              Voltar aos Homologados (44)
            </button>
          )}
          <button
            type="button"
            onClick={exportarCsvAcervo}
            style={{
              background: "#1e293b",
              color: "#ffffff",
              border: "1px solid #334155",
              borderRadius: 8,
              padding: "8px 14px",
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Download size={14} />
            Exportar CSV
          </button>
        </div>
      </div>

      {/* BARRA DE FILTROS E BUSCA */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          padding: "16px 20px",
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ position: "relative", flex: 1, minWidth: 280 }}>
            <Search
              size={16}
              style={{
                position: "absolute",
                left: 12,
                top: "50%",
                transform: "translateY(-50%)",
                color: "#94a3b8",
              }}
            />
            <input
              type="text"
              value={busca}
              onChange={(e) => {
                setBusca(e.target.value);
                setPagina(1);
              }}
              placeholder="Buscar por descrição, código SINAPI, NCM, LC 116 ou categoria (ex: chuveiro, bomba, vazamento, disjuntor, telhado)..."
              style={{
                width: "100%",
                boxSizing: "border-box",
                padding: "9px 12px 9px 36px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                fontSize: 13,
                outline: "none",
              }}
            />
            {busca && (
              <button
                type="button"
                onClick={() => setBusca("")}
                style={{
                  position: "absolute",
                  right: 10,
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  color: "#94a3b8",
                }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Filtro por Tipo */}
          <div style={{ display: "flex", gap: 6 }}>
            {[
              { id: "todos", label: "Todos os Itens" },
              { id: "servico", label: "🛠️ Mão de Obra / Serviços" },
              { id: "material", label: "📦 Insumos & Materiais" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setFiltroTipo(t.id as "todos" | "servico" | "material");
                  setPagina(1);
                }}
                style={{
                  padding: "8px 14px",
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: filtroTipo === t.id ? 800 : 600,
                  background: filtroTipo === t.id ? "#0284c7" : "#f1f5f9",
                  color: filtroTipo === t.id ? "#ffffff" : "#475569",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Indicadores de status da busca */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: 12,
            color: "#64748b",
          }}
        >
          <div>
            {carregando ? (
              <span>Carregando a tabela SINAPI gravada...</span>
            ) : (
              <span>
                Exibindo <strong>{itensFiltrados.length.toLocaleString("pt-BR")}</strong> itens encontrados · Página{" "}
                <strong>{pagina}</strong> de <strong>{totalPaginas}</strong>
              </span>
            )}
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <button
              type="button"
              disabled={pagina <= 1}
              onClick={() => setPagina((p) => Math.max(1, p - 1))}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 4,
                padding: "4px 8px",
                borderRadius: 4,
                border: "1px solid #cbd5e1",
                background: pagina <= 1 ? "#f1f5f9" : "#ffffff",
                cursor: pagina <= 1 ? "not-allowed" : "pointer",
                fontSize: 11,
              }}
            >
              <ChevronLeft size={12} /> Anterior
            </button>
            <span>
              {pagina} / {totalPaginas}
            </span>
            <button
              type="button"
              disabled={pagina >= totalPaginas}
              onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 4,
                padding: "4px 8px",
                borderRadius: 4,
                border: "1px solid #cbd5e1",
                background: pagina >= totalPaginas ? "#f1f5f9" : "#ffffff",
                cursor: pagina >= totalPaginas ? "not-allowed" : "pointer",
                fontSize: 11,
              }}
            >
              Próxima <ChevronRight size={12} />
            </button>
          </div>
        </div>
      </div>

      {/* TABELA DE RESULTADOS */}
      <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 12 }}>
            <thead>
              <tr style={{ background: "#f8fafc", color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>
                <th style={{ padding: "10px 14px" }}>CÓDIGO / TIPO</th>
                <th style={{ padding: "10px 14px", minWidth: 280 }}>DESCRIÇÃO COMPLETA DA OBRA / INSUMO</th>
                <th style={{ padding: "10px 14px" }}>CATEGORIA</th>
                <th style={{ padding: "10px 14px" }}>UN</th>
                <th style={{ padding: "10px 14px", textAlign: "right" }}>PREÇO BASE</th>
                <th style={{ padding: "10px 14px" }}>DADOS FISCAIS TGA</th>
                <th style={{ padding: "10px 14px", textAlign: "center" }}>AÇÕES</th>
              </tr>
            </thead>
            <tbody>
              {carregando ? (
                <tr>
                  <td colSpan={7} style={{ padding: "40px", textAlign: "center", color: "#64748b" }}>
                    Carregando a tabela SINAPI gravada...
                  </td>
                </tr>
              ) : itensPaginaAtual.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: "40px", textAlign: "center", color: "#64748b" }}>
                    Nenhum item encontrado com o termo "{busca}". Tente outra palavra-chave ou limpe os filtros.
                  </td>
                </tr>
              ) : (
                itensPaginaAtual.map((it) => {
                  const isServico = it.tipo === "servico";
                  return (
                    <tr
                      key={it.id || it.cod}
                      style={{
                        borderBottom: "1px solid #f1f5f9",
                        transition: "background 0.15s ease",
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = "#f8fafc")}
                      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                    >
                      {/* Código e Tipo */}
                      <td style={{ padding: "10px 14px", verticalAlign: "top" }}>
                        <div style={{ fontWeight: 800, color: "#0f172a" }}>{it.cod}</div>
                        <span
                          style={{
                            display: "inline-block",
                            marginTop: 4,
                            padding: "2px 6px",
                            borderRadius: 4,
                            fontSize: 10,
                            fontWeight: 700,
                            background: isServico ? "#FFF7ED" : "#dcfce7",
                            color: isServico ? "#0369a1" : "#15803d",
                          }}
                        >
                          {isServico ? "MÃO DE OBRA" : "MATERIAL"}
                        </span>
                      </td>

                      {/* Descrição e Especificação */}
                      <td style={{ padding: "10px 14px", verticalAlign: "top" }}>
                        <div style={{ fontWeight: 700, color: "#1e293b", fontSize: 13, marginBottom: 2 }}>
                          {it.desc}
                        </div>
                        {it.especificacao && (
                          <div style={{ color: "#64748b", fontSize: 11, lineHeight: 1.3 }}>{it.especificacao}</div>
                        )}
                        {it.tags && it.tags.length > 0 && (
                          <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 4 }}>
                            {it.tags.slice(0, 3).map((tag) => (
                              <span
                                key={tag}
                                style={{
                                  background: "#f1f5f9",
                                  color: "#64748b",
                                  fontSize: 10,
                                  padding: "1px 5px",
                                  borderRadius: 3,
                                }}
                              >
                                #{tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>

                      {/* Categoria */}
                      <td style={{ padding: "10px 14px", verticalAlign: "top", color: "#475569", fontWeight: 600 }}>
                        {it.cat}
                      </td>

                      {/* Unidade */}
                      <td style={{ padding: "10px 14px", verticalAlign: "top" }}>
                        <span
                          style={{
                            padding: "2px 6px",
                            borderRadius: 4,
                            background: "#f8fafc",
                            border: "1px solid #e2e8f0",
                            fontWeight: 700,
                            fontSize: 11,
                          }}
                        >
                          {it.un}
                        </span>
                      </td>

                      {/* Preço Base */}
                      <td
                        style={{ padding: "10px 14px", verticalAlign: "top", textAlign: "right", whiteSpace: "nowrap" }}
                      >
                        <div style={{ fontWeight: 800, color: "#0f172a", fontSize: 13 }}>{reais(it.preco)}</div>
                        <div style={{ fontSize: 10, color: "#16a34a" }}>Pix -5%: {reais(it.preco * 0.95)}</div>
                      </td>

                      {/* Dados Fiscais Tangará da Serra */}
                      <td style={{ padding: "10px 14px", verticalAlign: "top", fontSize: 11 }}>
                        <div>
                          <strong>NCM:</strong> {it.ncm}
                        </div>
                        {it.lc116 && (
                          <div>
                            <strong>LC 116:</strong> {it.lc116} · <strong>ISSQN TGA:</strong> {it.issqn}%
                          </div>
                        )}
                        <div>
                          <strong>CFOP:</strong> {it.cfop} · <strong>CNAE:</strong> {it.cnae}
                        </div>
                        {it.conta && (
                          <div style={{ color: "#94a3b8", fontSize: 10, marginTop: 2 }}>{it.conta.slice(0, 30)}...</div>
                        )}
                      </td>

                      {/* Ações */}
                      <td
                        style={{
                          padding: "10px 14px",
                          verticalAlign: "top",
                          textAlign: "center",
                          whiteSpace: "nowrap",
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => abrirPromocao(it)}
                          style={{
                            background: "#0284c7",
                            color: "#ffffff",
                            border: "none",
                            borderRadius: 6,
                            padding: "6px 12px",
                            fontWeight: 700,
                            fontSize: 11,
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 5,
                            boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
                          }}
                          title="Adicionar ao Catálogo Ativo da Resolve Casa Nova"
                        >
                          <Plus size={13} />
                          Ativar no ERP
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL DE PROMOÇÃO / ADIÇÃO AO CATÁLOGO ATIVO */}
      {itemPromovendo && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              maxWidth: 580,
              width: "100%",
              overflow: "hidden",
              boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)",
            }}
          >
            <div
              style={{
                background: "#091e3a",
                color: "#ffffff",
                padding: "16px 20px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Sparkles size={18} color="#38bdf8" />
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>Ativar Serviço no Catálogo Oficial Resolve</h3>
              </div>
              <button
                type="button"
                onClick={() => setItemPromovendo(null)}
                style={{ background: "transparent", border: "none", color: "#ffffff", cursor: "pointer" }}
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={confirmarPromocao}
              style={{ padding: "20px 24px", display: "flex", flexDirection: "column", gap: 16 }}
            >
              <div>
                <span
                  style={{
                    display: "inline-block",
                    padding: "2px 8px",
                    borderRadius: 4,
                    fontSize: 10,
                    fontWeight: 800,
                    background: itemPromovendo.tipo === "servico" ? "#FFF7ED" : "#dcfce7",
                    color: itemPromovendo.tipo === "servico" ? "#0369a1" : "#15803d",
                    marginBottom: 6,
                  }}
                >
                  REF: {itemPromovendo.cod} · {itemPromovendo.cat}
                </span>
                <div style={{ fontWeight: 800, color: "#0f172a", fontSize: 14 }}>{itemPromovendo.desc}</div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Preço de Venda (R$) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="0.5"
                    required
                    value={precoPromocao}
                    onChange={(e) => setPrecoPromocao(Number(e.target.value))}
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 14,
                      fontWeight: 800,
                      color: "#16a34a",
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Tempo Estimado
                  </label>
                  <input
                    type="text"
                    value={tempoEstimadoPromocao}
                    onChange={(e) => setTempoEstimadoPromocao(e.target.value)}
                    placeholder="Ex: 2h a 3h"
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />
                </div>
              </div>

              {/* Decomposição Tributária TGA Calculada */}
              {(() => {
                const dec = decomporTributosMaoDeObra(precoPromocao, itemPromovendo.issqn || 2.0);
                return (
                  <div
                    style={{
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      borderRadius: 8,
                      padding: "12px",
                      fontSize: 11,
                      display: "flex",
                      flexDirection: "column",
                      gap: 4,
                    }}
                  >
                    <div style={{ fontWeight: 700, color: "#0f172a" }}>
                      Decomposição Tributária Oficial Tangará da Serra (MT):
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "#64748b" }}>ISSQN Municipal (2% TGA · LC 116/03):</span>
                      <strong style={{ color: "#0284c7" }}>{reais(dec.issqn)}</strong>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "#64748b" }}>PIS / COFINS Estimado (CFOP {itemPromovendo.cfop}):</span>
                      <strong>{reais(dec.pisCofinsCsll)}</strong>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "#64748b" }}>Preço no Pix à Vista (-5%):</span>
                      <strong style={{ color: "#16a34a" }}>{reais(dec.descontoPix)}</strong>
                    </div>
                  </div>
                );
              })()}

              <div style={{ display: "flex", gap: 16 }}>
                <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={destaquePromocao}
                    onChange={(e) => setDestaquePromocao(e.target.checked)}
                  />
                  <span>Destaque na Loja Pública</span>
                </label>
                <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={popularPromocao}
                    onChange={(e) => setPopularPromocao(e.target.checked)}
                  />
                  <span>Mais Popular / Solicitado</span>
                </label>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => setItemPromovendo(null)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "8px 20px",
                    borderRadius: 6,
                    border: "none",
                    background: "#0284c7",
                    color: "#ffffff",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Check size={14} />
                  Confirmar e Ativar no Catálogo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

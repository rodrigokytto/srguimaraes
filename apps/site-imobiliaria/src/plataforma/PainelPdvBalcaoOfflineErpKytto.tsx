import {
  Barcode,
  CreditCard,
  DollarSign,
  Eye,
  Printer,
  QrCode,
  Receipt,
  ShoppingCart,
  Trash2,
  WifiOff,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { fetchAutenticado } from "../lib/api";
import {
  type ItemCatalogoErp,
  identificadorBipagemCatalogoErp,
  type RespostaCatalogoErp,
  selecionarItensCatalogoErpParaPdv,
} from "../lib/catalogoErpPublico";
import { reais } from "../lib/formato";
import "./PainelPdvBalcaoOfflineErpKytto.css";

interface PainelPdvBalcaoOfflineErpKyttoProps {
  empresaAtivaId?: string;
  exibirToast?: (msg: string) => void;
}

export interface ItemVendaPdv {
  id: string;
  itemId: string;
  versao: number;
  empresaId: string;
  sku: string;
  codigoBarras: string;
  descricao: string;
  quantidade: number;
  unidade: string;
  valorUnitario: number;
  valorTotal: number;
  ncm: string;
  cfop: string;
  pendenciasFiscais: string[];
}

export interface VendaPdvFinalizada {
  id: string;
  numeroVenda: string;
  numeroNfce: string;
  serie: string;
  chaveAcessoNfce: string;
  dataHora: string;
  formaPagamento: "pix_qrcode" | "cartao_credito_tef" | "cartao_debito_tef" | "dinheiro" | "crediario_proprio";
  valorTotal: number;
  troco?: number;
  modoEmissao: "online_sefaz" | "contingencia_offline";
  sincronizadoSefaz: boolean;
  itensQtd: number;
}

const FORMA_FISCAL_PDV: Record<VendaPdvFinalizada["formaPagamento"], string> = {
  pix_qrcode: "pix",
  cartao_credito_tef: "credito",
  cartao_debito_tef: "debito",
  dinheiro: "dinheiro",
  crediario_proprio: "crediario",
};

export default function PainelPdvBalcaoOfflineErpKytto({
  empresaAtivaId = "todas",
  exibirToast,
}: PainelPdvBalcaoOfflineErpKyttoProps) {
  const [catalogoErp, setCatalogoErp] = useState<ItemCatalogoErp[]>([]);
  const [catalogoCarregando, setCatalogoCarregando] = useState(false);
  const [catalogoErro, setCatalogoErro] = useState<string | null>(null);
  const [carrinho, setCarrinho] = useState<ItemVendaPdv[]>([]);
  // O histórico começa vazio: só entra a NFC-e devolvida pelo servidor (Focus NFe).
  const [historicoVendas, setHistoricoVendas] = useState<VendaPdvFinalizada[]>([]);
  const [emitindo, setEmitindo] = useState(false);
  const [buscaProduto, setBuscaProduto] = useState("");
  const [formaPagamentoSelecionada, setFormaPagamentoSelecionada] = useState<
    "pix_qrcode" | "cartao_credito_tef" | "cartao_debito_tef" | "dinheiro" | "crediario_proprio"
  >("pix_qrcode");
  const [valorRecebidoDinheiro, setValorRecebidoDinheiro] = useState(0);
  useEffect(() => {
    const controlador = new AbortController();
    setCatalogoCarregando(true);
    setCatalogoErro(null);
    setCatalogoErp([]);
    // Trocar a empresa nunca reaproveita itens da empresa anterior.
    setCarrinho([]);

    fetchAutenticado(`/api/erp/loja/catalogo/pdv?empresa=${encodeURIComponent(empresaAtivaId)}`, {
      signal: controlador.signal,
    })
      .then(async (resposta) => {
        const corpo = (await resposta.json().catch(() => ({}))) as Partial<RespostaCatalogoErp> & { erro?: string };
        if (!resposta.ok) throw new Error(corpo.erro || "Não foi possível carregar o catálogo do PDV.");
        if (!Array.isArray(corpo.itens)) throw new Error("Resposta inválida do catálogo do PDV.");
        return corpo.itens;
      })
      .then((itens) => {
        if (!controlador.signal.aborted) setCatalogoErp(selecionarItensCatalogoErpParaPdv(itens));
      })
      .catch((erro: unknown) => {
        if (controlador.signal.aborted) return;
        setCatalogoErp([]);
        setCatalogoErro(erro instanceof Error ? erro.message : "Não foi possível carregar o catálogo do PDV.");
      })
      .finally(() => {
        if (!controlador.signal.aborted) setCatalogoCarregando(false);
      });

    return () => controlador.abort();
  }, [empresaAtivaId]);

  const totalVendaAtual = useMemo(() => {
    return carrinho.reduce((acc, it) => acc + it.valorTotal, 0);
  }, [carrinho]);

  const trocoCalculado = useMemo(() => {
    if (formaPagamentoSelecionada === "dinheiro") {
      return Math.max(0, valorRecebidoDinheiro - totalVendaAtual);
    }
    return 0;
  }, [formaPagamentoSelecionada, valorRecebidoDinheiro, totalVendaAtual]);

  const adicionarItemAoCarrinho = (produto: ItemCatalogoErp) => {
    if (produto.pendenciasFiscais.length > 0) {
      if (exibirToast) {
        exibirToast(
          `Item não habilitado: ${produto.nome} possui pendências fiscais (${produto.pendenciasFiscais.join(", ")}).`,
        );
      }
      return;
    }

    setCarrinho((atuais) => {
      const existente = atuais.find((it) => it.itemId === produto.id);
      if (existente) {
        return atuais.map((it) =>
          it.itemId === produto.id
            ? {
                ...it,
                quantidade: it.quantidade + 1,
                valorTotal: (it.quantidade + 1) * it.valorUnitario,
              }
            : it,
        );
      }
      const codigoBipagem = identificadorBipagemCatalogoErp(produto);
      return [
        ...atuais,
        {
          // A identidade da linha vem do item ERP, nunca do código de barras (que pode estar vazio).
          id: produto.id,
          itemId: produto.id,
          versao: produto.versao,
          empresaId: produto.empresaId,
          sku: produto.sku,
          codigoBarras: codigoBipagem,
          descricao: produto.nome,
          quantidade: 1,
          unidade: produto.unidade,
          valorUnitario: produto.preco,
          valorTotal: produto.preco,
          ncm: "",
          cfop: "",
          pendenciasFiscais: [...produto.pendenciasFiscais],
        },
      ];
    });
    setBuscaProduto("");
    if (exibirToast) exibirToast(`Item selecionado: ${produto.nome}`);
  };

  const removerItem = (id: string) => {
    setCarrinho((atuais) => atuais.filter((it) => it.id !== id));
  };

  const finalizarVendaBalcaoNfce = async () => {
    if (carrinho.length === 0) {
      if (exibirToast) exibirToast("Carrinho vazio! Selecione um item do catálogo ERP.");
      return;
    }
    const itemComPendencia = carrinho.find((item) => item.pendenciasFiscais.length > 0);
    if (itemComPendencia) {
      if (exibirToast) {
        exibirToast(
          `Venda bloqueada: ${itemComPendencia.descricao} possui pendências fiscais (${itemComPendencia.pendenciasFiscais.join(", ")}).`,
        );
      }
      return;
    }
    const forma = FORMA_FISCAL_PDV[formaPagamentoSelecionada];
    const valorPago =
      formaPagamentoSelecionada === "dinheiro" ? Math.max(valorRecebidoDinheiro, totalVendaAtual) : totalVendaAtual;
    setEmitindo(true);
    try {
      const resposta = await fetchAutenticado("/api/erp/fiscal/pdv/nfce", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          chave: `pdv-${crypto.randomUUID()}`,
          itens: carrinho.map((it) => ({ itemId: it.itemId, quantidade: it.quantidade })),
          pagamentos: [{ forma, valorCentavos: Math.round(valorPago * 100) }],
        }),
      });
      const corpo = (await resposta.json().catch(() => ({}))) as {
        erro?: string;
        nota?: {
          id: string;
          estado: string;
          numero: string | null;
          serie: string | null;
          chaveAcesso: string | null;
          mensagem: string | null;
          criadoEm: string;
        };
      };
      const nota = corpo.nota;
      if (!nota) {
        if (exibirToast) exibirToast(corpo.erro ?? "Não foi possível emitir a NFC-e. Nada foi alterado.");
        return;
      }
      const autorizada = nota.estado === "autorizada";
      setHistoricoVendas((atual) => [
        {
          id: nota.id,
          numeroVenda: nota.id.slice(0, 8),
          numeroNfce: nota.numero ?? "—",
          serie: nota.serie ?? "—",
          chaveAcessoNfce: nota.chaveAcesso ?? "",
          dataHora: new Date(nota.criadoEm).toLocaleString("pt-BR"),
          formaPagamento: formaPagamentoSelecionada,
          valorTotal: totalVendaAtual,
          troco: trocoCalculado || undefined,
          modoEmissao: "online_sefaz",
          sincronizadoSefaz: autorizada,
          itensQtd: carrinho.reduce((acc, it) => acc + it.quantidade, 0),
        },
        ...atual,
      ]);
      if (autorizada) setCarrinho([]);
      if (exibirToast)
        exibirToast(
          autorizada
            ? `NFC-e ${nota.numero} autorizada.`
            : `NFC-e ${nota.estado}${nota.mensagem ? `: ${nota.mensagem}` : ""}.`,
        );
    } catch {
      if (exibirToast) exibirToast("Sem conexão com o servidor: nenhuma NFC-e foi emitida.");
    } finally {
      setEmitindo(false);
    }
  };

  return (
    <div className="pdv-catalogo-erp" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* HEADER BANNER PDV BALCÃO */}
      <div
        style={{
          background: "linear-gradient(135deg, #334155 0%, #1e293b 55%, #0f172a 100%)",
          borderRadius: 14,
          padding: "24px 28px",
          color: "#ffffff",
          boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.35)",
          border: "1px solid rgba(255,255,255,0.1)",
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
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
              <span
                style={{
                  background: "rgba(251, 191, 36, 0.18)",
                  color: "#fde68a",
                  border: "1px solid rgba(253, 230, 138, 0.35)",
                  padding: "3px 10px",
                  borderRadius: 12,
                  fontSize: 11,
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <WifiOff size={12} /> CATÁLOGO ERP · EMISSÃO FISCAL INDISPONÍVEL
              </span>
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 800, margin: "0 0 6px", letterSpacing: "-0.01em" }}>
              Frente de Caixa PDV Balcão
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: "#cbd5e1", maxWidth: 840, lineHeight: 1.5 }}>
              Itens ativos e disponíveis no Catálogo ERP são carregados por empresa. A emissão fiscal depende de
              provedor homologado; selecionar cadastro não autoriza nota, cobra pagamento nem baixa estoque.
            </p>
          </div>
          <div
            style={{
              maxWidth: 330,
              background: "rgba(251, 191, 36, 0.12)",
              border: "1px solid rgba(253, 230, 138, 0.3)",
              borderRadius: 10,
              padding: "12px 14px",
              color: "#fef3c7",
              fontSize: 12,
              lineHeight: 1.45,
            }}
          >
            Emissão fiscal depende de provedor homologado; cadastro não autoriza nota.
          </div>
        </div>
      </div>

      {/* ÁREA PRINCIPAL DO PDV: 2 COLUNAS (CARRINHO / CATALOGO + FINALIZAÇÃO) */}
      <div className="pdv-catalogo-erp__layout">
        {/* COLUNA ESQUERDA: LEITOR / BUSCA & ITENS DA VENDA */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {/* BARRA DE LEITURA ÓPTICA */}
          <div
            style={{
              background: "#ffffff",
              padding: "16px 20px",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
            }}
          >
            <label
              htmlFor="pdv-busca-catalogo"
              style={{
                display: "block",
                fontSize: 12,
                fontWeight: 700,
                color: "#475569",
                marginBottom: 8,
                textTransform: "uppercase",
              }}
            >
              Bipar Código de Barras EAN-13 ou Buscar Produto (F2)
            </label>
            <div style={{ display: "flex", gap: 10 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  flex: 1,
                  background: "#f8fafc",
                  border: "2px solid #0284c7",
                  borderRadius: 8,
                  padding: "0 12px",
                }}
              >
                <Barcode size={20} color="#0284c7" />
                <input
                  id="pdv-busca-catalogo"
                  type="text"
                  placeholder="Ex: 7891234560012 ou digite 'cimento', 'tinta'..."
                  value={buscaProduto}
                  onChange={(e) => setBuscaProduto(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "12px 0",
                    border: "none",
                    outline: "none",
                    background: "transparent",
                    fontSize: 14,
                    fontWeight: 600,
                    color: "#0f172a",
                  }}
                />
              </div>
            </div>

            {/* SUGESTÕES DO CATÁLOGO ERP */}
            {buscaProduto && (
              <div
                style={{
                  marginTop: 10,
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  maxHeight: 220,
                  overflowY: "auto",
                }}
              >
                {catalogoCarregando ? (
                  <div style={{ padding: 14, color: "#64748b", fontSize: 12 }}>Carregando catálogo ERP…</div>
                ) : catalogoErro ? (
                  <div style={{ padding: 14, color: "#b91c1c", fontSize: 12 }}>
                    Catálogo ERP indisponível: {catalogoErro}
                  </div>
                ) : catalogoErp.length === 0 ? (
                  <div style={{ padding: 14, color: "#64748b", fontSize: 12 }}>
                    Nenhuma mercadoria ativa e disponível no Catálogo ERP para esta empresa.
                  </div>
                ) : (
                  catalogoErp
                    .filter((p) => {
                      const consulta = buscaProduto.toLowerCase().trim();
                      const codigoBarras = (p.codigoBarras || "").toLowerCase();
                      return (
                        (p.nome || "").toLowerCase().includes(consulta) ||
                        (p.sku || "").toLowerCase().includes(consulta) ||
                        codigoBarras.includes(consulta)
                      );
                    })
                    .map((p) => {
                      const pendente = p.pendenciasFiscais.length > 0;
                      const codigo = identificadorBipagemCatalogoErp(p);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          disabled={pendente}
                          onClick={() => adicionarItemAoCarrinho(p)}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            padding: "8px 12px",
                            borderRadius: 6,
                            background: pendente ? "#fff7ed" : "#f1f5f9",
                            border: pendente ? "1px solid #fed7aa" : "none",
                            cursor: pendente ? "not-allowed" : "pointer",
                            textAlign: "left",
                            opacity: pendente ? 0.78 : 1,
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 13, color: "#0f172a" }}>{p.nome}</div>
                            <div style={{ fontSize: 11, color: pendente ? "#c2410c" : "#64748b" }}>
                              {codigo ? `Código/SKU: ${codigo}` : `SKU: ${p.sku || "não informado"}`} · Unidade:{" "}
                              {p.unidade}
                              {pendente ? ` · Bloqueado: ${p.pendenciasFiscais.join(", ")}` : ""}
                            </div>
                          </div>
                          <div style={{ fontWeight: 800, color: pendente ? "#c2410c" : "#15803d", fontSize: 13 }}>
                            {pendente ? "Pendente" : reais(p.preco)}
                          </div>
                        </button>
                      );
                    })
                )}
              </div>
            )}
          </div>

          {/* LISTA DE ITENS BIPADOS NO CARRINHO */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              overflow: "hidden",
              boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
            }}
          >
            <div
              style={{
                padding: "12px 18px",
                background: "#f8fafc",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ fontWeight: 800, color: "#0f172a", fontSize: 13 }}>
                ITENS DA VENDA ({carrinho.reduce((a, b) => a + b.quantidade, 0)} unidades)
              </span>
              {carrinho.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCarrinho([])}
                  style={{
                    background: "transparent",
                    border: "none",
                    color: "#dc2626",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <Trash2 size={13} /> Limpar Carrinho
                </button>
              )}
            </div>

            {carrinho.length === 0 ? (
              <div style={{ padding: 40, textAlign: "center", color: "#94a3b8" }}>
                <ShoppingCart size={40} style={{ opacity: 0.4, marginBottom: 8 }} />
                <div style={{ fontWeight: 700, fontSize: 14 }}>Carrinho vazio</div>
                <div style={{ fontSize: 12 }}>Bipe o leitor ou busque um item para iniciar o atendimento.</div>
              </div>
            ) : (
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, textAlign: "left" }}>
                <thead>
                  <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
                    <th style={{ padding: "10px 14px", fontWeight: 700 }}>DESCRIÇÃO DO PRODUTO</th>
                    <th style={{ padding: "10px 14px", fontWeight: 700, textAlign: "center" }}>QTD</th>
                    <th style={{ padding: "10px 14px", fontWeight: 700, textAlign: "right" }}>UNITÁRIO</th>
                    <th style={{ padding: "10px 14px", fontWeight: 700, textAlign: "right" }}>TOTAL</th>
                    <th style={{ padding: "10px 14px", fontWeight: 700, textAlign: "center" }}>AÇÃO</th>
                  </tr>
                </thead>
                <tbody>
                  {carrinho.map((it) => (
                    <tr key={it.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "12px 14px" }}>
                        <div style={{ fontWeight: 700, color: "#0f172a" }}>{it.descricao}</div>
                        <div style={{ fontSize: 11, color: "#64748b" }}>
                          {it.codigoBarras ? `Código/SKU: ${it.codigoBarras}` : `SKU: ${it.sku || "não informado"}`} ·
                          Empresa: {it.empresaId} · Versão: {it.versao}
                        </div>
                      </td>
                      <td style={{ padding: "12px 14px", textAlign: "center", fontWeight: 700 }}>
                        {it.quantidade} {it.unidade}
                      </td>
                      <td style={{ padding: "12px 14px", textAlign: "right", color: "#334155" }}>
                        {reais(it.valorUnitario)}
                      </td>
                      <td style={{ padding: "12px 14px", textAlign: "right", fontWeight: 800, color: "#0f172a" }}>
                        {reais(it.valorTotal)}
                      </td>
                      <td style={{ padding: "12px 14px", textAlign: "center" }}>
                        <button
                          type="button"
                          onClick={() => removerItem(it.id)}
                          style={{
                            background: "transparent",
                            border: "none",
                            color: "#ef4444",
                            cursor: "pointer",
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* COLUNA DIREITA: PAGAMENTO & TOTALIZADOR BALCÃO */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              padding: "20px 22px",
              boxShadow: "0 2px 6px rgba(0,0,0,0.04)",
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                Total do Atendimento
              </div>
              <div style={{ fontSize: 32, fontWeight: 900, color: "#0f172a", marginTop: 2 }}>
                {reais(totalVendaAtual)}
              </div>
            </div>

            {/* SELEÇÃO DO MEIO DE PAGAMENTO */}
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 8 }}>
                FORMA DE PAGAMENTO BALCÃO
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {[
                  { id: "pix_qrcode", label: "Pix QR Code Bacen", icon: QrCode },
                  { id: "cartao_credito_tef", label: "Crédito (TEF)", icon: CreditCard },
                  { id: "cartao_debito_tef", label: "Débito (TEF)", icon: CreditCard },
                  { id: "dinheiro", label: "Dinheiro / Espécie", icon: DollarSign },
                  { id: "crediario_proprio", label: "Carnê Guimarães", icon: Receipt },
                ].map((fp) => {
                  const Icon = fp.icon;
                  const selecionado = formaPagamentoSelecionada === fp.id;
                  return (
                    <button
                      key={fp.id}
                      type="button"
                      onClick={() => setFormaPagamentoSelecionada(fp.id as typeof formaPagamentoSelecionada)}
                      style={{
                        padding: "10px 12px",
                        borderRadius: 8,
                        border: selecionado ? "2px solid #0284c7" : "1px solid #cbd5e1",
                        background: selecionado ? "#f0f9ff" : "#ffffff",
                        color: selecionado ? "#0369a1" : "#334155",
                        fontWeight: 700,
                        fontSize: 12,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        textAlign: "left",
                      }}
                    >
                      <Icon size={16} />
                      {fp.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* CAMPO DE TROCO SE DINHEIRO */}
            {formaPagamentoSelecionada === "dinheiro" && (
              <div
                style={{
                  background: "#f8fafc",
                  padding: "12px 14px",
                  borderRadius: 8,
                  border: "1px solid #e2e8f0",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#475569" }}>Valor Recebido (R$):</label>
                  <input
                    type="number"
                    value={valorRecebidoDinheiro}
                    onChange={(e) => setValorRecebidoDinheiro(Number(e.target.value))}
                    style={{
                      width: 100,
                      padding: "6px 8px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      textAlign: "right",
                      fontWeight: 700,
                      fontSize: 14,
                    }}
                  />
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginTop: 8,
                    fontWeight: 800,
                    color: "#15803d",
                    fontSize: 14,
                  }}
                >
                  <span>Troco a Devolver:</span>
                  <span>{reais(trocoCalculado)}</span>
                </div>
              </div>
            )}

            {/* BOTÃO FINALIZAR VENDA */}
            <button
              type="button"
              onClick={finalizarVendaBalcaoNfce}
              disabled={carrinho.length === 0 || emitindo}
              style={{
                width: "100%",
                background: "#64748b",
                color: "#ffffff",
                padding: "16px",
                borderRadius: 10,
                border: "none",
                fontWeight: 800,
                fontSize: 15,
                cursor: "pointer",
                boxShadow: "0 4px 14px rgba(21, 128, 61, 0.3)",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                gap: 8,
              }}
            >
              <Printer size={18} />
              FINALIZAR VENDA (EMISSÃO INDISPONÍVEL)
            </button>
          </div>

          {/* HISTÓRICO RÁPIDO DAS ÚLTIMAS VENDAS DO TURNO */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              padding: "14px 18px",
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 10 }}>
              ÚLTIMAS EMISSÕES DO CAIXA
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {historicoVendas.length === 0 ? (
                <p style={{ margin: 0, color: "#64748b", fontSize: 12 }}>Nenhuma emissão real registrada neste PDV.</p>
              ) : null}
              {historicoVendas.map((v) => (
                <div
                  key={v.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "8px 10px",
                    borderRadius: 6,
                    background: "#f8fafc",
                    fontSize: 12,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, color: "#0f172a" }}>
                      NFC-e {v.numeroNfce} · {v.numeroVenda}
                    </div>
                    <div style={{ fontSize: 10, color: "#64748b" }}>
                      {v.dataHora} · {v.modoEmissao === "contingencia_offline" ? "Contingência" : "Online SEFAZ"}
                    </div>
                  </div>
                  <div style={{ textAlign: "right", display: "flex", alignItems: "center", gap: 10 }}>
                    <div>
                      <div style={{ fontWeight: 800, color: "#15803d" }}>{reais(v.valorTotal)}</div>
                      <div style={{ fontSize: 10, color: v.sincronizadoSefaz ? "#059669" : "#dc2626" }}>
                        {v.sincronizadoSefaz ? "Transmitida OK" : "Pendente Sincronização"}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => exibirToast?.("Consulte o documento autorizado no emissor fiscal homologado.")}
                      title="Visualizar Cupom Térmico DANFE NFC-e (80mm)"
                      style={{
                        padding: "6px 8px",
                        borderRadius: 6,
                        border: "1px solid #cbd5e1",
                        background: "#ffffff",
                        color: "#0284c7",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: 4,
                        fontSize: 11,
                        fontWeight: 700,
                      }}
                    >
                      <Eye size={13} />
                      Cupom
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

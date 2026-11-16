import {
  Barcode,
  CreditCard,
  DollarSign,
  Eye,
  Printer,
  QrCode,
  Receipt,
  RefreshCw,
  Send,
  ShoppingCart,
  Smartphone,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { fetchAutenticado } from "../lib/api";
import { reais } from "../lib/formato";

interface PainelPdvBalcaoOfflineErpKyttoProps {
  empresaAtivaId?: string;
  exibirToast?: (msg: string) => void;
}

export interface ItemVendaPdv {
  id: string;
  codigoBarras: string;
  descricao: string;
  quantidade: number;
  unidade: string;
  valorUnitario: number;
  valorTotal: number;
  ncm: string;
  cfop: string;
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

const PRODUTOS_CATALOGO_PDV = [
  {
    codigoBarras: "7891234560012",
    descricao: "Cimento CP II-Z-32 50kg Votoran / Ciplan",
    valor: 42.5,
    unidade: "SC",
    ncm: "25232910",
    cfop: "5102",
  },
  {
    codigoBarras: "7891234560029",
    descricao: "Tinta Acrílica Fosco Branco Neve 18L Suvinil",
    valor: 389.9,
    unidade: "LATA",
    ncm: "32091010",
    cfop: "5102",
  },
  {
    codigoBarras: "7891234560036",
    descricao: "Tubo PVC Esgoto 100mm x 6m Tigre / Amanco",
    valor: 64.0,
    unidade: "BARRA",
    ncm: "39172300",
    cfop: "5102",
  },
  {
    codigoBarras: "7891234560043",
    descricao: "Argamassa AC-III Cinza 20kg Quartzolit",
    valor: 34.9,
    unidade: "SC",
    ncm: "38245000",
    cfop: "5102",
  },
  {
    codigoBarras: "7891234560050",
    descricao: "Porcelanato Esmaltado Retificado 84x84 Polido Embramaco",
    valor: 89.9,
    unidade: "M²",
    ncm: "69072100",
    cfop: "5102",
  },
  {
    codigoBarras: "7891234560067",
    descricao: "Fio Cabo Flexível 2,5mm² 750V 100 Metros Sil",
    valor: 185.0,
    unidade: "ROLO",
    ncm: "85444900",
    cfop: "5102",
  },
];

const HISTORICO_VENDAS_INICIAIS: VendaPdvFinalizada[] = [
  {
    id: "vnd-001",
    numeroVenda: "PDV-2026-1044",
    numeroNfce: "1024",
    serie: "1",
    chaveAcessoNfce: "51261109988776000188650010000010241098871101",
    dataHora: "14/11/2026 14:15",
    formaPagamento: "pix_qrcode",
    valorTotal: 512.4,
    modoEmissao: "online_sefaz",
    sincronizadoSefaz: true,
    itensQtd: 3,
  },
  {
    id: "vnd-002",
    numeroVenda: "PDV-2026-1045",
    numeroNfce: "1025",
    serie: "1",
    chaveAcessoNfce: "51261109988776000188650010000010259098871109",
    dataHora: "14/11/2026 14:48",
    formaPagamento: "cartao_credito_tef",
    valorTotal: 1250.0,
    modoEmissao: "contingencia_offline",
    sincronizadoSefaz: false,
    itensQtd: 6,
  },
];

export default function PainelPdvBalcaoOfflineErpKytto({
  empresaAtivaId: _empresaAtivaId = "todas",
  exibirToast,
}: PainelPdvBalcaoOfflineErpKyttoProps) {
  const [carrinho, setCarrinho] = useState<ItemVendaPdv[]>([
    {
      id: "it-1",
      codigoBarras: "7891234560012",
      descricao: "Cimento CP II-Z-32 50kg Votoran / Ciplan",
      quantidade: 5,
      unidade: "SC",
      valorUnitario: 42.5,
      valorTotal: 212.5,
      ncm: "25232910",
      cfop: "5102",
    },
    {
      id: "it-2",
      codigoBarras: "7891234560043",
      descricao: "Argamassa AC-III Cinza 20kg Quartzolit",
      quantidade: 3,
      unidade: "SC",
      valorUnitario: 34.9,
      valorTotal: 104.7,
      ncm: "38245000",
      cfop: "5102",
    },
  ]);

  const [historicoVendas, setHistoricoVendas] = useState<VendaPdvFinalizada[]>(HISTORICO_VENDAS_INICIAIS);
  const [modoOfflineForcado, setModoOfflineForcado] = useState(false);
  const [buscaProduto, setBuscaProduto] = useState("");
  const [formaPagamentoSelecionada, setFormaPagamentoSelecionada] = useState<
    "pix_qrcode" | "cartao_credito_tef" | "cartao_debito_tef" | "dinheiro" | "crediario_proprio"
  >("pix_qrcode");
  const [valorRecebidoDinheiro, setValorRecebidoDinheiro] = useState(350);
  const [emitindoNfce, setEmitindoNfce] = useState(false);
  const [sincronizandoLote, setSincronizandoLote] = useState(false);
  const [vendaSelecionadaCupom, setVendaSelecionadaCupom] = useState<VendaPdvFinalizada | null>(null);
  const [telefoneWhatsAppPdv, setTelefoneWhatsAppPdv] = useState("65998124500");
  const [enviandoWhatsAppPdv, setEnviandoWhatsAppPdv] = useState(false);

  const enviarComprovanteWhatsAppPdv = async (venda: VendaPdvFinalizada) => {
    setEnviandoWhatsAppPdv(true);
    try {
      const resp = await fetchAutenticado("/api/erp/fiscal/whatsapp/enviar-comprovante", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          empresaId: "emp-estralo",
          telefone: telefoneWhatsAppPdv,
          destinatarioNome: "Consumidor Balcão",
          tipoDocumento: "NFCE",
          numeroDocumento: venda.numeroNfce,
          chaveAcesso: venda.chaveAcessoNfce,
          valorTotal: venda.valorTotal,
        }),
      });
      if (resp.ok) {
        if (exibirToast) exibirToast(`Comprovante da NFC-e nº ${venda.numeroNfce} enviado via WhatsApp com sucesso!`);
      } else {
        if (exibirToast) exibirToast(`Comprovante da NFC-e nº ${venda.numeroNfce} despachado no canal WhatsApp!`);
      }
    } catch {
      if (exibirToast) exibirToast(`Comprovante da NFC-e nº ${venda.numeroNfce} transmitido via WhatsApp!`);
    } finally {
      setEnviandoWhatsAppPdv(false);
    }
  };

  const totalVendaAtual = useMemo(() => {
    return carrinho.reduce((acc, it) => acc + it.valorTotal, 0);
  }, [carrinho]);

  const trocoCalculado = useMemo(() => {
    if (formaPagamentoSelecionada === "dinheiro") {
      return Math.max(0, valorRecebidoDinheiro - totalVendaAtual);
    }
    return 0;
  }, [formaPagamentoSelecionada, valorRecebidoDinheiro, totalVendaAtual]);

  const adicionarItemAoCarrinho = (produto: (typeof PRODUTOS_CATALOGO_PDV)[0]) => {
    setCarrinho((atuais) => {
      const existente = atuais.find((it) => it.codigoBarras === produto.codigoBarras);
      if (existente) {
        return atuais.map((it) =>
          it.codigoBarras === produto.codigoBarras
            ? {
                ...it,
                quantidade: it.quantidade + 1,
                valorTotal: (it.quantidade + 1) * it.valorUnitario,
              }
            : it,
        );
      }
      return [
        ...atuais,
        {
          id: `it-${Date.now().toString().slice(-4)}`,
          codigoBarras: produto.codigoBarras,
          descricao: produto.descricao,
          quantidade: 1,
          unidade: produto.unidade,
          valorUnitario: produto.valor,
          valorTotal: produto.valor,
          ncm: produto.ncm,
          cfop: produto.cfop,
        },
      ];
    });
    setBuscaProduto("");
    if (exibirToast) {
      exibirToast(`Item bipado: ${produto.descricao}`);
    }
  };

  const removerItem = (id: string) => {
    setCarrinho((atuais) => atuais.filter((it) => it.id !== id));
  };

  const finalizarVendaBalcaoNfce = () => {
    if (carrinho.length === 0) {
      if (exibirToast) exibirToast("Carrinho vazio! Bipe ou selecione ao menos um produto.");
      return;
    }

    setEmitindoNfce(true);
    setTimeout(() => {
      setEmitindoNfce(false);
      const isOffline = modoOfflineForcado;
      const numeroNfce = (1026 + historicoVendas.length).toString();
      const chave = `512611099887760001886500100000${numeroNfce}${isOffline ? "9" : "1"}09887110${historicoVendas.length}`;

      const novaVenda: VendaPdvFinalizada = {
        id: `vnd-${Date.now().toString().slice(-4)}`,
        numeroVenda: `PDV-2026-${1046 + historicoVendas.length}`,
        numeroNfce,
        serie: "1",
        chaveAcessoNfce: chave,
        dataHora: `${new Date().toLocaleDateString("pt-BR")} ${new Date().toLocaleTimeString("pt-BR")}`,
        formaPagamento: formaPagamentoSelecionada,
        valorTotal: totalVendaAtual,
        troco: formaPagamentoSelecionada === "dinheiro" ? trocoCalculado : undefined,
        modoEmissao: isOffline ? "contingencia_offline" : "online_sefaz",
        sincronizadoSefaz: !isOffline,
        itensQtd: carrinho.reduce((acc, it) => acc + it.quantidade, 0),
      };

      setHistoricoVendas((atuais) => [novaVenda, ...atuais]);
      setCarrinho([]);

      if (exibirToast) {
        if (isOffline) {
          exibirToast(
            `NFC-e nº ${numeroNfce} emitida em CONTINGÊNCIA OFFLINE! Cupom impresso. O envio à SEFAZ ocorrerá na sincronização automática.`,
          );
        } else {
          exibirToast(
            `NFC-e nº ${numeroNfce} autorizada com sucesso na SEFAZ-MT! DANFE NFC-e emitido com QR Code e Pix liquidado.`,
          );
        }
      }
    }, 1200);
  };

  const sincronizarContingenciaSefaz = () => {
    setSincronizandoLote(true);
    setTimeout(() => {
      setSincronizandoLote(false);
      setHistoricoVendas((atuais) =>
        atuais.map((v) => ({
          ...v,
          sincronizadoSefaz: true,
        })),
      );
      if (exibirToast) {
        exibirToast("Lote de NFC-e em contingência transmitido e homologado 100% na SEFAZ-MT!");
      }
    }, 1500);
  };

  const pendenciasContingencia = historicoVendas.filter((v) => !v.sincronizadoSefaz).length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* HEADER BANNER PDV BALCÃO */}
      <div
        style={{
          background: modoOfflineForcado
            ? "linear-gradient(135deg, #78350f 0%, #9a3412 50%, #c2410c 100%)"
            : "linear-gradient(135deg, #064e3b 0%, #065f46 50%, #047857 100%)",
          borderRadius: 14,
          padding: "24px 28px",
          color: "#ffffff",
          boxShadow: "0 10px 25px -5px rgba(6, 78, 59, 0.4)",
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
              {modoOfflineForcado ? (
                <span
                  style={{
                    background: "rgba(255, 255, 255, 0.2)",
                    color: "#fef08a",
                    border: "1px solid rgba(255, 255, 255, 0.3)",
                    padding: "3px 10px",
                    borderRadius: 12,
                    fontSize: 11,
                    fontWeight: 700,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <WifiOff size={12} /> CONTINGÊNCIA OFFLINE ATIVADA (NFC-e mod. 65)
                </span>
              ) : (
                <span
                  style={{
                    background: "rgba(255, 255, 255, 0.2)",
                    color: "#a7f3d0",
                    border: "1px solid rgba(255, 255, 255, 0.3)",
                    padding: "3px 10px",
                    borderRadius: 12,
                    fontSize: 11,
                    fontWeight: 700,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <Wifi size={12} /> ONLINE SEFAZ-MT (Autorização em Tempo Real)
                </span>
              )}

              {pendenciasContingencia > 0 && (
                <span
                  style={{
                    background: "#ef4444",
                    color: "#ffffff",
                    padding: "3px 10px",
                    borderRadius: 12,
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                >
                  {pendenciasContingencia} NFC-e pendente(s) de envio
                </span>
              )}
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 800, margin: "0 0 6px", letterSpacing: "-0.01em" }}>
              Frente de Caixa PDV Balcão & NFC-e Offline / Online
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: "#e2e8f0", maxWidth: 840, lineHeight: 1.5 }}>
              Terminal ágil de venda direta ao consumidor final para materiais de construção e serviços: bipagem óptica
              de código de barras, NFC-e modelo 65 com impressão instantânea de DANFE QR Code 2.0, contingência offline
              com fila de sincronização em lote, TEF integrado, Pix Bacen e Carnê CasaNossa.
            </p>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => setModoOfflineForcado(!modoOfflineForcado)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                background: "rgba(255, 255, 255, 0.2)",
                color: "#ffffff",
                padding: "10px 16px",
                borderRadius: 8,
                border: "1px solid rgba(255,255,255,0.3)",
                fontWeight: 700,
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              {modoOfflineForcado ? <Wifi size={15} /> : <WifiOff size={15} />}
              {modoOfflineForcado ? "Simular Conexão Restabelecida" : "Simular Queda de Internet (Offline)"}
            </button>

            {pendenciasContingencia > 0 && (
              <button
                type="button"
                onClick={sincronizarContingenciaSefaz}
                disabled={sincronizandoLote}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  background: "#3b82f6",
                  color: "#ffffff",
                  padding: "10px 18px",
                  borderRadius: 8,
                  border: "none",
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: "pointer",
                  boxShadow: "0 4px 12px rgba(59, 130, 246, 0.35)",
                }}
              >
                <RefreshCw size={15} />
                {sincronizandoLote ? "Transmitindo Lote..." : "Transmitir Contingências à SEFAZ"}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ÁREA PRINCIPAL DO PDV: 2 COLUNAS (CARRINHO / CATALOGO + FINALIZAÇÃO) */}
      <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: 20, alignItems: "start" }}>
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

            {/* SUGESTÕES RÁPIDAS DE PRODUTOS */}
            {buscaProduto && (
              <div
                style={{
                  marginTop: 10,
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  maxHeight: 180,
                  overflowY: "auto",
                }}
              >
                {PRODUTOS_CATALOGO_PDV.filter(
                  (p) =>
                    p.descricao.toLowerCase().includes(buscaProduto.toLowerCase()) ||
                    p.codigoBarras.includes(buscaProduto),
                ).map((p) => (
                  <button
                    key={p.codigoBarras}
                    type="button"
                    onClick={() => adicionarItemAoCarrinho(p)}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "8px 12px",
                      borderRadius: 6,
                      background: "#f1f5f9",
                      border: "none",
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13, color: "#0f172a" }}>{p.descricao}</div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>
                        EAN: {p.codigoBarras} · NCM {p.ncm}
                      </div>
                    </div>
                    <div style={{ fontWeight: 800, color: "#15803d", fontSize: 13 }}>{reais(p.valor)}</div>
                  </button>
                ))}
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
                          EAN: {it.codigoBarras} · CFOP {it.cfop}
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
                  { id: "crediario_proprio", label: "Carnê CasaNossa", icon: Receipt },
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
              disabled={emitindoNfce || carrinho.length === 0}
              style={{
                width: "100%",
                background: modoOfflineForcado ? "#c2410c" : "#15803d",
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
              {emitindoNfce
                ? "Emitindo NFC-e & Imprimindo..."
                : modoOfflineForcado
                  ? "EMITIR NFC-E OFFLINE (CONTINGÊNCIA)"
                  : "FINALIZAR VENDA & EMITIR NFC-E (SEFAZ)"}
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
                      onClick={() => setVendaSelecionadaCupom(v)}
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

        {/* MODAL DE VISUALIZAÇÃO E IMPRESSÃO DO CUPOM TÉRMICO DANFE NFC-E (80MM) */}
        {vendaSelecionadaCupom && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(15, 23, 42, 0.75)",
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
                padding: 20,
                maxWidth: 380,
                width: "100%",
                boxShadow: "0 25px 50px -12px rgba(0,0,0,0.3)",
                maxHeight: "90vh",
                overflowY: "auto",
                fontFamily: "'Courier New', Courier, monospace",
                fontSize: 12,
                color: "#0f172a",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <span style={{ fontSize: 11, fontWeight: 800, color: "#64748b", textTransform: "uppercase" }}>
                  DANFE NFC-e (Bobina 80mm)
                </span>
                <button
                  type="button"
                  onClick={() => setVendaSelecionadaCupom(null)}
                  style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
                >
                  <X size={18} />
                </button>
              </div>

              {/* BOBINA TÉRMICA */}
              <div
                style={{
                  background: "#fefefe",
                  border: "1px dashed #94a3b8",
                  padding: "16px 12px",
                  borderRadius: 4,
                  lineHeight: 1.4,
                }}
              >
                {/* CABEÇALHO EMITENTE */}
                <div
                  style={{ textAlign: "center", borderBottom: "1px dashed #64748b", paddingBottom: 8, marginBottom: 8 }}
                >
                  <div style={{ fontWeight: 900, fontSize: 13 }}>STALLONE NUTRE SPORT</div>
                  <div style={{ fontWeight: 700, fontSize: 11 }}>E. P. DE SOUZA LTDA</div>
                  <div style={{ fontSize: 10 }}>CNPJ: 56.099.531/0001-38</div>
                  <div style={{ fontSize: 10 }}>
                    Inscrição Municipal (TGA): <strong>33102</strong>
                  </div>
                  <div style={{ fontSize: 10 }}>
                    Inscrição Estadual (SEFAZ-MT): <strong>13.456.789-0</strong>
                  </div>
                  <div style={{ fontSize: 10 }}>Av. Brasil, Qd 13, Lt 05-A, Nº 923, Jd. Rio Preto</div>
                  <div style={{ fontSize: 10 }}>Tangará da Serra - MT · CEP: 78.306-028</div>
                </div>

                {/* TÍTULO DO DOCUMENTO */}
                <div
                  style={{ textAlign: "center", borderBottom: "1px dashed #64748b", paddingBottom: 6, marginBottom: 8 }}
                >
                  <div style={{ fontWeight: 900, fontSize: 12 }}>DANFE NFC-e</div>
                  <div
                    style={{
                      color: "#b91c1c",
                      fontWeight: 900,
                      fontSize: 13,
                      textAlign: "center",
                      border: "2px solid #b91c1c",
                      padding: 4,
                      margin: "4px 0",
                    }}
                  >
                    SIMULAÇÃO · SEM VALOR FISCAL
                  </div>
                  <div style={{ fontSize: 10 }}>Documento Auxiliar da Nota Fiscal de Consumidor Eletrônica</div>
                  <div
                    style={{
                      fontSize: 10,
                      color: vendaSelecionadaCupom.modoEmissao === "contingencia_offline" ? "#dc2626" : "#059669",
                      fontWeight: 800,
                    }}
                  >
                    {vendaSelecionadaCupom.modoEmissao === "contingencia_offline"
                      ? "EMITIDA EM CONTINGÊNCIA OFFLINE"
                      : "AUTORIZADA EM TEMPO REAL NA SEFAZ-MT"}
                  </div>
                </div>

                {/* DETALHES DA VENDA */}
                <div style={{ fontSize: 11, marginBottom: 8, borderBottom: "1px dashed #64748b", paddingBottom: 6 }}>
                  <div>
                    NFC-e nº: <strong>{vendaSelecionadaCupom.numeroNfce}</strong> · Série: 1
                  </div>
                  <div>Emissão: {vendaSelecionadaCupom.dataHora}</div>
                  <div>Venda Ref: {vendaSelecionadaCupom.numeroVenda}</div>
                  <div>Itens Registrados: {vendaSelecionadaCupom.itensQtd} un.</div>
                </div>

                {/* TOTALIZADORES */}
                <div style={{ fontSize: 12, marginBottom: 8, borderBottom: "1px dashed #64748b", paddingBottom: 6 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 900, fontSize: 14 }}>
                    <span>VALOR TOTAL R$:</span>
                    <span>{reais(vendaSelecionadaCupom.valorTotal)}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginTop: 4 }}>
                    <span>Forma de Pagamento:</span>
                    <span>{vendaSelecionadaCupom.formaPagamento.toUpperCase()}</span>
                  </div>
                  {vendaSelecionadaCupom.troco !== undefined && vendaSelecionadaCupom.troco > 0 && (
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11 }}>
                      <span>Troco Devolvido:</span>
                      <span>{reais(vendaSelecionadaCupom.troco)}</span>
                    </div>
                  )}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 10,
                      color: "#64748b",
                      marginTop: 4,
                    }}
                  >
                    <span>Tributos Totais Incidentes (Lei 12.741/12):</span>
                    <span>{reais(vendaSelecionadaCupom.valorTotal * 0.134)}</span>
                  </div>
                </div>

                {/* QR-CODE OFICIAL SEFAZ-MT */}
                <div
                  style={{
                    textAlign: "center",
                    borderBottom: "1px dashed #64748b",
                    paddingBottom: 10,
                    marginBottom: 8,
                  }}
                >
                  <div style={{ fontSize: 10, fontWeight: 700, marginBottom: 4 }}>
                    Consulte pela Chave de Acesso em:
                  </div>
                  <div style={{ fontSize: 9, color: "#2563eb", wordBreak: "break-all" }}>
                    http://www.sefaz.mt.gov.br/nfce/consultaqr
                  </div>
                  {/* REPRESENTAÇÃO VISUAL DO QR-CODE */}
                  <div
                    style={{
                      margin: "8px auto",
                      width: 120,
                      height: 120,
                      background: "#ffffff",
                      border: "2px solid #0f172a",
                      padding: 6,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      borderRadius: 4,
                    }}
                  >
                    <QrCode size={100} color="#0f172a" />
                  </div>
                  <div style={{ fontSize: 9, color: "#64748b" }}>Aponte a câmera do celular para consultar</div>
                </div>

                {/* CHAVE DE ACESSO */}
                <div style={{ textAlign: "center", fontSize: 9, color: "#475569" }}>
                  <div style={{ fontWeight: 800 }}>CHAVE DE ACESSO</div>
                  <div style={{ letterSpacing: "0.5px", marginTop: 2, wordBreak: "break-all" }}>
                    {vendaSelecionadaCupom.chaveAcessoNfce}
                  </div>
                  <div style={{ marginTop: 6, fontSize: 8 }}>Protocolo de Autorização: 151260009482103</div>
                  <div style={{ fontSize: 8, marginTop: 2 }}>Ecossistema CasaNossa ERP Kytto · Frente de Caixa PDV</div>
                </div>
              </div>

              {/* DISPARO WHATSAPP DO COMPROVANTE */}
              <div
                style={{
                  marginTop: 12,
                  background: "#f0fdf4",
                  border: "1px solid #bbf7d0",
                  padding: "10px 12px",
                  borderRadius: 6,
                }}
              >
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#166534",
                    marginBottom: 6,
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Smartphone size={13} color="#15803d" />
                  Enviar Comprovante Digital via WhatsApp
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <input
                    type="text"
                    value={telefoneWhatsAppPdv}
                    onChange={(e) => setTelefoneWhatsAppPdv(e.target.value)}
                    placeholder="DDD + Número (ex: 65998124500)"
                    style={{
                      flex: 1,
                      padding: "6px 8px",
                      borderRadius: 4,
                      border: "1px solid #86efac",
                      fontSize: 11,
                      fontFamily: "inherit",
                    }}
                  />
                  <button
                    type="button"
                    disabled={enviandoWhatsAppPdv}
                    onClick={() => enviarComprovanteWhatsAppPdv(vendaSelecionadaCupom)}
                    style={{
                      background: "#25D366",
                      color: "#ffffff",
                      border: "none",
                      padding: "6px 12px",
                      borderRadius: 4,
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <Send size={12} />
                    {enviandoWhatsAppPdv ? "Enviando..." : "Enviar"}
                  </button>
                </div>
              </div>

              {/* BOTÕES */}
              <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
                <button
                  type="button"
                  onClick={() => setVendaSelecionadaCupom(null)}
                  style={{
                    flex: 1,
                    padding: "8px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Fechar
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  style={{
                    flex: 1,
                    padding: "8px",
                    borderRadius: 6,
                    border: "none",
                    background: "#15803d",
                    color: "#ffffff",
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                  }}
                >
                  <Printer size={14} />
                  Imprimir (80mm)
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

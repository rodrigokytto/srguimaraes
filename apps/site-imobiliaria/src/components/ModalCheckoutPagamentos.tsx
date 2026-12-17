import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  FileText,
  Lock,
  MessageCircle,
  Printer,
  ShieldCheck,
  Truck,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { reais } from "../lib/formato";
import {
  type BandeiraCartao,
  CONFIG_PAGAMENTO_RESOLVE,
  calcularTabelaParcelas,
  type DadosBoletoBancario,
  type DadosPixBacen,
  detectarBandeiraCartao,
  type FormaPagamentoId,
  gerarDadosBoletoSicredi,
  gerarDadosPixComQrCode,
  registrarPagamentoRealizado,
} from "../lib/meiosPagamento";

interface ModalCheckoutPagamentosProps {
  aberto: boolean;
  aoFechar: () => void;
  valorTotal: number;
  ordemServicoId?: string;
  numeroOs?: string;
  clienteNome?: string;
  clienteTelefone?: string;
  clienteCpfCnpj?: string;
  descricaoServico?: string;
  aoConcluirPagamento?: (resultado: { forma: FormaPagamentoId; valorPago: number; nsu: string }) => void;
}

export default function ModalCheckoutPagamentos({
  aberto,
  aoFechar,
  valorTotal,
  ordemServicoId,
  numeroOs = "OS-2026-NOVA",
  clienteNome = "Cliente Resolve Guimarães",
  clienteTelefone = "(65) 99988-1234",
  clienteCpfCnpj = "",
  descricaoServico: _descricaoServico = "Reparos e Serviços Gerais",
  aoConcluirPagamento,
}: ModalCheckoutPagamentosProps) {
  const [formaAtiva, setFormaAtiva] = useState<FormaPagamentoId>("pix");
  const [dadosPix, setDadosPix] = useState<DadosPixBacen | null>(null);
  const [copiouPix, setCopiouPix] = useState(false);
  const [carregandoPix, setCarregandoPix] = useState(false);

  // Cartão de crédito
  const [numeroCartao, setNumeroCartao] = useState("");
  const [nomeTitular, setNomeTitular] = useState("");
  const [validade, setValidade] = useState("");
  const [cvv, setCvv] = useState("");
  const [parcelaSelecionada, setParcelaSelecionada] = useState(1);
  const [_salvarCartao, _setSalvarCartao] = useState(false);
  const [erroCartao, setErroCartao] = useState<string | null>(null);

  // Boleto
  const [dadosBoleto, setDadosBoleto] = useState<DadosBoletoBancario | null>(null);
  const [copiouLinhaDigitavel, setCopiouLinhaDigitavel] = useState(false);

  // Faturado PJ
  const [cnpjPj, setCnpjPj] = useState(clienteCpfCnpj || "");
  const [razaoSocialPj, setRazaoSocialPj] = useState("");
  const [prazoFaturado, setPrazoFaturado] = useState<"15" | "28" | "14_28_42">("15");

  // Status de conclusão
  const [pagamentoConcluido, setPagamentoConcluido] = useState<{
    forma: FormaPagamentoId;
    nsu: string;
    valor: number;
    data: string;
  } | null>(null);

  // Detectar bandeira do cartão
  const bandeira: BandeiraCartao = useMemo(() => detectarBandeiraCartao(numeroCartao), [numeroCartao]);

  // Parcelas do cartão
  const tabelaParcelas = useMemo(() => calcularTabelaParcelas(valorTotal), [valorTotal]);

  // Carregar Pix quando abrir
  useEffect(() => {
    if (aberto && valorTotal > 0) {
      setCarregandoPix(true);
      gerarDadosPixComQrCode(valorTotal, `OS${numeroOs.replace(/\D/g, "") || "999"}`)
        .then((dados) => {
          setDadosPix(dados);
        })
        .finally(() => {
          setCarregandoPix(false);
        });

      // Gerar boleto
      setDadosBoleto(gerarDadosBoletoSicredi(valorTotal));
    }
  }, [aberto, valorTotal, numeroOs]);

  if (!aberto) return null;

  const valorComDescontoPix = valorTotal * (1 - CONFIG_PAGAMENTO_RESOLVE.descontoPixPercentual / 100);
  const economiaPix = valorTotal - valorComDescontoPix;

  // Ação de confirmar pagamento
  const handleConfirmarPagamento = (forma: FormaPagamentoId) => {
    let valorCobrado = valorTotal;
    const detalhes: Record<string, unknown> = {};

    if (forma === "pix") {
      valorCobrado = valorComDescontoPix;
      detalhes.txIdPix = dadosPix?.idTransacao;
    } else if (forma === "cartao_credito") {
      if (numeroCartao.replace(/\D/g, "").length < 13) {
        setErroCartao("Informe um número de cartão de crédito válido.");
        return;
      }
      if (!nomeTitular.trim()) {
        setErroCartao("Informe o nome do titular impresso no cartão.");
        return;
      }
      if (!validade || validade.length < 5) {
        setErroCartao("Informe a data de validade (MM/AA).");
        return;
      }
      if (!cvv || cvv.length < 3) {
        setErroCartao("Informe o código de segurança (CVV).");
        return;
      }
      setErroCartao(null);
      const parcelaObj = tabelaParcelas.find((p) => p.numero === parcelaSelecionada) || tabelaParcelas[0]!;
      valorCobrado = parcelaObj.total;
      detalhes.bandeira = bandeira;
      detalhes.finalCartao = numeroCartao.replace(/\D/g, "").slice(-4);
      detalhes.parcelas = parcelaSelecionada;
    } else if (forma === "faturado_pj") {
      if (!cnpjPj.trim()) {
        alert("Preencha o CNPJ para emissão de faturamento corporativo.");
        return;
      }
      detalhes.cnpj = cnpjPj;
      detalhes.razaoSocial = razaoSocialPj;
      detalhes.prazoFaturadoDias = prazoFaturado === "15" ? 15 : prazoFaturado === "28" ? 28 : 42;
    }

    const reg = registrarPagamentoRealizado({
      ordemServicoId,
      numeroOs,
      clienteNome,
      clienteCpfCnpj,
      forma,
      valorBruto: valorTotal,
      desconto: forma === "pix" ? economiaPix : 0,
      valorLiquido: valorCobrado,
      parcelas: forma === "cartao_credito" ? parcelaSelecionada : 1,
      status: "confirmado",
      detalhes,
    });

    setPagamentoConcluido({
      forma,
      nsu: reg.nsuAutorizacao || "SIMULACAO",
      valor: valorCobrado,
      data: new Date().toLocaleString("pt-BR"),
    });

    if (aoConcluirPagamento) {
      aoConcluirPagamento({
        forma,
        valorPago: valorCobrado,
        nsu: reg.nsuAutorizacao || "SIMULACAO",
      });
    }
  };

  const copiarCodigoPix = () => {
    if (dadosPix?.payloadEmv) {
      navigator.clipboard.writeText(dadosPix.payloadEmv);
      setCopiouPix(true);
      setTimeout(() => setCopiouPix(false), 3000);
    }
  };

  const copiarBoleto = () => {
    if (dadosBoleto?.linhaDigitavel) {
      navigator.clipboard.writeText(dadosBoleto.linhaDigitavel);
      setCopiouLinhaDigitavel(true);
      setTimeout(() => setCopiouLinhaDigitavel(false), 3000);
    }
  };

  const enviarLinkWhatsapp = () => {
    const linkPagamento = `https://guimaraes.kytto.com.br/pagamento/${numeroOs}?valor=${valorTotal}`;
    const msg = `Olá, *${clienteNome}*! Segue o link seguro para pagamento da sua Ordem de Serviço *${numeroOs}* da Resolve Guimarães:

💰 *Valor Total:* ${reais(valorTotal)}
⚡ *Pix com 5% de Desconto:* ${reais(valorComDescontoPix)}
💳 *Cartão de Crédito:* em até 3x sem juros ou 12x
🔗 *Link Seguro de Pagamento:* ${linkPagamento}

Qualquer dúvida, estamos à disposição no plantão!`;

    const url = `https://api.whatsapp.com/send?phone=55${clienteTelefone.replace(/\D/g, "")}&text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank");
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10000,
        background: "rgba(15, 23, 42, 0.75)",
        backdropFilter: "blur(4px)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: "16px",
      }}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: "14px",
          width: "100%",
          maxWidth: "840px",
          maxHeight: "92vh",
          overflowY: "auto",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Cabeçalho */}
        <div
          style={{
            padding: "16px 24px",
            background: "linear-gradient(135deg, #091e3a 0%, #0369a1 100%)",
            color: "#ffffff",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTopLeftRadius: "14px",
            borderTopRightRadius: "14px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <ShieldCheck size={26} color="#38bdf8" />
            <div>
              <h2 style={{ margin: 0, fontSize: "17px", fontWeight: 800 }}>
                Checkout & Meios de Pagamento · Resolve Guimarães
              </h2>
              <p style={{ margin: 0, fontSize: "12px", color: "#FED7AA" }}>
                {numeroOs} · {clienteNome} · {reais(valorTotal)}
              </p>
              <p style={{ margin: "4px 0 0", fontSize: "12px", fontWeight: 800, color: "#fde68a" }}>
                Simulação: nenhuma cobrança é feita e nenhum dado de cartão é enviado. Não digite cartão real.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={aoFechar}
            style={{ background: "transparent", border: "none", color: "#94a3b8", cursor: "pointer" }}
          >
            <X size={22} />
          </button>
        </div>

        {/* Tela de Sucesso se Pago */}
        {pagamentoConcluido ? (
          <div style={{ padding: "40px 24px", textAlign: "center" }}>
            <div
              style={{
                width: "64px",
                height: "64px",
                borderRadius: "50%",
                background: "#dcfce7",
                color: "#16a34a",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 16px",
              }}
            >
              <CheckCircle2 size={38} />
            </div>
            <h3 style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a", margin: "0 0 8px" }}>
              Pagamento Confirmado com Sucesso!
            </h3>
            <p style={{ fontSize: "14px", color: "#64748b", margin: "0 0 24px" }}>
              A transação foi liquidada, a Ordem de Serviço foi baixada no ERP e a comissão do técnico foi agendada.
            </p>

            {/* Recibo Oficial de Quitação */}
            <div
              style={{
                background: "#f8fafc",
                border: "1px dashed #cbd5e1",
                borderRadius: "10px",
                padding: "20px",
                maxWidth: "480px",
                margin: "0 auto 24px",
                textAlign: "left",
                fontSize: "13px",
              }}
            >
              <div
                style={{
                  fontWeight: 800,
                  color: "#091e3a",
                  borderBottom: "1px solid #e2e8f0",
                  paddingBottom: 8,
                  marginBottom: 12,
                }}
              >
                COMPROVANTE OFICIAL DE QUITAÇÃO
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ color: "#64748b" }}>Ordem de Serviço:</span>
                <strong>{numeroOs}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ color: "#64748b" }}>Tomador do Serviço:</span>
                <strong>{clienteNome}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ color: "#64748b" }}>Forma de Pagamento:</span>
                <strong>{pagamentoConcluido.forma.toUpperCase()}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ color: "#64748b" }}>Data & Hora:</span>
                <strong>{pagamentoConcluido.data}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ color: "#64748b" }}>Autenticação / NSU:</span>
                <strong style={{ fontFamily: "monospace", color: "#0284c7" }}>{pagamentoConcluido.nsu}</strong>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  borderTop: "1px solid #e2e8f0",
                  paddingTop: 8,
                  marginTop: 8,
                }}
              >
                <span style={{ fontWeight: 800, color: "#0f172a" }}>Valor Liquidado:</span>
                <span style={{ fontSize: "16px", fontWeight: 800, color: "#16a34a" }}>
                  {reais(pagamentoConcluido.valor)}
                </span>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "center", gap: 12 }}>
              <button
                type="button"
                onClick={() => window.print()}
                style={{
                  background: "#f1f5f9",
                  color: "#0f172a",
                  border: "1px solid #cbd5e1",
                  padding: "10px 20px",
                  borderRadius: "8px",
                  fontSize: "13px",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Printer size={16} /> Imprimir Comprovante
              </button>
              <button
                type="button"
                onClick={aoFechar}
                style={{
                  background: "#091e3a",
                  color: "#ffffff",
                  border: "none",
                  padding: "10px 24px",
                  borderRadius: "8px",
                  fontSize: "13px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Concluir & Fechar
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "240px 1fr", minHeight: "440px" }}>
            {/* Menu Lateral de Meios de Pagamento */}
            <div style={{ background: "#f8fafc", borderRight: "1px solid #e2e8f0", padding: "16px" }}>
              <div
                style={{
                  fontSize: "11px",
                  fontWeight: 800,
                  color: "#64748b",
                  textTransform: "uppercase",
                  marginBottom: 12,
                }}
              >
                Selecione o Meio
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {[
                  { id: "pix", nome: "Pix Bacen (5% OFF)", icone: <Zap size={16} color="#16a34a" />, badge: "-5%" },
                  {
                    id: "cartao_credito",
                    nome: "Cartão de Crédito",
                    icone: <CreditCard size={16} color="#0284c7" />,
                    badge: "Até 12x",
                  },
                  {
                    id: "boleto_bancario",
                    nome: "Boleto Sicredi",
                    icone: <FileText size={16} color="#d97706" />,
                    badge: "D+3",
                  },
                  {
                    id: "faturado_pj",
                    nome: "Faturado B2B / PJ",
                    icone: <Building2 size={16} color="#475569" />,
                    badge: "15/30d",
                  },
                  {
                    id: "maquininha_pos_local",
                    nome: "Maquininha na Viatura",
                    icone: <Truck size={16} color="#059669" />,
                    badge: "No Local",
                  },
                ].map((item) => {
                  const ativo = formaAtiva === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setFormaAtiva(item.id as FormaPagamentoId)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "10px 12px",
                        borderRadius: "8px",
                        border: ativo ? "2px solid #0284c7" : "1px solid transparent",
                        background: ativo ? "#FFF7ED" : "transparent",
                        color: ativo ? "#0369a1" : "#334155",
                        fontWeight: ativo ? 800 : 600,
                        fontSize: "12px",
                        cursor: "pointer",
                        textAlign: "left",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        {item.icone}
                        <span>{item.nome}</span>
                      </div>
                      <span
                        style={{
                          fontSize: "10px",
                          fontWeight: 700,
                          padding: "2px 6px",
                          borderRadius: "4px",
                          background: ativo ? "#0284c7" : "#e2e8f0",
                          color: ativo ? "#ffffff" : "#64748b",
                        }}
                      >
                        {item.badge}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Botão rápido para WhatsApp */}
              <div style={{ marginTop: 24, borderTop: "1px solid #e2e8f0", paddingTop: 16 }}>
                <button
                  type="button"
                  onClick={enviarLinkWhatsapp}
                  style={{
                    width: "100%",
                    background: "#22c55e",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "8px",
                    padding: "9px 12px",
                    fontSize: "11px",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                  }}
                >
                  <MessageCircle size={15} /> Enviar Link no WhatsApp
                </button>
              </div>
            </div>

            {/* Painel de Conteúdo do Meio Selecionado */}
            <div style={{ padding: "24px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              {/* ABA 1: PIX */}
              {formaAtiva === "pix" && (
                <div>
                  <div
                    style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}
                  >
                    <div>
                      <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "#0f172a" }}>
                        Pix Imediato com 5% de Desconto
                      </h3>
                      <p style={{ margin: 0, fontSize: "12px", color: "#64748b" }}>
                        Aprovação em segundos com baixa automática no sistema
                      </p>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: "12px", textDecoration: "line-through", color: "#94a3b8" }}>
                        {reais(valorTotal)}
                      </div>
                      <div style={{ fontSize: "20px", fontWeight: 900, color: "#16a34a" }}>
                        {reais(valorComDescontoPix)}
                      </div>
                    </div>
                  </div>

                  {carregandoPix ? (
                    <div style={{ padding: "40px", textAlign: "center", color: "#64748b" }}>
                      Gerando QR Code dinâmico do Banco Central...
                    </div>
                  ) : dadosPix ? (
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "180px 1fr",
                        gap: "20px",
                        alignItems: "center",
                        marginBottom: 20,
                      }}
                    >
                      <div style={{ textAlign: "center" }}>
                        <img
                          src={dadosPix.qrCodeDataUrl}
                          alt="QR Code Pix"
                          style={{
                            width: "180px",
                            height: "180px",
                            borderRadius: "8px",
                            border: "1px solid #cbd5e1",
                            padding: "4px",
                          }}
                        />
                        <div
                          style={{
                            fontSize: "10px",
                            color: "#64748b",
                            marginTop: 4,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 4,
                          }}
                        >
                          <Clock size={12} /> Expira em {dadosPix.expiraEm}
                        </div>
                      </div>

                      <div>
                        <label
                          style={{
                            display: "block",
                            fontSize: "11px",
                            fontWeight: 800,
                            color: "#475569",
                            textTransform: "uppercase",
                            marginBottom: 4,
                          }}
                        >
                          Código Pix Copia e Cola:
                        </label>
                        <textarea
                          readOnly
                          rows={3}
                          value={dadosPix.payloadEmv}
                          style={{
                            width: "100%",
                            padding: "8px",
                            borderRadius: "6px",
                            border: "1px solid #cbd5e1",
                            fontSize: "11px",
                            fontFamily: "monospace",
                            background: "#f8fafc",
                            boxSizing: "border-box",
                            resize: "none",
                            marginBottom: 8,
                          }}
                        />
                        <button
                          type="button"
                          onClick={copiarCodigoPix}
                          style={{
                            background: copiouPix ? "#16a34a" : "#0f172a",
                            color: "#ffffff",
                            border: "none",
                            borderRadius: "6px",
                            padding: "8px 14px",
                            fontSize: "12px",
                            fontWeight: 700,
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                          }}
                        >
                          <Copy size={14} />
                          {copiouPix ? "Código Pix Copiado!" : "Copiar Código Pix"}
                        </button>
                      </div>
                    </div>
                  ) : null}

                  <div
                    style={{
                      background: "#ecfdf5",
                      border: "1px solid #a7f3d0",
                      padding: "10px 14px",
                      borderRadius: "8px",
                      fontSize: "12px",
                      color: "#166534",
                    }}
                  >
                    Chave Pix Oficial: <strong>{CONFIG_PAGAMENTO_RESOLVE.chavePixPadrao}</strong> · CNPJ:{" "}
                    {CONFIG_PAGAMENTO_RESOLVE.cnpj}
                  </div>
                </div>
              )}

              {/* ABA 2: CARTÃO DE CRÉDITO */}
              {formaAtiva === "cartao_credito" && (
                <div>
                  <div
                    style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}
                  >
                    <div>
                      <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "#0f172a" }}>
                        Cartão de Crédito Online
                      </h3>
                      <p style={{ margin: 0, fontSize: "12px", color: "#64748b" }}>
                        Parcelamento em até 3x sem juros ou 12x com parcelas fixas
                      </p>
                    </div>
                    <div style={{ textAlign: "right", fontSize: "18px", fontWeight: 800, color: "#0f172a" }}>
                      {reais(valorTotal)}
                    </div>
                  </div>

                  {erroCartao && (
                    <div
                      style={{
                        background: "#fef2f2",
                        border: "1px solid #fecaca",
                        padding: "8px 12px",
                        borderRadius: "6px",
                        color: "#b91c1c",
                        fontSize: "12px",
                        marginBottom: 12,
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <AlertCircle size={15} /> {erroCartao}
                    </div>
                  )}

                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    <div>
                      <label
                        style={{
                          display: "block",
                          fontSize: "11px",
                          fontWeight: 700,
                          color: "#334155",
                          marginBottom: 4,
                        }}
                      >
                        Número do Cartão *
                      </label>
                      <div style={{ position: "relative" }}>
                        <input
                          type="text"
                          placeholder="0000 0000 0000 0000"
                          maxLength={19}
                          value={numeroCartao}
                          onChange={(e) => {
                            const v = e.target.value.replace(/\D/g, "").replace(/(\d{4})(?=\d)/g, "$1 ");
                            setNumeroCartao(v);
                          }}
                          style={{
                            width: "100%",
                            padding: "9px 12px",
                            borderRadius: "6px",
                            border: "1px solid #cbd5e1",
                            fontSize: "13px",
                            boxSizing: "border-box",
                          }}
                        />
                        {bandeira !== "desconhecida" && (
                          <span
                            style={{
                              position: "absolute",
                              right: 12,
                              top: "50%",
                              transform: "translateY(-50%)",
                              fontSize: "11px",
                              fontWeight: 800,
                              textTransform: "uppercase",
                              color: "#0284c7",
                            }}
                          >
                            {bandeira}
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      <label
                        style={{
                          display: "block",
                          fontSize: "11px",
                          fontWeight: 700,
                          color: "#334155",
                          marginBottom: 4,
                        }}
                      >
                        Nome Impresso no Cartão *
                      </label>
                      <input
                        type="text"
                        placeholder="NOME COMO NO CARTAO"
                        value={nomeTitular}
                        onChange={(e) => setNomeTitular(e.target.value.toUpperCase())}
                        style={{
                          width: "100%",
                          padding: "9px 12px",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e1",
                          fontSize: "13px",
                          boxSizing: "border-box",
                        }}
                      />
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                      <div>
                        <label
                          style={{
                            display: "block",
                            fontSize: "11px",
                            fontWeight: 700,
                            color: "#334155",
                            marginBottom: 4,
                          }}
                        >
                          Validade (MM/AA) *
                        </label>
                        <input
                          type="text"
                          placeholder="12/28"
                          maxLength={5}
                          value={validade}
                          onChange={(e) => {
                            let v = e.target.value.replace(/\D/g, "");
                            if (v.length >= 2) v = `${v.slice(0, 2)}/${v.slice(2, 4)}`;
                            setValidade(v);
                          }}
                          style={{
                            width: "100%",
                            padding: "9px 12px",
                            borderRadius: "6px",
                            border: "1px solid #cbd5e1",
                            fontSize: "13px",
                            boxSizing: "border-box",
                          }}
                        />
                      </div>
                      <div>
                        <label
                          style={{
                            display: "block",
                            fontSize: "11px",
                            fontWeight: 700,
                            color: "#334155",
                            marginBottom: 4,
                          }}
                        >
                          Código CVV *
                        </label>
                        <input
                          type="password"
                          placeholder="123"
                          maxLength={4}
                          value={cvv}
                          onChange={(e) => setCvv(e.target.value.replace(/\D/g, ""))}
                          style={{
                            width: "100%",
                            padding: "9px 12px",
                            borderRadius: "6px",
                            border: "1px solid #cbd5e1",
                            fontSize: "13px",
                            boxSizing: "border-box",
                          }}
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        style={{
                          display: "block",
                          fontSize: "11px",
                          fontWeight: 700,
                          color: "#334155",
                          marginBottom: 4,
                        }}
                      >
                        Plano de Parcelamento
                      </label>
                      <select
                        value={parcelaSelecionada}
                        onChange={(e) => setParcelaSelecionada(Number(e.target.value))}
                        style={{
                          width: "100%",
                          padding: "9px 12px",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e1",
                          fontSize: "13px",
                          background: "#ffffff",
                          boxSizing: "border-box",
                        }}
                      >
                        {tabelaParcelas.map((p) => (
                          <option key={p.numero} value={p.numero}>
                            {p.texto}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* ABA 3: BOLETO SICREDI */}
              {formaAtiva === "boleto_bancario" && dadosBoleto && (
                <div>
                  <div
                    style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}
                  >
                    <div>
                      <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "#0f172a" }}>
                        Boleto Bancário Cooperativo (Sicredi)
                      </h3>
                      <p style={{ margin: 0, fontSize: "12px", color: "#64748b" }}>
                        Vencimento em {dadosBoleto.vencimento} (3 dias úteis)
                      </p>
                    </div>
                    <div style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a" }}>{reais(valorTotal)}</div>
                  </div>

                  <div
                    style={{
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      padding: "16px",
                      borderRadius: "8px",
                      marginBottom: 16,
                    }}
                  >
                    <div style={{ fontSize: "11px", color: "#64748b", marginBottom: 4 }}>Linha Digitável:</div>
                    <div
                      style={{
                        fontSize: "13px",
                        fontWeight: 800,
                        fontFamily: "monospace",
                        color: "#0f172a",
                        marginBottom: 10,
                        wordBreak: "break-all",
                      }}
                    >
                      {dadosBoleto.linhaDigitavel}
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        type="button"
                        onClick={copiarBoleto}
                        style={{
                          background: copiouLinhaDigitavel ? "#16a34a" : "#0f172a",
                          color: "#ffffff",
                          border: "none",
                          borderRadius: "6px",
                          padding: "6px 12px",
                          fontSize: "12px",
                          fontWeight: 700,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <Copy size={13} /> {copiouLinhaDigitavel ? "Copiado!" : "Copiar Linha"}
                      </button>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        style={{
                          background: "#ffffff",
                          color: "#0f172a",
                          border: "1px solid #cbd5e1",
                          borderRadius: "6px",
                          padding: "6px 12px",
                          fontSize: "12px",
                          fontWeight: 700,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <Printer size={13} /> Imprimir Boleto
                      </button>
                    </div>
                  </div>

                  <div style={{ fontSize: "12px", color: "#64748b", lineHeight: "18px" }}>
                    Beneficiário: <strong>{dadosBoleto.beneficiario}</strong>
                    <br />
                    CNPJ: <strong>{dadosBoleto.cnpjBeneficiario}</strong> · Nosso Número:{" "}
                    <strong>{dadosBoleto.nossoNumero}</strong>
                  </div>
                </div>
              )}

              {/* ABA 4: FATURADO B2B / PJ */}
              {formaAtiva === "faturado_pj" && (
                <div>
                  <div
                    style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}
                  >
                    <div>
                      <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "#0f172a" }}>
                        Faturamento Corporativo B2B (Condomínios & Empresas)
                      </h3>
                      <p style={{ margin: 0, fontSize: "12px", color: "#64748b" }}>
                        Faturamento a prazo com emissão de NFS-e SEFAZ-MT e duplicata mercantil
                      </p>
                    </div>
                    <div style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a" }}>{reais(valorTotal)}</div>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    <div>
                      <label
                        style={{
                          display: "block",
                          fontSize: "11px",
                          fontWeight: 700,
                          color: "#334155",
                          marginBottom: 4,
                        }}
                      >
                        CNPJ da Empresa ou Condomínio *
                      </label>
                      <input
                        type="text"
                        placeholder="00.000.000/0001-00"
                        value={cnpjPj}
                        onChange={(e) => setCnpjPj(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "9px 12px",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e1",
                          fontSize: "13px",
                          boxSizing: "border-box",
                        }}
                      />
                    </div>
                    <div>
                      <label
                        style={{
                          display: "block",
                          fontSize: "11px",
                          fontWeight: 700,
                          color: "#334155",
                          marginBottom: 4,
                        }}
                      >
                        Razão Social Completa
                      </label>
                      <input
                        type="text"
                        placeholder="Condomínio Residencial ou Empresa Ltda"
                        value={razaoSocialPj}
                        onChange={(e) => setRazaoSocialPj(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "9px 12px",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e1",
                          fontSize: "13px",
                          boxSizing: "border-box",
                        }}
                      />
                    </div>
                    <div>
                      <label
                        style={{
                          display: "block",
                          fontSize: "11px",
                          fontWeight: 700,
                          color: "#334155",
                          marginBottom: 4,
                        }}
                      >
                        Prazo de Faturamento
                      </label>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                        {[
                          { id: "15", label: "15 Dias Faturado" },
                          { id: "28", label: "28 Dias Direto" },
                          { id: "14_28_42", label: "3x (14/28/42d)" },
                        ].map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setPrazoFaturado(opt.id as any)}
                            style={{
                              padding: "8px",
                              borderRadius: "6px",
                              border: prazoFaturado === opt.id ? "2px solid #0284c7" : "1px solid #cbd5e1",
                              background: prazoFaturado === opt.id ? "#FFF7ED" : "#ffffff",
                              fontSize: "11px",
                              fontWeight: 700,
                              cursor: "pointer",
                              color: prazoFaturado === opt.id ? "#0369a1" : "#334155",
                            }}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ABA 5: MAQUININHA NA VIATURA */}
              {formaAtiva === "maquininha_pos_local" && (
                <div>
                  <div
                    style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}
                  >
                    <div>
                      <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "#0f172a" }}>
                        Maquininha Presencial na Viatura
                      </h3>
                      <p style={{ margin: 0, fontSize: "12px", color: "#64748b" }}>
                        O técnico de campo levará a máquina POS homologada para recebimento no local da obra
                      </p>
                    </div>
                    <div style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a" }}>{reais(valorTotal)}</div>
                  </div>

                  <div
                    style={{
                      background: "#f0fdf4",
                      border: "1px solid #bbf7d0",
                      padding: "16px",
                      borderRadius: "10px",
                      marginBottom: 16,
                    }}
                  >
                    <div
                      style={{
                        fontWeight: 800,
                        color: "#166534",
                        marginBottom: 6,
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <CheckCircle2 size={16} /> Aceitamos no local:
                    </div>
                    <div style={{ fontSize: "12px", color: "#166534", lineHeight: "20px" }}>
                      • <strong>Cartões de Débito:</strong> Visa, Elo, Mastercard
                      <br />• <strong>Cartões de Crédito:</strong> em até 3x sem juros ou até 12x
                      <br />• <strong>Pix no Visor da Máquina:</strong> aprovação instantânea com comprovante impresso
                      <br />• <strong>Vale-Construção:</strong> cartões corporativos de reforma
                    </div>
                  </div>
                </div>
              )}

              {/* Rodapé de Ações */}
              <div
                style={{
                  borderTop: "1px solid #e2e8f0",
                  paddingTop: 16,
                  marginTop: 20,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "12px", color: "#64748b" }}>
                  <Lock size={14} color="#16a34a" /> Ambiente Criptografado & Homologado Bacen
                </div>
                <div style={{ display: "flex", gap: 10 }}>
                  <button
                    type="button"
                    onClick={aoFechar}
                    style={{
                      background: "none",
                      border: "1px solid #cbd5e1",
                      padding: "10px 18px",
                      borderRadius: "8px",
                      fontSize: "13px",
                      fontWeight: 700,
                      color: "#475569",
                      cursor: "pointer",
                    }}
                  >
                    Voltar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleConfirmarPagamento(formaAtiva)}
                    style={{
                      background: formaAtiva === "pix" ? "linear-gradient(135deg, #16a34a, #15803d)" : "#091e3a",
                      color: "#ffffff",
                      border: "none",
                      padding: "10px 22px",
                      borderRadius: "8px",
                      fontSize: "13px",
                      fontWeight: 800,
                      cursor: "pointer",
                      boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
                    }}
                  >
                    {formaAtiva === "pix"
                      ? `Confirmar Pagamento Pix (${reais(valorComDescontoPix)})`
                      : formaAtiva === "cartao_credito"
                        ? `Pagar ${reais(valorTotal)} no Cartão`
                        : formaAtiva === "boleto_bancario"
                          ? "Confirmar Emissão de Boleto"
                          : formaAtiva === "faturado_pj"
                            ? "Confirmar Faturamento B2B"
                            : "Confirmar Agendamento com Maquininha"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

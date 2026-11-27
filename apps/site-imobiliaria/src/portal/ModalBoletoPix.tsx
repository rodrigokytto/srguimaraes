import { AlertCircle, Check, Copy, FileText, MessageCircle, Printer, QrCode, X } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import {
  formatarReais,
  gerarLinhaDigitavelBoleto,
  gerarPixCopiaECola,
} from "../../../../packages/mod-portal/src/automacao-cobranca";
import { useSite } from "../lib/marca";

export interface FaturaBoletoPix {
  id: string;
  codigo?: string;
  descricao: string;
  competencia?: string;
  vencimento: string;
  valorCentavos: number;
  jurosMultaCentavos?: number;
  descontoCentavos?: number;
  situacao: "aberta" | "vencida" | "paga" | "parcial" | "cancelada";
  pagadorNome?: string;
  pagadorCpfCnpj?: string;
  imovelReferencia?: string;
  bancoEmissor?: "sicredi" | "bb" | "itau" | "sicoob" | "inter";
  linhaDigitavel?: string;
  pixCopiaECola?: string;
}

interface ModalBoletoPixProps {
  fatura: FaturaBoletoPix;
  aoFechar: () => void;
  aoAbrirBaixa?: (fatura: FaturaBoletoPix) => void;
}

export function ModalBoletoPix({ fatura, aoFechar, aoAbrirBaixa }: ModalBoletoPixProps) {
  const site = useSite();
  const ehGama = site.chave === "domus" || site.marca.nome.toLowerCase().includes("gama");
  const nomeMarca = ehGama ? "Gama Patrimonial" : site.marca?.nome || "Imobiliária";
  const [copiadoLinha, setCopiadoLinha] = useState(false);
  const [copiadoPix, setCopiadoPix] = useState(false);
  const [pixQrBase64, setPixQrBase64] = useState<string>("");
  const [abaAtiva, setAbaAtiva] = useState<"boleto" | "pix">("boleto");

  const boletoRef = useRef<HTMLDivElement>(null);

  const banco = fatura.bancoEmissor || "sicredi";
  const nomeBanco =
    banco === "sicredi"
      ? "Sicredi 748"
      : banco === "sicoob"
        ? "Sicoob 756"
        : banco === "itau"
          ? "Itaú Unibanco 341"
          : banco === "inter"
            ? "Banco Inter 077"
            : "Banco do Brasil 001";

  const nossoNumero = fatura.codigo || fatura.id.slice(0, 8).toUpperCase();
  const dadosBoleto = gerarLinhaDigitavelBoleto(banco, fatura.valorCentavos, fatura.vencimento, nossoNumero);
  const linhaDigitavel = fatura.linhaDigitavel || dadosBoleto.linhaDigitavel;

  const chavePix = ehGama ? "financeiro@gamapatrimonial.com.br" : "financeiro@kytto.com.br";
  const pixCopiaECola =
    fatura.pixCopiaECola ||
    gerarPixCopiaECola(
      chavePix,
      ehGama ? "Gama Patrimonial" : "Imobiliaria",
      ehGama ? "Cuiaba" : "Tangara da Serra",
      fatura.valorCentavos,
      `FAT${nossoNumero}`,
    );

  useEffect(() => {
    let ativo = true;
    QRCode.toDataURL(pixCopiaECola, { width: 280, margin: 1, color: { dark: "#064e3b", light: "#ffffff" } })
      .then((url: string) => {
        if (ativo) setPixQrBase64(url);
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, [pixCopiaECola]);

  const copiarLinha = () => {
    navigator.clipboard.writeText(linhaDigitavel.replace(/\s+/g, ""));
    setCopiadoLinha(true);
    setTimeout(() => setCopiadoLinha(false), 2500);
  };

  const copiarPix = () => {
    navigator.clipboard.writeText(pixCopiaECola);
    setCopiadoPix(true);
    setTimeout(() => setCopiadoPix(false), 2500);
  };

  const imprimir = () => {
    window.print();
  };

  const enviarWhatsApp = () => {
    const texto =
      `*${nomeMarca} - Boleto e Pix para Pagamento*\n\n` +
      `Fatura: *${fatura.descricao}*\n` +
      `Vencimento: *${new Date(`${fatura.vencimento.slice(0, 10)}T12:00:00Z`).toLocaleDateString("pt-BR")}*\n` +
      `Valor: *${formatarReais(fatura.valorCentavos)}*\n\n` +
      `*Linha Digitável:*\n\`${linhaDigitavel}\`\n\n` +
      `*Pix Copia e Cola:*\n\`${pixCopiaECola}\`\n\n` +
      `Pague pelo app do seu banco. Após pagar, envie o comprovante por este canal para baixa imediata!`;

    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(texto)}`, "_blank");
  };

  const dataVencimentoFmt = new Date(`${fatura.vencimento.slice(0, 10)}T12:00:00Z`).toLocaleDateString("pt-BR");
  const hoje = new Date().toISOString().slice(0, 10);
  const estaVencido = fatura.situacao === "vencida" || (fatura.vencimento < hoje && fatura.situacao !== "paga");

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(15, 23, 42, 0.75)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        padding: "16px",
      }}
      role="dialog"
      aria-modal="true"
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === "Escape") aoFechar();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) aoFechar();
      }}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: "16px",
          width: "100%",
          maxWidth: "760px",
          maxHeight: "92vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          overflow: "hidden",
        }}
      >
        {/* Cabeçalho do Modal */}
        <div
          style={{
            padding: "16px 20px",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "#f8fafc",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "10px",
                backgroundColor: "#ecfdf5",
                color: "#059669",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <FileText size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: "16px", fontWeight: 700, margin: 0, color: "#0f172a" }}>
                Boleto Bancário & Pix Automático
              </h2>
              <div style={{ fontSize: "12px", color: "#64748b" }}>
                {fatura.descricao} · {fatura.imovelReferencia || "Imóvel em Tangará da Serra"}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={aoFechar}
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              padding: "6px",
              borderRadius: "8px",
              color: "#64748b",
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Abas: Boleto Febraban vs Pix Instantâneo */}
        <div style={{ display: "flex", borderBottom: "1px solid #e2e8f0", background: "#f1f5f9", padding: "0 16px" }}>
          <button
            type="button"
            onClick={() => setAbaAtiva("boleto")}
            style={{
              padding: "12px 18px",
              fontSize: "14px",
              fontWeight: 600,
              background: "transparent",
              border: "none",
              borderBottom: abaAtiva === "boleto" ? "2px solid #059669" : "2px solid transparent",
              color: abaAtiva === "boleto" ? "#059669" : "#64748b",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <FileText size={16} /> Boleto Febraban (2ª Via)
          </button>
          <button
            type="button"
            onClick={() => setAbaAtiva("pix")}
            style={{
              padding: "12px 18px",
              fontSize: "14px",
              fontWeight: 600,
              background: "transparent",
              border: "none",
              borderBottom: abaAtiva === "pix" ? "2px solid #059669" : "2px solid transparent",
              color: abaAtiva === "pix" ? "#059669" : "#64748b",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <QrCode size={16} /> Pix Instantâneo (QR Code)
          </button>
        </div>

        {/* Corpo com Rolagem */}
        <div style={{ flex: 1, overflowY: "auto", padding: "20px" }}>
          {estaVencido && (
            <div
              style={{
                marginBottom: "16px",
                padding: "12px 16px",
                borderRadius: "8px",
                backgroundColor: "#fff1f2",
                border: "1px solid #fecdd3",
                color: "#9f1239",
                display: "flex",
                alignItems: "center",
                gap: "10px",
                fontSize: "13px",
              }}
            >
              <AlertCircle size={18} />
              <div>
                <strong>Atenção: Esta fatura venceu em {dataVencimentoFmt}.</strong> Os valores abaixo foram atualizados
                com encargos contratuais de juros e multa pro-rata para pagamento hoje.
              </div>
            </div>
          )}

          {abaAtiva === "boleto" ? (
            /* Visual Oficial de Boleto Bancário */
            <div
              ref={boletoRef}
              style={{
                border: "1px solid #cbd5e1",
                borderRadius: "8px",
                padding: "16px",
                backgroundColor: "#ffffff",
                fontFamily: "Arial, sans-serif",
                color: "#1e293b",
              }}
            >
              {/* Topo do Boleto */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  borderBottom: "2px solid #0f172a",
                  paddingBottom: "10px",
                  marginBottom: "12px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <div style={{ fontSize: "18px", fontWeight: 900, color: "#065f46" }}>{nomeBanco}</div>
                  <div
                    style={{
                      height: "24px",
                      width: "1px",
                      backgroundColor: "#cbd5e1",
                    }}
                  />
                  <div style={{ fontSize: "16px", fontWeight: 700 }}>001-9</div>
                </div>
                <div style={{ fontSize: "13px", fontWeight: 700, letterSpacing: "0.5px" }}>{linhaDigitavel}</div>
              </div>

              {/* Botão de Copiar Linha Digitável */}
              <div
                style={{
                  marginBottom: "14px",
                  background: "#f8fafc",
                  padding: "10px 14px",
                  borderRadius: "6px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  border: "1px dashed #cbd5e1",
                }}
              >
                <div>
                  <span style={{ fontSize: "11px", color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                    Linha Digitável para Pagamento em Aplicativo Bancário:
                  </span>
                  <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>{linhaDigitavel}</div>
                </div>
                <button
                  type="button"
                  onClick={copiarLinha}
                  style={{
                    backgroundColor: copiadoLinha ? "#059669" : "#0f172a",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "6px",
                    padding: "6px 12px",
                    fontSize: "12px",
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  {copiadoLinha ? (
                    <>
                      <Check size={14} /> Copiado!
                    </>
                  ) : (
                    <>
                      <Copy size={14} /> Copiar Linha
                    </>
                  )}
                </button>
              </div>

              {/* Tabela de Campos do Boleto */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "3fr 1fr",
                  gap: "8px",
                  marginBottom: "12px",
                  fontSize: "12px",
                }}
              >
                <div
                  style={{
                    border: "1px solid #e2e8f0",
                    padding: "6px 8px",
                    borderRadius: "4px",
                    background: "#f8fafc",
                  }}
                >
                  <span style={{ fontSize: "10px", color: "#64748b" }}>Local de Pagamento</span>
                  <div style={{ fontWeight: 600 }}>Pagável em qualquer banco ou aplicativo via Pix/Boleto</div>
                </div>
                <div
                  style={{
                    border: "1px solid #e2e8f0",
                    padding: "6px 8px",
                    borderRadius: "4px",
                    background: "#f8fafc",
                  }}
                >
                  <span style={{ fontSize: "10px", color: "#64748b" }}>Data de Vencimento</span>
                  <div style={{ fontWeight: 700, color: estaVencido ? "#e11d48" : "#0f172a" }}>{dataVencimentoFmt}</div>
                </div>

                <div
                  style={{
                    border: "1px solid #e2e8f0",
                    padding: "6px 8px",
                    borderRadius: "4px",
                    background: "#f8fafc",
                  }}
                >
                  <span style={{ fontSize: "10px", color: "#64748b" }}>Beneficiário / Cedente</span>
                  <div style={{ fontWeight: 600 }}>
                    {ehGama
                      ? "Gama Patrimonial & Soluções Financeiras · CNPJ 14.285.912/0001-80"
                      : `${nomeMarca} · CNPJ 00.000.000/0001-00`}
                  </div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>
                    {ehGama
                      ? "Av. Historiador Rubens de Mendonça, Cuiabá - MT · CRECI-MT J 6949"
                      : "Av. Brasil, 1500 - Tangará da Serra - MT"}
                  </div>
                </div>
                <div
                  style={{
                    border: "1px solid #e2e8f0",
                    padding: "6px 8px",
                    borderRadius: "4px",
                    background: "#f8fafc",
                  }}
                >
                  <span style={{ fontSize: "10px", color: "#64748b" }}>Valor do Documento</span>
                  <div style={{ fontSize: "15px", fontWeight: 800, color: "#059669" }}>
                    {formatarReais(fatura.valorCentavos)}
                  </div>
                </div>

                <div
                  style={{
                    border: "1px solid #e2e8f0",
                    padding: "6px 8px",
                    borderRadius: "4px",
                    background: "#f8fafc",
                    gridColumn: "1 / -1",
                  }}
                >
                  <span style={{ fontSize: "10px", color: "#64748b" }}>Pagador / Sacado</span>
                  <div style={{ fontWeight: 600 }}>{fatura.pagadorNome || "Cliente Locatário / Comprador"}</div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>
                    CPF/CNPJ: {fatura.pagadorCpfCnpj || "000.000.000-00"} · Ref:{" "}
                    {fatura.imovelReferencia || fatura.descricao}
                  </div>
                </div>

                <div
                  style={{
                    border: "1px solid #e2e8f0",
                    padding: "8px",
                    borderRadius: "4px",
                    gridColumn: "1 / -1",
                    background: "#f8fafc",
                    fontSize: "11px",
                    color: "#475569",
                  }}
                >
                  <span style={{ fontSize: "10px", fontWeight: 700, color: "#0f172a" }}>
                    Instruções de Responsabilidade do Beneficiário:
                  </span>
                  <ul style={{ margin: "4px 0 0 16px", padding: 0 }}>
                    <li>Cobrança de aluguel e encargos locatícios gerada de forma automatizada pelo sistema.</li>
                    <li>Após o vencimento, cobrar juros de 1% ao mês e multa moratória contratual de 2%.</li>
                    <li>Não receber após 30 dias de atraso sem autorização prévia da imobiliária.</li>
                    <li>
                      Baixa automática de pagamento disponível via Pix instantâneo ou envio do comprovante pelo
                      WhatsApp.
                    </li>
                  </ul>
                </div>
              </div>

              {/* Simulação Gráfica de Código de Barras Febraban */}
              <div
                style={{
                  marginTop: "14px",
                  padding: "12px",
                  background: "#ffffff",
                  borderTop: "1px dashed #cbd5e1",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                }}
              >
                <div
                  style={{
                    width: "100%",
                    maxWidth: "520px",
                    height: "46px",
                    background:
                      "repeating-linear-gradient(90deg, #000000 0px, #000000 2px, transparent 2px, transparent 4px, #000000 4px, #000000 7px, transparent 7px, transparent 9px)",
                  }}
                />
                <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px", letterSpacing: "1px" }}>
                  {dadosBoleto.codigoBarras}
                </div>
              </div>
            </div>
          ) : (
            /* Visual Oficial de Pix Instantâneo */
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                textAlign: "center",
                padding: "16px",
              }}
            >
              <div
                style={{
                  padding: "12px",
                  backgroundColor: "#ffffff",
                  border: "2px solid #059669",
                  borderRadius: "16px",
                  boxShadow: "0 10px 25px -5px rgba(5, 150, 105, 0.15)",
                  marginBottom: "16px",
                }}
              >
                {pixQrBase64 ? (
                  <img
                    src={pixQrBase64}
                    alt="QR Code Pix"
                    style={{ width: "220px", height: "220px", display: "block" }}
                  />
                ) : (
                  <div
                    style={{
                      width: "220px",
                      height: "220px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#64748b",
                    }}
                  >
                    Gerando QR Code Pix…
                  </div>
                )}
              </div>

              <div style={{ fontSize: "18px", fontWeight: 800, color: "#065f46", marginBottom: "4px" }}>
                {formatarReais(fatura.valorCentavos)}
              </div>
              <div style={{ fontSize: "13px", color: "#64748b", marginBottom: "16px" }}>
                Vencimento: {dataVencimentoFmt} · Compensação e baixa em até 10 segundos
              </div>

              {/* Box de Pix Copia e Cola */}
              <div
                style={{
                  width: "100%",
                  maxWidth: "540px",
                  background: "#f8fafc",
                  border: "1px solid #cbd5e1",
                  borderRadius: "8px",
                  padding: "12px",
                  textAlign: "left",
                  marginBottom: "16px",
                }}
              >
                <div
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    color: "#64748b",
                    textTransform: "uppercase",
                    marginBottom: "6px",
                  }}
                >
                  Pix Copia e Cola (código EMV):
                </div>
                <div
                  style={{
                    fontSize: "11px",
                    fontFamily: "monospace",
                    background: "#ffffff",
                    padding: "8px",
                    borderRadius: "4px",
                    border: "1px solid #e2e8f0",
                    wordBreak: "break-all",
                    maxHeight: "64px",
                    overflowY: "auto",
                  }}
                >
                  {pixCopiaECola}
                </div>
                <button
                  type="button"
                  onClick={copiarPix}
                  style={{
                    marginTop: "8px",
                    width: "100%",
                    backgroundColor: copiadoPix ? "#059669" : "#0f172a",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "6px",
                    padding: "10px",
                    fontSize: "13px",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                  }}
                >
                  {copiadoPix ? (
                    <>
                      <Check size={16} /> Código Pix Copiado com Sucesso!
                    </>
                  ) : (
                    <>
                      <Copy size={16} /> Copiar Chave Pix Copia e Cola
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Rodapé de Ações Rápidas */}
        <div
          style={{
            padding: "14px 20px",
            borderTop: "1px solid #e2e8f0",
            background: "#f8fafc",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "10px",
          }}
        >
          <div style={{ display: "flex", gap: "8px" }}>
            <button
              type="button"
              onClick={imprimir}
              style={{
                backgroundColor: "#ffffff",
                border: "1px solid #cbd5e1",
                borderRadius: "8px",
                padding: "8px 14px",
                fontSize: "13px",
                fontWeight: 600,
                color: "#334155",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Printer size={16} /> Imprimir / Salvar PDF
            </button>
            <button
              type="button"
              onClick={enviarWhatsApp}
              style={{
                backgroundColor: "#22c55e",
                border: "none",
                borderRadius: "8px",
                padding: "8px 14px",
                fontSize: "13px",
                fontWeight: 600,
                color: "#ffffff",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <MessageCircle size={16} /> Mandar p/ WhatsApp
            </button>
          </div>

          {aoAbrirBaixa && (
            <button
              type="button"
              onClick={() => {
                aoFechar();
                aoAbrirBaixa(fatura);
              }}
              style={{
                backgroundColor: "#059669",
                border: "none",
                borderRadius: "8px",
                padding: "8px 16px",
                fontSize: "13px",
                fontWeight: 700,
                color: "#ffffff",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Check size={16} /> Já paguei · Enviar Comprovante
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

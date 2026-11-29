import { Check, FileCheck, MessageCircle, Printer, ShieldCheck, Upload, X } from "lucide-react";
import { useState } from "react";
import {
  emitirReciboQuitacao,
  formatarReais,
  type ReciboQuitacao,
} from "../../../../packages/mod-portal/src/automacao-cobranca";
import { useSite } from "../lib/marca";
import type { FaturaBoletoPix } from "./ModalBoletoPix";

interface ModalBaixaWhatsAppProps {
  fatura: FaturaBoletoPix;
  aoFechar: () => void;
  aoSucessoBaixa?: (recibo: ReciboQuitacao) => void;
}

export function ModalBaixaWhatsApp({ fatura, aoFechar, aoSucessoBaixa }: ModalBaixaWhatsAppProps) {
  const site = useSite();
  const nomeMarca = site.marca?.nome || "Gama Patrimonial";
  const [canal, setCanal] = useState<"whatsapp" | "pix_instantaneo" | "upload_arquivo">("whatsapp");
  // Autenticação do comprovante: digitada pela equipe a partir do comprovante do banco, nunca gerada aqui.
  const [autenticacao, setAutenticacao] = useState("");
  const [bancoOrigem, setBancoOrigem] = useState("Banco do Brasil");
  const [nomePagador, setNomePagador] = useState(fatura.pagadorNome || "");
  const [cpfPagador, _setCpfPagador] = useState(fatura.pagadorCpfCnpj || "");
  const [dataPagamento, setDataPagamento] = useState(new Date().toISOString().slice(0, 10));
  const [arquivoNome, setArquivoNome] = useState<string | null>(null);
  const [processando, setProcessando] = useState(false);
  const [reciboGerado, setReciboGerado] = useState<ReciboQuitacao | null>(null);

  const handleSimularBaixa = () => {
    setProcessando(true);
    setTimeout(() => {
      const recibo = emitirReciboQuitacao(
        fatura.id,
        fatura.descricao,
        fatura.competencia || new Date().toISOString().slice(0, 7),
        nomePagador,
        cpfPagador,
        fatura.valorCentavos,
        dataPagamento,
        canal === "whatsapp"
          ? "WhatsApp Business"
          : canal === "pix_instantaneo"
            ? "Pix Instantâneo"
            : "Comprovante Bancário",
        autenticacao,
      );

      setReciboGerado(recibo);
      setProcessando(false);
      if (aoSucessoBaixa) aoSucessoBaixa(recibo);
    }, 1200);
  };

  const enviarComprovanteWhatsApp = () => {
    const texto =
      `*Comprovante de Pagamento - ${nomeMarca}*\n\n` +
      `Olá! Estou enviando o comprovante da fatura: *${fatura.descricao}*\n` +
      `Valor Pago: *${formatarReais(fatura.valorCentavos)}*\n` +
      `Data do Pagamento: *${new Date(`${dataPagamento}T12:00:00Z`).toLocaleDateString("pt-BR")}*\n` +
      `Autenticação Bancária: *${autenticacao}*\n` +
      `Pagador: *${nomePagador}*\n\n` +
      `Favor confirmar a baixa e emitir o recibo de quitação. Obrigado!`;

    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(texto)}`, "_blank");
  };

  const imprimirRecibo = () => {
    window.print();
  };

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
          maxWidth: "680px",
          maxHeight: "92vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          overflow: "hidden",
        }}
      >
        {/* Cabeçalho */}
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
              <FileCheck size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: "16px", fontWeight: 700, margin: 0, color: "#0f172a" }}>
                {reciboGerado ? "Recibo Oficial de Quitação" : "Informar Pagamento & Baixa pelo WhatsApp"}
              </h2>
              <div style={{ fontSize: "12px", color: "#64748b" }}>
                {fatura.descricao} · {formatarReais(fatura.valorCentavos)}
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

        {/* Conteúdo */}
        <div style={{ flex: 1, overflowY: "auto", padding: "20px" }}>
          {!reciboGerado ? (
            <>
              {/* Seleção do Canal de Baixa */}
              <div style={{ marginBottom: "20px" }}>
                <span style={{ fontSize: "12px", fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
                  Como deseja informar e realizar a baixa do pagamento?
                </span>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                    gap: "10px",
                    marginTop: "8px",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setCanal("whatsapp")}
                    style={{
                      padding: "12px",
                      borderRadius: "10px",
                      border: canal === "whatsapp" ? "2px solid #22c55e" : "1px solid #cbd5e1",
                      background: canal === "whatsapp" ? "#f0fdf4" : "#ffffff",
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                  >
                    <div
                      style={{ display: "flex", alignItems: "center", gap: "8px", color: "#15803d", fontWeight: 700 }}
                    >
                      <MessageCircle size={18} /> Via WhatsApp
                    </div>
                    <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
                      Envio de comprovante ou mensagem direta no WhatsApp oficial
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCanal("pix_instantaneo")}
                    style={{
                      padding: "12px",
                      borderRadius: "10px",
                      border: canal === "pix_instantaneo" ? "2px solid #059669" : "1px solid #cbd5e1",
                      background: canal === "pix_instantaneo" ? "#ecfdf5" : "#ffffff",
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                  >
                    <div
                      style={{ display: "flex", alignItems: "center", gap: "8px", color: "#065f46", fontWeight: 700 }}
                    >
                      <Check size={18} /> Pix Instantâneo
                    </div>
                    <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
                      Conciliação automática via Webhook Bancário em até 10s
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCanal("upload_arquivo")}
                    style={{
                      padding: "12px",
                      borderRadius: "10px",
                      border: canal === "upload_arquivo" ? "2px solid #3b82f6" : "1px solid #cbd5e1",
                      background: canal === "upload_arquivo" ? "#eff6ff" : "#ffffff",
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                  >
                    <div
                      style={{ display: "flex", alignItems: "center", gap: "8px", color: "#1d4ed8", fontWeight: 700 }}
                    >
                      <Upload size={18} /> Anexo Direto
                    </div>
                    <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
                      Upload de PDF ou foto do comprovante bancário
                    </div>
                  </button>
                </div>
              </div>

              {/* Formulário de Dados da Baixa / Comprovante */}
              <div
                style={{
                  background: "#f8fafc",
                  borderRadius: "12px",
                  padding: "16px",
                  border: "1px solid #e2e8f0",
                  marginBottom: "16px",
                }}
              >
                <h3 style={{ fontSize: "13px", fontWeight: 700, margin: "0 0 12px 0", color: "#0f172a" }}>
                  Dados do Comprovante de Pagamento
                </h3>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <div>
                    <label style={{ fontSize: "11px", fontWeight: 600, color: "#64748b", display: "block" }}>
                      Autenticação Bancária
                      <input
                        type="text"
                        value={autenticacao}
                        onChange={(e) => setAutenticacao(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "8px 10px",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e1",
                          fontSize: "13px",
                          marginTop: "4px",
                          display: "block",
                        }}
                      />
                    </label>
                  </div>

                  <div>
                    <label style={{ fontSize: "11px", fontWeight: 600, color: "#64748b", display: "block" }}>
                      Banco de Origem
                      <input
                        type="text"
                        value={bancoOrigem}
                        onChange={(e) => setBancoOrigem(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "8px 10px",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e1",
                          fontSize: "13px",
                          marginTop: "4px",
                          display: "block",
                        }}
                      />
                    </label>
                  </div>

                  <div>
                    <label style={{ fontSize: "11px", fontWeight: 600, color: "#64748b", display: "block" }}>
                      Nome do Pagador
                      <input
                        type="text"
                        value={nomePagador}
                        onChange={(e) => setNomePagador(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "8px 10px",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e1",
                          fontSize: "13px",
                          marginTop: "4px",
                          display: "block",
                        }}
                      />
                    </label>
                  </div>

                  <div>
                    <label style={{ fontSize: "11px", fontWeight: 600, color: "#64748b", display: "block" }}>
                      Data do Pagamento
                      <input
                        type="date"
                        value={dataPagamento}
                        onChange={(e) => setDataPagamento(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "8px 10px",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e1",
                          fontSize: "13px",
                          marginTop: "4px",
                          display: "block",
                        }}
                      />
                    </label>
                  </div>

                  {canal === "upload_arquivo" && (
                    <div style={{ gridColumn: "1 / -1" }}>
                      <label style={{ fontSize: "11px", fontWeight: 600, color: "#64748b", display: "block" }}>
                        Arquivo do Comprovante (PDF ou Foto)
                        <input
                          type="file"
                          accept="image/*,application/pdf"
                          onChange={(e) => {
                            if (e.target.files?.[0]) setArquivoNome(e.target.files[0].name);
                          }}
                          style={{ marginTop: "4px", fontSize: "12px", display: "block" }}
                        />
                      </label>
                      {arquivoNome && (
                        <div style={{ fontSize: "12px", color: "#059669", marginTop: "4px", fontWeight: 600 }}>
                          ✓ Arquivo carregado: {arquivoNome}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {canal === "whatsapp" && (
                <div
                  style={{
                    padding: "12px 16px",
                    backgroundColor: "#f0fdf4",
                    border: "1px solid #bbf7d0",
                    borderRadius: "8px",
                    marginBottom: "16px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <div style={{ fontSize: "13px", color: "#166534" }}>
                    Deseja enviar o comprovante direto para a nossa equipe no WhatsApp?
                  </div>
                  <button
                    type="button"
                    onClick={enviarComprovanteWhatsApp}
                    style={{
                      backgroundColor: "#22c55e",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: "6px",
                      padding: "8px 14px",
                      fontSize: "12px",
                      fontWeight: 700,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <MessageCircle size={14} /> Abrir WhatsApp
                  </button>
                </div>
              )}
            </>
          ) : (
            /* Visual Oficial do Recibo de Quitação Gerado */
            <div
              style={{
                border: "2px solid #059669",
                borderRadius: "12px",
                padding: "20px",
                backgroundColor: "#ffffff",
                fontFamily: "Arial, sans-serif",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  borderBottom: "1px solid #e2e8f0",
                  paddingBottom: "12px",
                  marginBottom: "14px",
                }}
              >
                <div>
                  <div style={{ fontSize: "18px", fontWeight: 800, color: "#065f46" }}>{reciboGerado.empresaNome}</div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>
                    {reciboGerado.empresaCreci} · {reciboGerado.cidadeUf}
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>{reciboGerado.numeroRecibo}</div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>
                    Emitido em: {new Date(reciboGerado.emitidoEm).toLocaleString("pt-BR")}
                  </div>
                </div>
              </div>

              <div
                style={{
                  textAlign: "center",
                  background: "#f0fdf4",
                  border: "1px solid #bbf7d0",
                  borderRadius: "8px",
                  padding: "10px",
                  marginBottom: "16px",
                }}
              >
                <div style={{ fontSize: "12px", fontWeight: 700, color: "#166534", textTransform: "uppercase" }}>
                  Status da Operação: Baixa Efetuada com Sucesso ✓
                </div>
                <div style={{ fontSize: "20px", fontWeight: 900, color: "#059669", marginTop: "2px" }}>
                  {formatarReais(reciboGerado.valorTotalPagoCentavos)}
                </div>
              </div>

              <div style={{ fontSize: "13px", lineHeight: "1.6", color: "#334155", marginBottom: "16px" }}>
                Declaramos que recebemos de <strong>{reciboGerado.locatarioNome}</strong> (CPF/CNPJ{" "}
                {reciboGerado.locatarioCpfCnpj}) a quantia supra de{" "}
                <strong>{formatarReais(reciboGerado.valorTotalPagoCentavos)}</strong> referente ao pagamento da fatura{" "}
                <strong>{reciboGerado.imovelTitulo}</strong> (Competência {reciboGerado.competencia}), liquidada via{" "}
                <strong>{reciboGerado.canalBaixa}</strong> com autenticação bancária{" "}
                <code>{reciboGerado.autenticacaoBancaria}</code> em{" "}
                {new Date(`${reciboGerado.dataPagamento}T12:00:00Z`).toLocaleDateString("pt-BR")}.
              </div>

              <div
                style={{
                  borderTop: "1px dashed #cbd5e1",
                  paddingTop: "10px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  fontSize: "11px",
                  color: "#64748b",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <ShieldCheck size={16} color="#059669" /> Assinatura Digital Criptográfica:
                </div>
                <div style={{ fontFamily: "monospace", fontWeight: 700 }}>{reciboGerado.hashAssinatura}</div>
              </div>
            </div>
          )}
        </div>

        {/* Rodapé de Ações */}
        <div
          style={{
            padding: "14px 20px",
            borderTop: "1px solid #e2e8f0",
            background: "#f8fafc",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          {!reciboGerado ? (
            <>
              <button
                type="button"
                onClick={aoFechar}
                style={{
                  backgroundColor: "#ffffff",
                  border: "1px solid #cbd5e1",
                  borderRadius: "8px",
                  padding: "8px 14px",
                  fontSize: "13px",
                  fontWeight: 600,
                  color: "#64748b",
                  cursor: "pointer",
                }}
              >
                Cancelar
              </button>

              <button
                type="button"
                disabled={processando || autenticacao.trim().length < 4 || !nomePagador.trim()}
                onClick={handleSimularBaixa}
                style={{
                  backgroundColor: processando ? "#94a3b8" : "#059669",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "8px",
                  padding: "10px 18px",
                  fontSize: "13px",
                  fontWeight: 700,
                  cursor: processando ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                {processando ? (
                  "Processando Baixa…"
                ) : (
                  <>
                    <Check size={16} /> Confirmar Baixa & Emitir Recibo
                  </>
                )}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={imprimirRecibo}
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
                <Printer size={16} /> Imprimir Recibo de Quitação
              </button>

              <button
                type="button"
                onClick={aoFechar}
                style={{
                  backgroundColor: "#059669",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "8px",
                  padding: "10px 18px",
                  fontSize: "13px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Concluir
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

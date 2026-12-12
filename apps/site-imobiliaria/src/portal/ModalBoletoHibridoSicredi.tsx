import { Check, Copy, Printer, X } from "lucide-react";
import { useState } from "react";

export interface DadosBoletoHibrido {
  id: string;
  descricao: string;
  valorCentavos: number;
  vencimento: string;
  linhaDigitavel: string;
  pixCopiaECola: string;
  codigoBarras: string;
  nossoNumero: string;
  documentoNumero: string;
  beneficiario: {
    nome: string;
    cnpj: string;
    agenciaCodigo: string;
    endereco: string;
  };
  pagador: {
    nome: string;
    cpfCnpj: string;
    endereco: string;
  };
  instrucoes: string[];
}

interface Props {
  boleto: DadosBoletoHibrido;
  aoFechar: () => void;
}

export default function ModalBoletoHibridoSicredi({ boleto, aoFechar }: Props) {
  const [copiouLinha, setCopiouLinha] = useState(false);
  const [copiouPix, setCopiouPix] = useState(false);

  const copiarTexto = (texto: string, tipo: "linha" | "pix") => {
    navigator.clipboard.writeText(texto);
    if (tipo === "linha") {
      setCopiouLinha(true);
      setTimeout(() => setCopiouLinha(false), 3000);
    } else {
      setCopiouPix(true);
      setTimeout(() => setCopiouPix(false), 3000);
    }
  };

  const valorReais = (boleto.valorCentavos / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: "rgba(15, 23, 42, 0.75)",
        backdropFilter: "blur(5px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 10000,
        padding: "16px",
      }}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          width: "100%",
          maxWidth: 780,
          maxHeight: "92vh",
          overflowY: "auto",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* CABEÇALHO DO MODAL */}
        <div
          style={{
            padding: "16px 24px",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            background: "#f8fafc",
            borderRadius: "12px 12px 0 0",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span
              style={{
                background: "#059669",
                color: "#ffffff",
                padding: "4px 8px",
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 900,
              }}
            >
              748-X | SICREDI
            </span>
            <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: "#0f172a" }}>
              Boleto Híbrido com Pix Instantâneo
            </h3>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button
              type="button"
              onClick={() => window.print()}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                background: "#ffffff",
                border: "1px solid #cbd5e1",
                borderRadius: 6,
                padding: "6px 12px",
                fontSize: 12,
                fontWeight: 700,
                color: "#334155",
                cursor: "pointer",
              }}
            >
              <Printer size={15} /> Imprimir Boleto
            </button>
            <button
              type="button"
              onClick={aoFechar}
              style={{
                background: "transparent",
                border: "none",
                cursor: "pointer",
                color: "#64748b",
                padding: 4,
              }}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* CORPO: ÁREA PIX DESTACADA */}
        <div style={{ padding: "20px 24px" }}>
          <div
            style={{
              background: "#ecfdf5",
              border: "1px solid #a7f3d0",
              borderRadius: 10,
              padding: 16,
              marginBottom: 20,
              display: "flex",
              alignItems: "center",
              gap: 20,
              flexWrap: "wrap",
            }}
          >
            {/* QR CODE PIX EM SVG */}
            <div
              style={{
                background: "#ffffff",
                padding: 10,
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
              }}
            >
              <svg width="120" height="120" viewBox="0 0 100 100">
                <title>QR Code Pix Instantâneo</title>
                <rect width="100" height="100" fill="#ffffff" />
                {/* Marcadores de canto QR Code */}
                <rect x="5" y="5" width="28" height="28" fill="#065f46" rx="4" />
                <rect x="9" y="9" width="20" height="20" fill="#ffffff" rx="2" />
                <rect x="13" y="13" width="12" height="12" fill="#065f46" rx="1" />

                <rect x="67" y="5" width="28" height="28" fill="#065f46" rx="4" />
                <rect x="71" y="9" width="20" height="20" fill="#ffffff" rx="2" />
                <rect x="75" y="13" width="12" height="12" fill="#065f46" rx="1" />

                <rect x="5" y="67" width="28" height="28" fill="#065f46" rx="4" />
                <rect x="9" y="71" width="20" height="20" fill="#ffffff" rx="2" />
                <rect x="13" y="75" width="12" height="12" fill="#065f46" rx="1" />

                {/* Padrão de dados decorativo */}
                <rect x="40" y="8" width="6" height="6" fill="#065f46" />
                <rect x="52" y="14" width="6" height="6" fill="#065f46" />
                <rect x="42" y="24" width="6" height="6" fill="#065f46" />
                <rect x="12" y="42" width="6" height="6" fill="#065f46" />
                <rect x="24" y="48" width="6" height="6" fill="#065f46" />
                <rect x="42" y="42" width="16" height="16" fill="#047857" rx="3" />
                <rect x="46" y="46" width="8" height="8" fill="#ffffff" rx="1" />
                <rect x="68" y="44" width="6" height="6" fill="#065f46" />
                <rect x="80" y="52" width="6" height="6" fill="#065f46" />
                <rect x="44" y="72" width="6" height="6" fill="#065f46" />
                <rect x="56" y="80" width="6" height="6" fill="#065f46" />
                <rect x="74" y="74" width="6" height="6" fill="#065f46" />
                <rect x="84" y="84" width="6" height="6" fill="#065f46" />
              </svg>
              <span style={{ fontSize: 10, fontWeight: 800, color: "#065f46", marginTop: 4 }}>PIX AUTOMÁTICO</span>
            </div>

            <div style={{ flex: 1, minWidth: 260 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                <span style={{ fontSize: 11, fontWeight: 900, color: "#047857", textTransform: "uppercase" }}>
                  ⚡ Pagamento Instantâneo sem fila
                </span>
              </div>
              <h4 style={{ margin: "0 0 6px", fontSize: 16, fontWeight: 800, color: "#065f46" }}>
                Pague com Pix e libere na hora
              </h4>
              <p style={{ margin: "0 0 10px", fontSize: 12, color: "#047857" }}>
                Abra o app do seu banco, escolha <strong>Pix Copia e Cola</strong> ou aponte a câmera para o QR Code. A
                confirmação é instantânea.
              </p>

              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  onClick={() => copiarTexto(boleto.pixCopiaECola, "pix")}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    background: copiouPix ? "#065f46" : "#059669",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: 6,
                    padding: "8px 14px",
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: "pointer",
                    boxShadow: "0 2px 6px rgba(224, 83, 26,0.25)",
                  }}
                >
                  {copiouPix ? <Check size={14} /> : <Copy size={14} />}
                  {copiouPix ? "Chave Pix Copiada!" : "Copiar Código Pix Copia e Cola"}
                </button>
              </div>
            </div>
          </div>

          {/* LINHA DIGITÁVEL */}
          <div
            style={{
              background: "#f8fafc",
              border: "1px solid #cbd5e1",
              borderRadius: 8,
              padding: "12px 16px",
              marginBottom: 20,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <div>
              <span style={{ fontSize: 11, fontWeight: 800, color: "#64748b", textTransform: "uppercase" }}>
                Linha Digitável do Boleto Bancário
              </span>
              <div
                style={{
                  fontSize: 14,
                  fontWeight: 800,
                  color: "#0f172a",
                  letterSpacing: 0.5,
                  fontFamily: "monospace",
                  marginTop: 2,
                }}
              >
                {boleto.linhaDigitavel}
              </div>
            </div>

            <button
              type="button"
              onClick={() => copiarTexto(boleto.linhaDigitavel, "linha")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                background: copiouLinha ? "#0f172a" : "#ffffff",
                color: copiouLinha ? "#ffffff" : "#0f172a",
                border: "1px solid #cbd5e1",
                borderRadius: 6,
                padding: "6px 12px",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {copiouLinha ? <Check size={14} /> : <Copy size={14} />}
              {copiouLinha ? "Linha Copiada!" : "Copiar Linha Digitável"}
            </button>
          </div>

          {/* ESPELHO FORMAL DO BOLETO FEBRABAN */}
          <div
            style={{
              border: "2px solid #0f172a",
              borderRadius: 6,
              padding: 16,
              fontSize: 12,
              fontFamily: "sans-serif",
              color: "#0f172a",
            }}
          >
            {/* TOPO BOLETO */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                borderBottom: "2px solid #0f172a",
                paddingBottom: 8,
                marginBottom: 10,
              }}
            >
              <div style={{ fontWeight: 900, fontSize: 18, paddingRight: 16, borderRight: "2px solid #0f172a" }}>
                Sicredi
              </div>
              <div style={{ fontWeight: 900, fontSize: 18, padding: "0 16px", borderRight: "2px solid #0f172a" }}>
                748-X
              </div>
              <div style={{ flex: 1, textAlign: "right", fontWeight: 800, fontSize: 13, fontFamily: "monospace" }}>
                {boleto.linhaDigitavel}
              </div>
            </div>

            {/* GRID DO RECIBO DO PAGADOR */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "3fr 1fr",
                borderBottom: "1px solid #cbd5e1",
                paddingBottom: 6,
              }}
            >
              <div>
                <span style={{ fontSize: 10, color: "#64748b", display: "block" }}>Local de Pagamento</span>
                <strong>Pagável em qualquer banco ou via Pix até o vencimento</strong>
              </div>
              <div style={{ textAlign: "right" }}>
                <span style={{ fontSize: 10, color: "#64748b", display: "block" }}>Data de Vencimento</span>
                <strong style={{ fontSize: 14, color: "#dc2626" }}>{boleto.vencimento}</strong>
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "3fr 1fr",
                borderBottom: "1px solid #cbd5e1",
                padding: "6px 0",
              }}
            >
              <div>
                <span style={{ fontSize: 10, color: "#64748b", display: "block" }}>Beneficiário / Cedente</span>
                <strong>{boleto.beneficiario.nome}</strong> (CNPJ: {boleto.beneficiario.cnpj})
              </div>
              <div style={{ textAlign: "right" }}>
                <span style={{ fontSize: 10, color: "#64748b", display: "block" }}>Agência / Código Beneficiário</span>
                <strong>{boleto.beneficiario.agenciaCodigo}</strong>
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr 1fr 1fr",
                borderBottom: "1px solid #cbd5e1",
                padding: "6px 0",
              }}
            >
              <div>
                <span style={{ fontSize: 10, color: "#64748b", display: "block" }}>Data do Documento</span>
                <span>{new Date().toLocaleDateString("pt-BR")}</span>
              </div>
              <div>
                <span style={{ fontSize: 10, color: "#64748b", display: "block" }}>Número do Documento</span>
                <span>{boleto.documentoNumero}</span>
              </div>
              <div>
                <span style={{ fontSize: 10, color: "#64748b", display: "block" }}>Espécie Doc.</span>
                <span>DM</span>
              </div>
              <div style={{ textAlign: "right" }}>
                <span style={{ fontSize: 10, color: "#64748b", display: "block" }}>Nosso Número</span>
                <strong>{boleto.nossoNumero}</strong>
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "3fr 1fr",
                borderBottom: "1px solid #cbd5e1",
                padding: "6px 0",
              }}
            >
              <div>
                <span style={{ fontSize: 10, color: "#64748b", display: "block" }}>
                  Instruções de Responsabilidade do Beneficiário
                </span>
                <ul style={{ margin: "4px 0 0 16px", padding: 0, fontSize: 11, color: "#475569" }}>
                  {boleto.instrucoes.map((ins) => (
                    <li key={ins}>{ins}</li>
                  ))}
                </ul>
              </div>
              <div style={{ textAlign: "right" }}>
                <span style={{ fontSize: 10, color: "#64748b", display: "block" }}>(=) Valor do Documento</span>
                <strong style={{ fontSize: 16, color: "#059669" }}>{valorReais}</strong>
              </div>
            </div>

            <div style={{ padding: "8px 0 0" }}>
              <span style={{ fontSize: 10, color: "#64748b", display: "block" }}>Pagador / Sacado</span>
              <strong>{boleto.pagador.nome}</strong> (CPF/CNPJ: {boleto.pagador.cpfCnpj})
              <div style={{ fontSize: 11, color: "#64748b" }}>{boleto.pagador.endereco}</div>
            </div>

            {/* CÓDIGO DE BARRAS ILUSTRATIVO PADRÃO FEBRABAN */}
            <div style={{ marginTop: 16, paddingTop: 10, borderTop: "1px dashed #cbd5e1", textAlign: "center" }}>
              <svg width="100%" height="50" style={{ maxHeight: 50 }}>
                <title>Código de Barras Padrão Febraban</title>
                {Array.from({ length: 65 }).map((_, i) => {
                  const width = i % 3 === 0 || i % 7 === 0 ? 3 : 1.5;
                  const x = i * 7.5 + 20;
                  return <rect key={`bar-${x}`} x={x} y="5" width={width} height="40" fill="#0f172a" />;
                })}
              </svg>
              <span style={{ fontSize: 10, color: "#94a3b8", fontFamily: "monospace" }}>
                Autenticação Mecânica / Ficha de Compensação Sicredi
              </span>
            </div>
          </div>
        </div>

        {/* RODAPÉ DO MODAL */}
        <div
          style={{
            padding: "14px 24px",
            borderTop: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "flex-end",
            background: "#f8fafc",
            borderRadius: "0 0 12px 12px",
          }}
        >
          <button
            type="button"
            onClick={aoFechar}
            style={{
              padding: "8px 20px",
              background: "#0f172a",
              color: "#ffffff",
              border: "none",
              borderRadius: 6,
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}

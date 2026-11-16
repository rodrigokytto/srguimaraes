import { FileCheck, Printer, ShieldCheck, X } from "lucide-react";

export interface DadosReciboQuitacao {
  id: string;
  numeroRecibo: string;
  dataPagamento: string;
  dataEmissao: string;
  valorTotalCentavos: number;
  pagador: {
    nome: string;
    cpfCnpj: string;
  };
  beneficiario: {
    nome: string;
    cnpj: string;
  };
  contratoReferencia: string;
  competencia: string;
  discriminacao: {
    item: string;
    valorCentavos: number;
  }[];
  formaLiquidacao: string;
  nsuTransacao: string;
  hashAutenticacaoSha256: string;
}

interface Props {
  recibo: DadosReciboQuitacao;
  aoFechar: () => void;
}

export default function ModalReciboQuitacaoAutenticado({ recibo, aoFechar }: Props) {
  const valorTotalReais = (recibo.valorTotalCentavos / 100).toLocaleString("pt-BR", {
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
          maxWidth: 680,
          maxHeight: "92vh",
          overflowY: "auto",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* TOPO */}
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
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <FileCheck size={20} color="#059669" />
            <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: "#0f172a" }}>
              Recibo Digital Autenticado de Quitação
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
              <Printer size={15} /> Imprimir Recibo
            </button>
            <button
              type="button"
              onClick={aoFechar}
              style={{
                background: "transparent",
                border: "none",
                cursor: "pointer",
                color: "#64748b",
              }}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* CORPO DO RECIBO */}
        <div style={{ padding: "24px", fontSize: 13, color: "#1e293b", lineHeight: 1.6 }}>
          {/* CABEÇALHO DA INSTITUIÇÃO */}
          <div
            style={{
              textAlign: "center",
              borderBottom: "2px solid #0f172a",
              paddingBottom: 14,
              marginBottom: 16,
            }}
          >
            <h2
              style={{ margin: "0 0 4px", fontSize: 18, fontWeight: 900, color: "#0f172a", textTransform: "uppercase" }}
            >
              {recibo.beneficiario.nome}
            </h2>
            <div style={{ fontSize: 11, color: "#64748b" }}>
              CNPJ: {recibo.beneficiario.cnpj} · Tangará da Serra - MT
            </div>
            <div
              style={{
                marginTop: 6,
                display: "inline-block",
                background: "#f1f5f9",
                padding: "2px 10px",
                borderRadius: 4,
                fontWeight: 800,
                fontSize: 12,
              }}
            >
              RECIBO Nº {recibo.numeroRecibo} · COMPETÊNCIA {recibo.competencia}
            </div>
          </div>

          {/* DECLARAÇÃO DE QUITAÇÃO */}
          <p style={{ margin: "0 0 16px", textAlign: "justify" }}>
            Declaramos para os devidos fins de direito que recebemos de <strong>{recibo.pagador.nome}</strong> (inscrito
            no CPF/CNPJ sob o nº <strong>{recibo.pagador.cpfCnpj}</strong>) a importância líquida de{" "}
            <strong>{valorTotalReais}</strong>, referente à liquidação dos encargos locatícios do contrato{" "}
            <strong>{recibo.contratoReferencia}</strong>, dando plena, rasa e irrevogável quitação exclusivamente aos
            itens e competência abaixo discriminados:
          </p>

          {/* TABELA DE DISCRIMINAÇÃO */}
          <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 16, fontSize: 12 }}>
            <thead>
              <tr style={{ background: "#f8fafc", borderTop: "1px solid #cbd5e1", borderBottom: "1px solid #cbd5e1" }}>
                <th style={{ padding: "8px 12px", textAlign: "left", color: "#475569" }}>Discriminação dos Valores</th>
                <th style={{ padding: "8px 12px", textAlign: "right", color: "#475569" }}>Valor</th>
              </tr>
            </thead>
            <tbody>
              {recibo.discriminacao.map((item) => (
                <tr key={item.item} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "8px 12px" }}>{item.item}</td>
                  <td style={{ padding: "8px 12px", textAlign: "right", fontWeight: 600 }}>
                    {(item.valorCentavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </td>
                </tr>
              ))}
              <tr style={{ background: "#ecfdf5", borderTop: "2px solid #059669" }}>
                <td style={{ padding: "10px 12px", fontWeight: 800, color: "#065f46" }}>TOTAL LÍQUIDO QUITADO</td>
                <td
                  style={{ padding: "10px 12px", textAlign: "right", fontWeight: 900, color: "#065f46", fontSize: 14 }}
                >
                  {valorTotalReais}
                </td>
              </tr>
            </tbody>
          </table>

          {/* DADOS BANCÁRIOS & NSU */}
          <div
            style={{
              background: "#f8fafc",
              padding: 12,
              borderRadius: 8,
              border: "1px solid #e2e8f0",
              fontSize: 12,
              marginBottom: 16,
            }}
          >
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <div>
                <strong>Data da Liquidação:</strong> {recibo.dataPagamento}
              </div>
              <div>
                <strong>Forma de Pagamento:</strong> {recibo.formaLiquidacao}
              </div>
              <div>
                <strong>Autenticação Bancária (NSU):</strong> {recibo.nsuTransacao}
              </div>
              <div>
                <strong>Data de Emissão do Recibo:</strong> {recibo.dataEmissao}
              </div>
            </div>
          </div>

          {/* ASSINATURA DIGITAL & CARIMBO SHA-256 */}
          <div
            style={{
              border: "1px solid #cbd5e1",
              borderRadius: 8,
              padding: 14,
              display: "flex",
              alignItems: "center",
              gap: 14,
              background: "#ffffff",
            }}
          >
            <ShieldCheck size={36} color="#059669" />
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <strong style={{ fontSize: 12, color: "#0f172a" }}>
                  Autenticidade & Integridade Digital Homologada
                </strong>
                <span
                  style={{
                    fontSize: 10,
                    background: "#dcfce7",
                    color: "#166534",
                    padding: "1px 6px",
                    borderRadius: 4,
                    fontWeight: 700,
                  }}
                >
                  ICP-Brasil / Lei 14.063/2020
                </span>
              </div>
              <div style={{ fontSize: 11, color: "#64748b", margin: "2px 0" }}>
                Este recibo possui validade jurídica plena com chave criptográfica irrefutável.
              </div>
              <div
                style={{
                  fontSize: 10,
                  fontFamily: "monospace",
                  color: "#334155",
                  background: "#f1f5f9",
                  padding: "2px 6px",
                  borderRadius: 4,
                  wordBreak: "break-all",
                }}
              >
                SHA-256: {recibo.hashAutenticacaoSha256}
              </div>
            </div>
          </div>
        </div>

        {/* FOOTER */}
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

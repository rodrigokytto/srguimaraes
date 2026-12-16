import { Printer, X } from "lucide-react";
import type { TituloContasPagarObra, TituloContasReceberObra } from "./tiposObrasSinapi";

interface Props {
  titulo: TituloContasPagarObra | TituloContasReceberObra;
  tipo: "pagar" | "receber";
  onFechar: () => void;
}

export default function ModalReciboOficial({ titulo, tipo, onFechar }: Props) {
  const isPagar = tipo === "pagar";
  const nomeParte = "favorecido" in titulo ? titulo.favorecido : titulo.clienteSacado;
  const docParte = "documentoFavorecido" in titulo ? titulo.documentoFavorecido : titulo.documentoCliente;
  const dataLiquidacao = isPagar
    ? (titulo as TituloContasPagarObra).dataPagamento
    : (titulo as TituloContasReceberObra).dataRecebimento;
  const forma = isPagar
    ? (titulo as TituloContasPagarObra).formaPagamento
    : (titulo as TituloContasReceberObra).formaRecebimento;
  const conta = isPagar
    ? (titulo as TituloContasPagarObra).contaOrigem
    : (titulo as TituloContasReceberObra).contaDestino;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15, 23, 42, 0.65)",
        zIndex: 99999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          maxWidth: 600,
          width: "100%",
          padding: 24,
          boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.25)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            borderBottom: `2px solid ${isPagar ? "#e0531a" : "#16a34a"}`,
            paddingBottom: 14,
          }}
        >
          <div>
            <span
              style={{
                fontSize: 11,
                fontWeight: 800,
                color: isPagar ? "#e0531a" : "#16a34a",
                textTransform: "uppercase",
              }}
            >
              Guimarães Construtora & Engenharia LTDA
            </span>
            <h3 style={{ margin: "4px 0 0", fontSize: 18, color: "#0f172a" }}>
              {isPagar
                ? "Recibo Oficial de Quitação & Baixa Financeira"
                : "Comprovante Oficial de Liquidação & Crédito Recebido"}
            </h3>
            <span style={{ fontSize: 11, color: "#64748b" }}>Canteiro Tangará da Serra · CNPJ 12.894.201/0001-90</span>
          </div>
          <button
            type="button"
            onClick={onFechar}
            style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: "18px 0", display: "flex", flexDirection: "column", gap: 10, fontSize: 13 }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: "#64748b" }}>Número do Título:</span>
            <strong style={{ color: "#0f172a", fontFamily: "monospace" }}>{titulo.numeroDocumento}</strong>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: "#64748b" }}>{isPagar ? "Favorecido:" : "Cliente / Sacado:"}</span>
            <strong style={{ color: "#0f172a" }}>
              {nomeParte} (CNPJ/CPF: {docParte})
            </strong>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: "#64748b" }}>Descrição:</span>
            <span style={{ color: "#0f172a" }}>{titulo.descricao}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: "#64748b" }}>Valor Bruto:</span>
            <span>{titulo.valorBruto.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</span>
          </div>
          {isPagar && "retencoes" in titulo && titulo.retencoes > 0 && (
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#dc2626" }}>Retenções Deduções (INSS / ISS / Caução):</span>
              <span style={{ color: "#dc2626" }}>
                -{titulo.retencoes.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </span>
            </div>
          )}
          {!isPagar && "deducoesTaxas" in titulo && titulo.deducoesTaxas > 0 && (
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#dc2626" }}>Taxas / Deduções:</span>
              <span style={{ color: "#dc2626" }}>
                -{titulo.deducoesTaxas.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </span>
            </div>
          )}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              paddingTop: 8,
              borderTop: "1px dashed #cbd5e1",
            }}
          >
            <strong style={{ fontSize: 15, color: "#0f172a" }}>
              {isPagar ? "Valor Total Quitado:" : "Valor Total Creditado:"}
            </strong>
            <strong style={{ fontSize: 18, color: "#15803d" }}>
              {titulo.valorLiquido.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </strong>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: "#64748b" }}>Data da Liquidação:</span>
            <strong style={{ color: "#0f172a" }}>{dataLiquidacao || "Hoje"}</strong>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: "#64748b" }}>Forma de Liquidação:</span>
            <strong style={{ color: "#0f172a", textTransform: "uppercase" }}>{forma || "PIX"}</strong>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: "#64748b" }}>{isPagar ? "Conta Debitada:" : "Conta Creditada:"}</span>
            <span>{conta || "Banco do Brasil C/C 28940-1"}</span>
          </div>

          {titulo.comprovanteNome && (
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#64748b" }}>Arquivo Comprovante:</span>
              <span style={{ color: "#0284c7", fontWeight: 700 }}>📎 {titulo.comprovanteNome}</span>
            </div>
          )}

          <div
            style={{
              background: "#f0fdf4",
              border: "1px solid #bbf7d0",
              padding: "10px 14px",
              borderRadius: 6,
              marginTop: 8,
            }}
          >
            <span style={{ fontSize: 11, color: "#166534", fontWeight: 700, display: "block" }}>
              Autenticação Bancária Oficial (FEBRABAN):
            </span>
            <strong style={{ fontSize: 13, color: "#15803d", fontFamily: "monospace" }}>
              {titulo.autenticacaoBancaria || "FEBRABAN-AUT-ONLINE-948102"}
            </strong>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: 10,
            paddingTop: 14,
            borderTop: "1px solid #e2e8f0",
          }}
        >
          <button
            type="button"
            onClick={() => window.print()}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 16px",
              borderRadius: 6,
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              fontSize: 12,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <Printer size={15} /> Imprimir Comprovante
          </button>
          <button
            type="button"
            onClick={onFechar}
            style={{
              padding: "8px 18px",
              borderRadius: 6,
              border: "none",
              background: "#0f172a",
              color: "#ffffff",
              fontSize: 12,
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

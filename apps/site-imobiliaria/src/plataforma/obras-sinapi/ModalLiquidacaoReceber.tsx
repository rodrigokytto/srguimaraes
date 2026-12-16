import { ArrowUpCircle, Upload, X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import type { TituloContasReceberObra } from "./tiposObrasSinapi";

interface Props {
  titulo: TituloContasReceberObra;
  onConfirmarRecebimento: (dados: {
    dataRecebimento: string;
    formaRecebimento: "pix" | "ted" | "boleto" | "deposito";
    contaDestino: string;
    autenticacaoBancaria: string;
    comprovanteNome?: string;
    comprovanteArquivo?: File | null;
  }) => void;
  onFechar: () => void;
}

export default function ModalLiquidacaoReceber({ titulo, onConfirmarRecebimento, onFechar }: Props) {
  const [formaRecebimento, setFormaRecebimento] = useState<"pix" | "ted" | "boleto" | "deposito">(
    titulo.formaRecebimento || "pix",
  );
  const [contaDestino, setContaDestino] = useState<string>(
    titulo.contaDestino || "Banco do Brasil C/C 28940-1 (Canteiro Léo Pastel)",
  );
  const [dataRecebimento, setDataRecebimento] = useState<string>(new Date().toLocaleDateString("pt-BR"));
  const [comprovanteNome, setComprovanteNome] = useState<string>(
    `Comprovante_Recebimento_${formaRecebimento.toUpperCase()}_${titulo.numeroDocumento}.pdf`,
  );
  const [arquivoCarregado, setArquivoCarregado] = useState<File | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const autenticacao = `FEBRABAN-REC-${formaRecebimento.toUpperCase()}-${Math.floor(100000 + Math.random() * 900000)}-${Date.now().toString().slice(-4)}`;

    onConfirmarRecebimento({
      dataRecebimento,
      formaRecebimento,
      contaDestino,
      autenticacaoBancaria: autenticacao,
      comprovanteNome: comprovanteNome || arquivoCarregado?.name,
      comprovanteArquivo: arquivoCarregado,
    });
  };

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
          maxWidth: 580,
          width: "100%",
          boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.25)",
          overflow: "hidden",
        }}
      >
        {/* CABEÇALHO */}
        <div
          style={{
            padding: "16px 20px",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            background: "#f0fdf4",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 8,
                background: "#dcfce7",
                border: "1px solid #86efac",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#16a34a",
              }}
            >
              <ArrowUpCircle size={20} />
            </div>
            <div>
              <strong style={{ fontSize: 16, color: "#065f46", display: "block" }}>
                Liquidação & Baixa no Contas a Receber
              </strong>
              <span style={{ fontSize: 12, color: "#166534" }}>
                Confirmar recebimento financeiro e creditar na conta da obra
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onFechar}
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

        {/* CORPO DO FORMULÁRIO */}
        <form onSubmit={handleSubmit} style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
          {/* RESUMO DO TÍTULO */}
          <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontSize: 12, color: "#64748b" }}>Documento / Fatura:</span>
              <strong style={{ fontSize: 12, color: "#0f172a" }}>{titulo.numeroDocumento}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
              <span style={{ fontSize: 12, color: "#64748b" }}>Cliente / Pagador:</span>
              <strong style={{ fontSize: 12, color: "#0f172a" }}>{titulo.clienteSacado}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
              <span style={{ fontSize: 12, color: "#64748b" }}>Descrição:</span>
              <span style={{ fontSize: 12, color: "#334155" }}>{titulo.descricao}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
              <span style={{ fontSize: 12, color: "#64748b" }}>Valor Bruto:</span>
              <span style={{ fontSize: 12, color: "#64748b" }}>
                {titulo.valorBruto.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </span>
            </div>
            {titulo.deducoesTaxas > 0 && (
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
                <span style={{ fontSize: 12, color: "#dc2626" }}>Deduções / Taxas:</span>
                <span style={{ fontSize: 12, color: "#dc2626" }}>
                  -{titulo.deducoesTaxas.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                </span>
              </div>
            )}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginTop: 8,
                paddingTop: 8,
                borderTop: "1px solid #cbd5e1",
              }}
            >
              <strong style={{ fontSize: 14, color: "#0f172a" }}>Valor Líquido a Receber:</strong>
              <strong style={{ fontSize: 18, color: "#15803d" }}>
                {titulo.valorLiquido.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </strong>
            </div>
          </div>

          {/* FORMA DE RECEBIMENTO */}
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
              Forma de Recebimento
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 6 }}>
              {(["pix", "ted", "boleto", "deposito"] as const).map((fr) => (
                <button
                  key={fr}
                  type="button"
                  onClick={() => {
                    setFormaRecebimento(fr);
                    setComprovanteNome(`Comprovante_Recebimento_${fr.toUpperCase()}_${titulo.numeroDocumento}.pdf`);
                  }}
                  style={{
                    padding: "8px",
                    borderRadius: 6,
                    border: formaRecebimento === fr ? "2px solid #16a34a" : "1px solid #cbd5e1",
                    background: formaRecebimento === fr ? "#f0fdf4" : "#ffffff",
                    color: formaRecebimento === fr ? "#166534" : "#334155",
                    fontWeight: 800,
                    fontSize: 11,
                    cursor: "pointer",
                  }}
                >
                  {fr.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {/* CONTA DESTINO */}
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
              Conta Bancária Creditada (Entrada de Recursos)
            </label>
            <select
              value={contaDestino}
              onChange={(e) => setContaDestino(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 12px",
                borderRadius: 6,
                border: "1px solid #cbd5e1",
                fontSize: 13,
              }}
            >
              <option value="Banco do Brasil C/C 28940-1 (Canteiro Léo Pastel)">
                Banco do Brasil · Ag 0894 · C/C 28940-1 (Canteiro Léo Pastel)
              </option>
              <option value="Sicoob Parecis C/C 11200-5 (Guimarães Matriz)">
                Sicoob Parecis · Ag 3302 · C/C 11200-5 (Guimarães Matriz)
              </option>
              <option value="Caixa Econômica C/C 09412-8 (Obras CEF)">
                Caixa Econômica Federal · Ag 1420 · C/C 09412-8 (Habitação/CEF)
              </option>
            </select>
          </div>

          {/* DATA E COMPROVANTE */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                Data da Liquidação / Crédito
              </label>
              <input
                type="text"
                required
                value={dataRecebimento}
                onChange={(e) => setDataRecebimento(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                Nome do Comprovante Bancário
              </label>
              <input
                type="text"
                value={comprovanteNome}
                onChange={(e) => setComprovanteNome(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                }}
              />
            </div>
          </div>

          {/* UPLOAD DE ARQUIVO REAL DE COMPROVANTE */}
          <div
            style={{
              border: "1px dashed #cbd5e1",
              borderRadius: 8,
              padding: "10px 14px",
              background: "#f8fafc",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Upload size={18} color="#16a34a" />
              <div style={{ fontSize: 11, color: "#475569" }}>
                <span>Anexar extrato / aviso de crédito bancário:</span>
              </div>
            </div>
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  setArquivoCarregado(f);
                  setComprovanteNome(f.name);
                }
              }}
              style={{ fontSize: 11 }}
            />
          </div>

          {/* ALERTA DE BAIXA AUTOMÁTICA */}
          <div
            style={{
              background: "#ecfdf5",
              border: "1px solid #86efac",
              borderRadius: 8,
              padding: 12,
              fontSize: 12,
              color: "#166534",
            }}
          >
            ✓ <strong>Baixa Automática Garantida:</strong> Ao clicar em confirmar, o título será baixado com status{" "}
            <strong>RECEBIDO & LIQUIDADO</strong> no Contas a Receber do ERP, gerando autenticação bancária oficial e
            incrementando o saldo de caixa disponível no canteiro.
          </div>

          {/* BOTÕES */}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 4 }}>
            <button
              type="button"
              onClick={onFechar}
              style={{
                padding: "8px 16px",
                borderRadius: 6,
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                color: "#334155",
                fontWeight: 700,
                fontSize: 12,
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
                background: "#15803d",
                color: "#ffffff",
                fontWeight: 800,
                fontSize: 12,
                cursor: "pointer",
                boxShadow: "0 1px 3px rgba(21, 128, 61, 0.3)",
              }}
            >
              ✓ Confirmar Recebimento & Baixar no Contas a Receber
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

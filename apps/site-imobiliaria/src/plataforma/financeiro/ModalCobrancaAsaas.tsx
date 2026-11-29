import { QrCode, X } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { apiFinanceiro, type CobrancaAsaas } from "./apiFinanceiro";
import type { Lancamento } from "./types";

interface Props {
  lancamento: Lancamento;
  onFechar: () => void;
  aoEmitir: () => void;
  exibirToast: (msg: string, erro?: boolean) => void;
}

const FORMAS = [
  { valor: "UNDEFINED", rotulo: "Boleto + Pix (o pagador escolhe)" },
  { valor: "BOLETO", rotulo: "Boleto" },
  { valor: "PIX", rotulo: "Pix" },
  { valor: "CREDIT_CARD", rotulo: "Cartão (fatura do Asaas; o número do cartão não passa pela plataforma)" },
] as const;

/**
 * Cobrança do título pelo Asaas: linha digitável, QR Pix e link vêm do provedor. Sem ASAAS_API_KEY o servidor
 * responde 503 e a tela mostra isso. O CPF/CNPJ vai só para o Asaas (não fica gravado na plataforma).
 */
export default function ModalCobrancaAsaas({ lancamento, onFechar, aoEmitir, exibirToast }: Props) {
  const [forma, setForma] = useState<(typeof FORMAS)[number]["valor"]>("UNDEFINED");
  const [nome, setNome] = useState(lancamento.contraparteNome ?? "");
  const [documento, setDocumento] = useState("");
  const [email, setEmail] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [cobranca, setCobranca] = useState<CobrancaAsaas | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    apiFinanceiro
      .listarCobrancas(lancamento.id)
      .then((l) => setCobranca(l[0] ?? null))
      .catch(() => setCobranca(null));
  }, [lancamento.id]);

  const emitir = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setErro(null);
    try {
      const c = await apiFinanceiro.emitirCobranca(lancamento.id, {
        forma,
        pagador: { nome, cpfCnpj: documento, ...(email ? { email } : {}) },
      });
      setCobranca(c);
      setDocumento("");
      exibirToast("Cobrança emitida no Asaas.");
      aoEmitir();
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível emitir a cobrança.");
    } finally {
      setEnviando(false);
    }
  };

  const campo: React.CSSProperties = {
    width: "100%",
    padding: "8px 10px",
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    fontSize: 13,
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15,23,42,0.45)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        padding: 16,
      }}
    >
      <div style={{ background: "#fff", borderRadius: 14, width: "100%", maxWidth: 520, padding: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <strong style={{ fontSize: 15, display: "flex", gap: 8, alignItems: "center" }}>
            <QrCode size={18} /> Cobrar pelo Asaas
          </strong>
          <button type="button" onClick={onFechar} aria-label="Fechar" style={{ border: "none", background: "none" }}>
            <X size={18} />
          </button>
        </div>
        <p style={{ margin: "0 0 12px", fontSize: 13, color: "#475569" }}>
          {lancamento.descricao} · R$ {lancamento.valor.toFixed(2).replace(".", ",")} · vence{" "}
          {lancamento.vencimento.slice(0, 10).split("-").reverse().join("/")}
        </p>

        {cobranca ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 13 }}>
            <div>
              Situação: <strong>{cobranca.status}</strong> ({cobranca.statusProvedor}) · ambiente {cobranca.ambiente}
            </div>
            {cobranca.linhaDigitavel && (
              <div>
                Linha digitável: <code style={{ wordBreak: "break-all" }}>{cobranca.linhaDigitavel}</code>
              </div>
            )}
            {cobranca.pixQrCode && (
              <img src={cobranca.pixQrCode} alt="QR Code Pix do Asaas" style={{ width: 180, height: 180 }} />
            )}
            {cobranca.pixCopiaECola && (
              <div>
                Pix copia e cola: <code style={{ wordBreak: "break-all" }}>{cobranca.pixCopiaECola}</code>
              </div>
            )}
            {cobranca.invoiceUrl && (
              <a href={cobranca.invoiceUrl} target="_blank" rel="noreferrer">
                Abrir fatura no Asaas
              </a>
            )}
            {cobranca.status === "paga" && (
              <div>
                Pago em {cobranca.pagoEm} · líquido R$ {cobranca.valorLiquido?.toFixed(2) ?? "—"} · taxa do provedor R${" "}
                {cobranca.taxa?.toFixed(2) ?? "—"}
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={emitir} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <label style={{ fontSize: 12 }}>
              Forma
              <select value={forma} onChange={(e) => setForma(e.target.value as typeof forma)} style={campo}>
                {FORMAS.map((f) => (
                  <option key={f.valor} value={f.valor}>
                    {f.rotulo}
                  </option>
                ))}
              </select>
            </label>
            <label style={{ fontSize: 12 }}>
              Nome do pagador
              <input value={nome} onChange={(e) => setNome(e.target.value)} required style={campo} />
            </label>
            <label style={{ fontSize: 12 }}>
              CPF ou CNPJ do pagador (vai só para o Asaas)
              <input
                value={documento}
                onChange={(e) => setDocumento(e.target.value)}
                required
                inputMode="numeric"
                autoComplete="off"
                style={campo}
              />
            </label>
            <label style={{ fontSize: 12 }}>
              E-mail do pagador (opcional)
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} style={campo} />
            </label>
            {erro && <div style={{ color: "#b91c1c", fontSize: 13 }}>{erro}</div>}
            <button
              type="submit"
              disabled={enviando}
              style={{
                background: "#059669",
                color: "#fff",
                border: "none",
                borderRadius: 8,
                padding: "10px 14px",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              {enviando ? "Emitindo..." : "Emitir cobrança"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

import { QrCode, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { reais } from "../lib/formato";
import { apiFinanceiro, type CobrancaAsaas } from "./financeiro/apiFinanceiro";

interface PainelBoletosCnabErpKyttoProps {
  empresaAtivaId?: string;
  exibirToast?: (msg: string) => void;
}

/**
 * Boletos e Pix da empresa: só o que foi emitido no Asaas e gravado no razão. Até 29/11/2026 a tela trazia boletos
 * de exemplo e montava "Pix" com código aleatório; agora a emissão é pelo título (Financeiro > Cobrar) e o retorno
 * CNAB entra pela conciliação.
 */
export default function PainelBoletosCnabErpKytto({ exibirToast }: PainelBoletosCnabErpKyttoProps) {
  const [cobrancas, setCobrancas] = useState<CobrancaAsaas[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      setCobrancas(await apiFinanceiro.listarCobrancas());
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar as cobranças.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const copiar = (texto: string) => {
    navigator.clipboard?.writeText(texto);
    exibirToast?.("Copiado.");
  };

  const pendentes = cobrancas.filter((c) => c.status === "pendente" || c.status === "vencida");
  const pagas = cobrancas.filter((c) => c.status === "paga");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 16, display: "flex", gap: 8, alignItems: "center" }}>
            <QrCode size={18} /> Boletos e Pix (Asaas)
          </h3>
          <p style={{ margin: "4px 0 0", fontSize: 12, color: "#64748b" }}>
            Emita pelo título a receber em Financeiro (botão Cobrar). A baixa vem do webhook do Asaas; o retorno CNAB
            entra pela conciliação bancária.
          </p>
        </div>
        <button
          type="button"
          onClick={carregar}
          disabled={carregando}
          style={{ display: "flex", gap: 6, alignItems: "center", padding: "6px 12px", borderRadius: 8 }}
        >
          <RefreshCw size={14} /> Atualizar
        </button>
      </div>

      {erro && <div style={{ color: "#b91c1c", fontSize: 13 }}>{erro}</div>}

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", fontSize: 13 }}>
        <span>Em aberto: {reais(pendentes.reduce((s, c) => s + c.valor, 0))}</span>
        <span>Pagas: {reais(pagas.reduce((s, c) => s + (c.valorPago ?? 0), 0))}</span>
        <span>Taxas do provedor: {reais(pagas.reduce((s, c) => s + (c.taxa ?? 0), 0))}</span>
      </div>

      {!erro && !carregando && cobrancas.length === 0 && (
        <div style={{ fontSize: 13, color: "#64748b" }}>Nenhuma cobrança emitida.</div>
      )}

      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
          <thead>
            <tr style={{ textAlign: "left", borderBottom: "1px solid #e2e8f0" }}>
              <th>Vencimento</th>
              <th>Forma</th>
              <th>Valor</th>
              <th>Situação</th>
              <th>Nosso número</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {cobrancas.map((c) => (
              <tr key={c.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                <td>{c.vencimento.split("-").reverse().join("/")}</td>
                <td>{c.forma}</td>
                <td>{reais(c.valor)}</td>
                <td>
                  {c.status} ({c.statusProvedor}){c.pagoEm ? ` em ${c.pagoEm.split("-").reverse().join("/")}` : ""}
                </td>
                <td>{c.nossoNumero ?? "—"}</td>
                <td style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {c.linhaDigitavel && (
                    <button type="button" onClick={() => copiar(c.linhaDigitavel ?? "")}>
                      Linha digitável
                    </button>
                  )}
                  {c.pixCopiaECola && (
                    <button type="button" onClick={() => copiar(c.pixCopiaECola ?? "")}>
                      Pix copia e cola
                    </button>
                  )}
                  {c.invoiceUrl && (
                    <a href={c.invoiceUrl} target="_blank" rel="noreferrer">
                      Fatura
                    </a>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

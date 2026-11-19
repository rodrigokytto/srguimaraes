import { useState } from "react";
import {
  type AcompanhamentoResolve,
  ROTULO_FAIXA,
  ROTULO_STATUS_RESOLVE,
  reaisCentavos,
  resolvePublico,
} from "../lib/resolveApi";

/**
 * Acompanhamento do pedido pelo cliente: protocolo + 4 últimos dígitos do telefone, consulta ao servidor.
 * Não lista pedidos de outras pessoas e não mostra técnico antes de a equipe agendar.
 */
export default function RastreioResolve({ protocoloInicial = "" }: { protocoloInicial?: string }) {
  const [protocolo, setProtocolo] = useState(protocoloInicial);
  const [final4, setFinal4] = useState("");
  const [resultado, setResultado] = useState<AcompanhamentoResolve | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  const consultar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    setResultado(null);
    setCarregando(true);
    try {
      setResultado(await resolvePublico.acompanhar(protocolo.trim().toUpperCase(), final4));
    } catch (falha) {
      setErro((falha as Error).message);
    } finally {
      setCarregando(false);
    }
  };

  const campo: React.CSSProperties = {
    padding: "12px 14px",
    borderRadius: 10,
    border: "1px solid #cbd5e1",
    fontSize: 14,
    fontWeight: 700,
  };

  return (
    <section id="rastreamento" style={{ marginTop: 80, paddingTop: 40, borderTop: "1px solid #e2e8f0" }}>
      <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 16, padding: "32px 20px" }}>
        <div style={{ textAlign: "center", maxWidth: 600, margin: "0 auto 20px" }}>
          <h2 style={{ fontSize: 24, fontWeight: 900, color: "#0f172a", margin: "0 0 8px" }}>Acompanhe seu pedido</h2>
          <p style={{ fontSize: 14, color: "#334155", margin: 0 }}>
            Informe o protocolo que você recebeu (formato RES-AAAA-NNNNNN) e os 4 últimos dígitos do telefone do pedido.
          </p>
        </div>
        <form
          onSubmit={consultar}
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 10,
            justifyContent: "center",
            maxWidth: 620,
            margin: "0 auto",
          }}
        >
          <input
            aria-label="Protocolo"
            value={protocolo}
            onChange={(e) => setProtocolo(e.target.value.toUpperCase())}
            placeholder="RES-2026-000001"
            style={{ ...campo, flex: "1 1 220px" }}
            required
          />
          <input
            aria-label="4 últimos dígitos do telefone"
            value={final4}
            onChange={(e) => setFinal4(e.target.value.replace(/\D/g, "").slice(0, 4))}
            placeholder="Final do telefone"
            inputMode="numeric"
            style={{ ...campo, width: 150 }}
            required
            minLength={4}
          />
          <button
            type="submit"
            disabled={carregando}
            style={{ ...campo, background: "#0284c7", color: "#fff", border: "none", cursor: "pointer" }}
          >
            {carregando ? "Consultando…" : "Consultar"}
          </button>
        </form>
        {erro && (
          <p role="alert" style={{ textAlign: "center", color: "#b91c1c", fontWeight: 700, marginTop: 16 }}>
            {erro}
          </p>
        )}
        {resultado && (
          <div style={{ maxWidth: 620, margin: "24px auto 0", background: "#f8fafc", borderRadius: 12, padding: 20 }}>
            <p style={{ margin: "0 0 6px", fontWeight: 900, color: "#0f172a" }}>
              {resultado.protocolo} · {ROTULO_STATUS_RESOLVE[resultado.status]}
            </p>
            <ul style={{ margin: "0 0 10px", paddingLeft: 18, color: "#334155", fontSize: 14 }}>
              {resultado.itens.map((i) => (
                <li key={i.nome}>
                  {i.nome} (x{i.quantidade}){i.aOrcar ? " · a orçar" : ""}
                </li>
              ))}
            </ul>
            <p style={{ margin: "0 0 6px", fontSize: 14 }}>
              {resultado.valorCombinadoCentavos !== null
                ? `Valor combinado: ${reaisCentavos(resultado.valorCombinadoCentavos)}`
                : `Estimativa pela tabela: ${reaisCentavos(resultado.estimativaCentavos)} (a equipe confirma ao agendar)`}
            </p>
            <p style={{ margin: "0 0 6px", fontSize: 14 }}>
              {resultado.agendamento
                ? `Agendado para ${resultado.agendamento.data.split("-").reverse().join("/")} (${ROTULO_FAIXA[resultado.agendamento.faixa]}) com ${resultado.agendamento.tecnico}.`
                : "A equipe ainda vai confirmar data e técnico."}
            </p>
            {resultado.cobranca && !resultado.pago && (
              <p style={{ margin: "0 0 6px", fontSize: 14 }}>
                <a href={resultado.cobranca} target="_blank" rel="noopener noreferrer">
                  Pagar pelo link do provedor de pagamento
                </a>
              </p>
            )}
            {resultado.pago && (
              <p style={{ margin: "0 0 6px", fontSize: 14, color: "#15803d" }}>Pagamento confirmado.</p>
            )}
            <ol style={{ margin: "12px 0 0", paddingLeft: 18, fontSize: 13, color: "#475569" }}>
              {resultado.linhaDoTempo.map((h) => (
                <li key={h.em + h.status}>
                  {new Date(h.em).toLocaleString("pt-BR")} · {h.texto}
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </section>
  );
}

import { useEffect, useState } from "react";
import {
  type AcompanhamentoResolve,
  ROTULO_FAIXA,
  ROTULO_STATUS_RESOLVE,
  reaisCentavos,
  resolvePublico,
} from "../lib/resolveApi";
import { resolveClienteApi } from "../lib/resolveOperacaoApi";

type Garantia = { item: string; dias: number; validaAte: string; vigente: boolean };

/** Garantia e avaliação depois da conclusão (mesma prova de posse: protocolo + final do telefone). */
function PosServico({ protocolo, final4 }: { protocolo: string; final4: string }) {
  const [garantias, setGarantias] = useState<Garantia[] | null>(null);
  const [nota, setNota] = useState(0);
  const [comentario, setComentario] = useState("");
  const [publicar, setPublicar] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    resolveClienteApi.garantia(protocolo, final4).then((r) => r.ok && setGarantias(r.dados.garantias));
  }, [protocolo, final4]);
  return (
    <div style={{ marginTop: 16, borderTop: "1px solid #e2e8f0", paddingTop: 12 }}>
      {garantias && garantias.length > 0 && (
        <>
          <p style={{ margin: "0 0 6px", fontWeight: 800 }}>Garantia do serviço</p>
          <ul style={{ margin: "0 0 10px", paddingLeft: 18, fontSize: 14 }}>
            {garantias.map((g) => (
              <li key={g.item}>
                {g.item}: até {g.validaAte.split("-").reverse().join("/")} {g.vigente ? "(vigente)" : "(vencida)"}
              </li>
            ))}
          </ul>
        </>
      )}
      <p style={{ margin: "0 0 6px", fontWeight: 800 }}>Como foi o atendimento?</p>
      <fieldset style={{ display: "flex", gap: 6, border: "none", padding: 0, margin: 0 }}>
        <legend style={{ position: "absolute", left: -9999 }}>Nota de 1 a 5</legend>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={nota === n}
            aria-label={`${n} de 5`}
            onClick={() => setNota(n)}
            style={{
              fontSize: 22,
              background: "none",
              border: "none",
              cursor: "pointer",
              color: n <= nota ? "#f59e0b" : "#cbd5e1",
            }}
          >
            ★
          </button>
        ))}
      </fieldset>
      <textarea
        aria-label="Comentário"
        value={comentario}
        maxLength={500}
        onChange={(e) => setComentario(e.target.value)}
        placeholder="Conte como foi (opcional)"
        style={{ width: "100%", minHeight: 60, marginTop: 6 }}
      />
      <label style={{ display: "block", fontSize: 13, margin: "6px 0" }}>
        <input type="checkbox" checked={publicar} onChange={(e) => setPublicar(e.target.checked)} /> Autorizo publicar
        minha avaliação no site com o primeiro nome e o bairro
      </label>
      <button
        type="button"
        disabled={nota === 0}
        onClick={async () => {
          const r = await resolveClienteApi.avaliar(protocolo, final4, nota, comentario, publicar);
          setMsg(r.ok ? "Obrigado pela avaliação!" : r.erro);
        }}
        style={{
          padding: "8px 14px",
          borderRadius: 8,
          background: "#0284c7",
          color: "#fff",
          border: "none",
          fontWeight: 700,
        }}
      >
        Enviar avaliação
      </button>
      {msg && <p style={{ fontSize: 13, marginTop: 6 }}>{msg}</p>}
    </div>
  );
}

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
            {resultado.pixCopiaECola && !resultado.pago && (
              <p style={{ margin: "0 0 6px", fontSize: 13, wordBreak: "break-all" }}>
                Pix copia e cola: <code>{resultado.pixCopiaECola}</code>
              </p>
            )}
            {resultado.pago && (
              <p style={{ margin: "0 0 6px", fontSize: 14, color: "#15803d" }}>Pagamento confirmado.</p>
            )}
            {resultado.status === "concluida" && <PosServico protocolo={resultado.protocolo} final4={final4} />}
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

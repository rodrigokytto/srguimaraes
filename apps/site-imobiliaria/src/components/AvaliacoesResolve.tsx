import { useEffect, useState } from "react";
import { resolveClienteApi } from "../lib/resolveOperacaoApi";

type Dados =
  Awaited<ReturnType<typeof resolveClienteApi.avaliacoes>> extends infer R
    ? R extends { ok: true; dados: infer D }
      ? D
      : never
    : never;

/**
 * Avaliações reais de clientes atendidos (ordem concluída, uma por ordem). Só aparecem as que o cliente autorizou;
 * a média considera todas. Sem avaliação, a seção não aparece.
 */
export default function AvaliacoesResolve() {
  const [dados, setDados] = useState<Dados | null>(null);
  useEffect(() => {
    resolveClienteApi.avaliacoes().then((r) => r.ok && setDados(r.dados));
  }, []);
  if (!dados || dados.total === 0) return null;
  return (
    <section id="avaliacoes" style={{ marginTop: 60 }}>
      <h2 style={{ fontSize: 24, fontWeight: 900, color: "#0f172a", margin: "0 0 4px" }}>O que dizem os clientes</h2>
      <p style={{ margin: "0 0 16px", color: "#334155" }}>
        Nota média {dados.media?.toFixed(1).replace(".", ",")} de 5 em {dados.total} atendimento(s) avaliado(s).
      </p>
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
        {dados.avaliacoes.map((a) => (
          <figure
            key={a.em}
            style={{ margin: 0, background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 14 }}
          >
            <div style={{ color: "#f59e0b" }} role="img" aria-label={`Nota ${a.nota} de 5`}>
              {"★".repeat(a.nota)}
              <span style={{ color: "#cbd5e1" }}>{"★".repeat(5 - a.nota)}</span>
            </div>
            {a.comentario && <blockquote style={{ margin: "6px 0", fontSize: 14 }}>{a.comentario}</blockquote>}
            <figcaption style={{ fontSize: 12, color: "#64748b" }}>
              {a.nomePublico} · {a.bairro} · {a.servico}
            </figcaption>
            {a.resposta && <p style={{ fontSize: 12, color: "#0369a1", margin: "6px 0 0" }}>Resolve: {a.resposta}</p>}
          </figure>
        ))}
      </div>
    </section>
  );
}

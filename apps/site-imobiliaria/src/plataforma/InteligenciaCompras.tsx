import { useState } from "react";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro } from "../lib/api";
import { useCarregar } from "../lib/marca";

type Analise = Awaited<ReturnType<typeof api.construtora.compras.analisarInteligencia.mutate>>;
export default function InteligenciaCompras() {
  const r = useCarregar(() => api.construtora.compras.inteligencia.query(), []);
  const ambiente = useAmbiente();
  const [analise, setAnalise] = useState<Analise | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  async function analisar() {
    setOcupado(true);
    setErro("");
    setAnalise(null);
    try {
      setAnalise(await api.construtora.compras.analisarInteligencia.mutate({ confirmado: true }));
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  return (
    <section className="grupo-cartao" aria-label="Inteligência de compras">
      <h2>O que merece atenção nas compras?</h2>
      <p>
        Alertas calculados a partir das coletas. A análise com IA usa o Cérebro e o orçamento já configurado da empresa.
      </p>
      {r.erro ? (
        <p role="alert">{r.erro}</p>
      ) : !r.dados ? (
        <p>Consultando evidências…</p>
      ) : (
        <>
          <p>
            {r.dados.resumo.anuncios} preços anunciados · {r.dados.resumo.quedas} quedas observadas ·{" "}
            {r.dados.resumo.semFrete} sem frete informado · {r.dados.resumo.desatualizados} observações com mais de 48h.
          </p>
          <p>{r.dados.limites}</p>
          {!r.dados.iaDisponivel && (
            <p role="status">
              Análise com IA aguarda modelo e moderação configurados e homologados. Os alertas por regras continuam
              disponíveis.
            </p>
          )}
          <button
            type="button"
            onClick={analisar}
            disabled={
              ocupado ||
              !r.dados.resumo.anuncios ||
              !r.dados.iaDisponivel ||
              !ambiente ||
              !temPermissao(ambiente, "ia.usar")
            }
          >
            {ocupado ? "Cérebro analisando…" : "Analisar evidências com IA"}
          </button>
          <p className="grupo-ajuda">
            Gera uma análise consultiva com consumo do modelo. Revise as fontes antes de decidir.
          </p>
        </>
      )}
      {erro && <p role="alert">{erro}</p>}
      {analise && (
        <div role="status">
          <h3>{analise.bloqueado ? "Análise bloqueada pela moderação" : "Análise do Cérebro · revisar"}</h3>
          <p style={{ whiteSpace: "pre-wrap" }}>{analise.texto}</p>
          <p>
            {analise.provedorId} / {analise.modeloId} · {new Date(analise.geradoEm).toLocaleString("pt-BR")}
          </p>
          <details>
            <summary>Evidências usadas nesta análise</summary>
            <ul>
              {analise.dados.evidencias.map((e, i) => (
                <li key={`${e.fonte}:${e.id}`}>
                  <a href={e.url} target="_blank" rel="noreferrer">
                    E{i + 1} · {e.id} · {e.descricao}
                  </a>{" "}
                  · coletado em {new Date(e.coletadoEm).toLocaleString("pt-BR")}
                </li>
              ))}
            </ul>
          </details>
        </div>
      )}
    </section>
  );
}

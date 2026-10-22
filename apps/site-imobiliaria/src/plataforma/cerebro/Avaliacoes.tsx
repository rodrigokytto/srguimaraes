import { FlaskConical, Plus, RefreshCw, Swords, Trophy } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import { useCarregar } from "../../lib/marca";
import { Carregando, Erro } from "../comum";
import {
  type Alvo,
  alvosConhecidos,
  dataHora,
  EscolherAlvo,
  inteiro,
  modelosConhecidos,
  ms,
  nomeTarefa,
  pct,
  reais,
  Selo,
  useAcao,
  Vazio,
} from "./base";

type Base = {
  rotas: Awaited<ReturnType<typeof api.ia.rotas.query>>;
  provedores: Awaited<ReturnType<typeof api.ia.provedores.query>>;
};
type Conjunto = Awaited<ReturnType<typeof api.ia.avaliacoes.conjuntos.query>>[number];
type TipoCriterio = "contem" | "nao_contem" | "igual" | "regex";

const STATUS: Record<string, string> = {
  na_fila: "Na fila",
  executando: "Executando",
  concluido: "Concluído",
  falhou: "Falhou",
};
const CRITERIO: Record<TipoCriterio, string> = {
  contem: "contém",
  nao_contem: "não contém",
  igual: "igual a",
  regex: "casa com",
};

function Conjuntos({ base, conjuntos, aoMudar }: { base: Base; conjuntos: Conjunto[]; aoMudar: () => void }) {
  const [nome, setNome] = useState("");
  const [tarefa, setTarefa] = useState(base.rotas[0]?.tarefa ?? "");
  const [conjuntoId, setConjuntoId] = useState("");
  const [entrada, setEntrada] = useState("");
  const [tipo, setTipo] = useState<TipoCriterio>("contem");
  const [valor, setValor] = useState("");
  const [referencia, setReferencia] = useState("");
  const a = useAcao();
  const alvoConjunto = conjuntoId || conjuntos[0]?.id || "";
  return (
    <section className="grupo-cartao" aria-labelledby="cer-conjuntos">
      <h2 id="cer-conjuntos">Conjuntos de teste</h2>
      {a.avisos}
      {conjuntos.length === 0 ? (
        <p className="grupo-ajuda">Nenhum conjunto ainda. Crie um por tarefa com as perguntas que mais importam.</p>
      ) : (
        <ul className="cer-lista">
          {conjuntos.map((c) => (
            <li key={c.id}>
              <strong>{c.nome}</strong> · {nomeTarefa(c.tarefa)} · {c.casos.length} casos
              <details>
                <summary>Ver casos</summary>
                <ol>
                  {c.casos.map((k) => (
                    <li key={k.id}>
                      {k.entrada}{" "}
                      {k.criterios.map((cr) => (
                        <Selo key={`${cr.tipo}-${cr.valor}`}>
                          {CRITERIO[cr.tipo]} “{cr.valor}”
                        </Selo>
                      ))}
                      {k.origem === "playground" && <Selo>do playground</Selo>}
                    </li>
                  ))}
                </ol>
              </details>
            </li>
          ))}
        </ul>
      )}
      <form
        className="grupo-form"
        onSubmit={(e) => {
          e.preventDefault();
          void a
            .executar(() => api.ia.avaliacoes.criarConjunto.mutate({ nome, tarefa }), "Conjunto criado.")
            .then((r) => {
              if (r) {
                setNome("");
                aoMudar();
              }
            });
        }}
      >
        <label>
          Nome do conjunto
          <input value={nome} onChange={(e) => setNome(e.target.value)} minLength={3} maxLength={120} required />
        </label>
        <label>
          Tarefa
          <select value={tarefa} onChange={(e) => setTarefa(e.target.value)}>
            {base.rotas.map((r) => (
              <option key={r.tarefa} value={r.tarefa}>
                {nomeTarefa(r.tarefa)}
              </option>
            ))}
          </select>
        </label>
        <div className="grupo-acoes inteiro">
          <button type="submit" className="plat-botao sec" disabled={a.ocupado || nome.trim().length < 3}>
            <Plus aria-hidden="true" /> Criar conjunto
          </button>
        </div>
      </form>
      {conjuntos.length > 0 && (
        <form
          className="grupo-form"
          onSubmit={(e) => {
            e.preventDefault();
            void a
              .executar(
                () =>
                  api.ia.avaliacoes.adicionarCaso.mutate({
                    conjuntoId: alvoConjunto,
                    entrada,
                    criterios: valor.trim() ? [{ tipo, valor }] : [],
                    ...(referencia.trim() ? { referencia } : {}),
                  }),
                "Caso adicionado (dado pessoal mascarado).",
              )
              .then((r) => {
                if (r) {
                  setEntrada("");
                  setValor("");
                  setReferencia("");
                  aoMudar();
                }
              });
          }}
        >
          <fieldset>
            <legend>Novo caso</legend>
            <label>
              Conjunto
              <select value={alvoConjunto} onChange={(e) => setConjuntoId(e.target.value)}>
                {conjuntos.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Critério
              <select value={tipo} onChange={(e) => setTipo(e.target.value as TipoCriterio)}>
                {(Object.keys(CRITERIO) as TipoCriterio[]).map((k) => (
                  <option key={k} value={k}>
                    resposta {CRITERIO[k]}
                  </option>
                ))}
              </select>
            </label>
            <label className="inteiro">
              Entrada (use dados fictícios)
              <textarea rows={3} value={entrada} onChange={(e) => setEntrada(e.target.value)} required />
            </label>
            <label>
              Valor do critério
              <input value={valor} onChange={(e) => setValor(e.target.value)} maxLength={500} />
            </label>
            <label>
              Resposta de referência (para o juiz, opcional)
              <input value={referencia} onChange={(e) => setReferencia(e.target.value)} />
            </label>
            <div className="grupo-acoes inteiro">
              <button type="submit" className="plat-botao sec" disabled={a.ocupado || entrada.trim().length < 2}>
                <Plus aria-hidden="true" /> Adicionar caso
              </button>
            </div>
          </fieldset>
        </form>
      )}
    </section>
  );
}

function Experimentos({ base, conjuntos }: { base: Base; conjuntos: Conjunto[] }) {
  const r = useCarregar(() => api.ia.avaliacoes.experimentos.query(), []);
  const [conjuntoId, setConjuntoId] = useState("");
  const [alvo, setAlvo] = useState<Alvo | null>(null);
  const [juiz, setJuiz] = useState(false);
  const a = useAcao();
  const emAndamento = r.dados?.itens.some((e) => e.status === "na_fila" || e.status === "executando");
  useEffect(() => {
    if (!emAndamento) return;
    const t = setInterval(r.recarregar, 3000);
    return () => clearInterval(t);
  }, [emAndamento, r.recarregar]);
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando />;
  const conj = conjuntoId || conjuntos[0]?.id || "";
  return (
    <section className="grupo-cartao" aria-labelledby="cer-exp">
      <div className="grupo-topo">
        <h2 id="cer-exp">
          <FlaskConical aria-hidden="true" size={18} /> Experimentos
        </h2>
        <button type="button" className="plat-botao sec peq" onClick={r.recarregar}>
          <RefreshCw aria-hidden="true" /> Atualizar
        </button>
      </div>
      {a.avisos}
      {conjuntos.length > 0 && (
        <form
          className="grupo-form"
          onSubmit={(e) => {
            e.preventDefault();
            void a
              .executar(
                () =>
                  api.ia.avaliacoes.criarExperimento.mutate({
                    conjuntoId: conj,
                    usarJuiz: juiz,
                    ...(alvo?.modeloId ? { alvo } : {}),
                  }),
                "Experimento na fila. A lista atualiza sozinha.",
              )
              .then(() => r.recarregar());
          }}
        >
          <label>
            Conjunto
            <select value={conj} onChange={(e) => setConjuntoId(e.target.value)}>
              {conjuntos.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome} ({c.casos.length} casos)
                </option>
              ))}
            </select>
          </label>
          <EscolherAlvo
            rotulo="Modelo (vazio = rota atual)"
            provedores={base.provedores}
            sugestoes={modelosConhecidos(base.rotas)}
            valor={alvo}
            aoMudar={setAlvo}
            opcional
          />
          <label className="cer-check inteiro">
            <input
              type="checkbox"
              checked={juiz}
              disabled={!r.dados.juizDisponivel}
              onChange={(e) => setJuiz(e.target.checked)}
            />{" "}
            Nota do juiz (rota copiloto){!r.dados.juizDisponivel && " — indisponível sem rota copiloto"}
          </label>
          <div className="grupo-acoes inteiro">
            <button type="submit" className="plat-botao" disabled={a.ocupado || !conj}>
              Rodar experimento
            </button>
          </div>
        </form>
      )}
      {r.dados.itens.length === 0 ? (
        <p className="grupo-ajuda">Nenhum experimento ainda.</p>
      ) : (
        <ul className="cer-lista">
          {r.dados.itens.map((e) => (
            <li key={e.id}>
              <div className="grupo-topo">
                <strong>
                  {conjuntos.find((c) => c.id === e.conjuntoId)?.nome ?? "Conjunto"} ·{" "}
                  <span className="mono">{e.rotulo}</span>
                </strong>
                <Selo tipo={e.status === "concluido" ? "ok" : e.status === "falhou" ? "alerta" : "aviso"}>
                  {STATUS[e.status]}
                </Selo>
              </div>
              <p className="grupo-ajuda num">
                {dataHora(e.criadoEm)} · {e.resultados.length}/{e.resumo.casos} casos · aprovados {e.resumo.aprovados}
                {e.resumo.notaMedia !== null && ` · critérios ${pct(e.resumo.notaMedia)}`}
                {e.resumo.notaJuiz !== null && ` · juiz ${pct(e.resumo.notaJuiz)}`} · {reais(e.resumo.custoCentavos)} ·
                média {ms(e.resumo.msMedio)}
              </p>
              {e.erro && <p className="grupo-erro">{e.erro}</p>}
              {e.resultados.length > 0 && (
                <details>
                  <summary>Respostas e notas</summary>
                  <ol className="cer-resultados">
                    {e.resultados.map((x) => (
                      <li key={x.casoId}>
                        <p>
                          <strong>Entrada:</strong> {x.entrada}
                        </p>
                        {x.erro ? (
                          <p className="grupo-erro">{x.erro}</p>
                        ) : (
                          <div className="cer-resposta">{x.resposta}</div>
                        )}
                        <p className="cer-selos">
                          {x.notas.map((n) => (
                            <Selo key={`${n.criterio.tipo}-${n.criterio.valor}`} tipo={n.ok ? "ok" : "alerta"}>
                              {n.ok ? "✓" : "✗"} {CRITERIO[n.criterio.tipo]} “{n.criterio.valor}”
                            </Selo>
                          ))}
                          {x.bloqueado && <Selo tipo="alerta">bloqueada</Selo>}
                          {x.juiz && <Selo>juiz {inteiro(Math.round(x.juiz.nota * 10))}/10</Selo>}
                        </p>
                        {x.juiz?.justificativa && <p className="grupo-ajuda">Juiz: {x.juiz.justificativa}</p>}
                        <label className="cer-nota">
                          Nota humana
                          <select
                            value={x.notaHumana?.nota ?? ""}
                            disabled={a.ocupado}
                            onChange={(ev) =>
                              void a
                                .executar(() =>
                                  api.ia.avaliacoes.notaHumana.mutate({
                                    experimentoId: e.id,
                                    casoId: x.casoId,
                                    nota: Number(ev.target.value),
                                  }),
                                )
                                .then(() => r.recarregar())
                            }
                          >
                            <option value="" disabled>
                              —
                            </option>
                            {[1, 2, 3, 4, 5].map((n) => (
                              <option key={n} value={n}>
                                {n}
                              </option>
                            ))}
                          </select>
                        </label>
                      </li>
                    ))}
                  </ol>
                </details>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Arena({ base }: { base: Base }) {
  const r = useCarregar(async () => {
    const [duelos, ranking] = await Promise.all([
      api.ia.avaliacoes.arena.listar.query(),
      api.ia.avaliacoes.arena.ranking.query(),
    ]);
    return { duelos, ranking };
  }, []);
  const conhecidos = alvosConhecidos(base.rotas);
  const [tarefa, setTarefa] = useState(base.rotas[0]?.tarefa ?? "");
  const [prompt, setPrompt] = useState("");
  const [a1, setA1] = useState<Alvo | null>(conhecidos[0] ?? null);
  const [a2, setA2] = useState<Alvo | null>(conhecidos[1] ?? null);
  const a = useAcao();
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando />;
  const pendentes = r.dados.duelos.filter((d) => !d.voto);
  return (
    <section className="grupo-cartao" aria-labelledby="cer-arena">
      <h2 id="cer-arena">
        <Swords aria-hidden="true" size={18} /> Arena com voto cego
      </h2>
      <p className="grupo-ajuda">
        As duas respostas aparecem como A e B em ordem sorteada; o modelo só é revelado depois do voto.
      </p>
      {a.avisos}
      <form
        className="grupo-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!a1?.modeloId || !a2?.modeloId) return;
          void a
            .executar(() => api.ia.avaliacoes.arena.criar.mutate({ tarefa, prompt, alvos: [a1, a2] }))
            .then((x) => {
              if (x) {
                setPrompt("");
                r.recarregar();
              }
            });
        }}
      >
        <label className="inteiro">
          Tarefa
          <select value={tarefa} onChange={(e) => setTarefa(e.target.value)}>
            {base.rotas.map((x) => (
              <option key={x.tarefa} value={x.tarefa}>
                {nomeTarefa(x.tarefa)}
              </option>
            ))}
          </select>
        </label>
        <EscolherAlvo
          rotulo="Modelo 1"
          provedores={base.provedores}
          sugestoes={modelosConhecidos(base.rotas)}
          valor={a1}
          aoMudar={setA1}
        />
        <EscolherAlvo
          rotulo="Modelo 2"
          provedores={base.provedores}
          sugestoes={modelosConhecidos(base.rotas)}
          valor={a2}
          aoMudar={setA2}
        />
        <label className="inteiro">
          Mensagem (dados fictícios)
          <textarea rows={3} value={prompt} onChange={(e) => setPrompt(e.target.value)} required />
        </label>
        <div className="grupo-acoes inteiro">
          <button
            type="submit"
            className="plat-botao"
            disabled={a.ocupado || !prompt.trim() || !a1?.modeloId || !a2?.modeloId}
          >
            {a.ocupado ? "Gerando…" : "Gerar duelo"}
          </button>
        </div>
      </form>
      {pendentes.map((d) => (
        <article key={d.id} className="cer-duelo">
          <p>
            <strong>{nomeTarefa(d.tarefa)}:</strong> {d.prompt}
          </p>
          <div className="cer-lado">
            {d.respostas.map((x) => (
              <div key={x.rotulo} className="grupo-cartao">
                <h3>Resposta {x.rotulo}</h3>
                <div className="cer-resposta">{x.texto}</div>
              </div>
            ))}
          </div>
          <div className="grupo-acoes">
            {(
              [
                ["a", "A é melhor"],
                ["empate", "Empate"],
                ["b", "B é melhor"],
              ] as const
            ).map(([v, rot]) => (
              <button
                key={v}
                type="button"
                className={v === "empate" ? "plat-botao sec" : "plat-botao"}
                disabled={a.ocupado}
                onClick={() =>
                  void a
                    .executar(() => api.ia.avaliacoes.arena.votar.mutate({ dueloId: d.id, vencedor: v }))
                    .then(() => r.recarregar())
                }
              >
                {rot}
              </button>
            ))}
          </div>
        </article>
      ))}
      <h3>
        <Trophy aria-hidden="true" size={16} /> Ranking (Elo, começa em 1000)
      </h3>
      {r.dados.ranking.length === 0 ? (
        <p className="grupo-ajuda">Sem votos ainda.</p>
      ) : (
        <div className="otica-tabela-rolagem">
          <table className="otica-tabela">
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Modelo</th>
                <th scope="col">Elo</th>
                <th scope="col">Partidas</th>
                <th scope="col">V / E / D</th>
              </tr>
            </thead>
            <tbody>
              {r.dados.ranking.map((p, i) => (
                <tr key={p.modelo}>
                  <td className="num">{i + 1}</td>
                  <th scope="row" className="mono">
                    {p.modelo}
                  </th>
                  <td className="num">{p.rating.toLocaleString("pt-BR")}</td>
                  <td className="num">{p.partidas}</td>
                  <td className="num">
                    {p.vitorias} / {p.empates} / {p.derrotas}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {r.dados.duelos.some((d) => d.voto) && (
        <details>
          <summary>Duelos votados</summary>
          <ul className="cer-lista">
            {r.dados.duelos
              .filter((d) => d.voto)
              .map((d) => (
                <li key={d.id}>
                  {dataHora(d.criadoEm)} · A = <span className="mono">{d.respostas[0]?.modelo}</span>, B ={" "}
                  <span className="mono">{d.respostas[1]?.modelo}</span> · voto:{" "}
                  {d.voto?.vencedor === "empate" ? "empate" : d.voto?.vencedor.toUpperCase()}
                </li>
              ))}
          </ul>
        </details>
      )}
    </section>
  );
}

export function Avaliacoes() {
  const r = useCarregar(async () => {
    const [rotas, provedores, conjuntos] = await Promise.all([
      api.ia.rotas.query(),
      api.ia.provedores.query(),
      api.ia.avaliacoes.conjuntos.query(),
    ]);
    return { base: { rotas, provedores }, conjuntos };
  }, []);
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando />;
  if (!r.dados.base.rotas.length)
    return (
      <Vazio titulo="Avaliações indisponíveis">Ligue um provedor de IA para rodar conjuntos de teste e a arena.</Vazio>
    );
  return (
    <div className="otica-grade">
      <Conjuntos base={r.dados.base} conjuntos={r.dados.conjuntos} aoMudar={r.recarregar} />
      <Experimentos base={r.dados.base} conjuntos={r.dados.conjuntos} />
      <Arena base={r.dados.base} />
    </div>
  );
}

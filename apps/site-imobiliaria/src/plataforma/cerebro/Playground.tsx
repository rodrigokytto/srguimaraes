import { Play, Plus, Save, X } from "lucide-react";
import { useState } from "react";
import { api } from "../../lib/api";
import { useCarregar } from "../../lib/marca";
import { Carregando, Erro } from "../comum";
import {
  type Alvo,
  alvosConhecidos,
  alvoTexto,
  EscolherAlvo,
  inteiro,
  modelosConhecidos,
  ms,
  nomeTarefa,
  reais,
  Selo,
  useAcao,
  Vazio,
} from "./base";

type Resultado = Awaited<ReturnType<typeof api.ia.playground.executar.mutate>>[number];

function SalvarCaso({ entrada, aoFechar }: { entrada: string; aoFechar: () => void }) {
  const r = useCarregar(() => api.ia.avaliacoes.conjuntos.query(), []);
  const [conjuntoId, setConjuntoId] = useState("");
  const [tipo, setTipo] = useState<"contem" | "nao_contem" | "igual" | "regex">("contem");
  const [valor, setValor] = useState("");
  const a = useAcao();
  if (r.erro) return <Erro mensagem={r.erro} />;
  if (!r.dados) return <Carregando />;
  if (!r.dados.length)
    return <p className="grupo-ajuda">Crie um conjunto de teste na aba Avaliações para salvar casos.</p>;
  return (
    <form
      className="grupo-form"
      onSubmit={(e) => {
        e.preventDefault();
        void a
          .executar(
            () =>
              api.ia.playground.salvarCaso.mutate({
                conjuntoId: conjuntoId || r.dados![0]!.id,
                entrada,
                criterios: valor.trim() ? [{ tipo, valor }] : [],
              }),
            "Caso salvo (com dado pessoal mascarado).",
          )
          .then((x) => x && aoFechar());
      }}
    >
      <label>
        Conjunto
        <select value={conjuntoId} onChange={(e) => setConjuntoId(e.target.value)}>
          {r.dados.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome} · {nomeTarefa(c.tarefa)}
            </option>
          ))}
        </select>
      </label>
      <label>
        Critério automático
        <select value={tipo} onChange={(e) => setTipo(e.target.value as typeof tipo)}>
          <option value="contem">resposta contém</option>
          <option value="nao_contem">resposta não contém</option>
          <option value="igual">resposta igual a</option>
          <option value="regex">expressão regular</option>
        </select>
      </label>
      <label className="inteiro">
        Valor do critério (opcional)
        <input value={valor} onChange={(e) => setValor(e.target.value)} maxLength={500} />
      </label>
      <div className="grupo-acoes inteiro">
        <button type="submit" className="plat-botao" disabled={a.ocupado}>
          <Save aria-hidden="true" /> Salvar caso
        </button>
        <button type="button" className="plat-botao sec" onClick={aoFechar}>
          Cancelar
        </button>
      </div>
      <div className="inteiro">{a.avisos}</div>
    </form>
  );
}

export function Playground() {
  const base = useCarregar(async () => {
    const [rotas, provedores] = await Promise.all([api.ia.rotas.query(), api.ia.provedores.query()]);
    return { rotas, provedores };
  }, []);
  const [tarefa, setTarefa] = useState("");
  const [prompt, setPrompt] = useState("");
  const [alvos, setAlvos] = useState<(Alvo | null)[] | null>(null);
  const [versaoId, setVersaoId] = useState("");
  const [semAprendizados, setSemAprendizados] = useState(false);
  const [resultados, setResultados] = useState<Resultado[] | null>(null);
  const [salvando, setSalvando] = useState(false);
  const a = useAcao();
  const t = tarefa || base.dados?.rotas[0]?.tarefa || "";
  const versoes = useCarregar(() => (t ? api.ia.instrucoes.listar.query({ tarefa: t }) : Promise.resolve(null)), [t]);
  if (base.erro) return <Erro mensagem={base.erro} tentar={base.recarregar} />;
  if (!base.dados) return <Carregando />;
  const { rotas, provedores } = base.dados;
  if (!rotas.length)
    return <Vazio titulo="Playground indisponível">Sem provedor de IA ligado não há modelo para comparar.</Vazio>;
  const conhecidos = alvosConhecidos(rotas);
  const lista = alvos ?? conhecidos.slice(0, 2);
  const validos = lista.filter((x): x is Alvo => !!x?.modeloId);
  return (
    <div className="otica-grade">
      <section className="grupo-cartao" aria-labelledby="cer-play">
        <h2 id="cer-play">Mesma pergunta, até quatro modelos</h2>
        <p className="grupo-ajuda">
          Chamadas de teste: não contam no uso de produção, não gravam aprendizado e aparecem marcadas nos rastros. A
          moderação da tarefa vale aqui também.
        </p>
        <form
          className="grupo-form"
          onSubmit={(e) => {
            e.preventDefault();
            setResultados(null);
            void a
              .executar(() =>
                api.ia.playground.executar.mutate({
                  tarefa: t,
                  prompt,
                  alvos: validos,
                  semAprendizados,
                  ...(versaoId ? { versaoId } : {}),
                }),
              )
              .then((r) => r && setResultados(r));
          }}
        >
          <label>
            Tarefa
            <select
              value={t}
              onChange={(e) => {
                setTarefa(e.target.value);
                setVersaoId("");
              }}
            >
              {rotas.map((r) => (
                <option key={r.tarefa} value={r.tarefa}>
                  {nomeTarefa(r.tarefa)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Instrução
            <select value={versaoId} onChange={(e) => setVersaoId(e.target.value)}>
              <option value="">a da rota (produção)</option>
              {versoes.dados?.versoes.map((v) => (
                <option key={v.id} value={v.id}>
                  versão {v.numero}
                  {versoes.dados?.ambientes.teste === v.id ? " (em teste)" : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="inteiro">
            Mensagem
            <textarea rows={4} value={prompt} onChange={(e) => setPrompt(e.target.value)} required maxLength={20000} />
          </label>
          <div className="inteiro cer-alvos">
            {lista.map((alvo, i) => (
              <div key={`alvo-${i.toString()}`} className="cer-alvo-item">
                <EscolherAlvo
                  rotulo={`Modelo ${i + 1}`}
                  provedores={provedores}
                  sugestoes={modelosConhecidos(rotas)}
                  valor={alvo}
                  aoMudar={(n) => setAlvos(lista.map((x, j) => (j === i ? n : x)))}
                />
                {lista.length > 1 && (
                  <button
                    type="button"
                    className="plat-botao sec peq"
                    aria-label={`Remover modelo ${i + 1}`}
                    onClick={() => setAlvos(lista.filter((_, j) => j !== i))}
                  >
                    <X aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}
            {lista.length < 4 && (
              <button
                type="button"
                className="plat-botao sec peq"
                onClick={() =>
                  setAlvos([
                    ...lista,
                    conhecidos[lista.length] ?? { provedorId: provedores[0]?.id ?? "", modeloId: "" },
                  ])
                }
              >
                <Plus aria-hidden="true" /> Adicionar modelo
              </button>
            )}
          </div>
          <label className="cer-check inteiro">
            <input type="checkbox" checked={semAprendizados} onChange={(e) => setSemAprendizados(e.target.checked)} />{" "}
            Sem os aprendizados aprovados (instrução pura)
          </label>
          <div className="grupo-acoes inteiro">
            <button type="submit" className="plat-botao" disabled={a.ocupado || !prompt.trim() || !validos.length}>
              <Play aria-hidden="true" /> {a.ocupado ? "Executando…" : "Executar lado a lado"}
            </button>
          </div>
          <div className="inteiro">{a.avisos}</div>
        </form>
      </section>
      {resultados && (
        <section aria-label="Respostas" className="cer-lado">
          {resultados.map((r, i) => (
            <article key={`${alvoTexto(r.alvo)}-${i.toString()}`} className="grupo-cartao">
              <h3 className="mono">{alvoTexto(r.alvo)}</h3>
              {r.ok ? (
                <>
                  <p className="cer-selos">
                    <Selo>{reais(r.custoCentavos)}</Selo>{" "}
                    <Selo>
                      {inteiro(r.tokensEntrada)} + {inteiro(r.tokensSaida)} tokens
                    </Selo>{" "}
                    <Selo>{ms(r.ms)}</Selo>
                    {r.bloqueado && <Selo tipo="alerta">bloqueada pela moderação</Selo>}
                    {r.moderacao?.entrada && (
                      <Selo tipo={r.moderacao.entrada.acao === "seguir" ? "ok" : "aviso"}>
                        entrada: {r.moderacao.entrada.acao}
                      </Selo>
                    )}
                    {r.moderacao?.saida && (
                      <Selo tipo={r.moderacao.saida.acao === "seguir" ? "ok" : "aviso"}>
                        resposta: {r.moderacao.saida.acao}
                      </Selo>
                    )}
                  </p>
                  <div className="cer-resposta">{r.texto}</div>
                </>
              ) : (
                <p className="grupo-erro">{r.erro}</p>
              )}
            </article>
          ))}
          <div className="inteiro">
            {salvando ? (
              <SalvarCaso entrada={prompt} aoFechar={() => setSalvando(false)} />
            ) : (
              <button type="button" className="plat-botao sec" onClick={() => setSalvando(true)}>
                <Save aria-hidden="true" /> Salvar como caso de teste
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

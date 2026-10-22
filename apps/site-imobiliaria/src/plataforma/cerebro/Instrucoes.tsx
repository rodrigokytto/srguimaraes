import { Download, RotateCcw, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import { useCarregar } from "../../lib/marca";
import { Carregando, Erro } from "../comum";
import { DiffTexto, dataHora, nomeTarefa, quem, Selo, useAcao, Vazio } from "./base";

type Lista = Awaited<ReturnType<typeof api.ia.instrucoes.listar.query>>;

function baixar(nome: string, conteudo: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  a.click();
  URL.revokeObjectURL(url);
}

function NovaVersao({ tarefa, textoInicial, aoCriar }: { tarefa: string; textoInicial: string; aoCriar: () => void }) {
  const [texto, setTexto] = useState(textoInicial);
  const [temperatura, setTemperatura] = useState("");
  const [maxTokens, setMaxTokens] = useState("");
  const [nota, setNota] = useState("");
  const a = useAcao();
  useEffect(() => setTexto(textoInicial), [textoInicial]);
  return (
    <form
      className="grupo-form"
      onSubmit={(e) => {
        e.preventDefault();
        void a
          .executar(
            () =>
              api.ia.instrucoes.criar.mutate({
                tarefa,
                texto,
                nota,
                parametros: {
                  ...(temperatura ? { temperatura: Number(temperatura.replace(",", ".")) } : {}),
                  ...(maxTokens ? { maxTokensSaida: Number(maxTokens) } : {}),
                },
              }),
            "Versão criada no ambiente de teste. Promova para produção quando estiver avaliada.",
          )
          .then((r) => r && aoCriar());
      }}
    >
      <label className="inteiro">
        Texto da instrução
        <textarea
          className="cer-editor"
          rows={10}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          minLength={10}
          required
        />
      </label>
      <label>
        Temperatura (0 a 2, opcional)
        <input inputMode="decimal" value={temperatura} onChange={(e) => setTemperatura(e.target.value)} />
      </label>
      <label>
        Máximo de tokens na resposta (opcional)
        <input
          inputMode="numeric"
          value={maxTokens}
          onChange={(e) => setMaxTokens(e.target.value.replace(/\D/g, ""))}
        />
      </label>
      <label className="inteiro">
        Nota da revisão (o que mudou e por quê)
        <input value={nota} onChange={(e) => setNota(e.target.value)} maxLength={500} />
      </label>
      <div className="grupo-acoes inteiro">
        <button type="submit" className="plat-botao" disabled={a.ocupado || texto.trim().length < 10}>
          Criar versão em teste
        </button>
      </div>
      <div className="inteiro">{a.avisos}</div>
    </form>
  );
}

function Importar({ tarefa, aoImportar }: { tarefa: string; aoImportar: () => void }) {
  const [conteudo, setConteudo] = useState("");
  const a = useAcao();
  return (
    <details>
      <summary>
        <Upload aria-hidden="true" size={14} /> Importar arquivo .prompt (Dotprompt)
      </summary>
      <form
        className="grupo-form"
        onSubmit={(e) => {
          e.preventDefault();
          void a
            .executar(
              () => api.ia.instrucoes.importar.mutate({ tarefa, conteudo }),
              "Versão importada para o ambiente de teste.",
            )
            .then((r) => {
              if (r) {
                setConteudo("");
                aoImportar();
              }
            });
        }}
      >
        <label className="inteiro">
          Arquivo
          <input
            type="file"
            accept=".prompt,.txt,text/plain"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) setConteudo(await f.text());
            }}
          />
        </label>
        <label className="inteiro">
          Ou cole o conteúdo
          <textarea rows={6} value={conteudo} onChange={(e) => setConteudo(e.target.value)} />
        </label>
        <div className="grupo-acoes inteiro">
          <button type="submit" className="plat-botao sec" disabled={a.ocupado || conteudo.trim().length < 10}>
            Importar
          </button>
        </div>
        <div className="inteiro">{a.avisos}</div>
      </form>
    </details>
  );
}

export function Instrucoes({ tarefas }: { tarefas: string[] }) {
  const [tarefa, setTarefa] = useState(tarefas[0] ?? "");
  const r = useCarregar<Lista | null>(
    () => (tarefa ? api.ia.instrucoes.listar.query({ tarefa }) : Promise.resolve(null)),
    [tarefa],
  );
  const [comparar, setComparar] = useState<[string, string] | null>(null);
  const a = useAcao();
  if (!tarefas.length)
    return (
      <Vazio titulo="Nenhuma tarefa com rota">
        Configure um provedor de IA para versionar as instruções das tarefas.
      </Vazio>
    );
  const lista = r.dados;
  const textoDe = (id: string | "base") =>
    id === "base" ? (lista?.base ?? "") : (lista?.versoes.find((v) => v.id === id)?.texto ?? "");
  const rotuloDe = (id: string | "base") =>
    id === "base" ? "padrão do ambiente" : `versão ${lista?.versoes.find((v) => v.id === id)?.numero ?? "?"}`;
  const producao = lista?.ambientes.producao ?? "base";
  return (
    <div className="otica-grade">
      <div className="grupo-acoes">
        <label>
          Tarefa
          <select
            value={tarefa}
            onChange={(e) => {
              setTarefa(e.target.value);
              setComparar(null);
            }}
          >
            {tarefas.map((t) => (
              <option key={t} value={t}>
                {nomeTarefa(t)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {r.erro && <Erro mensagem={r.erro} tentar={r.recarregar} />}
      {!lista && !r.erro && <Carregando texto="Carregando versões…" />}
      {lista && (
        <>
          <section className="grupo-cartao" aria-labelledby="cer-versoes">
            <h2 id="cer-versoes">Versões de {nomeTarefa(tarefa)}</h2>
            <p className="grupo-ajuda">
              Fluxo: nova versão → teste (playground e avaliações) → produção. Reverter volta o ambiente para a versão
              anterior. Sem versão em produção, vale o texto padrão do ambiente.
            </p>
            {a.avisos}
            <ul className="cer-versoes">
              <li>
                <div className="grupo-topo">
                  <strong>Padrão do ambiente</strong>
                  {producao === "base" && <Selo tipo="ok">em produção</Selo>}
                </div>
                <button type="button" className="grupo-link" onClick={() => setComparar(["base", producao])}>
                  Comparar com produção
                </button>
              </li>
              {lista.versoes.map((v) => (
                <li key={v.id}>
                  <div className="grupo-topo">
                    <strong>Versão {v.numero}</strong>
                    <span>
                      {lista.ambientes.producao === v.id && <Selo tipo="ok">em produção</Selo>}{" "}
                      {lista.ambientes.teste === v.id && <Selo tipo="aviso">em teste</Selo>}
                    </span>
                  </div>
                  <p className="grupo-ajuda">
                    {dataHora(v.criadaEm)} · {quem(v.autor)}
                    {v.nota && ` · ${v.nota}`}
                    {v.parametros.temperatura !== undefined && ` · temperatura ${v.parametros.temperatura}`}
                    {v.parametros.maxTokensSaida !== undefined && ` · até ${v.parametros.maxTokensSaida} tokens`}
                  </p>
                  <div className="grupo-acoes">
                    <button type="button" className="plat-botao sec peq" onClick={() => setComparar([producao, v.id])}>
                      Comparar com produção
                    </button>
                    {lista.ambientes.teste !== v.id && (
                      <button
                        type="button"
                        className="plat-botao sec peq"
                        disabled={a.ocupado}
                        onClick={() =>
                          void a
                            .executar(() =>
                              api.ia.instrucoes.promover.mutate({ tarefa, versaoId: v.id, ambiente: "teste" }),
                            )
                            .then(() => r.recarregar())
                        }
                      >
                        Pôr em teste
                      </button>
                    )}
                    {lista.ambientes.producao !== v.id && (
                      <button
                        type="button"
                        className="plat-botao peq"
                        disabled={a.ocupado}
                        onClick={() =>
                          void a
                            .executar(
                              () => api.ia.instrucoes.promover.mutate({ tarefa, versaoId: v.id, ambiente: "producao" }),
                              `Versão ${v.numero} em produção.`,
                            )
                            .then(() => r.recarregar())
                        }
                      >
                        Promover para produção
                      </button>
                    )}
                    <button
                      type="button"
                      className="plat-botao sec peq"
                      onClick={() =>
                        void a
                          .executar(() => api.ia.instrucoes.exportar.query({ versaoId: v.id }))
                          .then((t) => t && baixar(`${tarefa}-v${v.numero}.prompt`, t))
                      }
                    >
                      <Download aria-hidden="true" /> Baixar .prompt
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="grupo-acoes">
              {lista.ambientes.producao && (
                <button
                  type="button"
                  className="plat-botao sec"
                  disabled={a.ocupado}
                  onClick={() =>
                    void a
                      .executar(
                        () => api.ia.instrucoes.reverter.mutate({ tarefa, ambiente: "producao" }),
                        "Produção revertida.",
                      )
                      .then(() => r.recarregar())
                  }
                >
                  <RotateCcw aria-hidden="true" /> Reverter produção
                </button>
              )}
            </div>
            {comparar && (
              <DiffTexto
                antes={textoDe(comparar[0])}
                depois={textoDe(comparar[1])}
                rotulos={[rotuloDe(comparar[0]), rotuloDe(comparar[1])]}
              />
            )}
          </section>
          <section className="grupo-cartao" aria-labelledby="cer-nova">
            <h2 id="cer-nova">Nova versão</h2>
            <p className="grupo-ajuda">
              Parte do texto em produção. O editor com destaque (Monaco) fica para uma próxima etapa.
            </p>
            <NovaVersao tarefa={tarefa} textoInicial={textoDe(producao)} aoCriar={r.recarregar} />
            <Importar tarefa={tarefa} aoImportar={r.recarregar} />
          </section>
        </>
      )}
    </div>
  );
}

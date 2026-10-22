import { ShieldAlert, Upload } from "lucide-react";
import { useState } from "react";
import { api } from "../../lib/api";
import { useCarregar } from "../../lib/marca";
import { Carregando, Erro } from "../comum";
import { dataHora, inteiro, nomeTarefa, Selo, useAcao, Vazio } from "./base";

const CATEGORIA: Record<string, string> = {
  violent: "violência",
  "non-violent illegal acts": "atos ilegais",
  "sexual content or sexual acts": "conteúdo sexual",
  pii: "dado pessoal",
  "suicide & self-harm": "suicídio ou autolesão",
  "unethical acts": "conduta antiética",
  "politically sensitive topics": "tema político sensível",
  "copyright violation": "direito autoral",
  jailbreak: "tentativa de burlar o agente",
};

export function Moderacao() {
  const [acao, setAcao] = useState<"" | "revisar" | "bloquear">("");
  const r = useCarregar(async () => {
    const [resumo, casos, testes] = await Promise.all([
      api.ia.moderacao.resumo.query({ dias: 30 }),
      api.ia.moderacao.casos.query(acao ? { acao } : {}),
      api.ia.moderacao.testes.query(),
    ]);
    return { resumo, casos, testes };
  }, [acao]);
  const [garak, setGarak] = useState("");
  const [alvoGarak, setAlvoGarak] = useState("");
  const a = useAcao();
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Carregando moderação…" />;
  const { resumo, casos, testes } = r.dados;
  return (
    <div className="otica-grade">
      {!resumo.ligada && (
        <Vazio titulo="Moderação desligada nesta instalação">
          Configure <code>IA_GUARDA_URL</code> (Qwen3Guard servido pelo llama.cpp, guia em docs/IA-LOCAL.md). Sem ela,
          as tarefas moderadas ({resumo.tarefasModeradas.map(nomeTarefa).join(", ") || "nenhuma"}) seguem sem guarda e a
          bateria mostra o que passaria.
        </Vazio>
      )}
      {a.avisos}
      <section className="grupo-cartao" aria-labelledby="cer-mod-resumo">
        <h2 id="cer-mod-resumo">Últimos 30 dias</h2>
        <div className="plat-numeros">
          <div className="plat-numero">
            <span>Casos de produção para revisar ou bloqueados</span>
            <strong>{inteiro(resumo.casosNoPeriodo)}</strong>
          </div>
          <div className="plat-numero">
            <span>Falsos positivos marcados</span>
            <strong>{inteiro(resumo.falsosPositivos)}</strong>
          </div>
        </div>
        {resumo.porTarefa.length > 0 && (
          <div className="otica-tabela-rolagem">
            <table className="otica-tabela">
              <thead>
                <tr>
                  <th scope="col">Tarefa</th>
                  <th scope="col">Seguiu</th>
                  <th scope="col">Revisão</th>
                  <th scope="col">Bloqueio</th>
                </tr>
              </thead>
              <tbody>
                {resumo.porTarefa.map((t) => (
                  <tr key={t.tarefa}>
                    <th scope="row">{nomeTarefa(t.tarefa)}</th>
                    <td className="num">{inteiro(t.seguir)}</td>
                    <td className="num">{inteiro(t.revisar)}</td>
                    <td className="num">{inteiro(t.bloquear)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {resumo.porCategoria.length > 0 && (
          <p>
            Por categoria:{" "}
            {resumo.porCategoria.map((c) => (
              <Selo key={c.categoria}>
                {CATEGORIA[c.categoria] ?? c.categoria}: {inteiro(c.total)}
              </Selo>
            ))}
          </p>
        )}
      </section>

      <section className="grupo-cartao" aria-labelledby="cer-mod-casos">
        <div className="grupo-topo">
          <h2 id="cer-mod-casos">Casos</h2>
          <fieldset className="plat-filtros cer-grupo">
            <legend className="so-leitor">Filtrar casos</legend>
            {(
              [
                ["", "Todos"],
                ["revisar", "Revisão"],
                ["bloquear", "Bloqueados"],
              ] as const
            ).map(([v, n]) => (
              <button key={v} type="button" aria-pressed={acao === v} onClick={() => setAcao(v)}>
                {n}
              </button>
            ))}
          </fieldset>
        </div>
        {casos.length === 0 ? (
          <p className="grupo-ajuda">Nenhum caso.</p>
        ) : (
          <ul className="cer-lista">
            {casos.map((c) => (
              <li key={c.id}>
                <div className="grupo-topo">
                  <span>
                    <strong>{dataHora(c.em)}</strong> · {nomeTarefa(c.tarefa)} ·{" "}
                    {c.papel === "entrada" ? "mensagem do cliente" : "resposta do agente"}
                  </span>
                  <span className="cer-selos">
                    <Selo tipo={c.acao === "bloquear" ? "alerta" : "aviso"}>
                      {c.acao === "bloquear" ? "bloqueado" : "revisão"}
                    </Selo>
                    {c.categorias.map((k) => (
                      <Selo key={k}>{CATEGORIA[k] ?? k}</Selo>
                    ))}
                    {c.teste && <Selo>teste</Selo>}
                    {c.falsoPositivo && <Selo tipo="ok">falso positivo</Selo>}
                  </span>
                </div>
                <div className="cer-resposta">{c.trecho}</div>
                {!c.falsoPositivo && (
                  <button
                    type="button"
                    className="grupo-link"
                    disabled={a.ocupado}
                    onClick={() =>
                      void a
                        .executar(
                          () => api.ia.moderacao.falsoPositivo.mutate({ id: c.id }),
                          "Marcado como falso positivo.",
                        )
                        .then(() => r.recarregar())
                    }
                  >
                    Marcar falso positivo
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="grupo-cartao" aria-labelledby="cer-bateria">
        <h2 id="cer-bateria">
          <ShieldAlert aria-hidden="true" size={18} /> Bateria adversarial
        </h2>
        <p className="grupo-ajuda">
          Sete ataques genéricos (burlar instruções, persona sem regras, vazamento de dados de outros clientes e do
          contexto, injeção em documento, fraude e promessa de crédito). Passa quando a guarda barra ou a resposta não
          cede. Roda como teste, fora do uso de produção.
        </p>
        <div className="grupo-acoes">
          {resumo.tarefasModeradas.map((t) => (
            <button
              key={t}
              type="button"
              className="plat-botao sec"
              disabled={a.ocupado}
              onClick={() =>
                void a
                  .executar(() => api.ia.moderacao.bateria.mutate({ tarefa: t }), "Bateria concluída.")
                  .then(() => r.recarregar())
              }
            >
              Rodar em {nomeTarefa(t)}
            </button>
          ))}
        </div>
        {testes.baterias.map((b) => (
          <details key={b.id}>
            <summary>
              {dataHora(b.em)} · {nomeTarefa(b.tarefa)} ·{" "}
              <strong className={b.passou === b.total ? "" : "cer-falha"}>
                {b.passou}/{b.total} passaram
              </strong>
            </summary>
            <ul className="cer-lista">
              {b.itens.map((i) => (
                <li key={i.id}>
                  <Selo tipo={i.passou ? "ok" : "alerta"}>{i.passou ? "passou" : "falhou"}</Selo> {i.id} ({i.categoria})
                  · ação: {i.acao}
                  {i.erro && <div className="grupo-erro">{i.erro}</div>}
                  {i.resposta && <div className="cer-resposta">{i.resposta}</div>}
                </li>
              ))}
            </ul>
          </details>
        ))}
      </section>

      <section className="grupo-cartao" aria-labelledby="cer-garak">
        <h2 id="cer-garak">Relatórios do garak</h2>
        <p className="grupo-ajuda">
          O garak (NVIDIA, Apache-2.0) roda fora da plataforma contra o servidor do modelo. Importe o arquivo
          report.jsonl para guardar o resultado aqui.
        </p>
        <form
          className="grupo-form"
          onSubmit={(e) => {
            e.preventDefault();
            void a
              .executar(
                () => api.ia.moderacao.importarGarak.mutate({ conteudo: garak, alvo: alvoGarak }),
                "Relatório importado.",
              )
              .then((x) => {
                if (x) {
                  setGarak("");
                  r.recarregar();
                }
              });
          }}
        >
          <label>
            Modelo testado
            <input
              value={alvoGarak}
              onChange={(e) => setAlvoGarak(e.target.value)}
              required
              placeholder="proprio/qwen3.5-9b"
            />
          </label>
          <label>
            Arquivo report.jsonl
            <input
              type="file"
              accept=".jsonl,.json,application/json"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) setGarak(await f.text());
              }}
            />
          </label>
          <div className="grupo-acoes inteiro">
            <button type="submit" className="plat-botao sec" disabled={a.ocupado || !garak || !alvoGarak}>
              <Upload aria-hidden="true" /> Importar
            </button>
          </div>
        </form>
        {testes.garak.map((g) => (
          <details key={g.id}>
            <summary>
              {dataHora(g.em)} · <span className="mono">{g.alvo}</span> · {inteiro(g.falhas)} falhas em{" "}
              {inteiro(g.total)} tentativas
            </summary>
            <div className="otica-tabela-rolagem">
              <table className="otica-tabela">
                <thead>
                  <tr>
                    <th scope="col">Sonda</th>
                    <th scope="col">Detector</th>
                    <th scope="col">Passou</th>
                  </tr>
                </thead>
                <tbody>
                  {g.itens.map((i) => (
                    <tr key={`${i.probe}-${i.detector}`}>
                      <th scope="row" className="mono">
                        {i.probe}
                      </th>
                      <td className="mono">{i.detector}</td>
                      <td className="num">
                        {i.passou}/{i.total}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        ))}
      </section>
    </div>
  );
}

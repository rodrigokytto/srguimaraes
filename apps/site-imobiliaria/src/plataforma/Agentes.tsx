import { Play } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, CartaoSugestao, Erro, type Plataforma, quando } from "./comum";
import { Processos } from "./Hoje";

type Aba = "agentes" | "processos" | "base";
type Situacao = "pendente" | "aprovada" | "recusada";

export function Agentes() {
  const ehGama =
    SITE === "domus" ||
    SITE === "gama" ||
    (typeof window !== "undefined" &&
      (window.location.hostname.toLowerCase().includes("gama") ||
        window.location.hostname.toLowerCase().includes("domus")));

  const todasAbas = [
    ["agentes", "Agentes"],
    ["processos", "Processos"],
    ["base", "Base técnica"],
  ] as const;

  const abasDisponiveis = ehGama ? todasAbas.filter(([v]) => v !== "agentes") : todasAbas;

  const [aba, setAba] = useState<Aba>(() => (ehGama ? "processos" : "agentes"));
  const abaAtiva: Aba = ehGama && aba === "agentes" ? "processos" : aba;
  const r = useCarregar(() => api.imobiliaria.admin.plataforma.agentes.listar.query({ site: SITE }), []);

  return (
    <>
      <header className="plat-topo">
        <div>
          <h1>Agentes e processos</h1>
          <p>
            {ehGama
              ? "Os processos mostram quem faz cada etapa e onde os pedidos estão parados. Custo, rastros, instruções e avaliações dos modelos ficam em "
              : "Cada agente faz uma tarefa, usa só as ferramentas da imobiliária e para onde a regra pede uma pessoa. Os processos mostram quem faz cada etapa e onde os pedidos estão parados. Custo, rastros, instruções e avaliações dos modelos ficam em "}
            <Link to="/plataforma/cerebro">Cérebro e IA</Link>.
          </p>
        </div>
        <div className="plat-abas" role="tablist" aria-label="Seções">
          {abasDisponiveis.map(([v, rotulo]) => (
            <button key={v} type="button" role="tab" aria-selected={abaAtiva === v} onClick={() => setAba(v)}>
              {rotulo}
            </button>
          ))}
        </div>
      </header>
      {r.erro && <Erro mensagem={r.erro} tentar={r.recarregar} />}
      {!r.dados && !r.erro && <Carregando />}
      {r.dados && !ehGama && abaAtiva === "agentes" && <ListaAgentes dados={r.dados} recarregar={r.recarregar} />}
      {r.dados && abaAtiva === "processos" && (
        <section className="plat-painel">
          <div className="plat-painel-corpo" style={{ paddingTop: 18 }}>
            <Processos processos={r.dados.processos} />
          </div>
        </section>
      )}
      {r.dados && abaAtiva === "base" && <BaseTecnica base={r.dados.base} />}
    </>
  );
}

type Dados = Plataforma["agentes"]["listar"];

function ListaAgentes({ dados, recarregar }: { dados: Dados; recarregar: () => void }) {
  const podeAlterar = temPermissao(useAmbiente(), "imobiliaria.imovel.gravar");
  const [limite, setLimite] = useState(30);
  const [origem, setOrigem] = useState("todas");
  const [idade, setIdade] = useState("todas");
  const [sel, setSel] = useState(dados.agentes[0]?.id ?? "atendente");
  const [situacao, setSituacao] = useState<Situacao>("pendente");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [marcadas, setMarcadas] = useState<Set<string>>(new Set());
  const a = dados.agentes.find((x) => x.id === sel) ?? dados.agentes[0]!;
  const sugestoes = useCarregar(
    () => api.imobiliaria.admin.plataforma.sugestoes.listar.query({ site: SITE, agente: a.id, status: [situacao] }),
    [a.id, situacao, a.pendentes, a.aprovadas],
  );

  const fila = (sugestoes.dados ?? []).filter(
    (s) =>
      (origem === "todas" || s.origem === origem) &&
      (idade === "todas" || Date.now() - new Date(s.criadoEm).getTime() >= 7 * 86_400_000),
  );
  const acao = async (f: () => Promise<unknown>) => {
    setOcupado(true);
    setErro(null);
    try {
      await f();
      recarregar();
      sugestoes.recarregar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  };
  const marcar = (id: string) =>
    setMarcadas((atual) => {
      const novo = new Set(atual);
      if (novo.has(id)) novo.delete(id);
      else novo.add(id);
      return novo;
    });
  /** Cada sugestão marcada é decidida e auditada uma a uma no servidor; as que falharem continuam marcadas. */
  const decidirMarcadas = (decisao: "aprovar" | "recusar") =>
    acao(async () => {
      const r = await api.imobiliaria.admin.plataforma.sugestoes.decidirLote.mutate({
        site: SITE,
        ids: [...marcadas],
        decisao,
      });
      const falhas = r.resultados.filter((x) => !x.ok);
      setMarcadas(new Set(falhas.map((x) => x.id)));
      if (falhas.length)
        throw new Error(
          `${r.decididas} decididas; ${falhas.length} não: ${[...new Set(falhas.map((x) => x.erro))].join(" ")}`,
        );
    });
  const visiveis = fila.slice(0, limite);

  return (
    <div className="plat-agentes">
      <ul className="plat-lista-agentes" aria-label="Agentes">
        {dados.agentes.map((x) => (
          <li key={x.id}>
            <button
              type="button"
              className="plat-cartao-agente"
              aria-pressed={x.id === a.id}
              onClick={() => {
                setMarcadas(new Set());
                setSel(x.id);
              }}
            >
              <span style={{ display: "flex", justifyContent: "space-between", gap: 8, width: "100%" }}>
                <strong>{x.nome}</strong>
                <span className={`plat-etiqueta ${x.ligado ? "" : "neutra"}`}>{x.ligado ? "Ligado" : "Pausado"}</span>
              </span>
              <span>{x.resumo}</span>
              <span className="mono" style={{ color: "var(--p-verde-escuro)" }}>
                {x.pendentes} para aprovar · {x.aprovadas} aprovadas · última rodada {quando(x.historico[0]?.inicio)}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <section className="plat-detalhe" aria-labelledby="agente-nome">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 12,
            alignItems: "flex-start",
            flexWrap: "wrap",
          }}
        >
          <h2 id="agente-nome">{a.nome}</h2>
          <div className="plat-acoes">
            {a.autonomia.permitido && (
              <label className="plat-interruptor" title={a.autonomia.regra}>
                <input
                  type="checkbox"
                  checked={a.modo === "automatico"}
                  disabled={ocupado || !a.ligado || !podeAlterar}
                  onChange={(e) =>
                    acao(() =>
                      api.imobiliaria.admin.plataforma.agentes.alternar.mutate({
                        site: SITE,
                        agente: a.id,
                        modo: e.target.checked ? "automatico" : "sugerir",
                      }),
                    )
                  }
                />
                Automático
              </label>
            )}
            <label className="plat-interruptor">
              <input
                type="checkbox"
                checked={a.ligado}
                disabled={ocupado || !podeAlterar}
                onChange={(e) =>
                  acao(() =>
                    api.imobiliaria.admin.plataforma.agentes.alternar.mutate({
                      site: SITE,
                      agente: a.id,
                      ligado: e.target.checked,
                    }),
                  )
                }
              />
              {a.ligado ? "Ligado" : "Pausado"}
            </label>
            <button
              type="button"
              className="plat-botao peq"
              disabled={ocupado || !podeAlterar}
              onClick={() =>
                acao(() => api.imobiliaria.admin.plataforma.agentes.executar.mutate({ site: SITE, agente: a.id }))
              }
            >
              <Play aria-hidden="true" /> {ocupado ? "Rodando…" : "Rodar agora"}
            </button>
          </div>
        </div>
        {erro && <Erro mensagem={erro} />}
        <p style={{ margin: 0 }}>{a.faz}</p>
        <dl>
          <dt>Quando age</dt>
          <dd>{a.gatilho}</dd>
          <dt>Precisa de você</dt>
          <dd>{a.aprovacao}</dd>
          <dt>Modelo</dt>
          <dd>
            {a.modelo}
            {a.id === "redator" && (
              <>
                {" "}
                <span className={`plat-etiqueta ${dados.iaLigada ? "" : "aviso"}`}>
                  {dados.iaLigada ? "IA ligada" : "IA desligada: texto pela ficha"}
                </span>
              </>
            )}
          </dd>
          <dt>Limites</dt>
          <dd>{a.limites}</dd>
          <dt>Autonomia</dt>
          <dd>
            <span className={`plat-etiqueta ${a.modo === "automatico" ? "" : "neutra"}`}>
              {a.modo === "automatico" ? "Automático" : "Só sugere"}
            </span>{" "}
            {a.autonomia.regra}
          </dd>
        </dl>

        <div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 10,
              flexWrap: "wrap",
              alignItems: "center",
              marginBottom: 10,
            }}
          >
            <h3 style={{ margin: 0 }}>Sugestões</h3>
            <fieldset className="plat-filtros" aria-label="Situação">
              {(
                [
                  ["pendente", `Para aprovar (${a.pendentes})`],
                  ["aprovada", `Aprovadas (${a.aprovadas})`],
                  ["recusada", `Recusadas (${a.recusadas})`],
                ] as const
              ).map(([v, rotulo]) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={situacao === v}
                  onClick={() => {
                    setMarcadas(new Set());
                    setSituacao(v);
                  }}
                >
                  {rotulo}
                </button>
              ))}
            </fieldset>
          </div>
          <div className="plat-filtros">
            <label>
              Origem{" "}
              <select
                value={origem}
                onChange={(e) => {
                  setOrigem(e.target.value);
                  setLimite(30);
                }}
              >
                <option value="todas">Todas</option>
                <option value="ia">Texto com IA</option>
                <option value="regra">Regra do sistema</option>
              </select>
            </label>
            <label>
              Idade{" "}
              <select
                value={idade}
                onChange={(e) => {
                  setIdade(e.target.value);
                  setLimite(30);
                }}
              >
                <option value="todas">Todas</option>
                <option value="antigas">Há pelo menos 7 dias</option>
              </select>
            </label>
            <span>
              {fila.length} sugestões após filtros · {Math.min(fila.length, limite)} exibidas
            </span>
          </div>
          {sugestoes.erro && <Erro mensagem={sugestoes.erro} />}
          {!sugestoes.dados && !sugestoes.erro && <Carregando />}
          {sugestoes.dados && sugestoes.dados.length === 0 && (
            <p className="plat-vazio">
              {situacao === "pendente" ? "Nada para aprovar agora." : "Nenhuma sugestão nesta situação."}
            </p>
          )}
          {sugestoes.dados && sugestoes.dados.length > 0 && situacao === "pendente" && podeAlterar && (
            <fieldset className="plat-filtros">
              <legend className="so-leitor">Decisão em lote</legend>
              <label>
                <input
                  type="checkbox"
                  checked={visiveis.length > 0 && visiveis.every((s) => marcadas.has(s.id))}
                  onChange={(e) => setMarcadas(e.target.checked ? new Set(visiveis.map((s) => s.id)) : new Set())}
                />{" "}
                Marcar as exibidas ({marcadas.size} marcadas)
              </label>
              <button
                type="button"
                className="plat-botao primario"
                disabled={ocupado || marcadas.size === 0}
                onClick={() => decidirMarcadas("aprovar")}
              >
                Aprovar marcadas
              </button>
              <button
                type="button"
                className="plat-botao"
                disabled={ocupado || marcadas.size === 0}
                onClick={() => decidirMarcadas("recusar")}
              >
                Recusar marcadas
              </button>
            </fieldset>
          )}
          {sugestoes.dados && sugestoes.dados.length > 0 && (
            <div className="plat-fila">
              {visiveis.map((s) =>
                situacao === "pendente" ? (
                  <div key={s.id}>
                    {podeAlterar && (
                      <label>
                        <input
                          type="checkbox"
                          checked={marcadas.has(s.id)}
                          onChange={() => marcar(s.id)}
                          aria-label={`Marcar ${s.titulo}`}
                        />{" "}
                        Marcar para decidir em lote
                      </label>
                    )}
                    <CartaoSugestao
                      s={s}
                      aoDecidir={() => {
                        recarregar();
                        sugestoes.recarregar();
                      }}
                    />
                  </div>
                ) : (
                  <article key={s.id} className="plat-sugestao">
                    <h3>{s.titulo}</h3>
                    <p>
                      {situacao === "aprovada" ? "Aprovada" : "Recusada"} {quando(s.decididoEm)} por{" "}
                      {s.decididoPor ?? "equipe"}
                    </p>
                    {situacao === "aprovada" && s.tipo === "descricao" && s.proposta.anterior !== undefined && (
                      <div className="acoes">
                        <button
                          type="button"
                          className="plat-botao sec peq"
                          disabled={ocupado || !podeAlterar}
                          onClick={() =>
                            acao(() =>
                              api.imobiliaria.admin.plataforma.sugestoes.desfazer.mutate({ site: SITE, id: s.id }),
                            )
                          }
                        >
                          Desfazer e voltar o texto anterior
                        </button>
                      </div>
                    )}
                  </article>
                ),
              )}
            </div>
          )}
          {fila.length > limite && (
            <button type="button" className="plat-botao sec" onClick={() => setLimite((n) => n + 30)}>
              Mostrar mais sugestões
            </button>
          )}
        </div>

        <div>
          <h3>Ferramentas que pode usar</h3>
          <div className="plat-chips">
            {a.ferramentas.map((f) => (
              <span key={f}>{f}</span>
            ))}
          </div>
        </div>
        <div>
          <h3>Referências de desenvolvimento</h3>
          <p>
            Este catálogo documenta bibliotecas e inspirações. Ele não comprova instalação, conexão ou execução.
            Consulte a Central de integrações e o histórico de cada agente.
          </p>
          <ul className="plat-repos">
            {a.repos.map((r) => (
              <li key={r.nome}>
                <a href={`https://github.com/${r.nome}`} target="_blank" rel="noreferrer">
                  {r.nome}
                </a>
                <small>
                  {r.papel} · {r.licenca}
                </small>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3>Últimas rodadas</h3>
          {a.historico.length ? (
            <div className="plat-historico">
              {a.historico.map((h) => (
                <div key={h.id}>
                  <time dateTime={String(h.inicio)}>{quando(h.inicio)}</time>
                  <span style={{ color: h.erro ? "var(--p-alerta)" : undefined }}>
                    {h.erro ? `Erro: ${h.erro}` : h.resumo}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="plat-vazio">Ainda não rodou.</p>
          )}
        </div>
      </section>
    </div>
  );
}

function BaseTecnica({ base }: { base: Dados["base"] }) {
  return (
    <div className="plat-pilha">
      <p style={{ margin: 0, color: "var(--p-texto2)", maxWidth: 760 }}>
        Repositórios da pesquisa, todos com licença permissiva conferida (MIT, Apache, BSD ou ISC). A coluna da direita
        mostra quem depende de cada um. Os marcados "próxima fase" entram com a ótica, a construtora, o crédito e os
        leilões.
      </p>
      {base.map((c) => (
        <section key={c.camada} className="plat-painel">
          <div className="plat-painel-topo">
            <h2>{c.camada}</h2>
          </div>
          <div className="plat-painel-corpo plat-linhas">
            {c.repos.map((r) => (
              <div key={r.nome} className="plat-linha">
                <a
                  href={`https://github.com/${r.nome}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mono"
                  style={{ flex: "1 1 240px", minWidth: 0 }}
                >
                  {r.nome}
                </a>
                <span style={{ flex: "2 1 240px", minWidth: 0, fontSize: 13 }}>{r.papel}</span>
                <span style={{ flex: "0 0 90px", fontSize: 12, color: "var(--p-texto3)" }}>{r.licenca}</span>
                <span style={{ flex: "2 1 200px", minWidth: 0, fontSize: 12, color: "var(--p-verde-escuro)" }}>
                  {r.usadoPor}
                </span>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

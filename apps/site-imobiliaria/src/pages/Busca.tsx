import { SearchX, SlidersHorizontal, X } from "lucide-react";
import { Component, lazy, type ReactNode, Suspense, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Bolso } from "../components/Bolso";
import { BuscaNatural } from "../components/BuscaNatural";
import { CartaoEsqueleto, CartaoImovel } from "../components/CartaoImovel";
import { api, type Filtros, SITE } from "../lib/api";
import { filtrosDaUrl, urlDosFiltros } from "../lib/filtrosUrl";
import { reaisCurto, TIPOS } from "../lib/formato";
import { ehGuimaraesConstrutora, useCarregar, useSite } from "../lib/marca";
import { useSeo } from "../lib/seo";

const MapaResultados = lazy(() => import("../components/MapaResultados"));

class ProtecaoMapa extends Component<{ children: ReactNode }, { falhou: boolean }> {
  state = { falhou: false };
  static getDerivedStateFromError() {
    return { falhou: true };
  }
  render() {
    return this.state.falhou ? (
      <p role="alert">Não foi possível abrir o mapa. Os filtros e a lista de imóveis continuam disponíveis abaixo.</p>
    ) : (
      this.props.children
    );
  }
}

const ORDENS = [
  { valor: "relevancia", texto: "Mais relevantes" },
  { valor: "recentes", texto: "Mais recentes" },
  { valor: "menor_preco", texto: "Menor preço" },
  { valor: "maior_preco", texto: "Maior preço" },
  { valor: "maior_area", texto: "Maior área" },
];

export function Busca() {
  const site = useSite();
  const ehGuimaraes = ehGuimaraesConstrutora(site);
  const [params, setParams] = useSearchParams();
  const filtros = filtrosDaUrl(params);
  const chave = JSON.stringify(filtros);
  const eventoBusca = useRef({ chave: "", id: "" });
  if (eventoBusca.current.chave !== chave) eventoBusca.current = { chave, id: crypto.randomUUID() };
  const modo = ["lista", "mapa"].includes(params.get("visualizacao") ?? "") ? params.get("visualizacao")! : "grade";
  const abrirFiltros = useRef<HTMLButtonElement>(null);
  const painel = useRef<HTMLDialogElement>(null);
  const [telaEstreita, setTelaEstreita] = useState(() => window.matchMedia("(max-width: 900px)").matches);
  const [painelAberto, setPainelAberto] = useState(false);

  useEffect(() => {
    const m = window.matchMedia("(max-width: 900px)");
    const mudar = () => setTelaEstreita(m.matches);
    m.addEventListener("change", mudar);
    return () => m.removeEventListener("change", mudar);
  }, []);
  useEffect(() => {
    const el = painel.current;
    if (!el) return;
    el.inert = telaEstreita && !painelAberto;
    if (!telaEstreita || !painelAberto) return;
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    el.querySelector<HTMLButtonElement>('button[aria-label="Fechar filtros"]')?.focus();
    const teclado = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setPainelAberto(false);
      }
      if (e.key !== "Tab") return;
      const focaveis = [...el.querySelectorAll<HTMLElement>("button, input, select, a[href]")].filter(
        (x) => !x.hasAttribute("disabled") && x.getClientRects().length,
      );
      const primeiro = focaveis[0],
        ultimo = focaveis.at(-1);
      if (e.shiftKey && document.activeElement === primeiro) {
        e.preventDefault();
        ultimo?.focus();
      }
      if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault();
        primeiro?.focus();
      }
    };
    el.addEventListener("keydown", teclado);
    return () => {
      el.removeEventListener("keydown", teclado);
      document.body.style.overflow = anterior;
      abrirFiltros.current?.focus();
    };
  }, [painelAberto, telaEstreita]);
  const alternarModo = (m: string) => {
    const p = new URLSearchParams(params);
    if (m === "grade") p.delete("visualizacao");
    else p.set("visualizacao", m);
    setParams(p);
  };

  const r = useCarregar(() => api.imobiliaria.publico.buscar.query({ site: SITE, filtros }), [chave]);
  useEffect(() => {
    const f = JSON.parse(chave) as Filtros;
    // Só a primeira página conta como busca; mudar de página não é uma busca nova.
    if (!f.pagina || f.pagina === 1)
      api.imobiliaria.publico.registrarBusca
        .mutate({ site: SITE, filtros: f, eventoId: eventoBusca.current.id })
        .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);

  const rotulo = ehGuimaraes
    ? "à venda e projetos em construção"
    : filtros.finalidade === "venda"
      ? "à venda"
      : filtros.finalidade === "aluguel"
        ? "para alugar"
        : "à venda e para alugar";
  useSeo({
    titulo: `Imóveis ${rotulo} em ${site.contatos.cidade} · ${site.marca.nomeCurto}`,
    descricao: `Encontre imóveis ${rotulo} em ${site.contatos.cidade} com a ${site.marca.nome}.`,
  });

  const aplicar = (mudanca: Partial<Filtros>) => {
    const novo = { ...filtros, ...mudanca, pagina: "pagina" in mudanca ? mudanca.pagina : undefined };
    const p = urlDosFiltros(novo);
    if (modo !== "grade") p.set("visualizacao", modo);
    setParams(p);
    if (!("pagina" in mudanca)) setPainelAberto(false);
    if ("pagina" in mudanca) window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const alternarLista = <T extends string>(lista: T[] | undefined, valor: T): T[] | undefined => {
    const atual = lista ?? [];
    const nova = atual.includes(valor) ? atual.filter((v) => v !== valor) : [...atual, valor];
    return nova.length ? nova : undefined;
  };

  const ativos: { rotulo: string; limpar: Partial<Filtros> }[] = [
    ...(filtros.tipos ?? []).map((t) => ({
      rotulo: TIPOS[t] ?? t,
      limpar: { tipos: alternarLista(filtros.tipos, t) },
    })),
    ...(filtros.cidade ? [{ rotulo: filtros.cidade, limpar: { cidade: undefined } }] : []),
    ...(filtros.bairros ?? []).map((b) => ({ rotulo: b, limpar: { bairros: alternarLista(filtros.bairros, b) } })),
    ...(filtros.precoMin
      ? [{ rotulo: `A partir de ${reaisCurto(filtros.precoMin)}`, limpar: { precoMin: undefined } }]
      : []),
    ...(filtros.precoMax ? [{ rotulo: `Até ${reaisCurto(filtros.precoMax)}`, limpar: { precoMax: undefined } }] : []),
    ...(filtros.quartosMin ? [{ rotulo: `${filtros.quartosMin}+ quartos`, limpar: { quartosMin: undefined } }] : []),
    ...(filtros.vagasMin ? [{ rotulo: `${filtros.vagasMin}+ vagas`, limpar: { vagasMin: undefined } }] : []),
    ...(filtros.areaMin ? [{ rotulo: `${filtros.areaMin}+ m²`, limpar: { areaMin: undefined } }] : []),
    ...(filtros.aceitaFinanciamento
      ? [{ rotulo: "Aceita financiamento", limpar: { aceitaFinanciamento: undefined } }]
      : []),
    ...(filtros.mcmv ? [{ rotulo: "Minha Casa, Minha Vida", limpar: { mcmv: undefined } }] : []),
    ...(filtros.caracteristicas ?? []).map((c) => ({
      rotulo: c,
      limpar: { caracteristicas: alternarLista(filtros.caracteristicas, c) },
    })),
    ...(filtros.texto ? [{ rotulo: `“${filtros.texto}”`, limpar: { texto: undefined } }] : []),
  ];

  const facetas = r.dados?.facetas;
  const tiposDisponiveis = facetas?.tipos ?? [];

  return (
    <div className="conteudo busca">
      <div className="busca-topo">
        <div>
          <h1>Imóveis {rotulo}</h1>
          <p className="busca-total" aria-live="polite">
            {r.carregando
              ? "Buscando…"
              : r.dados
                ? `${r.dados.total} ${r.dados.total === 1 ? "imóvel encontrado" : "imóveis encontrados"}`
                : ""}
          </p>
          {r.dados && !r.carregando && (
            <p className="nota">
              Acervo próprio · consulta em{" "}
              <time dateTime={r.dados.consultadoEm}>{new Date(r.dados.consultadoEm).toLocaleString("pt-BR")}</time>.
              Contagem de anúncios, não de negócios fechados ou de todo o município.
            </p>
          )}
        </div>
        <fieldset className="alternar alternar-finalidade" aria-label="Finalidade">
          {(ehGuimaraes
            ? [
                { v: undefined, t: "Todos" },
                { v: "venda" as const, t: "Comprar" },
              ]
            : [
                { v: undefined, t: "Todos" },
                { v: "venda" as const, t: "Comprar" },
                { v: "aluguel" as const, t: "Alugar" },
              ]
          ).map((o) => (
            <button
              key={o.t}
              type="button"
              aria-pressed={filtros.finalidade === o.v}
              className={filtros.finalidade === o.v ? "ativo" : ""}
              onClick={() => aplicar({ finalidade: o.v, precoMin: undefined, precoMax: undefined })}
            >
              {o.t}
            </button>
          ))}
        </fieldset>
      </div>

      <div className="busca-linha">
        <BuscaNatural key={filtros.texto ?? ""} inicial={filtros.texto ?? ""} filtrosBase={filtros} />
        <button
          type="button"
          className="botao botao-contorno so-celular"
          ref={abrirFiltros}
          aria-expanded={painelAberto}
          aria-controls="painel-filtros"
          onClick={() => setPainelAberto(true)}
        >
          <SlidersHorizontal aria-hidden="true" /> Filtros{ativos.length ? ` (${ativos.length})` : ""}
        </button>
      </div>
      {filtros.texto && (
        <p className="nota">
          Resultado da busca textual por “{filtros.texto}”. A prévia acima combina tipos e características; aplique a
          interpretação para substituir o texto por esses filtros.
        </p>
      )}
      {filtros.finalidade !== "aluguel" && (
        <Bolso compacto aoAplicar={(max) => aplicar({ finalidade: "venda", precoMax: max })} />
      )}

      {ativos.length > 0 && (
        <ul className="chips-ativos" aria-label="Filtros aplicados">
          {ativos.map((a) => (
            <li key={a.rotulo}>
              <button type="button" onClick={() => aplicar(a.limpar)} aria-label={`Remover ${a.rotulo}`}>
                {a.rotulo} <X aria-hidden="true" />
              </button>
            </li>
          ))}
          <li>
            <button
              type="button"
              className="limpar"
              onClick={() => {
                const p = urlDosFiltros({ finalidade: filtros.finalidade });
                if (modo !== "grade") p.set("visualizacao", modo);
                setParams(p);
              }}
            >
              Limpar tudo
            </button>
          </li>
        </ul>
      )}

      <div className="busca-grade">
        <dialog
          open={!telaEstreita || painelAberto}
          id="painel-filtros"
          ref={painel}
          className={`filtros ${painelAberto ? "aberto" : ""}`}
          aria-label="Filtros"
          aria-modal={telaEstreita && painelAberto ? true : undefined}
          aria-hidden={telaEstreita && !painelAberto ? true : undefined}
        >
          <div className="filtros-topo so-celular">
            <h2>Filtros</h2>
            <button
              type="button"
              className="icone-botao"
              onClick={() => setPainelAberto(false)}
              aria-label="Fechar filtros"
            >
              <X aria-hidden="true" />
            </button>
          </div>

          <form
            method="get"
            onSubmit={(e) => {
              e.preventDefault();
              const cidade = String(new FormData(e.currentTarget).get("cidade") ?? "").trim();
              aplicar({ cidade: cidade || undefined });
            }}
          >
            <label htmlFor="cidade-busca">Cidade</label>
            <input
              id="cidade-busca"
              name="cidade"
              key={filtros.cidade ?? ""}
              defaultValue={filtros.cidade ?? ""}
              maxLength={80}
              placeholder={site.contatos.cidade}
            />
            <button type="submit" className="botao botao-contorno botao-pequeno">
              Aplicar cidade
            </button>
          </form>
          <fieldset>
            <legend>Tipo</legend>
            {tiposDisponiveis.map((t) => (
              <label key={t.tipo} className="marcar">
                <input
                  type="checkbox"
                  checked={filtros.tipos?.includes(t.tipo) ?? false}
                  onChange={() => aplicar({ tipos: alternarLista(filtros.tipos, t.tipo) })}
                />
                <span>{t.nome}</span>
                <span className="faceta-total">{t.total}</span>
              </label>
            ))}
          </fieldset>

          <fieldset>
            <legend>Preço</legend>
            <FaixaPreco filtros={filtros} aoAplicar={(min, max) => aplicar({ precoMin: min, precoMax: max })} />
          </fieldset>

          <fieldset>
            <legend>Quartos</legend>
            <div className="pilulas">
              {[1, 2, 3, 4].map((q) => (
                <button
                  key={q}
                  type="button"
                  aria-pressed={filtros.quartosMin === q}
                  className={filtros.quartosMin === q ? "ativo" : ""}
                  onClick={() => aplicar({ quartosMin: filtros.quartosMin === q ? undefined : q })}
                >
                  {q}+
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend>Vagas na garagem</legend>
            <div className="pilulas">
              {[1, 2, 3].map((q) => (
                <button
                  key={q}
                  type="button"
                  aria-pressed={filtros.vagasMin === q}
                  className={filtros.vagasMin === q ? "ativo" : ""}
                  onClick={() => aplicar({ vagasMin: filtros.vagasMin === q ? undefined : q })}
                >
                  {q}+
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend>Bairro</legend>
            <div className="faceta-bairros">
              {(facetas?.bairros ?? []).map((b) => (
                <label key={b.nome} className="marcar">
                  <input
                    type="checkbox"
                    checked={filtros.bairros?.some((x) => x.toLowerCase() === b.nome.toLowerCase()) ?? false}
                    onChange={() => aplicar({ bairros: alternarLista(filtros.bairros, b.nome) })}
                  />
                  <span>{b.nome}</span>
                  <span className="faceta-total">{b.total}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {(facetas?.caracteristicas.length ?? 0) > 0 && (
            <fieldset>
              <legend>Tem que ter</legend>
              {facetas!.caracteristicas.map((c) => (
                <label key={c.nome} className="marcar">
                  <input
                    type="checkbox"
                    checked={filtros.caracteristicas?.includes(c.nome) ?? false}
                    onChange={() => aplicar({ caracteristicas: alternarLista(filtros.caracteristicas, c.nome) })}
                  />
                  <span>{c.nome}</span>
                  <span className="faceta-total">{c.total}</span>
                </label>
              ))}
            </fieldset>
          )}

          <fieldset>
            <legend>Condições</legend>
            <label className="marcar">
              <input
                type="checkbox"
                checked={!!filtros.aceitaFinanciamento}
                onChange={(e) => aplicar({ aceitaFinanciamento: e.target.checked || undefined })}
              />
              <span>Aceita financiamento</span>
            </label>
            <label className="marcar">
              <input
                type="checkbox"
                checked={!!filtros.mcmv}
                onChange={(e) => aplicar({ mcmv: e.target.checked || undefined })}
              />
              <span>Minha Casa, Minha Vida</span>
            </label>
          </fieldset>
        </dialog>

        <section className="resultados" aria-label="Resultados">
          <fieldset className="alternar modos-resultados" aria-label="Visualização dos resultados">
            {["grade", "lista", "mapa"].map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={modo === m}
                className={modo === m ? "ativo" : ""}
                onClick={() => alternarModo(m)}
              >
                {m === "grade" ? "Grade" : m === "lista" ? "Lista" : "Mapa"}
              </button>
            ))}
          </fieldset>
          <div className="resultados-topo">
            <label htmlFor="ordem">Ordenar por</label>
            <select
              id="ordem"
              value={filtros.ordem ?? "relevancia"}
              onChange={(e) => aplicar({ ordem: e.target.value as Filtros["ordem"] })}
            >
              {ORDENS.map((o) => (
                <option key={o.valor} value={o.valor}>
                  {o.texto}
                </option>
              ))}
            </select>
          </div>

          {r.erro && <p className="erro">{r.erro}</p>}
          {r.carregando && !r.dados && (
            <div className="grade-cartoes">
              {["a", "b", "c", "d", "e", "f"].map((chave) => (
                <CartaoEsqueleto key={chave} />
              ))}
            </div>
          )}
          {r.dados && r.dados.total === 0 && (
            <div className="vazio">
              <SearchX aria-hidden="true" />
              <h2>Nenhum imóvel com esses filtros agora</h2>
              <p>Tire algum filtro ou deixe a busca com a gente: avisamos assim que entrar um imóvel assim.</p>
              <Link className="botao" to={`/encomendar?${urlDosFiltros(filtros)}`}>
                Encomendar este imóvel
              </Link>
            </div>
          )}
          {r.dados && r.dados.total > 0 && (
            <>
              {modo === "mapa" && (
                <ProtecaoMapa>
                  <Suspense fallback={<p role="status">Abrindo mapa; a lista permanece disponível…</p>}>
                    <MapaResultados filtros={filtros} />
                  </Suspense>
                </ProtecaoMapa>
              )}
              <div
                id="lista-resultados"
                className={`${modo === "lista" ? "lista-cartoes" : "grade-cartoes"} ${r.carregando ? "atualizando" : ""}`}
              >
                {r.dados.itens.map((i, n) => (
                  <CartaoImovel key={i.id} imovel={i} finalidade={filtros.finalidade} prioridade={n < 3} />
                ))}
              </div>
              {r.dados.paginas > 1 && (
                <nav className="paginacao" aria-label="Páginas">
                  {Array.from({ length: r.dados.paginas }, (_, n) => n + 1).map((p) => (
                    <button
                      key={p}
                      type="button"
                      aria-current={p === r.dados!.pagina ? "page" : undefined}
                      className={p === r.dados!.pagina ? "ativo" : ""}
                      onClick={() => aplicar({ pagina: p })}
                    >
                      {p}
                    </button>
                  ))}
                </nav>
              )}
            </>
          )}

          {r.dados && r.dados.semelhantes && r.dados.semelhantes.length > 0 && (
            <section
              className="bloco-semelhantes"
              style={{
                marginTop: "2.5rem",
                borderTop: "1px solid var(--borda, #e2e8f0)",
                paddingTop: "1.5rem",
              }}
              aria-label="Imóveis parecidos com o que você procura"
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1rem" }}>
                <h2 style={{ fontSize: "1.25rem", fontWeight: 600, margin: 0 }}>Parecidos com o que você procura</h2>
                <span
                  style={{
                    fontSize: "0.75rem",
                    fontWeight: 600,
                    backgroundColor: "#fef3c7",
                    color: "#92400e",
                    padding: "0.2rem 0.5rem",
                    borderRadius: "9999px",
                    border: "1px solid #fde68a",
                  }}
                >
                  sugestão por semelhança
                </span>
              </div>
              <div className={modo === "lista" ? "lista-cartoes" : "grade-cartoes"}>
                {r.dados.semelhantes.map((s) => (
                  <div key={s.id} className="cartao-semelhante-container">
                    <Link to={`/imovel/${s.slug || s.codigo}`} style={{ textDecoration: "none", color: "inherit" }}>
                      <div
                        style={{
                          border: "1px solid var(--borda, #e2e8f0)",
                          borderRadius: "8px",
                          overflow: "hidden",
                          backgroundColor: "white",
                        }}
                      >
                        {s.fotos?.[0] ? (
                          <img
                            src={s.fotos[0].url}
                            alt={s.fotos[0].legenda || s.titulo}
                            style={{ width: "100%", height: "180px", objectFit: "cover" }}
                          />
                        ) : (
                          <div
                            style={{
                              width: "100%",
                              height: "180px",
                              backgroundColor: "#f1f5f9",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            Sem foto
                          </div>
                        )}
                        <div style={{ padding: "0.75rem" }}>
                          <h3 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "0.25rem" }}>{s.titulo}</h3>
                          <p style={{ fontSize: "0.875rem", color: "#64748b", margin: 0 }}>
                            {s.bairro} · {s.quartos} qts
                          </p>
                          <p
                            style={{
                              fontSize: "1rem",
                              fontWeight: 700,
                              color: "var(--primaria, #0f172a)",
                              marginTop: "0.5rem",
                              marginBottom: "0.5rem",
                            }}
                          >
                            {s.precoVenda
                              ? reaisCurto(s.precoVenda)
                              : s.precoAluguel
                                ? `${reaisCurto(s.precoAluguel)}/mês`
                                : "Consulte"}
                          </p>
                          {s.motivos && s.motivos.length > 0 && (
                            <div
                              style={{
                                fontSize: "0.75rem",
                                color: "#475569",
                                backgroundColor: "#f8fafc",
                                padding: "0.4rem",
                                borderRadius: "4px",
                              }}
                            >
                              💡 {s.motivos.join(" • ")}
                            </div>
                          )}
                        </div>
                      </div>
                    </Link>
                  </div>
                ))}
              </div>
            </section>
          )}
        </section>
      </div>
      {painelAberto && (
        <button
          type="button"
          aria-label="Fechar painel de filtros"
          className="veu so-celular"
          onClick={() => setPainelAberto(false)}
        />
      )}
    </div>
  );
}

function FaixaPreco({ filtros, aoAplicar }: { filtros: Filtros; aoAplicar: (min?: number, max?: number) => void }) {
  const [min, setMin] = useState(filtros.precoMin ? String(filtros.precoMin) : "");
  const [max, setMax] = useState(filtros.precoMax ? String(filtros.precoMax) : "");
  useEffect(() => {
    setMin(filtros.precoMin ? String(filtros.precoMin) : "");
    setMax(filtros.precoMax ? String(filtros.precoMax) : "");
  }, [filtros.precoMin, filtros.precoMax]);
  const atalhos = filtros.finalidade === "aluguel" ? [1500, 2500, 4000] : [300_000, 600_000, 1_000_000];
  return (
    <>
      <div className="campos-dupla">
        <div className="campo">
          <label htmlFor="preco-min">Mínimo</label>
          <input
            id="preco-min"
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="R$"
            value={min}
            onChange={(e) => setMin(e.target.value)}
          />
        </div>
        <div className="campo">
          <label htmlFor="preco-max">Máximo</label>
          <input
            id="preco-max"
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="R$"
            value={max}
            onChange={(e) => setMax(e.target.value)}
          />
        </div>
      </div>
      <div className="pilulas">
        {atalhos.map((a) => (
          <button
            key={a}
            type="button"
            className={filtros.precoMax === a ? "ativo" : ""}
            onClick={() => aoAplicar(undefined, a)}
          >
            até {reaisCurto(a)}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="botao botao-contorno botao-pequeno"
        onClick={() => aoAplicar(Number(min) || undefined, Number(max) || undefined)}
      >
        Aplicar preço
      </button>
    </>
  );
}

import { SearchX, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Bolso } from "../components/Bolso";
import { BuscaNatural } from "../components/BuscaNatural";
import { CartaoEsqueleto, CartaoImovel } from "../components/CartaoImovel";
import { api, type Filtros, SITE } from "../lib/api";
import { filtrosDaUrl, urlDosFiltros } from "../lib/filtrosUrl";
import { reaisCurto, TIPOS } from "../lib/formato";
import { useCarregar, useSite } from "../lib/marca";
import { useSeo } from "../lib/seo";

const ORDENS = [
  { valor: "relevancia", texto: "Mais relevantes" },
  { valor: "recentes", texto: "Mais recentes" },
  { valor: "menor_preco", texto: "Menor preço" },
  { valor: "maior_preco", texto: "Maior preço" },
  { valor: "maior_area", texto: "Maior área" },
];

export function Busca() {
  const site = useSite();
  const [params, setParams] = useSearchParams();
  const chave = params.toString();
  const filtros = useMemo(() => filtrosDaUrl(new URLSearchParams(chave)), [chave]);
  const [painelAberto, setPainelAberto] = useState(false);

  const r = useCarregar(() => api.imobiliaria.publico.buscar.query({ site: SITE, filtros }), [chave]);
  useEffect(() => {
    // Só a primeira página conta como busca; mudar de página não é uma busca nova.
    if (!filtros.pagina || filtros.pagina === 1)
      api.imobiliaria.publico.registrarBusca.mutate({ site: SITE, filtros }).catch(() => {});
  }, [filtros]);

  const rotulo =
    filtros.finalidade === "venda"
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
    setParams(urlDosFiltros(novo));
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
                ? `${r.dados.total} ${r.dados.total === 1 ? "imóvel encontrado" : "imóveis encontrados"}${filtros.texto ? " na busca textual" : ""}`
                : ""}
          </p>
        </div>
        <fieldset
          className="alternar alternar-finalidade"
          aria-label="Finalidade"
          style={{ border: 0, marginInline: 0, minWidth: 0 }}
        >
          {[
            { v: undefined, t: "Todos" },
            { v: "venda" as const, t: "Comprar" },
            { v: "aluguel" as const, t: "Alugar" },
          ].map((o) => (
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

      {filtros.texto && (
        <p>
          A lista usa o texto pesquisado. A prévia abaixo pode ter outra contagem: aplicar seus filtros substitui a
          busca atual pela interpretação exibida.
        </p>
      )}
      <div className="busca-linha">
        <BuscaNatural key={filtros.texto ?? ""} inicial={filtros.texto ?? ""} />
        <button type="button" className="botao botao-contorno so-celular" onClick={() => setPainelAberto(true)}>
          <SlidersHorizontal aria-hidden="true" /> Filtros{ativos.length ? ` (${ativos.length})` : ""}
        </button>
      </div>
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
              onClick={() => setParams(urlDosFiltros({ finalidade: filtros.finalidade }))}
            >
              Limpar tudo
            </button>
          </li>
        </ul>
      )}

      <div className="busca-grade">
        <aside className={`filtros ${painelAberto ? "aberto" : ""}`} aria-label="Filtros">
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
        </aside>

        <section className="resultados" aria-label="Resultados">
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
              {["um", "dois", "tres", "quatro", "cinco", "seis"].map((id) => (
                <CartaoEsqueleto key={id} />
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
              <div className={`grade-cartoes ${r.carregando ? "atualizando" : ""}`}>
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
        </section>
      </div>
      {painelAberto && (
        <button
          type="button"
          className="veu so-celular"
          aria-label="Fechar painel de filtros"
          style={{ border: 0 }}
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

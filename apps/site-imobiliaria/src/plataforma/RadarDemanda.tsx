import { lazy, Suspense, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { CoberturaMercado } from "./CoberturaMercado";
import { Carregando, Erro, numero } from "./comum";
import { cruzarGrafos } from "./grafo-demanda";

const TelaGrafo = lazy(() => import("./TelaGrafo"));
const cidades = [
  "Tangará da Serra",
  "Barra do Bugres",
  "Nova Olímpia",
  "Denise",
  "Campo Novo do Parecis",
  "Sapezal",
  "Diamantino",
  "Arenápolis",
] as const;
const categorias: Record<string, { nome: string; cor: string }> = {
  demanda: { nome: "Demanda observada", cor: "#E0892E" },
  cidade: { nome: "Municípios", cor: "#2F6FDB" },
  imovel: { nome: "Oferta compatível", cor: "#0E6B57" },
  construtora: { nome: "Empresas na fonte", cor: "#186F83" },
  empreendimento: { nome: "Empreendimentos", cor: "#8FB0F2" },
  obra: { nome: "Obras próprias", cor: "#9C613C" },
  bairro: { nome: "Bairros", cor: "#4677A0" },
  situacao: { nome: "Situações", cor: "#B04D97" },
  fonte: { nome: "Fontes", cor: "#7655D6" },
  indicador: { nome: "Indicadores territoriais", cor: "#B77E16" },
  projeto_publico: { nome: "Projetos públicos", cor: "#9C613C" },
  edital: { nome: "Editais", cor: "#A84B20" },
  evidencia: { nome: "Evidências", cor: "#186F83" },
};
const data = (v: string | Date) => new Date(v).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" });
export default function RadarDemanda() {
  const ambiente = useAmbiente();
  const [dias, setDias] = useState(30);
  const [cidade, setCidade] = useState<(typeof cidades)[number] | "">("");
  const [visao, setVisao] = useState("prioridades");
  const [busca, setBusca] = useState("");
  const [selecionado, setSelecionado] = useState<string | null>(null);
  const [visiveis, setVisiveis] = useState(new Set(Object.keys(categorias)));
  const podeTerritorio =
    !!ambiente && temPermissao(ambiente, "construtora.ler") && ambiente.modulos.includes("construtora");
  const r = useCarregar(
    () => api.imobiliaria.admin.plataforma.demanda.query({ site: SITE, dias, ...(cidade ? { cidade } : {}) }),
    [dias, cidade],
  );
  const territorio = useCarregar(
    () =>
      podeTerritorio
        ? api.construtora.inteligencia.query({ site: SITE, periodo: "60_meses", ...(cidade ? { cidade } : {}) })
        : Promise.resolve(null),
    [cidade, podeTerritorio],
  );
  const grafo = useMemo(
    () =>
      r.dados
        ? cruzarGrafos(
            r.dados.grafo,
            territorio.carregando || territorio.erro ? null : (territorio.dados?.grafo ?? null),
          )
        : null,
    [r.dados, territorio.dados, territorio.carregando, territorio.erro],
  );
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados || r.carregando) return <Carregando texto="Cruzando procura, encomendas e oferta publicada…" />;
  const d = r.dados;
  return (
    <>
      <header className="plat-topo">
        <div>
          <p>IMOBILIÁRIA E CONSTRUÇÃO · DEMANDA ANTECIPADA</p>
          <h1>Onde há procura e falta oferta?</h1>
          <p>
            Prioridades por evidências da própria operação, cruzadas com contexto territorial. Pontuação operacional;
            não é probabilidade de compra.
          </p>
        </div>
        <Link className="plat-botao sec" to="/plataforma/grafo">
          Abrir grafo operacional
        </Link>
      </header>
      <section className="grupo-cartao" aria-label="Recorte do radar">
        <div className="plat-acoes">
          <label>
            Município
            <select
              aria-label="Município"
              value={cidade}
              onChange={(e) => {
                setCidade(e.target.value as typeof cidade);
                setSelecionado(null);
              }}
            >
              <option value="">Toda a região</option>
              {cidades.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Janela de demanda
            <select
              aria-label="Janela de demanda"
              value={dias}
              onChange={(e) => {
                setDias(Number(e.target.value));
                setSelecionado(null);
              }}
            >
              {[7, 30, 60, 90].map((n) => (
                <option key={n} value={n}>
                  {n} dias
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => {
              r.recarregar();
              territorio.recarregar();
            }}
          >
            Atualizar leitura
          </button>
        </div>
        <p>
          De {data(d.janela.desde)} até {data(d.janela.ate)}. Comparação com janela anterior de mesma duração. Atualizar
          leitura não executa coleta externa nem envia mensagens.
        </p>
      </section>
      <section className="plat-numeros" aria-label="Cobertura da demanda">
        <div className="plat-numero">
          <span>Segmentos observados</span>
          <strong>{numero(d.totalSegmentos)}</strong>
        </div>
        <div className="plat-numero">
          <span>Eventos de busca no recorte exibido</span>
          <strong>{numero(d.segmentos.reduce((s, x) => s + x.buscas, 0))}</strong>
          <small>Não são pessoas únicas</small>
        </div>
        <div className="plat-numero">
          <span>Encomendas abertas no recorte exibido</span>
          <strong>
            {d.permitePedidos ? numero(d.segmentos.reduce((s, x) => s + x.encomendasAbertas, 0)) : "Acesso restrito"}
          </strong>
        </div>
      </section>
      <p>
        {d.cobertura.metodo} {d.cobertura.identidadeVisitante} {d.cobertura.semCriterios} registros atuais sem critérios
        estruturados utilizáveis. Até 100 segmentos na lista e 30 no grafo; contexto territorial pode ter cobertura
        parcial.
      </p>
      {!d.permitePedidos && (
        <p role="note">
          Seu perfil consulta buscas agregadas. Pedidos não foram lidos; a pontuação considera somente as origens
          autorizadas.
        </p>
      )}
      <div className="plat-filtros">
        <button type="button" aria-pressed={visao === "prioridades"} onClick={() => setVisao("prioridades")}>
          Prioridades e evidências
        </button>
        <button type="button" aria-pressed={visao === "grafo"} onClick={() => setVisao("grafo")}>
          Grafo de demanda e território
        </button>
      </div>
      {visao === "prioridades" ? (
        <section aria-label="Prioridades de demanda">
          {!d.segmentos.length ? (
            <div className="grupo-cartao">
              <h2>Ainda sem sinais estruturados neste recorte</h2>
              <p>
                Não significa ausência de compradores na região. Buscas sem filtros e texto livre não são convertidos em
                perfis inventados. Registre necessidades efetivamente recebidas e revise a cobertura.
              </p>
              <Link to="/plataforma/pedidos?novo=1">Registrar atendimento recebido</Link>
            </div>
          ) : (
            d.segmentos.map((s) => (
              <article className="grupo-cartao" key={s.id}>
                <h2>{s.rotulo}</h2>
                <p>
                  {s.cidade} · prioridade operacional {s.pontuacao}/100 · {s.cobertura}
                </p>
                <p>
                  {s.buscas} eventos atuais / {s.buscasAnteriores} anteriores · variação:{" "}
                  {s.variacaoPct === null ? "sem base anterior" : `${s.variacaoPct.toLocaleString("pt-BR")}%`} ·{" "}
                  {s.encomendasAbertas} encomendas abertas · {s.oferta} ofertas compatíveis.
                </p>
                <p>
                  Último sinal registrado: {data(s.ultimaEm)} · {s.diasComSinal} dias com sinal atual.
                </p>
                <ul>
                  {s.evidencias.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
                <details>
                  <summary>Como a prioridade foi calculada</summary>
                  <ul>
                    {s.componentes.map((x) => (
                      <li key={x.regra}>
                        {x.regra}: {x.pontos} pontos.
                      </li>
                    ))}
                  </ul>
                  <p>{s.limite}</p>
                </details>
                <p>
                  <strong>Próxima ação:</strong> {s.proximaAcao}.
                </p>
                <p>
                  {s.imoveis.map((i) => (
                    <Link key={i.id} to={`/plataforma/imoveis/${i.id}`} style={{ marginRight: 12 }}>
                      {i.codigo}
                    </Link>
                  ))}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelecionado(s.id);
                    setVisao("grafo");
                  }}
                >
                  Investigar no grafo
                </button>{" "}
                <Link to="/plataforma/agentes">Revisar tarefas de captação</Link>
                {d.permitePedidos && (
                  <>
                    {" "}
                    · <Link to="/plataforma/pedidos?tipo=encomenda">Revisar encomendas e responsáveis</Link>
                  </>
                )}
              </article>
            ))
          )}
        </section>
      ) : (
        grafo && (
          <section className="grupo-cartao">
            <h2>Demanda, oferta e contexto no mesmo grafo</h2>
            <p>
              Ligações territoriais significam localização ou contexto, sem provar causa, comprador ou venda. Dados
              pessoais e receitas de saúde não são incluídos.
            </p>
            <label>
              Buscar no grafo de demanda
              <input className="plat-campo" value={busca} onChange={(e) => setBusca(e.target.value)} />
            </label>
            <fieldset className="plat-filtros" aria-label="Camadas da demanda">
              {Object.entries(categorias)
                .filter(([k]) => grafo.nos.some((n) => n.tipo === k))
                .map(([k, v]) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={visiveis.has(k)}
                    onClick={() =>
                      setVisiveis((old) => {
                        const n = new Set(old);
                        if (n.has(k)) n.delete(k);
                        else n.add(k);
                        return n;
                      })
                    }
                  >
                    {v.nome}
                  </button>
                ))}
            </fieldset>
            <p>
              {grafo.nos.length} nós exibidos; {grafo.omitidos} omitidos pelo limite. As listas de cada área preservam
              os detalhes.
            </p>
            <Suspense fallback={<Carregando texto="Organizando relações de demanda…" />}>
              <TelaGrafo
                dados={grafo}
                categorias={categorias}
                visiveis={visiveis}
                busca={busca}
                selecionado={selecionado}
                aoSelecionar={setSelecionado}
                orientacao={
                  <p>
                    Selecione uma demanda, município ou fonte para ver seus vizinhos e a natureza das ligações. A oferta
                    atende aos critérios estruturados; contexto público não identifica compradores.
                  </p>
                }
              />
            </Suspense>
          </section>
        )
      )}
      {ambiente && temPermissao(ambiente, "integracoes.ler") && ambiente.modulos.includes("integracoes") && (
        <CoberturaMercado cidade={cidade} />
      )}
      <section className="grupo-cartao">
        <h2>Contexto público e lacunas de informação</h2>
        {!podeTerritorio ? (
          <p>
            Contexto da construtora depende de módulo e permissão próprios. A consulta de demanda continua disponível no
            seu escopo.
          </p>
        ) : territorio.erro ? (
          <p role="alert">
            O contexto territorial não pôde ser carregado. A demanda acima não foi substituída por zeros.
          </p>
        ) : territorio.carregando ? (
          <p>Consultando contexto persistido…</p>
        ) : (
          territorio.dados && (
            <>
              <p>
                Empreendimentos: janela de 60 meses. Censo, SINAPI e financiamentos têm referências próprias; não são
                somados a clientes ou vendas.
              </p>
              <ul>
                {territorio.dados.sinais.fontes.map((f) => (
                  <li key={f.id}>
                    {f.id.toUpperCase()}: {f.estado} · último sucesso{" "}
                    {f.coletadoEm ? data(f.coletadoEm) : "ainda sem coleta válida"}
                    {f.parcial ? " · cobertura parcial" : ""}
                    {f.desatualizada ? " · atualização recomendada" : ""}.
                  </li>
                ))}
              </ul>
              <Link to="/plataforma/construtora/inteligencia">Conferir valores, editais, fontes e referências</Link>
            </>
          )
        )}
        <p>
          Novo Caged, alvarás/habite-se e transações imobiliárias verificadas: integração ainda pendente. Favoritos
          ficam no aparelho e ainda não compõem esta projeção. Motivos estruturados de perda e horizonte de compra
          precisam de coleta específica; não são inferidos de mensagens.
        </p>
      </section>
    </>
  );
}

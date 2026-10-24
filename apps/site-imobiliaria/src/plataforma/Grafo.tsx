import Graph from "graphology";
import circular from "graphology-layout/circular";
import forceAtlas2 from "graphology-layout-forceatlas2";
import { Expand, ExternalLink, Maximize2, Minimize, Minus, Plus } from "lucide-react";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Sigma from "sigma";
import { api, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import type { AlvoComparativo } from "./ComparativoMercado";
import { Carregando, Erro, type Plataforma } from "./comum";

const ComparativoMercado = lazy(() => import("./ComparativoMercado"));

type DadosGrafo = Plataforma["grafo"];
type No = DadosGrafo["nos"][number];
type Tipo = No["tipo"];

/** Cores por tipo de nó, com contraste no fundo claro. */
const TIPOS: Record<Tipo, { nome: string; cor: string }> = {
  grupo: { nome: "Grupo", cor: "#17201B" },
  empresa: { nome: "Empresas", cor: "#0E6B57" },
  bairro: { nome: "Bairros", cor: "#2F6FDB" },
  imovel: { nome: "Imóveis", cor: "#8FB0F2" },
  item: { nome: "Itens", cor: "#9AA59E" },
  cliente: { nome: "Clientes", cor: "#B4549B" },
  pedido: { nome: "Pedidos", cor: "#E0892E" },
  busca: { nome: "Buscas do site", cor: "#7A5AF0" },
  agente: { nome: "Agentes", cor: "#111111" },
  sugestao: { nome: "Sugestões pendentes", cor: "#F2C46B" },
};
const PADRAO_VISIVEL: Tipo[] = [
  "grupo",
  "empresa",
  "bairro",
  "imovel",
  "cliente",
  "pedido",
  "busca",
  "agente",
  "sugestao",
];

export function Grafo() {
  const r = useCarregar(() => api.imobiliaria.admin.plataforma.grafo.query({ site: SITE }), []);
  const [visiveis, setVisiveis] = useState<Set<Tipo>>(new Set(PADRAO_VISIVEL));
  const [busca, setBusca] = useState("");
  // `?no=bairro:centro` abre o grafo com o nó já selecionado (link direto para o comparativo).
  const [selecionado, setSelecionado] = useState<string | null>(() =>
    typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("no"),
  );

  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Montando o grafo com o acervo, os pedidos e os agentes…" />;
  const d = r.dados;

  const alternar = (t: Tipo) => {
    const novo = new Set(visiveis);
    if (novo.has(t)) novo.delete(t);
    else novo.add(t);
    setVisiveis(novo);
  };

  return (
    <>
      <header className="plat-topo">
        <div>
          <h1>Mapa operacional da imobiliária</h1>
          <p>
            Visão montada na consulta com os registros operacionais: empresas, bairros, imóveis, clientes, pedidos, o
            que procuram no site e o que cada agente está fazendo. Clique num nó para ver as ligações; em amarelo e
            laranja, o que pede atenção.
          </p>
        </div>
        <div className="plat-acoes">
          <Link className="plat-botao sec" to="/plataforma/dados">
            Consultar a base padronizada
          </Link>
          <label className="so-leitor" htmlFor="grafo-busca">
            Procurar no grafo
          </label>
          <input
            id="grafo-busca"
            className="plat-campo"
            placeholder="Código, bairro, cliente, protocolo…"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>
      </header>

      <fieldset className="plat-filtros" aria-label="Tipos de nó">
        {(Object.keys(TIPOS) as Tipo[]).map((t) => (
          <button key={t} type="button" aria-pressed={visiveis.has(t)} onClick={() => alternar(t)}>
            <span
              style={{
                display: "inline-block",
                width: 10,
                height: 10,
                borderRadius: "50%",
                background: TIPOS[t].cor,
                marginRight: 6,
                verticalAlign: "middle",
              }}
            />
            {TIPOS[t].nome} {d.contagem[t]}
          </button>
        ))}
      </fieldset>

      <TelaGrafo dados={d} visiveis={visiveis} busca={busca} selecionado={selecionado} aoSelecionar={setSelecionado} />
      <ComparativoDoNo no={selecionado ? (d.nos.find((n) => n.id === selecionado) ?? null) : null} />
    </>
  );
}

/** Imóvel, bairro, empresa e grupo abrem o comparativo com o mercado da região; os demais nós, não. */
function alvoDoNo(no: No): AlvoComparativo | null {
  if (no.tipo === "imovel") return { tipo: "imovel", id: no.id.slice("imovel:".length), rotulo: no.rotulo };
  if (no.tipo === "bairro") return { tipo: "bairro", bairro: no.rotulo };
  if (no.tipo === "empresa" || no.tipo === "grupo") return { tipo: "regiao" };
  return null;
}
function ComparativoDoNo({ no }: { no: No | null }) {
  const alvo = no ? alvoDoNo(no) : null;
  if (!no) return null;
  if (!alvo)
    return (
      <p className="plat-vazio" style={{ marginTop: 12 }}>
        O comparativo de mercado abre ao clicar num imóvel, num bairro ou na empresa.
      </p>
    );
  return (
    <Suspense fallback={<Carregando texto="Abrindo o comparativo de mercado…" />}>
      <ComparativoMercado key={no.id} alvo={alvo} />
    </Suspense>
  );
}

function TelaGrafo(props: {
  dados: DadosGrafo;
  visiveis: Set<Tipo>;
  busca: string;
  selecionado: string | null;
  aoSelecionar: (id: string | null) => void;
}) {
  const caixa = useRef<HTMLDivElement>(null);
  const [cheia, setCheia] = useState(false);
  const sigma = useRef<Sigma | null>(null);
  const estado = useRef({
    selecionado: props.selecionado,
    vizinhos: new Set<string>(),
    visiveis: props.visiveis,
    busca: "",
  });
  const porId = useMemo(() => new Map(props.dados.nos.map((n) => [n.id, n])), [props.dados]);

  const grafo = useMemo(() => {
    const g = new Graph({ multi: false, type: "undirected" });
    for (const n of props.dados.nos) {
      g.addNode(n.id, {
        label: n.rotulo,
        size: 3 + n.peso * 1.6,
        color: n.alerta ? (n.tipo === "pedido" ? "#C2562B" : "#E8A321") : TIPOS[n.tipo].cor,
        tipo: n.tipo,
        x: 0,
        y: 0,
      });
    }
    for (const a of props.dados.arestas)
      if (!g.hasEdge(a.de, a.para) && a.de !== a.para)
        g.addEdge(a.de, a.para, { tipo: a.tipo, size: 0.6, color: "#C9CFC6" });
    circular.assign(g);
    forceAtlas2.assign(g, {
      iterations: 260,
      settings: { ...forceAtlas2.inferSettings(g), gravity: 1.2, scalingRatio: 6, barnesHutOptimize: g.order > 400 },
    });
    return g;
  }, [props.dados]);

  useEffect(() => {
    if (!caixa.current) return;
    const s = new Sigma(grafo, caixa.current, {
      // Suspense oculta o painel durante transições; Sigma recalcula ao reaparecer.
      allowInvalidContainer: true,
      renderEdgeLabels: false,
      labelRenderedSizeThreshold: 9,
      labelFont: "IBM Plex Sans, sans-serif",
      labelSize: 12,
      defaultEdgeColor: "#C9CFC6",
      nodeReducer: (no, attr) => {
        const e = estado.current;
        const tipo = attr.tipo as Tipo;
        if (!e.visiveis.has(tipo)) return { ...attr, hidden: true };
        const r = { ...attr };
        if (e.busca && !String(attr.label).toLowerCase().includes(e.busca)) {
          r.color = "#E2E5DF";
          r.label = "";
        }
        if (e.selecionado) {
          if (no === e.selecionado) {
            r.highlighted = true;
            r.zIndex = 2;
          } else if (e.vizinhos.has(no)) {
            r.forceLabel = true;
            r.zIndex = 1;
          } else {
            r.color = "#E2E5DF";
            r.label = "";
          }
        }
        return r;
      },
      edgeReducer: (aresta, attr) => {
        const e = estado.current;
        const [a, b] = grafo.extremities(aresta);
        if (!e.visiveis.has(grafo.getNodeAttribute(a, "tipo")) || !e.visiveis.has(grafo.getNodeAttribute(b, "tipo")))
          return { ...attr, hidden: true };
        if (e.selecionado && a !== e.selecionado && b !== e.selecionado) return { ...attr, hidden: true };
        if (e.selecionado) return { ...attr, color: "#0E6B57", size: 1.4 };
        return attr;
      },
    });
    s.on("clickNode", ({ node }) => props.aoSelecionar(node));
    s.on("clickStage", () => props.aoSelecionar(null));
    sigma.current = s;
    return () => {
      s.kill();
      sigma.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grafo, props.aoSelecionar]);

  useEffect(() => {
    estado.current = {
      selecionado: props.selecionado,
      vizinhos:
        props.selecionado && grafo.hasNode(props.selecionado) ? new Set(grafo.neighbors(props.selecionado)) : new Set(),
      visiveis: props.visiveis,
      busca: props.busca.trim().toLowerCase(),
    };
    sigma.current?.refresh();
  }, [props.selecionado, props.visiveis, props.busca, grafo]);

  // Tela cheia: o canvas muda de tamanho, o sigma precisa recalcular.
  // biome-ignore lint/correctness/useExhaustiveDependencies: roda de novo a cada troca de tela cheia
  useEffect(() => {
    const t = setTimeout(() => sigma.current?.resize(), 50);
    const sair = (e: KeyboardEvent) => e.key === "Escape" && setCheia(false);
    window.addEventListener("keydown", sair);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", sair);
    };
  }, [cheia]);

  const camera = (f: "mais" | "menos" | "centro") => {
    const c = sigma.current?.getCamera();
    if (!c) return;
    if (f === "mais") c.animatedZoom({ duration: 200 });
    else if (f === "menos") c.animatedUnzoom({ duration: 200 });
    else c.animatedReset({ duration: 200 });
  };

  const sel = props.selecionado ? porId.get(props.selecionado) : null;
  const ligacoes = sel
    ? props.dados.arestas
        .filter((a) => a.de === sel.id || a.para === sel.id)
        .map((a) => ({ tipo: a.tipo, outro: porId.get(a.de === sel.id ? a.para : a.de)!, saida: a.de === sel.id }))
        .filter((x) => x.outro)
    : [];

  return (
    <div className={`plat-grafo ${cheia ? "cheia" : ""}`}>
      <div className="plat-grafo-tela">
        <div
          ref={caixa}
          className="plat-grafo-canvas"
          role="img"
          aria-label={`Grafo com ${props.dados.nos.length} nós e ${props.dados.arestas.length} ligações`}
        />
        <div className="plat-grafo-zoom">
          <button type="button" className="plat-botao sec peq" onClick={() => camera("mais")} aria-label="Aproximar">
            <Plus aria-hidden="true" />
          </button>
          <button type="button" className="plat-botao sec peq" onClick={() => camera("menos")} aria-label="Afastar">
            <Minus aria-hidden="true" />
          </button>
          <button type="button" className="plat-botao sec peq" onClick={() => camera("centro")} aria-label="Ver tudo">
            <Maximize2 aria-hidden="true" />
          </button>
          <button
            type="button"
            className="plat-botao sec peq"
            onClick={() => setCheia(!cheia)}
            aria-label={cheia ? "Sair da tela cheia (Esc)" : "Tela cheia"}
            aria-pressed={cheia}
          >
            {cheia ? <Minimize aria-hidden="true" /> : <Expand aria-hidden="true" />}
          </button>
        </div>
      </div>
      <aside className="plat-detalhe plat-grafo-lado" aria-live="polite">
        {sel ? (
          <>
            <span
              className="plat-etiqueta"
              style={{ alignSelf: "flex-start", background: TIPOS[sel.tipo].cor, color: "#fff" }}
            >
              {TIPOS[sel.tipo].nome}
            </span>
            <h2>{sel.rotulo}</h2>
            <p style={{ margin: 0 }}>{sel.detalhe}</p>
            {sel.link && (
              <Link className="plat-botao sec peq" to={sel.link} style={{ alignSelf: "flex-start" }}>
                <ExternalLink aria-hidden="true" /> Abrir
              </Link>
            )}
            <div>
              <h3>{ligacoes.length} ligações</h3>
              <ul
                className="plat-linhas"
                style={{ listStyle: "none", margin: 0, padding: 0, maxHeight: 420, overflow: "auto" }}
              >
                {ligacoes.slice(0, 80).map((l) => (
                  <li key={`${l.outro.id}-${l.tipo}-${l.saida}`} className="plat-linha" style={{ padding: "6px 0" }}>
                    <button type="button" className="plat-link" onClick={() => props.aoSelecionar(l.outro.id)}>
                      <span
                        style={{
                          display: "inline-block",
                          width: 8,
                          height: 8,
                          borderRadius: "50%",
                          background: TIPOS[l.outro.tipo].cor,
                          marginRight: 6,
                        }}
                      />
                      {l.outro.rotulo}
                    </button>
                    <small style={{ color: "var(--p-texto3)", marginLeft: "auto" }}>{l.tipo}</small>
                  </li>
                ))}
              </ul>
            </div>
          </>
        ) : (
          <>
            <h2>Como ler</h2>
            <p style={{ margin: 0 }}>
              {props.dados.nos.length} nós e {props.dados.arestas.length} ligações montados agora com os dados da
              imobiliária. O tamanho do imóvel cresce com os pedidos; o da busca, com as vezes que foi feita.
            </p>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14, display: "flex", flexDirection: "column", gap: 4 }}>
              <li>Clique num nó para ver só ele e as ligações dele.</li>
              <li>Num imóvel, bairro ou na empresa, o comparativo com o mercado da região aparece abaixo do grafo.</li>
              <li>Laranja: pedido sem resposta há mais de 2 horas.</li>
              <li>Amarelo: sugestão de agente esperando você, ou busca sem oferta.</li>
              <li>
                Este mapa usa a operação imobiliária atual. A base padronizada é uma projeção separada, com origem e
                atualização próprias. Dados de saúde ficam excluídos.
              </li>
            </ul>
          </>
        )}
      </aside>
    </div>
  );
}

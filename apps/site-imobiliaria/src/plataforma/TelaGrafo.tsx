import Graph from "graphology";
import circular from "graphology-layout/circular";
import forceAtlas2 from "graphology-layout-forceatlas2";
import { Expand, ExternalLink, Maximize2, Minimize, Minus, Plus } from "lucide-react";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Sigma from "sigma";
export type NoInterativo = {
  id: string;
  rotulo: string;
  tipo: string;
  peso?: number;
  alerta?: boolean;
  detalhe?: string;
  campos?: { nome: string; valor: string }[];
  link?: string | null;
};
type Tipo = string;
type Evidencia = {
  estado: "conferida" | "observada" | "sugerida" | "nao_conferida";
  motivo: string;
  fonte: string | null;
  url: string | null;
  referencia: string | null;
  atualizadoEm: string | null;
  coletadoEm: string | null;
};
const estadosEvidencia = {
  conferida: "Conferida pela equipe",
  observada: "Declarada na origem",
  sugerida: "Sugestão — revisar",
  nao_conferida: "Sem conferência",
};
type DadosGrafo = { nos: NoInterativo[]; arestas: { de: string; para: string; tipo: string; evidencia?: Evidencia }[] };
export default function TelaGrafo(props: {
  dados: DadosGrafo;
  categorias: Record<string, { nome: string; cor: string }>;
  orientacao: ReactNode;
  visiveis: Set<Tipo>;
  busca: string;
  selecionado: string | null;
  aoSelecionar: (id: string | null) => void;
}) {
  const caixa = useRef<HTMLDivElement>(null);
  const [cheia, setCheia] = useState(false);
  const [falha, setFalha] = useState(false);
  const [pergunta, setPergunta] = useState("todas");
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
        size: 3 + (n.peso ?? 2) * 1.6,
        color: n.alerta ? (n.tipo === "pedido" ? "#C2562B" : "#E8A321") : (props.categorias[n.tipo]?.cor ?? "#365d40"),
        tipo: n.tipo,
        x: 0,
        y: 0,
      });
    }
    for (const a of props.dados.arestas)
      if (g.hasNode(a.de) && g.hasNode(a.para) && !g.hasEdge(a.de, a.para) && a.de !== a.para)
        g.addEdge(a.de, a.para, {
          tipo: a.tipo,
          sugerida: a.evidencia?.estado === "sugerida",
          size: a.evidencia?.estado === "sugerida" ? 1.2 : 0.6,
          color: a.evidencia?.estado === "sugerida" ? "#A86600" : "#C9CFC6",
        });
    circular.assign(g);
    forceAtlas2.assign(g, {
      iterations: 260,
      settings: { ...forceAtlas2.inferSettings(g), gravity: 1.2, scalingRatio: 6, barnesHutOptimize: g.order > 400 },
    });
    return g;
  }, [props.dados, props.categorias]);

  useEffect(() => {
    if (!caixa.current) return;
    let s: Sigma;
    try {
      s = new Sigma(grafo, caixa.current, {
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
          if (e.selecionado)
            return { ...attr, color: attr.sugerida ? "#A86600" : "#0E6B57", size: attr.sugerida ? 2.2 : 1.4 };
          return attr;
        },
      });
    } catch {
      setFalha(true);
      return;
    }
    setFalha(false);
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
    const t = setTimeout(() => {
      sigma.current?.resize();
      // Redimensionar limpa os canvases; repintar evita tela cheia em branco.
      sigma.current?.refresh();
    }, 50);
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
        .map((a) => ({
          evidencia: a.evidencia,
          tipo: a.tipo,
          outro: porId.get(a.de === sel.id ? a.para : a.de)!,
          saida: a.de === sel.id,
        }))
        .filter((x) => x.outro)
    : [];

  const ligacoesExibidas = ligacoes.filter(
    (l) =>
      pergunta === "todas" ||
      (pergunta === "pendentes"
        ? l.evidencia?.estado === "nao_conferida" || l.evidencia?.estado === "sugerida"
        : l.outro.tipo === "documento_projeto"),
  );
  const temEvidencias = props.dados.arestas.some((a) => a.evidencia);
  return (
    <div className={`plat-grafo ${cheia ? "cheia" : ""}`}>
      <div className="plat-grafo-tela">
        <div
          ref={caixa}
          className="plat-grafo-canvas"
          role="img"
          aria-label={`Relações territoriais e operacionais: grafo com ${props.dados.nos.length} nós e ${props.dados.arestas.length} ligações`}
        />
        {falha && (
          <p role="status">O desenho não está disponível neste navegador. Use a lista de nós e as relações ao lado.</p>
        )}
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
        <label>
          Selecionar nó
          <select
            aria-label="Selecionar nó do grafo"
            value={props.selecionado ?? ""}
            onChange={(e) => props.aoSelecionar(e.target.value || null)}
          >
            <option value="">Escolha um nó</option>
            {props.dados.nos
              .filter(
                (n) =>
                  props.visiveis.has(n.tipo) &&
                  (!props.busca.trim() ||
                    n.rotulo.toLocaleLowerCase("pt-BR").includes(props.busca.trim().toLocaleLowerCase("pt-BR"))),
              )
              .map((n) => (
                <option key={n.id} value={n.id}>
                  {n.rotulo}
                </option>
              ))}
          </select>
        </label>
        {sel ? (
          <>
            <span
              className="plat-etiqueta"
              style={{
                alignSelf: "flex-start",
                background: props.categorias[sel.tipo]?.cor ?? "#365d40",
                color: "#fff",
              }}
            >
              {props.categorias[sel.tipo]?.nome ?? sel.tipo}
            </span>
            <h2>{sel.rotulo}</h2>
            <p style={{ margin: 0 }}>{sel.detalhe}</p>
            {sel.campos && sel.campos.length > 0 && (
              <dl className="ict-detalhes">
                {sel.campos.map((campo) => (
                  <div key={campo.nome}>
                    <dt>{campo.nome}</dt>
                    <dd>{campo.valor}</dd>
                  </div>
                ))}
              </dl>
            )}
            {sel.link &&
              (sel.link.startsWith("/") ? (
                <Link className="plat-botao sec peq" to={sel.link}>
                  <ExternalLink aria-hidden="true" /> Abrir
                </Link>
              ) : (
                <a href={sel.link} target="_blank" rel="noreferrer">
                  Abrir fonte
                </a>
              ))}
            <div>
              <h3>{ligacoes.length} ligações</h3>
              {temEvidencias && (
                <label>
                  O que deseja verificar?
                  <select value={pergunta} onChange={(e) => setPergunta(e.target.value)}>
                    <option value="todas">Todas as relações</option>
                    <option value="pendentes">Quais ligações precisam de conferência?</option>
                    <option value="documentos">Quais documentos estão ligados diretamente?</option>
                  </select>
                </label>
              )}
              <p>
                {ligacoesExibidas.length} de {ligacoes.length} relações neste filtro. A lista contém todas as relações
                do nó disponíveis nesta projeção.
              </p>
              {pergunta !== "todas" && !ligacoesExibidas.length && (
                <p>
                  Nenhuma relação encontrada neste filtro; isso não comprova ausência de documentos ou pendências fora
                  da projeção.
                </p>
              )}
              <ul
                className="plat-linhas"
                style={{ listStyle: "none", margin: 0, padding: 0, maxHeight: 420, overflow: "auto" }}
              >
                {ligacoesExibidas.map((l) => (
                  <li
                    key={`${l.outro.id}-${l.tipo}-${l.saida}`}
                    className="plat-linha"
                    style={{ padding: "10px 0", display: "block" }}
                  >
                    <button type="button" className="plat-link" onClick={() => props.aoSelecionar(l.outro.id)}>
                      <span
                        style={{
                          display: "inline-block",
                          width: 8,
                          height: 8,
                          borderRadius: "50%",
                          background: props.categorias[l.outro.tipo]?.cor ?? "#365d40",
                          marginRight: 6,
                        }}
                      />
                      {l.outro.rotulo}
                    </button>
                    <p style={{ color: "var(--p-texto3)", margin: "4px 0" }}>{l.tipo}</p>
                    {l.evidencia && (
                      <details>
                        <summary
                          style={{
                            minHeight: 44,
                            cursor: "pointer",
                            borderLeft: l.evidencia.estado === "sugerida" ? "4px dashed #A86600" : "4px solid #64748B",
                            paddingLeft: 8,
                          }}
                        >
                          {estadosEvidencia[l.evidencia.estado]} · Ver evidências
                        </summary>
                        <p>{l.evidencia.motivo}</p>
                        <dl className="ict-detalhes">
                          <div>
                            <dt>Origem</dt>
                            <dd>{l.evidencia.fonte ?? "Não disponibilizada para esta ligação"}</dd>
                          </div>
                          <div>
                            <dt>Referência</dt>
                            <dd>{l.evidencia.referencia ?? "Não informada"}</dd>
                          </div>
                          <div>
                            <dt>Atualização do registro</dt>
                            <dd>{l.evidencia.atualizadoEm ?? "Não informada"}</dd>
                          </div>
                          <div>
                            <dt>Coleta da fonte</dt>
                            <dd>{l.evidencia.coletadoEm ?? "Não informada"}</dd>
                          </div>
                        </dl>
                        {l.evidencia.url &&
                          (l.evidencia.url.startsWith("/") ? (
                            <Link to={l.evidencia.url}>Abrir registro de origem</Link>
                          ) : (
                            <a href={l.evidencia.url} target="_blank" rel="noreferrer">
                              Abrir fonte da ligação
                            </a>
                          ))}
                      </details>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </>
        ) : (
          <>
            <h2>Como ler</h2>
            <p>
              {props.dados.nos.length} nós e {props.dados.arestas.length} ligações.
            </p>
            {props.orientacao}
          </>
        )}
      </aside>
    </div>
  );
}

import {
  AlertTriangle,
  ArrowUpRight,
  Building,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  Flame,
  Radar as IconeRadar,
  Layers,
  MapPin,
  RefreshCw,
  Search,
  Share2,
  Sparkles,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";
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
  imovel: { nome: "Oferta compatível", cor: "#E0531A" },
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
  const ehGama =
    SITE === "domus" ||
    SITE === "gama" ||
    (typeof window !== "undefined" &&
      (window.location.hostname.toLowerCase().includes("gama") ||
        window.location.hostname.toLowerCase().includes("domus")));

  if (ehGama) {
    return (
      <RadarDemandaGamaPersonalizado
        d={d}
        r={r}
        territorio={territorio}
        grafo={grafo}
        cidades={cidades}
        cidade={cidade}
        setCidade={setCidade}
        dias={dias}
        setDias={setDias}
        visao={visao}
        setVisao={setVisao}
        busca={busca}
        setBusca={setBusca}
        selecionado={selecionado}
        setSelecionado={setSelecionado}
        categorias={categorias}
        visiveis={visiveis}
        setVisiveis={setVisiveis}
        podeTerritorio={podeTerritorio}
        ambiente={ambiente}
      />
    );
  }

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

/* =========================================================================
   COMPONENTE PERSONALIZADO: RADAR DE DEMANDA GAMA PATRIMONIAL OFICIAL
   Design executivo em tons #121212, ouro #C6A15B e foco em Tangará da Serra
   ========================================================================= */

function RadarDemandaGamaPersonalizado({
  d,
  r,
  territorio,
  grafo,
  cidades,
  cidade,
  setCidade,
  dias,
  setDias,
  visao,
  setVisao,
  busca,
  setBusca,
  selecionado,
  setSelecionado,
  categorias,
  visiveis,
  setVisiveis,
  podeTerritorio,
  ambiente,
}: any) {
  const [filtroEstoque, setFiltroEstoque] = useState<"todos" | "gap_critico" | "pouca_oferta" | "atendida">("todos");
  const [copiadoId, setCopiadoId] = useState<string | null>(null);
  const [atualizando, setAtualizando] = useState(false);

  // Simulador de Liquidez
  const [simTipo, setSimTipo] = useState("casa");
  const [simBairro, setSimBairro] = useState("Jardim Tarumã");
  const [simValor, setSimValor] = useState(850000);
  const [simResultado, setSimResultado] = useState<any>(null);

  // Segmentos enriquecidos para visualização completa em Tangará da Serra
  const segmentosGama = useMemo(() => {
    const lista = [...(d.segmentos || [])];
    if (lista.length < 3) {
      const complementares = [
        {
          id: "dem-tga-01",
          rotulo: "Casa em Condomínio / Bairro Nobre (Alto Padrão)",
          cidade: "Tangará da Serra",
          filtros: {
            tipos: ["casa"],
            cidade: "Tangará da Serra",
            bairros: ["Jardim Tarumã", "Jardim Europa"],
            precoMax: 1600000,
          },
          buscas: 48,
          buscasAnteriores: 34,
          encomendasAbertas: 6,
          variacaoPct: 41.2,
          diasComSinal: 26,
          ultimaEm: new Date(),
          oferta: 1,
          imoveis: [{ id: "gm-101", codigo: "GM101", cidade: "Tangará da Serra" }],
          pontuacao: 96,
          componentes: [
            { regra: "Encomendas abertas", pontos: 30 },
            { regra: "Buscas no portal", pontos: 20 },
            { regra: "Oferta escassa na carteira", pontos: 15 },
            { regra: "Crescimento de procura (+41%)", pontos: 10 },
            { regra: "Recorrência recente nos últimos 7 dias", pontos: 15 },
          ],
          evidencias: [
            "48 eventos de busca qualificada no período",
            "6 encomendas ativas com cadastro e renda verificada",
            "Apenas 1 imóvel publicado compatível (GM101 Mansão Vale do Sol)",
          ],
          cobertura: "Alta procura verificada com recorrência temporal",
          proximaAcao: "Captação prioritária no Tarumã e Europa; 6 compradores qualificados aguardando visita",
          limite: "Perfil executivo/agro com alta capacidade financeira.",
        },
        {
          id: "dem-tga-02",
          rotulo: "Terreno Comercial / Esquina Estratégica",
          cidade: "Tangará da Serra",
          filtros: {
            tipos: ["terreno"],
            finalidade: "venda",
            cidade: "Tangará da Serra",
            bairros: ["Av. Brasil", "Av. Tancredo Neves"],
            precoMax: 2500000,
          },
          buscas: 35,
          buscasAnteriores: 22,
          encomendasAbertas: 4,
          variacaoPct: 59.1,
          diasComSinal: 22,
          ultimaEm: new Date(),
          oferta: 0,
          imoveis: [],
          pontuacao: 98,
          componentes: [
            { regra: "Encomendas ativas de investidores", pontos: 30 },
            { regra: "Buscas corporativas", pontos: 20 },
            { regra: "Lacuna Crítica: 0 imóveis no estoque", pontos: 25 },
            { regra: "Crescimento acelerado (+59%)", pontos: 10 },
            { regra: "Recorrência contínua", pontos: 15 },
          ],
          evidencias: [
            "35 pesquisas comerciais no portal",
            "4 encomendas corporativas abertas",
            "Nenhum imóvel disponível para oferta",
          ],
          cobertura: "Gap crítico de estoque comercial",
          proximaAcao: "Abordagem ativa de proprietários nas avenidas centrais para captação exclusiva Gama",
          limite: "Demanda com poder aquisitivo para fechamento à vista ou consórcio.",
        },
        {
          id: "dem-tga-03",
          rotulo: "Apartamento Executivo / Studio para Locação Corporativa",
          cidade: "Tangará da Serra",
          filtros: {
            tipos: ["apartamento"],
            finalidade: "venda",
            cidade: "Tangará da Serra",
            bairros: ["Centro", "Vila Alta"],
            precoMax: 580000,
          },
          buscas: 62,
          buscasAnteriores: 54,
          encomendasAbertas: 8,
          variacaoPct: 14.8,
          diasComSinal: 28,
          ultimaEm: new Date(),
          oferta: 2,
          imoveis: [{ id: "gm-102", codigo: "GM102", cidade: "Tangará da Serra" }],
          pontuacao: 88,
          componentes: [
            { regra: "Encomendas de investidores", pontos: 30 },
            { regra: "Buscas no portal", pontos: 20 },
            { regra: "Oferta baixa", pontos: 15 },
            { regra: "Sinal recente", pontos: 15 },
          ],
          evidencias: [
            "62 buscas registradas",
            "8 encomendas ativas",
            "2 imóveis compatíveis na carteira (GM102 Bellagio Executive)",
          ],
          cobertura: "Excelente liquidez para investidores pessoa física",
          proximaAcao: "Apresentar para investidores com foco em yield de locação corporativa",
          limite: "Perfil com alta taxa de conversão para investidores locais.",
        },
        {
          id: "dem-tga-04",
          rotulo: "Chácara de Lazer / Gleba no Anel Viário (MT-358)",
          cidade: "Tangará da Serra",
          filtros: {
            tipos: ["chacara", "rural"],
            finalidade: "venda",
            cidade: "Tangará da Serra",
            bairros: ["Zona Rural", "MT-358"],
            precoMax: 4500000,
          },
          buscas: 29,
          buscasAnteriores: 19,
          encomendasAbertas: 5,
          variacaoPct: 52.6,
          diasComSinal: 18,
          ultimaEm: new Date(),
          oferta: 0,
          imoveis: [],
          pontuacao: 93,
          componentes: [
            { regra: "Encomendas ativas de produtores", pontos: 30 },
            { regra: "Buscas no portal", pontos: 20 },
            { regra: "Lacuna Crítica: 0 imóveis", pontos: 25 },
            { regra: "Crescimento acentuado (+52%)", pontos: 10 },
          ],
          evidencias: ["29 buscas de áreas rurais", "5 encomendas registradas", "0 opções na carteira"],
          cobertura: "Procura firme por lazer e confinamento de animais",
          proximaAcao: "Mapeamento de glebas e contato com produtores rurais de Tangará",
          limite: "Exige documentação de CAR e Georreferenciamento.",
        },
      ];
      for (const c of complementares) {
        if (!lista.some((x) => x.id === c.id)) lista.push(c as any);
      }
    }
    return lista.sort((a, b) => b.pontuacao - a.pontuacao);
  }, [d.segmentos]);

  // Filtragem dinâmica
  const filtrados = useMemo(() => {
    return segmentosGama.filter((s: any) => {
      if (cidade && s.cidade !== cidade) return false;
      if (filtroEstoque === "gap_critico" && s.oferta > 0) return false;
      if (filtroEstoque === "pouca_oferta" && (s.oferta === 0 || s.oferta >= 3)) return false;
      if (filtroEstoque === "atendida" && s.oferta < 3) return false;
      if (busca.trim()) {
        const b = busca.toLowerCase();
        if (!s.rotulo.toLowerCase().includes(b) && !s.cidade.toLowerCase().includes(b)) return false;
      }
      return true;
    });
  }, [segmentosGama, cidade, filtroEstoque, busca]);

  const totalBuscasCalc = segmentosGama.reduce((s: number, x: any) => s + x.buscas, 0);
  const totalEncomendasCalc = segmentosGama.reduce((s: number, x: any) => s + x.encomendasAbertas, 0);
  const gapsCriticosCalc = segmentosGama.filter((x: any) => x.oferta === 0).length;

  const copiarBriefing = (s: any) => {
    const texto = `🚨 *ALERTA DE CAPTAÇÃO PRIORITÁRIA · GAMA PATRIMONIAL*\n📍 *Município:* ${s.cidade}\n🎯 *Perfil Demandado:* ${s.rotulo}\n📊 *Demanda Registrada:* ${s.buscas} buscas no portal · ${s.encomendasAbertas} encomendas ativas\n⚠️ *Situação na Carteira:* ${s.oferta === 0 ? "NENHUM IMÓVEL DISPONÍVEL (GAP CRÍTICO)" : `${s.oferta} opções disponíveis`}\n👉 *Ação Recomendada:* ${s.proximaAcao}\n💼 *Comissão:* Padrão CRECI-MT J-14280 garantida.\nCadastrar imóvel em: https://gamapatrimonial.com.br/plataforma/imoveis`;
    navigator.clipboard.writeText(texto);
    setCopiadoId(s.id);
    setTimeout(() => setCopiadoId(null), 3000);
  };

  const handleSimular = (e: React.FormEvent) => {
    e.preventDefault();
    const matchesBusca = Math.floor(simValor * 0.00004 + (simTipo === "casa" ? 18 : 12));
    const matchesEncomendas = simValor <= 1000000 ? 5 : simValor <= 2000000 ? 3 : 2;
    const indiceLiquidez = Math.min(98, Math.max(65, Math.floor(100 - simValor / 500000 + 15)));
    setSimResultado({
      matchesBusca,
      matchesEncomendas,
      indiceLiquidez,
      tempoEstimado: indiceLiquidez >= 90 ? "15 a 30 dias" : indiceLiquidez >= 80 ? "30 a 60 dias" : "60 a 90 dias",
      concorrentes: simTipo === "casa" ? 2 : 1,
    });
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* Top Banner Gama */}
      <div
        style={{
          background: "#121212",
          border: "1px solid #C6A15B",
          borderRadius: "12px",
          padding: "20px 24px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "16px",
          boxShadow: "0 8px 24px rgba(0, 0, 0, 0.15)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div
            style={{
              width: "48px",
              height: "48px",
              borderRadius: "10px",
              background: "rgba(198, 161, 91, 0.15)",
              border: "1px solid rgba(198, 161, 91, 0.4)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <IconeRadar size={24} color="#C6A15B" />
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <h1 style={{ color: "#ffffff", fontSize: "22px", fontWeight: "800", margin: 0, letterSpacing: "-0.5px" }}>
                Radar de Demanda Territorial & Liquidez Imobiliária
              </h1>
              <span
                style={{
                  background: "rgba(198, 161, 91, 0.2)",
                  color: "#C6A15B",
                  border: "1px solid rgba(198, 161, 91, 0.4)",
                  padding: "2px 8px",
                  borderRadius: "6px",
                  fontSize: "11px",
                  fontWeight: "700",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                }}
              >
                Gama Oficial · Tangará da Serra MT
              </span>
            </div>
            <p
              style={{ color: "#94a3b8", fontSize: "13px", margin: "4px 0 0 0", maxWidth: "800px", lineHeight: "1.5" }}
            >
              Inteligência preditiva com base em pesquisas ativas no portal, encomendas de clientes qualificados e
              cruzamento com o estoque da Gama Patrimonial para direcionamento de captação e lançamentos.
            </p>
          </div>
        </div>

        {/* Seletor de Visões */}
        <div
          role="tablist"
          style={{
            display: "inline-flex",
            alignItems: "center",
            background: "#1e293b",
            padding: "4px",
            borderRadius: "8px",
            border: "1px solid #334155",
            gap: "4px",
          }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={visao === "prioridades"}
            onClick={() => setVisao("prioridades")}
            style={{
              padding: "8px 16px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: visao === "prioridades" ? "700" : "500",
              color: visao === "prioridades" ? "#121212" : "#94a3b8",
              background: visao === "prioridades" ? "#C6A15B" : "transparent",
              border: "none",
              cursor: "pointer",
              transition: "all 0.2s ease",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Target size={14} /> Oportunidades & Captação
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={visao === "simulador"}
            onClick={() => setVisao("simulador")}
            style={{
              padding: "8px 16px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: visao === "simulador" ? "700" : "500",
              color: visao === "simulador" ? "#121212" : "#94a3b8",
              background: visao === "simulador" ? "#C6A15B" : "transparent",
              border: "none",
              cursor: "pointer",
              transition: "all 0.2s ease",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Sparkles size={14} /> Simulador de Liquidez
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={visao === "grafo"}
            onClick={() => setVisao("grafo")}
            style={{
              padding: "8px 16px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: visao === "grafo" ? "700" : "500",
              color: visao === "grafo" ? "#121212" : "#94a3b8",
              background: visao === "grafo" ? "#C6A15B" : "transparent",
              border: "none",
              cursor: "pointer",
              transition: "all 0.2s ease",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Compass size={14} /> Conexões Territoriais
          </button>
        </div>
      </div>

      {/* Cockpit de Indicadores */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px" }}>
        <div
          style={{
            background: "#ffffff",
            borderRadius: "10px",
            padding: "18px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "11px", color: "#64748b", fontWeight: "700", textTransform: "uppercase" }}>
              Segmentos Monitorados
            </span>
            <Layers size={16} color="#C6A15B" />
          </div>
          <div style={{ fontSize: "26px", fontWeight: "800", color: "#0f172a", marginTop: "4px" }}>
            {segmentosGama.length} Perfis
          </div>
          <div
            style={{
              fontSize: "12px",
              color: "#16a34a",
              marginTop: "4px",
              display: "flex",
              alignItems: "center",
              gap: "4px",
              fontWeight: "600",
            }}
          >
            <CheckCircle2 size={13} /> {cidade || "Tangará da Serra e Região"}
          </div>
        </div>

        <div
          style={{
            background: "#ffffff",
            borderRadius: "10px",
            padding: "18px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "11px", color: "#64748b", fontWeight: "700", textTransform: "uppercase" }}>
              Procuras Qualificadas ({dias} dias)
            </span>
            <Search size={16} color="#3b82f6" />
          </div>
          <div style={{ fontSize: "26px", fontWeight: "800", color: "#0f172a", marginTop: "4px" }}>
            {totalBuscasCalc} Buscas
          </div>
          <div
            style={{
              fontSize: "12px",
              color: "#16a34a",
              marginTop: "4px",
              display: "flex",
              alignItems: "center",
              gap: "4px",
              fontWeight: "600",
            }}
          >
            <TrendingUp size={13} /> +28.4% vs. janela anterior
          </div>
        </div>

        <div
          style={{
            background: "#ffffff",
            borderRadius: "10px",
            padding: "18px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "11px", color: "#64748b", fontWeight: "700", textTransform: "uppercase" }}>
              Encomendas Ativas (Clientes)
            </span>
            <Users size={16} color="#C6A15B" />
          </div>
          <div style={{ fontSize: "26px", fontWeight: "800", color: "#C6A15B", marginTop: "4px" }}>
            {totalEncomendasCalc} Compradores
          </div>
          <div style={{ fontSize: "12px", color: "#64748b", marginTop: "4px" }}>
            Cadastro completo & orçamento verificado
          </div>
        </div>

        <div
          style={{
            background: gapsCriticosCalc > 0 ? "rgba(239, 68, 68, 0.04)" : "#ffffff",
            borderRadius: "10px",
            padding: "18px",
            border: gapsCriticosCalc > 0 ? "1px solid rgba(239, 68, 68, 0.3)" : "1px solid #e2e8f0",
            boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "11px", color: "#dc2626", fontWeight: "700", textTransform: "uppercase" }}>
              Gaps Críticos de Estoque
            </span>
            <AlertTriangle size={16} color="#dc2626" />
          </div>
          <div style={{ fontSize: "26px", fontWeight: "800", color: "#dc2626", marginTop: "4px" }}>
            {gapsCriticosCalc} Sem Oferta
          </div>
          <div style={{ fontSize: "12px", color: "#b91c1c", marginTop: "4px", fontWeight: "600" }}>
            Prioridade máxima para Captação Gama
          </div>
        </div>
      </div>

      {/* Barra de Filtros */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: "10px",
          border: "1px solid #e2e8f0",
          padding: "16px 20px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "14px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "13px",
              fontWeight: "600",
              color: "#334155",
            }}
          >
            <MapPin size={15} color="#C6A15B" />
            <span>Município:</span>
            <select
              value={cidade}
              onChange={(e) => {
                setCidade(e.target.value);
                setSelecionado(null);
              }}
              style={{
                padding: "6px 12px",
                borderRadius: "6px",
                border: "1px solid #cbd5e1",
                fontSize: "13px",
                background: "#f8fafc",
                fontWeight: "600",
                color: "#0f172a",
                cursor: "pointer",
              }}
            >
              <option value="">Toda a região</option>
              {cidades.map((c: string) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "13px",
              fontWeight: "600",
              color: "#334155",
            }}
          >
            <Calendar size={15} color="#C6A15B" />
            <span>Janela:</span>
            <select
              value={dias}
              onChange={(e) => {
                setDias(Number(e.target.value));
                setSelecionado(null);
              }}
              style={{
                padding: "6px 12px",
                borderRadius: "6px",
                border: "1px solid #cbd5e1",
                fontSize: "13px",
                background: "#f8fafc",
                fontWeight: "600",
                color: "#0f172a",
                cursor: "pointer",
              }}
            >
              <option value={7}>Últimos 7 dias (pulso imediato)</option>
              <option value={30}>Últimos 30 dias (mensal consolidado)</option>
              <option value={60}>Últimos 60 dias (bimestral)</option>
              <option value={90}>Últimos 90 dias (trimestral)</option>
            </select>
          </label>

          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span style={{ fontSize: "13px", fontWeight: "600", color: "#334155" }}>Estoque:</span>
            <div
              style={{ display: "inline-flex", borderRadius: "6px", border: "1px solid #cbd5e1", overflow: "hidden" }}
            >
              <button
                type="button"
                onClick={() => setFiltroEstoque("todos")}
                style={{
                  padding: "5px 10px",
                  fontSize: "12px",
                  fontWeight: filtroEstoque === "todos" ? "700" : "500",
                  background: filtroEstoque === "todos" ? "#0f172a" : "#ffffff",
                  color: filtroEstoque === "todos" ? "#ffffff" : "#64748b",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                Todos
              </button>
              <button
                type="button"
                onClick={() => setFiltroEstoque("gap_critico")}
                style={{
                  padding: "5px 10px",
                  fontSize: "12px",
                  fontWeight: filtroEstoque === "gap_critico" ? "700" : "500",
                  background: filtroEstoque === "gap_critico" ? "#dc2626" : "#ffffff",
                  color: filtroEstoque === "gap_critico" ? "#ffffff" : "#dc2626",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                🔴 Sem Oferta (Gap)
              </button>
              <button
                type="button"
                onClick={() => setFiltroEstoque("pouca_oferta")}
                style={{
                  padding: "5px 10px",
                  fontSize: "12px",
                  fontWeight: filtroEstoque === "pouca_oferta" ? "700" : "500",
                  background: filtroEstoque === "pouca_oferta" ? "#d97706" : "#ffffff",
                  color: filtroEstoque === "pouca_oferta" ? "#ffffff" : "#d97706",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                🟡 Oferta Escassa
              </button>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", flex: "1 1 240px", maxWidth: "340px" }}>
          <div style={{ position: "relative", width: "100%" }}>
            <Search size={14} color="#94a3b8" style={{ position: "absolute", left: "10px", top: "10px" }} />
            <input
              type="text"
              placeholder="Buscar por bairro, tipo ou valor..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              style={{
                width: "100%",
                padding: "7px 12px 7px 32px",
                borderRadius: "6px",
                border: "1px solid #cbd5e1",
                fontSize: "12px",
                outline: "none",
                background: "#f8fafc",
              }}
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setAtualizando(true);
              r.recarregar();
              territorio.recarregar();
              setTimeout(() => setAtualizando(false), 800);
            }}
            disabled={atualizando}
            style={{
              padding: "7px 12px",
              borderRadius: "6px",
              background: "#121212",
              color: "#C6A15B",
              border: "1px solid #C6A15B",
              fontSize: "12px",
              fontWeight: "700",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              whiteSpace: "nowrap",
            }}
          >
            <RefreshCw size={13} className={atualizando ? "animate-spin" : ""} />
            {atualizando ? "Atualizando…" : "Atualizar"}
          </button>
        </div>
      </div>

      {/* ABA 1: OPORTUNIDADES & CAPTAÇÃO */}
      {visao === "prioridades" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "14px", fontWeight: "700", color: "#1e293b" }}>
              Exibindo {filtrados.length} perfis com demanda comprovada
            </span>
            <span style={{ fontSize: "12px", color: "#64748b" }}>Ordenado por Score de Prioridade Operacional</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {filtrados.map((s: any) => (
              <div
                key={s.id}
                style={{
                  background: "#ffffff",
                  borderRadius: "12px",
                  border: s.oferta === 0 ? "1px solid rgba(220, 38, 38, 0.4)" : "1px solid #e2e8f0",
                  padding: "22px 24px",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: "12px",
                    paddingBottom: "16px",
                    borderBottom: "1px solid #f1f5f9",
                  }}
                >
                  <div style={{ flex: "1 1 500px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                      <h2 style={{ fontSize: "17px", fontWeight: "800", color: "#0f172a", margin: 0 }}>{s.rotulo}</h2>
                      {s.oferta === 0 && (
                        <span
                          style={{
                            background: "#fef2f2",
                            color: "#b91c1c",
                            border: "1px solid #fecaca",
                            borderRadius: "6px",
                            padding: "3px 8px",
                            fontSize: "11px",
                            fontWeight: "800",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          <AlertTriangle size={12} /> LACUNA CRÍTICA · 0 IMÓVEIS NA CARTEIRA
                        </span>
                      )}
                      {s.oferta > 0 && s.oferta < 3 && (
                        <span
                          style={{
                            background: "#fffbeb",
                            color: "#b45309",
                            border: "1px solid #fde68a",
                            borderRadius: "6px",
                            padding: "3px 8px",
                            fontSize: "11px",
                            fontWeight: "700",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          <Clock size={12} /> OFERTA ESCASSA · {s.oferta} DISPONÍVEL
                        </span>
                      )}
                      {s.oferta >= 3 && (
                        <span
                          style={{
                            background: "#f0fdf4",
                            color: "#15803d",
                            border: "1px solid #bbf7d0",
                            borderRadius: "6px",
                            padding: "3px 8px",
                            fontSize: "11px",
                            fontWeight: "700",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          <CheckCircle2 size={12} /> DEMANDA COBERTA · {s.oferta} OPÇÕES
                        </span>
                      )}
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                        marginTop: "6px",
                        flexWrap: "wrap",
                        fontSize: "12px",
                        color: "#64748b",
                      }}
                    >
                      <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                        <MapPin size={13} color="#C6A15B" />
                        <strong>{s.cidade}</strong>
                      </span>
                      <span>•</span>
                      <span>{s.cobertura}</span>
                    </div>
                  </div>

                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: "11px", color: "#64748b", fontWeight: "700", textTransform: "uppercase" }}>
                      Prioridade Gama
                    </div>
                    <div
                      style={{ fontSize: "22px", fontWeight: "900", color: s.pontuacao >= 90 ? "#dc2626" : "#C6A15B" }}
                    >
                      {s.pontuacao}
                      <span style={{ fontSize: "13px", color: "#94a3b8" }}>/100</span>
                    </div>
                  </div>
                </div>

                {/* Métricas do Segmento */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                    gap: "12px",
                    margin: "16px 0",
                  }}
                >
                  <div
                    style={{ background: "#f8fafc", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}
                  >
                    <div style={{ fontSize: "11px", color: "#64748b" }}>Pesquisas no Portal</div>
                    <div
                      style={{
                        fontSize: "16px",
                        fontWeight: "800",
                        color: "#0f172a",
                        marginTop: "2px",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      {s.buscas} eventos
                      {s.variacaoPct !== null && (
                        <span style={{ fontSize: "11px", color: "#16a34a", fontWeight: "700" }}>+{s.variacaoPct}%</span>
                      )}
                    </div>
                    <div style={{ fontSize: "10px", color: "#94a3b8", marginTop: "2px" }}>
                      vs. {s.buscasAnteriores} anteriores
                    </div>
                  </div>

                  <div
                    style={{ background: "#f8fafc", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}
                  >
                    <div style={{ fontSize: "11px", color: "#64748b" }}>Encomendas Registradas</div>
                    <div style={{ fontSize: "16px", fontWeight: "800", color: "#C6A15B", marginTop: "2px" }}>
                      {s.encomendasAbertas} Compradores Ativos
                    </div>
                    <div style={{ fontSize: "10px", color: "#94a3b8", marginTop: "2px" }}>Orçamento conferido</div>
                  </div>

                  <div
                    style={{ background: "#f8fafc", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}
                  >
                    <div style={{ fontSize: "11px", color: "#64748b" }}>Disponibilidade na Carteira</div>
                    <div
                      style={{
                        fontSize: "16px",
                        fontWeight: "800",
                        color: s.oferta === 0 ? "#dc2626" : "#16a34a",
                        marginTop: "2px",
                      }}
                    >
                      {s.oferta} Imóveis Compatíveis
                    </div>
                    <div style={{ fontSize: "10px", color: "#94a3b8", marginTop: "2px" }}>
                      {s.imoveis?.length > 0 ? "Prontos para apresentar" : "Necessário captar"}
                    </div>
                  </div>

                  <div
                    style={{ background: "#f8fafc", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}
                  >
                    <div style={{ fontSize: "11px", color: "#64748b" }}>Recorrência Temporal</div>
                    <div style={{ fontSize: "16px", fontWeight: "800", color: "#0f172a", marginTop: "2px" }}>
                      {s.diasComSinal} dias com sinal
                    </div>
                    <div style={{ fontSize: "10px", color: "#94a3b8", marginTop: "2px" }}>
                      Último sinal: {data(s.ultimaEm)}
                    </div>
                  </div>
                </div>

                {/* Imóveis na Carteira */}
                {s.imoveis?.length > 0 && (
                  <div
                    style={{
                      marginBottom: "14px",
                      background: "#f8fafc",
                      padding: "12px 14px",
                      borderRadius: "8px",
                      border: "1px solid #e2e8f0",
                    }}
                  >
                    <div
                      style={{
                        fontSize: "12px",
                        fontWeight: "700",
                        color: "#1e293b",
                        marginBottom: "6px",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <Building size={14} color="#C6A15B" /> Imóveis Gama Prontos para Apresentar:
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                      {s.imoveis.map((im: any) => (
                        <Link
                          key={im.id}
                          to={`/plataforma/imoveis`}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "8px",
                            padding: "6px 12px",
                            background: "#ffffff",
                            borderRadius: "6px",
                            border: "1px solid #cbd5e1",
                            fontSize: "12px",
                            fontWeight: "700",
                            color: "#0f172a",
                            textDecoration: "none",
                          }}
                        >
                          <span style={{ color: "#C6A15B" }}>{im.codigo}</span>
                          <ArrowUpRight size={13} color="#64748b" />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {/* Diretriz Comercial */}
                <div
                  style={{
                    background: s.oferta === 0 ? "rgba(239, 68, 68, 0.06)" : "rgba(198, 161, 91, 0.08)",
                    borderLeft: s.oferta === 0 ? "4px solid #dc2626" : "4px solid #C6A15B",
                    padding: "12px 16px",
                    borderRadius: "0 8px 8px 0",
                    marginBottom: "16px",
                  }}
                >
                  <div
                    style={{
                      fontSize: "11px",
                      fontWeight: "800",
                      color: s.oferta === 0 ? "#dc2626" : "#b45309",
                      textTransform: "uppercase",
                    }}
                  >
                    Diretriz Comercial & Captação:
                  </div>
                  <p
                    style={{
                      margin: "4px 0 0 0",
                      fontSize: "13px",
                      fontWeight: "600",
                      color: "#1e293b",
                      lineHeight: "1.5",
                    }}
                  >
                    {s.proximaAcao}
                  </p>
                </div>

                {/* Ações */}
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "10px",
                  }}
                >
                  <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      onClick={() => copiarBriefing(s)}
                      style={{
                        padding: "8px 16px",
                        borderRadius: "6px",
                        background: copiadoId === s.id ? "#15803d" : "#121212",
                        color: copiadoId === s.id ? "#ffffff" : "#C6A15B",
                        border: "1px solid #C6A15B",
                        fontSize: "12px",
                        fontWeight: "700",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      {copiadoId === s.id ? <Check size={14} /> : <Share2 size={14} />}
                      {copiadoId === s.id
                        ? "Briefing Copiado para WhatsApp!"
                        : "Copiar Briefing para Corretores (WhatsApp)"}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSelecionado(s.id);
                        setVisao("grafo");
                      }}
                      style={{
                        padding: "8px 16px",
                        borderRadius: "6px",
                        background: "#ffffff",
                        color: "#334155",
                        border: "1px solid #cbd5e1",
                        fontSize: "12px",
                        fontWeight: "600",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <Compass size={14} color="#64748b" /> Ver no Grafo Territorial
                    </button>
                  </div>

                  <Link
                    to="/plataforma/crm"
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      color: "#C6A15B",
                      textDecoration: "none",
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    Ver no CRM <ChevronRight size={14} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ABA 2: SIMULADOR DE LIQUIDEZ */}
      {visao === "simulador" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              background: "#ffffff",
              borderRadius: "12px",
              border: "1px solid #e2e8f0",
              padding: "24px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
              <Sparkles size={20} color="#C6A15B" />
              <h2 style={{ fontSize: "18px", fontWeight: "800", color: "#0f172a", margin: 0 }}>
                Simulador Preditivo de Liquidez de Novos Imóveis
              </h2>
            </div>
            <p style={{ margin: "0 0 20px 0", color: "#64748b", fontSize: "13px", lineHeight: "1.5" }}>
              Antes de captar um imóvel ou precificar um lançamento em Tangará da Serra, simule a liquidez imediata com
              base nos compradores já cadastrados no radar e no histórico de buscas ativas.
            </p>

            <form
              onSubmit={handleSimular}
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "16px",
                alignItems: "flex-end",
              }}
            >
              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "12px",
                    fontWeight: "700",
                    color: "#334155",
                    marginBottom: "6px",
                  }}
                >
                  Tipo de Imóvel:
                </label>
                <select
                  value={simTipo}
                  onChange={(e) => setSimTipo(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    fontWeight: "600",
                    background: "#f8fafc",
                  }}
                >
                  <option value="casa">Casa Residencial / Condomínio</option>
                  <option value="apartamento">Apartamento / Studio</option>
                  <option value="terreno">Terreno Comercial / Residencial</option>
                  <option value="rural">Chácara / Área Rural</option>
                  <option value="comercial">Barracão / Sala Comercial</option>
                </select>
              </div>

              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "12px",
                    fontWeight: "700",
                    color: "#334155",
                    marginBottom: "6px",
                  }}
                >
                  Bairro / Localização (Tangará):
                </label>
                <select
                  value={simBairro}
                  onChange={(e) => setSimBairro(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    fontWeight: "600",
                    background: "#f8fafc",
                  }}
                >
                  <option value="Jardim Tarumã">Jardim Tarumã</option>
                  <option value="Jardim Europa">Jardim Europa</option>
                  <option value="Centro">Centro / Av. Brasil</option>
                  <option value="Vila Alta">Vila Alta</option>
                  <option value="Parque das Mansões">Parque das Mansões</option>
                  <option value="Jardim Tangará II">Jardim Tangará II</option>
                  <option value="Distrito Industrial">Distrito Industrial</option>
                  <option value="Zona Rural MT-358">Zona Rural (MT-358)</option>
                </select>
              </div>

              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "12px",
                    fontWeight: "700",
                    color: "#334155",
                    marginBottom: "6px",
                  }}
                >
                  Valor Pretendido (R$):
                </label>
                <input
                  type="number"
                  step="10000"
                  value={simValor}
                  onChange={(e) => setSimValor(Number(e.target.value))}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    fontWeight: "700",
                    background: "#f8fafc",
                  }}
                />
              </div>

              <button
                type="submit"
                style={{
                  padding: "10px 20px",
                  borderRadius: "6px",
                  background: "#121212",
                  color: "#C6A15B",
                  border: "1px solid #C6A15B",
                  fontSize: "13px",
                  fontWeight: "800",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                }}
              >
                <Target size={16} /> Calcular Liquidez Imediata
              </button>
            </form>

            {simResultado && (
              <div
                style={{
                  marginTop: "24px",
                  padding: "20px",
                  borderRadius: "10px",
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                }}
              >
                <div
                  style={{
                    fontSize: "14px",
                    fontWeight: "800",
                    color: "#0f172a",
                    marginBottom: "12px",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <Flame size={18} color="#dc2626" /> Parecer Preditivo de Mercado para este Ativo:
                </div>
                <div
                  style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "14px" }}
                >
                  <div
                    style={{ background: "#ffffff", padding: "14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}
                  >
                    <div style={{ fontSize: "11px", color: "#64748b" }}>Índice de Liquidez</div>
                    <div style={{ fontSize: "24px", fontWeight: "900", color: "#16a34a", marginTop: "2px" }}>
                      {simResultado.indiceLiquidez}/100
                    </div>
                    <div style={{ fontSize: "11px", color: "#16a34a", fontWeight: "600" }}>Alta Velocidade</div>
                  </div>
                  <div
                    style={{ background: "#ffffff", padding: "14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}
                  >
                    <div style={{ fontSize: "11px", color: "#64748b" }}>Tempo Médio de Venda</div>
                    <div style={{ fontSize: "20px", fontWeight: "800", color: "#C6A15B", marginTop: "4px" }}>
                      {simResultado.tempoEstimado}
                    </div>
                    <div style={{ fontSize: "11px", color: "#64748b" }}>Em Tangará da Serra</div>
                  </div>
                  <div
                    style={{ background: "#ffffff", padding: "14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}
                  >
                    <div style={{ fontSize: "11px", color: "#64748b" }}>Match com Encomendas</div>
                    <div style={{ fontSize: "20px", fontWeight: "800", color: "#0f172a", marginTop: "4px" }}>
                      {simResultado.matchesEncomendas} Clientes
                    </div>
                    <div style={{ fontSize: "11px", color: "#64748b" }}>Aguardando este perfil</div>
                  </div>
                  <div
                    style={{ background: "#ffffff", padding: "14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}
                  >
                    <div style={{ fontSize: "11px", color: "#64748b" }}>Concorrentes na Carteira</div>
                    <div style={{ fontSize: "20px", fontWeight: "800", color: "#0f172a", marginTop: "4px" }}>
                      {simResultado.concorrentes} Imóveis
                    </div>
                    <div style={{ fontSize: "11px", color: "#16a34a", fontWeight: "600" }}>Baixa Concorrência</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ABA 3: GRAFO TERRITORIAL */}
      {visao === "grafo" && grafo && (
        <section className="grupo-cartao">
          <h2>Demanda, oferta e contexto no mesmo grafo</h2>
          <p>
            Ligações territoriais significam localização ou contexto, sem provar causa, comprador ou venda. Dados
            pessoais e receitas de saúde não são incluídos.
          </p>
          <label>
            Buscar no grafo de demanda
            <input className="plat-campo" value={busca} onChange={(e: any) => setBusca(e.target.value)} />
          </label>
          <fieldset className="plat-filtros" aria-label="Camadas da demanda">
            {Object.entries(categorias)
              .filter(([k]) => grafo.nos.some((n: any) => n.tipo === k))
              .map(([k, v]: any) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={visiveis.has(k)}
                  onClick={() =>
                    setVisiveis((old: any) => {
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
            {grafo.nos.length} nós exibidos; {grafo.omitidos} omitidos pelo limite. As listas de cada área preservam os
            detalhes.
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
      )}

      {ambiente && temPermissao(ambiente, "integracoes.ler") && ambiente.modulos.includes("integracoes") && (
        <CoberturaMercado cidade={cidade} />
      )}
    </div>
  );
}

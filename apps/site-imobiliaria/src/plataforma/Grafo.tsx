import { lazy, Suspense, useState } from "react";
import { Link } from "react-router-dom";
import { api, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import type { AlvoComparativo } from "./ComparativoMercado";
import { Carregando, Erro, type Plataforma } from "./comum";

const TelaGrafo = lazy(() => import("./TelaGrafo"));
const ComparativoMercado = lazy(() => import("./ComparativoMercado"));

type DadosGrafo = Plataforma["grafo"];
type No = DadosGrafo["nos"][number];
type Tipo = No["tipo"];

/** Cores por tipo de nó, com contraste no fundo claro. */
const TIPOS: Record<Tipo, { nome: string; cor: string }> = {
  grupo: { nome: "Grupo", cor: "#17201B" },
  empresa: { nome: "Empresas", cor: "#E0531A" },
  bairro: { nome: "Bairros", cor: "#2F6FDB" },
  imovel: { nome: "Imóveis", cor: "#8FB0F2" },
  item: { nome: "Itens", cor: "#9AA59E" },
  cliente: { nome: "Clientes", cor: "#B4549B" },
  pedido: { nome: "Pedidos", cor: "#E0892E" },
  busca: { nome: "Buscas do site", cor: "#7A5AF0" },
  agente: { nome: "Agentes", cor: "#111111" },
  sugestao: { nome: "Sugestões pendentes", cor: "#F2C46B" },
  venda: { nome: "Polos de Venda & Volume", cor: "#059669" },
  tipologia: { nome: "Tipologias Mais Vendidas", cor: "#D97706" },
  brecha: { nome: "Brechas & Oportunidades", cor: "#DC2626" },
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
  "venda",
  "tipologia",
  "brecha",
];

export function Grafo() {
  const siteEfetivo =
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1")
      ? localStorage.getItem("site_selecionado") || "guimaraes"
      : SITE;
  const r = useCarregar(() => api.imobiliaria.admin.plataforma.grafo.query({ site: siteEfetivo }), [siteEfetivo]);
  const [visiveis, setVisiveis] = useState<Set<string>>(new Set(PADRAO_VISIVEL));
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

      <section className="grupo-cartao">
        <h2>Antecipar procura e lacunas de oferta</h2>
        <p>
          Cruze buscas estruturadas, encomendas abertas e imóveis compatíveis com o contexto territorial, com evidências
          e limites por fonte.
        </p>
        <Link className="plat-botao sec" to="/plataforma/demanda">
          Abrir radar de demanda e grafo
        </Link>
      </section>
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

      <Suspense fallback={<Carregando texto="Organizando o grafo…" />}>
        <TelaGrafo
          dados={d}
          categorias={TIPOS}
          visiveis={visiveis}
          busca={busca}
          selecionado={selecionado}
          aoSelecionar={setSelecionado}
          orientacao={
            <>
              <p>
                Visão montada agora com os dados da imobiliária. O tamanho do imóvel cresce com os pedidos; o da busca,
                com as vezes que foi feita.
              </p>
              <ul>
                <li>Clique num nó para ver só ele e as ligações dele.</li>
                <li>
                  Num imóvel, bairro ou na empresa, o comparativo com o mercado da região aparece abaixo do grafo.
                </li>
                <li>Laranja: pedido sem resposta há mais de 2 horas.</li>
                <li>Amarelo: sugestão de agente esperando você, ou busca sem oferta.</li>
                <li>
                  Este mapa usa a operação imobiliária atual. A base padronizada é uma projeção separada, com origem e
                  atualização próprias. Dados de saúde ficam excluídos.
                </li>
              </ul>
            </>
          }
        />
      </Suspense>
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

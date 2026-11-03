import { useMemo, useState } from "react";
import type { api } from "../lib/api";
import TelaGrafo from "./TelaGrafo";

type Dados = Awaited<ReturnType<typeof api.construtora.inteligencia.query>>;
const categorias = {
  terreno: { nome: "Terrenos do acervo", cor: "#53823C" },
  cartorio: { nome: "Cartórios", cor: "#785B35" },
  projeto_privado: { nome: "Projetos privados", cor: "#168B88" },
  documento_projeto: { nome: "Documentos de projetos", cor: "#64748B" },
  custo_projeto: { nome: "Custos documentados", cor: "#BD8530" },
  construtora: { nome: "Empresas na fonte", cor: "#0E6B57" },
  empreendimento: { nome: "Empreendimentos", cor: "#8FB0F2" },
  cidade: { nome: "Cidades", cor: "#2F6FDB" },
  obra: { nome: "Nossas obras", cor: "#E0892E" },
  bairro: { nome: "Bairros", cor: "#4677A0" },
  situacao: { nome: "Situações", cor: "#B04D97" },
  fonte: { nome: "Fontes", cor: "#7655D6" },
  indicador: { nome: "Indicadores", cor: "#B77E16" },
  projeto_publico: { nome: "Projetos e contratos públicos", cor: "#9C613C" },
  edital: { nome: "Editais públicos", cor: "#A84B20" },
  evidencia: { nome: "Evidências verificadas", cor: "#186F83" },
};
type Tipo = keyof typeof categorias;
export default function GrafoConstrutora({ dados }: { dados: Dados["grafo"] }) {
  const [busca, setBusca] = useState("");
  const [visiveis, setVisiveis] = useState<Set<string>>(new Set(Object.keys(categorias)));
  const [selecionado, setSelecionado] = useState<string | null>(null);
  const grafo = useMemo(() => {
    const graus = new Map<string, number>();
    for (const a of dados.arestas) {
      graus.set(a.origem, (graus.get(a.origem) ?? 0) + 1);
      graus.set(a.destino, (graus.get(a.destino) ?? 0) + 1);
    }
    return {
      nos: dados.nos.map((n) => ({ ...n, peso: Math.min(7, 3 + (graus.get(n.id) ?? 0)) })),
      arestas: dados.arestas.map((a) => ({ de: a.origem, para: a.destino, tipo: a.relacao, evidencia: a.evidencia })),
    };
  }, [dados]);
  const ativo = selecionado && dados.nos.some((n) => n.id === selecionado && visiveis.has(n.tipo)) ? selecionado : null;
  if (!dados.nos.length)
    return <p>Sem relações disponíveis neste recorte. Consulte o histórico ou confira as fontes.</p>;
  return (
    <>
      <fieldset className="ict-filtros" aria-label="Atalhos de camadas">
        {[
          { nome: "Visão completa", tipos: Object.keys(categorias) },
          { nome: "Cartórios e território", tipos: ["cidade", "cartorio"] },
          {
            nome: "Território e empresas",
            tipos: ["cidade", "terreno", "construtora", "empreendimento", "obra", "bairro"],
          },
          { nome: "Situação e evidências", tipos: ["empreendimento", "obra", "situacao", "fonte"] },
          {
            nome: "Projetos privados e documentos",
            tipos: [
              "cidade",
              "projeto_privado",
              "terreno",
              "documento_projeto",
              "custo_projeto",
              "construtora",
              "situacao",
              "obra",
            ],
          },
          { nome: "Obras públicas", tipos: ["cidade", "edital", "projeto_publico", "situacao", "fonte"] },
          { nome: "Contexto de demanda", tipos: ["cidade", "indicador", "evidencia"] },
        ].map((m) => (
          <button
            key={m.nome}
            type="button"
            onClick={() => {
              setVisiveis(new Set(m.tipos));
              setSelecionado(null);
            }}
          >
            {m.nome}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setBusca("");
            setSelecionado(null);
            setVisiveis(new Set(Object.keys(categorias)));
          }}
        >
          Limpar filtros do grafo
        </button>
      </fieldset>
      <label>
        Procurar no grafo da construtora
        <input
          className="plat-campo"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Empresa, empreendimento, cidade, bairro ou fonte"
        />
      </label>
      <fieldset className="plat-filtros" aria-label="Tipos de nó da construtora">
        {(Object.keys(categorias) as Tipo[]).map((tipo) => (
          <button
            key={tipo}
            type="button"
            aria-pressed={visiveis.has(tipo)}
            onClick={() =>
              setVisiveis((atual) => {
                const novo = new Set(atual);
                if (novo.has(tipo)) novo.delete(tipo);
                else novo.add(tipo);
                return novo;
              })
            }
          >
            <span className="grafo-cor" style={{ background: categorias[tipo].cor }} aria-hidden="true" />
            {categorias[tipo].nome} {dados.nos.filter((n) => n.tipo === tipo).length}
          </button>
        ))}
      </fieldset>
      <TelaGrafo
        dados={grafo}
        categorias={categorias}
        visiveis={visiveis}
        busca={busca}
        selecionado={ativo}
        aoSelecionar={setSelecionado}
        orientacao={
          <p>
            Selecione um nó para explorar as relações, os indicadores e a ficha detalhada. Use as camadas para reduzir o
            desenho. O tamanho representa o número de ligações, não participação de mercado. Empresas com o mesmo nome
            permanecem separadas até confirmar a identidade. Proximidade territorial não comprova concorrência, venda ou
            entrega.
          </p>
        }
      />
    </>
  );
}

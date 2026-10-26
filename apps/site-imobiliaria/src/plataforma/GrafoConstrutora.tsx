import { useMemo, useState } from "react";
import type { api } from "../lib/api";
import TelaGrafo from "./TelaGrafo";

type Dados = Awaited<ReturnType<typeof api.construtora.inteligencia.query>>;
const categorias = {
  construtora: { nome: "Empresas na fonte", cor: "#0E6B57" },
  empreendimento: { nome: "Empreendimentos", cor: "#8FB0F2" },
  cidade: { nome: "Cidades", cor: "#2F6FDB" },
  obra: { nome: "Nossas obras", cor: "#E0892E" },
};
type Tipo = keyof typeof categorias;
export default function GrafoConstrutora({
  dados,
  empreendimentos,
  obras,
}: {
  dados: Dados["grafo"];
  empreendimentos: Dados["empreendimentos"];
  obras: Dados["obras"];
}) {
  const [busca, setBusca] = useState("");
  const [visiveis, setVisiveis] = useState<Set<string>>(new Set(Object.keys(categorias)));
  const [selecionado, setSelecionado] = useState<string | null>(null);
  const grafo = useMemo(
    () => ({
      nos: dados.nos.map((n) => {
        const empreendimento = empreendimentos.find((e) => n.id === `externo:${e.id}` || n.id === `empresa:${e.id}`);
        const obra = obras.find((o) => n.id === `obra:${o.id}`);
        return {
          ...n,
          peso: Math.min(7, 3 + dados.arestas.filter((a) => a.origem === n.id || a.destino === n.id).length),
          detalhe: empreendimento
            ? `${empreendimento.cidade} · ${empreendimento.situacaoFonte}. Empresa atribuída pela fonte; identidade não conciliada. Assinatura: ${empreendimento.assinadoEm ?? "não informada"}.`
            : obra
              ? `${obra.cidade} · ${obra.situacao}`
              : "Relação territorial observada; não comprova venda ou entrega.",
          link: empreendimento?.url ?? obra?.link ?? null,
        };
      }),
      arestas: dados.arestas.map((a) => ({ de: a.origem, para: a.destino, tipo: a.relacao })),
    }),
    [dados, empreendimentos, obras],
  );
  const ativo = selecionado && dados.nos.some((n) => n.id === selecionado && visiveis.has(n.tipo)) ? selecionado : null;
  if (!dados.nos.length)
    return <p>Sem relações disponíveis neste recorte. Consulte o histórico ou confira as fontes.</p>;
  return (
    <>
      <label>
        Procurar no grafo da construtora
        <input
          className="plat-campo"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Empresa, empreendimento, cidade ou obra"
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
            Selecione um nó para explorar as relações e abrir a fonte. Empresas com o mesmo nome permanecem separadas
            até confirmar a identidade. Proximidade territorial não comprova concorrência, venda ou entrega.
          </p>
        }
      />
    </>
  );
}

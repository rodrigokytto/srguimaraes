import type { api } from "../lib/api";

type Conciliacao = Awaited<ReturnType<typeof api.imobiliaria.admin.plataforma.site.query>>["resumo"]["conciliacao"];

/** Explicação progressiva dos totais, calculados na mesma leitura do acervo. */
export function ConciliacaoAcervo({ dados }: { dados: Conciliacao }) {
  return (
    <details className="grupo-cartao">
      <summary>Entenda os números do acervo</summary>
      <p>
        {dados.cadastrados} imóveis cadastrados = {dados.visiveis} visíveis no site + {dados.foraDoSite} fora do site.
        Os visíveis incluem {dados.publicados} publicados e {dados.reservados} reservados.
      </p>
      <p>
        Entre os visíveis: {dados.somenteVenda} somente para venda, {dados.somenteAluguel} somente para locação e{" "}
        {dados.vendaEAluguel} para as duas finalidades. Um imóvel para venda e locação conta uma vez no total e uma vez
        em cada finalidade.
      </p>
      <p>
        Este é o estoque atual da empresa selecionada. O período dos indicadores filtra os eventos, não a data de
        cadastro dos imóveis. Referências externas do Mercado e projeções do Grafo são contagens separadas.
      </p>
    </details>
  );
}

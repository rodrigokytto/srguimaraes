import { useState } from "react";
import type { api } from "../lib/api";
import { resumoComparacao } from "../lib/comparacao";
import { reais, TIPOS } from "../lib/formato";

type Item = Awaited<ReturnType<typeof api.crm.selecoes.abrir.mutate>>["itens"][number];
const dinheiro = (n?: number | null) => (n == null ? "Não informado" : reais(n, true));
const area = (n?: number | null) => (n != null && n > 0 ? `${n.toLocaleString("pt-BR")} m²` : "Não informada");
function linhas(i: Item) {
  const c = resumoComparacao({ ...i, finalidades: i.finalidades ?? [] });
  const data = i.atualizadoEm ? new Date(i.atualizadoEm) : null;
  return [
    ["Tipo", TIPOS[i.tipo] ?? i.tipo],
    ["Localização", [i.bairro, i.cidade].filter(Boolean).join(" · ") || "Não informada"],
    ["Preço pedido de venda", i.precoVenda ? reais(i.precoVenda) : "Sob consulta"],
    ["Aluguel pedido por mês", i.precoAluguel ? reais(i.precoAluguel) : "Não informado"],
    ["Área do terreno", area(i.areaTerreno)],
    ["Área construída", area(i.areaConstruida)],
    ["Venda por m²", c.precoM2 === null ? "Não calculável" : `${reais(c.precoM2, true)}/m² · área ${c.baseArea}`],
    ["Condomínio mensal", dinheiro(i.valorCondominio)],
    ["IPTU anual", dinheiro(i.iptuAnual)],
    [
      "Condomínio + IPTU por mês",
      c.manutencao === null ? "Não calculável: custos incompletos" : reais(c.manutencao, true),
    ],
    [
      "Aluguel + condomínio + IPTU por mês",
      c.custoLocacao === null ? "Não calculável com os dados disponíveis" : reais(c.custoLocacao, true),
    ],
    ["Dados a confirmar", c.pendencias.join(", ") || "Custos e área informados no cadastro"],
    ["Documentação", "Documentos não disponibilizados nesta seleção. Consulte a equipe."],
    [
      "Situação no cadastro",
      i.status === "reservado" ? "Reservado; confirme com a equipe" : "Anúncio publicado; confirme disponibilidade",
    ],
    ["Atualização do cadastro", data && Number.isFinite(+data) ? data.toLocaleString("pt-BR") : "Não informada"],
  ] as const;
}

export function ComparacaoSelecao({ itens }: { itens: Item[] }) {
  const [tabela, setTabela] = useState(false);
  const colunas = itens.map((i) => ({ item: i, linhas: linhas(i) }));
  return (
    <section className="selecao-comparacao" aria-label="Comparação da seleção">
      <h2>Compare suas opções</h2>
      <p>
        Origem: cadastro atual da imobiliária. Valores pedidos, sem garantia de negociação ou disponibilidade. A data do
        cadastro não é uma conferência de disponibilidade.
      </p>
      <p>
        IPTU anual dividido por 12. Os custos não incluem consumo, seguro, financiamento ou aquisição. Documentação não
        disponibilizada aqui não significa que o imóvel não tenha documentos.
      </p>
      <button type="button" className="botao botao-contorno" onClick={() => setTabela(!tabela)}>
        {tabela ? "Ver por imóvel" : "Ver em tabela"}
      </button>
      {tabela ? (
        <section
          className="selecao-comparacao-rolagem"
          // biome-ignore lint/a11y/noNoninteractiveTabindex: região rolável recebe foco para navegação por setas.
          tabIndex={0}
          aria-label="Tabela comparativa; use as setas para rolar ou escolha Ver por imóvel"
        >
          <table>
            <caption>Mesmos critérios para os imóveis selecionados</caption>
            <thead>
              <tr>
                <th scope="col">Critério</th>
                {colunas.map(({ item }) => (
                  <th scope="col" key={item.id}>
                    {item.codigo} · {item.titulo}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {colunas[0]?.linhas.map(([rotulo], indice) => (
                <tr key={rotulo}>
                  <th scope="row">{rotulo}</th>
                  {colunas.map(({ item, linhas: valores }) => (
                    <td key={item.id}>{valores[indice]?.[1]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : (
        <div className="selecao-comparacao-grade">
          {colunas.map(({ item, linhas: valores }) => (
            <article key={item.id}>
              <h3>
                {item.codigo} · {item.titulo}
              </h3>
              <dl>
                {valores.map(([rotulo, valor]) => (
                  <div key={rotulo}>
                    <dt>{rotulo}</dt>
                    <dd>{valor}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

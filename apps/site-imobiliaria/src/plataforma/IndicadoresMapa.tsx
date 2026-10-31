import type { DadosMapaSite } from "./mapa-site-tipos";
export const dinheiroMapa = (n: number | null) =>
  n === null
    ? "Sem preço informado"
    : n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
export default function IndicadoresMapa({ dados }: { dados: DadosMapaSite }) {
  const r = dados.resumo;
  const variacao = r.buscasAnteriores
    ? `${Math.round((r.buscas / r.buscasAnteriores - 1) * 100)}%`
    : r.buscas
      ? "Nova procura registrada"
      : "Sem procura registrada";
  return (
    <section aria-label="Indicadores do recorte territorial">
      <div className="mapa-site-indicadores">
        <article>
          <small>Oferta atual</small>
          <strong>{r.ofertas}</strong>
          <span>imóveis no recorte</span>
        </article>
        <article>
          <small>Procura localizada no período</small>
          <strong>{r.buscas}</strong>
          <span>buscas distintas com bairro/cidade</span>
        </article>
        <article>
          <small>Comparação da procura</small>
          <strong>{variacao}</strong>
          <span>{r.buscasAnteriores} buscas na janela anterior de mesma duração</span>
        </article>
        <article>
          <small>Novas publicações no período</small>
          <strong>{r.novasPublicacoes}</strong>
          <span>do estoque atualmente disponível</span>
        </article>
        <article>
          <small>Mediana anunciada de venda</small>
          <strong>{dinheiroMapa(r.precoVendaMediano)}</strong>
          <span>estoque atual · exclui preços ausentes</span>
        </article>
        <article>
          <small>Mediana anunciada de locação</small>
          <strong>{dinheiroMapa(r.precoAluguelMediano)}</strong>
          <span>por mês · estoque atual</span>
        </article>
        <article>
          <small>Visualizações acumuladas</small>
          <strong>{r.visualizacoesAcumuladas}</strong>
          <span>dos imóveis atuais · sem recorte por data</span>
        </article>
      </div>
      <details className="mapa-site-ranking">
        <summary>Comparar tipos de imóveis e resultados comerciais</summary>
        <p>Distribuição no recorte. Uma busca pode citar vários tipos; incidências não são pessoas nem vendas.</p>
        <div className="mapa-site-tabela">
          <table>
            <caption>Oferta e demanda por tipo</caption>
            <thead>
              <tr>
                <th scope="col">Tipo</th>
                <th scope="col">Oferta atual</th>
                <th scope="col">Buscas no período</th>
                <th scope="col">Pedidos no período</th>
              </tr>
            </thead>
            <tbody>
              {dados.porTipo.map((t) => (
                <tr key={t.tipo}>
                  <th scope="row">{t.nome}</th>
                  <td>{t.ofertas}</td>
                  <td>{t.buscas}</td>
                  <td>{t.pedidos ?? "Indisponível"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!dados.porTipo.length && <p>Nenhum tipo com dados neste recorte.</p>}
        <p>
          <strong>Mais vendidos: aguardando integração de contratos de venda confirmados.</strong> O estado “vendido” do
          cadastro e pedidos ganhos não comprovam uma venda no período. Locações concluídas também precisam de fonte com
          data de confirmação.
        </p>
      </details>
    </section>
  );
}

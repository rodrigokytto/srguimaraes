import { useState } from "react";
import type { DadosMapaSite } from "./mapa-site-tipos";
export const dinheiroMapa = (n: number | null) =>
  n === null
    ? "Sem preço informado"
    : n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
export default function IndicadoresMapa({ dados }: { dados: DadosMapaSite }) {
  const r = dados.resumo;
  const [rankingVendas, setRankingVendas] = useState(false);
  const tipos = [...dados.porTipo].sort((a, b) =>
    rankingVendas
      ? (b.contratosConfirmados ?? 0) - (a.contratosConfirmados ?? 0) || b.ofertas - a.ofertas
      : b.ofertas - a.ofertas,
  );
  const variacao =
    r.buscasAnteriores === null
      ? "Histórico insuficiente"
      : r.buscasAnteriores
        ? `${Math.round((r.buscas / r.buscasAnteriores - 1) * 100)}%`
        : r.buscas
          ? "Nova procura registrada"
          : "Sem procura registrada";
  return (
    <section aria-label="Indicadores do recorte territorial">
      <div className="mapa-site-indicadores">
        {dados.vendasDisponiveis && (
          <>
            <article>
              <small>Contratos próprios confirmados no período</small>
              <strong>{r.contratosConfirmados}</strong>
              <span>{r.imoveisVendidos} imóveis distintos · não é total de vendas da cidade</span>
            </article>
            {r.valorConfirmadoCentavos !== null && (
              <article>
                <small>Valor dos contratos confirmados</small>
                <strong>{dinheiroMapa(r.valorConfirmadoCentavos / 100)}</strong>
                <span>acesso financeiro autorizado</span>
              </article>
            )}
          </>
        )}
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
          <span>
            {r.buscasAnteriores === null
              ? "Janela anterior fora da retenção de 180 dias"
              : `${r.buscasAnteriores} buscas na janela anterior de mesma duração`}
          </span>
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
        <button
          type="button"
          className="plat-botao sec"
          disabled={!dados.vendasDisponiveis}
          aria-pressed={rankingVendas}
          onClick={() => setRankingVendas(!rankingVendas)}
        >
          {rankingVendas ? "Ordenar tipos por oferta" : "Ordenar tipos por vendas confirmadas"}
        </button>
        <div className="mapa-site-tabela">
          <table>
            <caption>Oferta e demanda por tipo</caption>
            <thead>
              <tr>
                <th scope="col">Tipo</th>
                <th scope="col">Oferta atual</th>
                <th scope="col">Buscas no período</th>
                <th scope="col">Pedidos no período</th>
                <th scope="col">Contratos confirmados</th>
              </tr>
            </thead>
            <tbody>
              {tipos.map((t) => (
                <tr key={t.tipo}>
                  <th scope="row">{t.nome}</th>
                  <td>{t.ofertas}</td>
                  <td>{t.buscas}</td>
                  <td>{t.pedidos ?? "Indisponível"}</td>
                  <td>{t.contratosConfirmados ?? "Indisponível"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!dados.porTipo.length && <p>Nenhum tipo com dados neste recorte.</p>}
        {dados.vendasDisponiveis ? (
          <p>
            Vendas confirmadas são contratos próprios com vínculo explícito ao imóvel e data de confirmação, não
            escrituras nem vendas de toda a cidade. {dados.contratosSemRegiao} contratos fora do recorte ou sem imóvel
            elegível; {dados.contratosSemVinculo} contratos confirmados sem vínculo imobiliário na fonte. Locações
            concluídas não fazem parte desta fonte.
          </p>
        ) : (
          <p>
            <strong>Mais vendidos: aguardando integração de contratos de venda confirmados.</strong>{" "}
            {dados.historicoEstado === "sem_permissao"
              ? "Este perfil não tem permissão para o histórico."
              : dados.historicoEstado === "indisponivel"
                ? "A fonte está temporariamente indisponível; não significa zero vendas."
                : "Fonte ainda não configurada."}{" "}
            Status vendido e pedidos ganhos não comprovam venda no período.
          </p>
        )}
      </details>
    </section>
  );
}

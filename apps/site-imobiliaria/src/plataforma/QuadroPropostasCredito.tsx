import type { DossieCredito } from "@plataforma/api/catalogo";
import { dia, moeda } from "../portal/api";
import { compararPropostas } from "./comparar-propostas-credito";
import { hojeMesa } from "./mesa-prioridades";

type Instituicao = DossieCredito["instituicoes"][number];
export const indexadores = {
  prefixado: "Prefixado, sem correção",
  tr: "TR",
  ipca: "IPCA",
  cdi: "CDI",
  outro: "Outro indexador",
} satisfies Record<NonNullable<Instituicao["indexador"]>, string>;
export const amortizacoes = {
  sac: "SAC",
  price: "Price",
  outra: "Outro sistema",
} satisfies Record<NonNullable<Instituicao["amortizacao"]>, string>;

const percentual = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 4 });

export function QuadroPropostasCredito({
  dossie,
  rotulos,
}: {
  dossie: DossieCredito;
  rotulos: Record<string, string>;
}) {
  if (dossie.instituicoes.length === 0) return null;
  // A mesma referência de data usada para aceitar o retorno e a contratação na API.
  const hoje = hojeMesa();
  const propostas = compararPropostas(dossie.instituicoes, hoje);
  const solicitado = dossie.valorBemCentavos - dossie.entradaCentavos;
  return (
    <section className="credito-inteligencia" aria-label="Comparação de propostas registradas">
      <h4>Compare as propostas registradas</h4>
      <p>
        Valor solicitado <strong>{moeda(solicitado)}</strong>. O destaque de menor CET compara aprovações vigentes,
        prefixadas com o mesmo valor, prazo, amortização e entrada exigida, quando informada. Confira a proposta
        original e seus custos.
      </p>
      <div className="credito-propostas">
        {propostas.map(({ instituicao: i, vencida, menorCet }) => (
          <article className="portal-cartao" key={i.instituicao}>
            <h4>
              {i.instituicao} · {rotulos[i.situacao]}
            </h4>
            {vencida ? (
              <p>
                <strong>Aprovação vencida</strong>
              </p>
            ) : null}
            {menorCet ? (
              <p>
                <strong>Menor CET do grupo comparável</strong>
              </p>
            ) : null}
            <dl>
              <div>
                <dt>Valor aprovado</dt>
                <dd>{i.valorAprovadoCentavos === undefined ? "—" : moeda(i.valorAprovadoCentavos)}</dd>
                {i.valorAprovadoCentavos !== undefined && i.valorAprovadoCentavos < solicitado ? (
                  <dd>Faltam {moeda(solicitado - i.valorAprovadoCentavos)}</dd>
                ) : null}
              </div>
              <div>
                <dt>CET anual informado</dt>
                <dd>{i.cetAnual === undefined ? "—" : `${percentual.format(i.cetAnual)}% a.a.`}</dd>
              </div>
              <div>
                <dt>Parcela informada</dt>
                <dd>{i.parcelaCentavos === undefined ? "—" : moeda(i.parcelaCentavos)}</dd>
              </div>
              <div>
                <dt>Prazo</dt>
                <dd>{i.prazoMeses ? `${i.prazoMeses} meses` : "—"}</dd>
              </div>
              <div>
                <dt>Indexador</dt>
                <dd>{i.indexador ? indexadores[i.indexador] : "Não informado"}</dd>
              </div>
              <div>
                <dt>Amortização</dt>
                <dd>{i.amortizacao ? amortizacoes[i.amortizacao] : "Não informada"}</dd>
              </div>
              <div>
                <dt>Validade da aprovação</dt>
                <dd>{i.validade ? dia(i.validade) : "—"}</dd>
              </div>
              <div>
                <dt>Taxa efetiva anual</dt>
                <dd>{i.taxaAnual === undefined ? "—" : `${percentual.format(i.taxaAnual)}% a.a.`}</dd>
              </div>
              {(
                [
                  ["Entrada exigida", i.entradaExigidaCentavos],
                  ["Total a pagar informado", i.totalAPagarCentavos],
                  ["Seguro mensal informado", i.seguroMensalCentavos],
                  ["Tarifas informadas", i.tarifasCentavos],
                ] as const
              ).map(([rotulo, valor]) => (
                <div key={rotulo}>
                  <dt>{rotulo}</dt>
                  <dd>{valor === undefined ? "Não informado" : moeda(valor)}</dd>
                </div>
              ))}
              <div>
                <dt>Exigências documentais</dt>
                <dd>{i.exigenciasDocumentais ?? "Não informadas"}</dd>
              </div>
            </dl>
            <details>
              <summary>Protocolo e evidência</summary>
              <p>Protocolo {i.protocolo}</p>
              <p>{i.evidencia}</p>
            </details>
          </article>
        ))}
      </div>
      <p>Em propostas indexadas, a correção pode alterar os pagamentos. A escolha cabe ao titular.</p>
    </section>
  );
}

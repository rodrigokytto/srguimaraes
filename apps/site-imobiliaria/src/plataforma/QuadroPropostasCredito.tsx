import type { DossieCredito } from "@plataforma/api/catalogo";
import { dia, moeda } from "../portal/api";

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

function baseComparavel(i: Instituicao, hoje: string) {
  if (
    i.situacao !== "aprovada" ||
    !i.validade ||
    i.validade < hoje ||
    i.indexador !== "prefixado" ||
    (i.amortizacao !== "sac" && i.amortizacao !== "price") ||
    !i.valorAprovadoCentavos ||
    !i.parcelaCentavos ||
    !i.prazoMeses ||
    i.cetAnual === undefined
  )
    return null;
  return `${i.valorAprovadoCentavos}:${i.prazoMeses}:${i.amortizacao}`;
}

export function compararPropostas(instituicoes: Instituicao[], hoje: string) {
  const encerrada = instituicoes.some((i) => i.situacao === "contratada" || i.situacao === "liberada");
  const grupos = new Map<string, { menor: number; quantidade: number }>();
  const linhas = instituicoes.map((instituicao) => {
    const chave = encerrada ? null : baseComparavel(instituicao, hoje);
    if (chave && instituicao.cetAnual !== undefined) {
      const grupo = grupos.get(chave);
      grupos.set(chave, {
        menor: Math.min(grupo?.menor ?? instituicao.cetAnual, instituicao.cetAnual),
        quantidade: (grupo?.quantidade ?? 0) + 1,
      });
    }
    return { instituicao, chave };
  });
  return linhas.map(({ instituicao, chave }) => {
    const grupo = chave ? grupos.get(chave) : undefined;
    return {
      instituicao,
      vencida: instituicao.situacao === "aprovada" && !!instituicao.validade && instituicao.validade < hoje,
      menorCet: !!grupo && grupo.quantidade > 1 && instituicao.cetAnual === grupo.menor,
    };
  });
}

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
  const propostas = compararPropostas(dossie.instituicoes, new Date().toISOString().slice(0, 10));
  const solicitado = dossie.valorBemCentavos - dossie.entradaCentavos;
  return (
    <section className="credito-inteligencia" aria-label="Comparação de propostas registradas">
      <h4>Compare as propostas registradas</h4>
      <p>
        Valor solicitado <strong>{moeda(solicitado)}</strong>. O destaque de menor CET compara aprovações vigentes,
        prefixadas e com o mesmo valor, prazo e sistema de amortização. Confira a proposta original e seus custos.
      </p>
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: permite rolar a tabela horizontalmente pelo teclado */}
      <section className="credito-tabela" tabIndex={0} aria-label="Tabela de condições por instituição">
        <table>
          <caption>Propostas registradas por instituição</caption>
          <thead>
            <tr>
              <th scope="col">Instituição</th>
              <th scope="col">Situação e validade</th>
              <th scope="col">Valor aprovado</th>
              <th scope="col">Parcela e prazo</th>
              <th scope="col">Indexador e amortização</th>
              <th scope="col">CET anual informado</th>
            </tr>
          </thead>
          <tbody>
            {propostas.map(({ instituicao: i, vencida, menorCet }) => (
              <tr key={i.instituicao}>
                <th scope="row">{i.instituicao}</th>
                <td>
                  {vencida ? <strong>Aprovação vencida</strong> : rotulos[i.situacao]}
                  {i.validade ? <div>Até {dia(i.validade)}</div> : null}
                </td>
                <td>
                  {i.valorAprovadoCentavos === undefined ? "—" : moeda(i.valorAprovadoCentavos)}
                  {i.valorAprovadoCentavos !== undefined && i.valorAprovadoCentavos < solicitado ? (
                    <div>Faltam {moeda(solicitado - i.valorAprovadoCentavos)}</div>
                  ) : null}
                </td>
                <td>
                  {i.parcelaCentavos === undefined ? "—" : moeda(i.parcelaCentavos)}
                  {i.prazoMeses ? <div>{i.prazoMeses} meses</div> : null}
                </td>
                <td>
                  {i.indexador ? indexadores[i.indexador] : "Indexador não informado"}
                  <div>{i.amortizacao ? amortizacoes[i.amortizacao] : "Amortização não informada"}</div>
                </td>
                <td>
                  {i.cetAnual === undefined ? "—" : `${percentual.format(i.cetAnual)}% a.a.`}
                  {menorCet ? (
                    <div>
                      <strong>Menor CET do grupo comparável</strong>
                    </div>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <p>Em propostas indexadas, a correção pode alterar os pagamentos. A escolha cabe ao titular.</p>
    </section>
  );
}

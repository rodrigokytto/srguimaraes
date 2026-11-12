import type { ReactNode } from "react";
import type { api } from "../lib/api";
import { formatarMoedaCentavos as reais } from "../lib/formatadores";

export type ComparacaoVersoes = Awaited<
  ReturnType<typeof api.construtora.compras.compararVersoesPropostaFornecedor.query>
>;

type Versao = ComparacaoVersoes["anterior"];
const tributos = { incluidos: "Incluídos", acrescidos: "Acrescidos", nao_informado: "Não informados" };

export function ComparacaoVersoesProposta({
  comparacao: { anterior, nova, descricoes },
  baixar,
}: {
  comparacao: ComparacaoVersoes;
  baixar: (id: string) => Promise<void>;
}) {
  function linha(campo: string, v1: ReactNode, v2: ReactNode, alterado = v1 !== v2) {
    return (
      <tr key={campo} className={alterado ? "ci-versoes-alterado" : undefined}>
        <th scope="row">
          {campo}
          {alterado && <small>Alterado</small>}
        </th>
        <td>{v1 ?? "Não informado"}</td>
        <td>{v2 ?? "Não informado"}</td>
      </tr>
    );
  }

  function anexo(a: Versao["anexos"][number], versao: number, presenteNaOutra: boolean) {
    return (
      <li key={a.id}>
        <button type="button" className="ci-btn-secundario" onClick={() => void baixar(a.id)}>
          Baixar {a.nome} · V{versao}
        </button>
        {!presenteNaOutra && <small>{versao === 1 ? "Removido na V2" : "Incluído na V2"}</small>}
      </li>
    );
  }

  const mesmosAnexos =
    anterior.anexos.length === nova.anexos.length &&
    anterior.anexos.every((a) => nova.anexos.some((b) => b.id === a.id));
  const listarAnexos = (v: Versao, outra: Versao) =>
    v.anexos.length ? (
      <ul>
        {v.anexos.map((a) =>
          anexo(
            a,
            v.versao,
            outra.anexos.some((b) => b.id === a.id),
          ),
        )}
      </ul>
    ) : (
      "Sem anexos"
    );

  return (
    <section
      className="ci-tabela-rolagem ci-versoes-comparacao"
      aria-label="Comparação das versões 1 e 2"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a tabela rolável precisa ser alcançável pelo teclado.
      tabIndex={0}
    >
      <table>
        <caption>Comparação V1 × V2</caption>
        <thead>
          <tr>
            <th scope="col">Campo</th>
            <th scope="col">Versão 1</th>
            <th scope="col">Versão 2</th>
          </tr>
        </thead>
        <tbody>
          {linha("Total da proposta", reais(anterior.totalCentavos), reais(nova.totalCentavos))}
          {linha("Frete", reais(anterior.freteCentavos), reais(nova.freteCentavos))}
          {linha("Modalidade do frete", anterior.tipoFrete, nova.tipoFrete)}
          {linha("Descarga", reais(anterior.descargaCentavos), reais(nova.descargaCentavos))}
          {linha("Adicionais", reais(anterior.adicionaisCentavos), reais(nova.adicionaisCentavos))}
          {linha("Desconto", reais(anterior.descontoCentavos), reais(nova.descontoCentavos))}
          {linha("Prazo de entrega", `${anterior.prazoDias} dias`, `${nova.prazoDias} dias`)}
          {linha("Validade da proposta", anterior.validadeAte, nova.validadeAte)}
          {linha("Pagamento", anterior.pagamento, nova.pagamento)}
          {linha("Observações", anterior.observacoes || "—", nova.observacoes || "—")}
          {linha("Anexos", listarAnexos(anterior, nova), listarAnexos(nova, anterior), !mesmosAnexos)}
        </tbody>
        {Array.from({ length: Math.max(anterior.itens.length, nova.itens.length) }, (_, i) => {
          const v1 = anterior.itens[i];
          const v2 = nova.itens[i];
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: cada posição corresponde ao item original da cotação.
            <tbody key={i}>
              <tr>
                <th colSpan={3} scope="rowgroup">
                  Item {i + 1}
                  {descricoes[i] ? ` · ${descricoes[i]}` : ""}
                </th>
              </tr>
              {linha("Marca", v1?.marca, v2?.marca)}
              {linha("Quantidade", v1?.quantidade, v2?.quantidade)}
              {linha("Unidade", v1?.unidade, v2?.unidade)}
              {linha("Preço unitário", v1 && reais(v1.precoUnitarioCentavos), v2 && reais(v2.precoUnitarioCentavos))}
              {linha(
                "Impostos",
                v1?.tributacao && tributos[v1.tributacao.situacao],
                v2?.tributacao && tributos[v2.tributacao.situacao],
              )}
              {linha(
                "Valor dos impostos",
                v1?.tributacao?.valorCentavos === undefined ? undefined : reais(v1.tributacao.valorCentavos),
                v2?.tributacao?.valorCentavos === undefined ? undefined : reais(v2.tributacao.valorCentavos),
              )}
            </tbody>
          );
        })}
      </table>
    </section>
  );
}

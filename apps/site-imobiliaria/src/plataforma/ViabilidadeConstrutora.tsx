import { useRef, useState } from "react";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro } from "../lib/api";

type Resultado = Awaited<ReturnType<typeof api.construtora.viabilidade.simular.mutate>>;
const reais = (n: number) => (n / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export function ViabilidadeConstrutora() {
  const revisao = useRef(0);
  const ambiente = useAmbiente(),
    [resultado, setResultado] = useState<Resultado | null>(null),
    [erro, setErro] = useState(""),
    [ocupado, setOcupado] = useState(false);
  if (!temPermissao(ambiente, "construtora.orcar")) return null;
  return (
    <details className="grupo-cartao">
      <summary>Simular cenários de um empreendimento</summary>
      <p>
        Informe suas premissas de terreno, obra, preços e recebimentos. A simulação não busca preço de outra cidade nem
        presume procura ou vendas futuras.
      </p>
      <form
        className="ict-viabilidade-form"
        onChange={() => {
          revisao.current++;
          setResultado(null);
          setErro("");
        }}
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget),
            n = (k: string) => Number(f.get(k)),
            centavos = (k: string) => Math.round(n(k) * 100);
          const versao = revisao.current;
          setOcupado(true);
          setResultado(null);
          setErro("");
          void api.construtora.viabilidade.simular
            .mutate({
              terrenoCentavos: centavos("terreno"),
              obraCentavos: centavos("obra"),
              outrosCentavos: centavos("outros"),
              unidades: n("unidades"),
              precoUnidadeCentavos: centavos("preco"),
              mesesObra: n("mesesObra"),
              inicioRecebimentos: n("inicio"),
              mesesRecebimentos: n("mesesRecebimentos"),
              despesasVendaPercentual: n("despesas"),
              taxaDescontoAnual: n("taxa"),
            })
            .then((r) => {
              if (revisao.current === versao) setResultado(r);
            })
            .catch((e) => {
              if (revisao.current === versao) setErro(mensagemErro(e));
            })
            .finally(() => setOcupado(false));
        }}
      >
        {(
          [
            ["terreno", "Terreno (R$)", 0, 10000000000, 0.01],
            ["obra", "Construção (R$)", 0, 10000000000, 0.01],
            ["outros", "Outros custos totais (R$)", 0, 10000000000, 0.01],
            ["unidades", "Quantidade de unidades", 1, 10000, 1],
            ["preco", "Preço previsto por unidade (R$)", 0.01, 10000000000, 0.01],
            ["mesesObra", "Duração da obra (meses)", 1, 120, 1],
            ["inicio", "Primeiro mês de recebimento (0 = início)", 0, 120, 1],
            ["mesesRecebimentos", "Meses de recebimento", 1, 120, 1],
            ["despesas", "Despesas sobre vendas (%)", 0, 50, 0.01],
            ["taxa", "Taxa de desconto anual (%)", 0, 100, 0.01],
          ] as const
        ).map(([nome, label, min, max, step]) => (
          <label key={nome}>
            {label}
            <input
              type="number"
              name={nome}
              min={min}
              max={max}
              step={step}
              required
              defaultValue={min === 0 ? 0 : undefined}
            />
          </label>
        ))}
        <button type="submit" className="plat-botao" disabled={ocupado}>
          Calcular cenários
        </button>
      </form>
      {erro && <p role="alert">{erro}</p>}
      {resultado && (
        <>
          <p>{resultado.aviso}</p>
          <div className="ict-tabela">
            <table>
              <caption>Cenários hipotéticos pelas premissas informadas</caption>
              <thead>
                <tr>
                  <th>Cenário</th>
                  <th>Receita</th>
                  <th>Custo</th>
                  <th>Resultado</th>
                  <th>Valor presente líquido</th>
                  <th>Capital necessário</th>
                </tr>
              </thead>
              <tbody>
                {resultado.cenarios.map((c) => (
                  <tr key={c.nome}>
                    <th scope="row">{c.nome}</th>
                    <td>{reais(c.receitaCentavos)}</td>
                    <td>{reais(c.custoCentavos)}</td>
                    <td>{reais(c.resultadoCentavos)}</td>
                    <td>{reais(c.vplCentavos)}</td>
                    <td>{reais(c.capitalNecessarioCentavos)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {resultado.cenarios.map((c) => (
            <details key={c.nome}>
              <summary>Fluxo mensal · {c.nome}</summary>
              <p>
                Retorno do caixa:{" "}
                {c.retornoCaixaMes === null
                  ? "não ocorre após saldo negativo no horizonte calculado"
                  : `mês ${c.retornoCaixaMes}`}
                .
              </p>
              <div className="ict-tabela">
                <table>
                  <thead>
                    <tr>
                      <th>Mês</th>
                      <th>Recebimentos</th>
                      <th>Desembolsos</th>
                      <th>Saldo acumulado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {c.fluxo.map((m) => (
                      <tr key={m.mes}>
                        <td>{m.mes}</td>
                        <td>{reais(m.recebimentosCentavos)}</td>
                        <td>{reais(m.desembolsosCentavos)}</td>
                        <td>{reais(m.acumuladoCentavos)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          ))}
        </>
      )}
    </details>
  );
}

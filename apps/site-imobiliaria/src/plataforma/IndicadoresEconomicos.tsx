import { useEffect, useState } from "react";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro, SITE } from "../lib/api";

type Painel = Awaited<ReturnType<typeof api.integracoes.economia.consultar.query>>;
const percentual = (v: number) =>
  `${v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
const dia = (v: string) => v.split("-").reverse().join("/");
export default function IndicadoresEconomicos() {
  const ambiente = useAmbiente();
  const [dados, setDados] = useState<Painel | null>(null);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => {
    let vivo = true;
    api.integracoes.economia.consultar
      .query({ site: SITE })
      .then((r) => {
        if (vivo) setDados(r);
      })
      .catch((e) => {
        if (vivo) setErro(mensagemErro(e));
      });
    return () => {
      vivo = false;
    };
  }, []);
  return (
    <section className="grupo-cartao" aria-label="Contexto econômico oficial">
      <div className="grupo-topo">
        <div>
          <span className="grupo-eyebrow">Dados públicos · Banco Central e IBGE</span>
          <h2>Contexto econômico para as análises</h2>
        </div>
        <button
          className="plat-botao"
          type="button"
          disabled={ocupado || !temPermissao(ambiente, "integracoes.verificar")}
          onClick={async () => {
            setOcupado(true);
            setErro("");
            try {
              setDados(await api.integracoes.economia.atualizar.mutate({ site: SITE }));
            } catch (e) {
              setErro(mensagemErro(e));
            } finally {
              setOcupado(false);
            }
          }}
        >
          {ocupado ? "Consultando fontes…" : "Atualizar indicadores econômicos"}
        </button>
      </div>
      <p>
        Selic é uma referência anual; IPCA é a inflação mensal. A atualização consulta somente dados públicos, sem
        enviar dados de clientes ou alterar contratos.
      </p>
      {erro && (
        <p className="grupo-erro" role="alert">
          {erro}
        </p>
      )}
      <div className="grupo-integracoes">
        {dados?.indicadores.map((i) => (
          <article className="grupo-cartao" key={i.id}>
            <h3>{i.nome}</h3>
            <p>
              {i.observacao ? (
                <strong>
                  {percentual(i.observacao.valor)} {i.unidade === "percentual_ao_ano" ? "ao ano" : "no mês"}
                </strong>
              ) : (
                "Sem dados coletados"
              )}
            </p>
            <p>
              {i.estado === "atual"
                ? "Referência dentro da janela de atualização"
                : i.estado === "defasado"
                  ? "Referência defasada — atualizar antes de usar"
                  : "Aguardando primeira consulta"}
            </p>
            {i.observacao && (
              <>
                <p>
                  Referência: {dia(i.observacao.data)} · consultada em{" "}
                  {new Date(i.observacao.consultadaEm).toLocaleString("pt-BR")}
                </p>
                {i.id === "ipca" && (
                  <p>
                    Acumulado em 12 meses:{" "}
                    {i.observacao.acumulado12Meses === null
                      ? "histórico consecutivo insuficiente"
                      : percentual(i.observacao.acumulado12Meses)}
                  </p>
                )}
                <p>{i.observacao.atribuicao}</p>
                <a href={i.observacao.fonte} target="_blank" rel="noreferrer">
                  Consultar fonte oficial
                </a>
                <details>
                  <summary>Histórico consultado</summary>
                  <div style={{ overflowX: "auto" }}>
                    <table>
                      <thead>
                        <tr>
                          <th scope="col">Referência</th>
                          <th scope="col">Variação / taxa</th>
                        </tr>
                      </thead>
                      <tbody>
                        {i.observacao.historico.slice(-12).map((p) => (
                          <tr key={p.data}>
                            <td>{dia(p.data)}</td>
                            <td>{percentual(p.valor)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
              </>
            )}
            {i.ultimaTentativa?.estado === "falha" && (
              <p role="status">Última atualização não concluída: {i.ultimaTentativa.detalhe}</p>
            )}
          </article>
        ))}
      </div>
      <p className="grupo-ajuda">
        Indicadores econômicos não são oferta de crédito, CET ou previsão. Dados salvos continuam identificados como
        históricos quando a fonte falha; nenhum valor é inventado.
      </p>
    </section>
  );
}

import { useState } from "react";
import { api } from "../../lib/api";
import { useCarregar } from "../../lib/marca";
import { Carregando, Erro } from "../comum";
import { inteiro, Medidor, ms, nomeTarefa, type Painel, pct, reais, Vazio } from "./base";

type Ponto = { dia: string; chamadas: number; custoCentavos: number };

const diaCurto = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

/**
 * Barras por dia (uma série só, sem legenda). Cada coluna é um botão: a área de toque é a coluna
 * inteira, maior que a barra, e o foco pelo teclado mostra o mesmo valor que a passagem do mouse.
 */
function BarrasDia({ serie, titulo }: { serie: Ponto[]; titulo: string }) {
  const [sel, setSel] = useState<number | null>(null);
  const max = Math.max(1, ...serie.map((p) => p.chamadas));
  const ponto = sel !== null ? serie[sel] : serie.at(-1);
  return (
    <figure className="cer-grafico">
      <figcaption>
        {titulo} · máximo de {inteiro(max)} {max === 1 ? "chamada" : "chamadas"} por dia
      </figcaption>
      <div className="cer-barras">
        {serie.map((p, i) => (
          <button
            key={p.dia}
            type="button"
            className={sel === i ? "ativa" : ""}
            aria-label={`${diaCurto(p.dia)}: ${inteiro(p.chamadas)} chamadas, ${reais(p.custoCentavos)}`}
            onMouseEnter={() => setSel(i)}
            onFocus={() => setSel(i)}
            onMouseLeave={() => setSel(null)}
            onBlur={() => setSel(null)}
          >
            <span style={{ height: `${(p.chamadas / max) * 100}%` }} />
          </button>
        ))}
      </div>
      {serie.length > 0 && (
        <div className="cer-barras-eixo" aria-hidden="true">
          <span>{diaCurto(serie[0]!.dia)}</span>
          <span>{diaCurto(serie.at(-1)!.dia)}</span>
        </div>
      )}
      {ponto && (
        <p className="cer-leitura num" aria-live="polite">
          {diaCurto(ponto.dia)} · {inteiro(ponto.chamadas)} chamadas · {reais(ponto.custoCentavos)}
        </p>
      )}
    </figure>
  );
}

/** Mini barras para a tabela por modelo (pequenos múltiplos com a mesma escala da linha). */
function Mini({ serie }: { serie: Ponto[] }) {
  const max = Math.max(1, ...serie.map((p) => p.chamadas));
  const passo = 120 / Math.max(1, serie.length);
  return (
    <svg viewBox="0 0 120 24" className="cer-mini" aria-hidden="true">
      {serie.map((p, i) => {
        const h = (p.chamadas / max) * 22;
        return h > 0 ? (
          <rect key={p.dia} x={i * passo} y={24 - h} width={Math.max(1, passo - 1)} height={h} rx={1} />
        ) : null;
      })}
    </svg>
  );
}

function somarSeries(p: Painel): Ponto[] {
  const dias = p.porModelo[0]?.serie.map((s) => s.dia) ?? [];
  return dias.map((dia, i) => ({
    dia,
    chamadas: p.porModelo.reduce((t, m) => t + (m.serie[i]?.chamadas ?? 0), 0),
    custoCentavos: p.porModelo.reduce((t, m) => t + (m.serie[i]?.custoCentavos ?? 0), 0),
  }));
}

export function VisaoGeral() {
  const [dias, setDias] = useState(30);
  const r = useCarregar(() => api.ia.painel.query({ dias }), [dias]);
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Somando uso e custo…" />;
  const p = r.dados;
  const serie = somarSeries(p);
  return (
    <div className="otica-grade">
      {p.provedores.length === 0 && (
        <Vazio titulo="Nenhum provedor de IA ligado">
          Configure o modelo próprio (<code>IA_COMPATIVEL_URL</code> e <code>IA_MODELO_COMPATIVEL</code>, guia em
          docs/IA-LOCAL.md) ou o Vertex AI do GCP (<code>IA_VERTEX_PROJETO</code>). Sem provedor, as tarefas de IA ficam
          desligadas e os números abaixo ficam zerados.
        </Vazio>
      )}
      <fieldset className="plat-filtros cer-grupo">
        <legend className="so-leitor">Período</legend>
        {[7, 30, 90].map((d) => (
          <button key={d} type="button" aria-pressed={dias === d} onClick={() => setDias(d)}>
            {d} dias
          </button>
        ))}
      </fieldset>
      <div className="plat-numeros">
        <div className="plat-numero">
          <span>Chamadas no período</span>
          <strong>{inteiro(p.periodo.chamadas)}</strong>
          <small>{inteiro(p.periodo.tokensEntrada + p.periodo.tokensSaida)} tokens</small>
        </div>
        <div className="plat-numero">
          <span>
            Gasto no mês ({p.mes.mes.slice(5)}/{p.mes.mes.slice(0, 4)})
          </span>
          <strong>{reais(p.mes.custoCentavos)}</strong>
          <small>
            {reais(p.periodo.custoCentavos)} nos últimos {dias} dias
          </small>
        </div>
        <div className="plat-numero">
          <span>Latência p50 / p95</span>
          <strong>
            {ms(p.periodo.p50Ms)} / {ms(p.periodo.p95Ms)}
          </strong>
          <small>média {ms(p.periodo.latenciaMediaMs)}</small>
        </div>
        <div className={`plat-numero ${p.periodo.taxaErro > 0.05 ? "alerta" : ""}`}>
          <span>Erros</span>
          <strong>{pct(p.periodo.taxaErro)}</strong>
          <small>{inteiro(p.periodo.erros)} chamadas com falha</small>
        </div>
        <div className="plat-numero">
          <span>Respostas pela reserva</span>
          <strong>{pct(p.periodo.taxaReserva)}</strong>
          <small>{p.reserva24h.length} nas últimas 24 h</small>
        </div>
        <div className={`plat-numero ${p.aprovacoesPendentes ? "alerta" : ""}`}>
          <span>Aprovações pendentes</span>
          <strong>{inteiro(p.aprovacoesPendentes)}</strong>
          <small>na aba Aprendizados e aprovações</small>
        </div>
      </div>

      <section className="grupo-cartao" aria-labelledby="cer-limites">
        <h2 id="cer-limites">Gasto × limite do mês</h2>
        {p.limites.length === 0 ? (
          <p className="grupo-ajuda">
            Nenhum limite cadastrado. Defina limites por provedor ou por empresa na aba Modelos e saúde; o alerta
            aparece a partir de 80%.
          </p>
        ) : (
          <div className="cer-medidores">
            {p.limites.map((l) => (
              <Medidor
                key={`${l.tipo}:${l.id}`}
                rotulo={`${l.nome} (${l.tipo})`}
                gasto={l.gastoCentavos}
                limite={l.limiteMensalCentavos}
                alerta={l.alerta}
              />
            ))}
          </div>
        )}
      </section>

      <section className="grupo-cartao" aria-labelledby="cer-serie">
        <h2 id="cer-serie">Chamadas por dia</h2>
        {p.periodo.chamadas === 0 ? (
          <p className="grupo-ajuda">
            Nenhuma chamada de produção nos últimos {dias} dias. Playground, avaliações e bateria não contam aqui.
          </p>
        ) : (
          <BarrasDia serie={serie} titulo={`Todas as tarefas, últimos ${dias} dias`} />
        )}
        <details hidden={p.periodo.chamadas === 0}>
          <summary>Ver em tabela</summary>
          <div className="otica-tabela-rolagem">
            <table className="otica-tabela">
              <thead>
                <tr>
                  <th scope="col">Dia</th>
                  <th scope="col">Chamadas</th>
                  <th scope="col">Gasto</th>
                </tr>
              </thead>
              <tbody>
                {serie.map((s) => (
                  <tr key={s.dia}>
                    <td>{diaCurto(s.dia)}</td>
                    <td className="num">{inteiro(s.chamadas)}</td>
                    <td className="num">{reais(s.custoCentavos)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>

      <section className="grupo-cartao" aria-labelledby="cer-modelos">
        <h2 id="cer-modelos">Por modelo</h2>
        {p.porModelo.length === 0 ? (
          <p className="grupo-ajuda">
            Nenhuma chamada de produção no período. Playground, avaliações e bateria não contam aqui.
          </p>
        ) : (
          <div className="otica-tabela-rolagem">
            <table className="otica-tabela">
              <thead>
                <tr>
                  <th scope="col">Modelo</th>
                  <th scope="col">Por dia</th>
                  <th scope="col">Chamadas</th>
                  <th scope="col">Tokens (entrada/saída)</th>
                  <th scope="col">Gasto</th>
                  <th scope="col">p50 / p95</th>
                  <th scope="col">Erros</th>
                  <th scope="col">Reserva</th>
                </tr>
              </thead>
              <tbody>
                {p.porModelo.map((m) => (
                  <tr key={m.modelo}>
                    <th scope="row" className="mono">
                      {m.modelo}
                    </th>
                    <td>
                      <Mini serie={m.serie} />
                    </td>
                    <td className="num">{inteiro(m.chamadas)}</td>
                    <td className="num">
                      {inteiro(m.tokensEntrada)} / {inteiro(m.tokensSaida)}
                    </td>
                    <td className="num">{reais(m.custoCentavos)}</td>
                    <td className="num">
                      {ms(m.p50Ms)} / {ms(m.p95Ms)}
                    </td>
                    <td className="num">{pct(m.taxaErro)}</td>
                    <td className="num">{pct(m.taxaReserva)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="grupo-cartao" aria-labelledby="cer-tarefas">
        <h2 id="cer-tarefas">Por tarefa</h2>
        {p.porTarefa.length === 0 ? (
          <p className="grupo-ajuda">Sem chamadas no período.</p>
        ) : (
          <div className="otica-tabela-rolagem">
            <table className="otica-tabela">
              <thead>
                <tr>
                  <th scope="col">Tarefa</th>
                  <th scope="col">Chamadas</th>
                  <th scope="col">Gasto</th>
                  <th scope="col">p95</th>
                  <th scope="col">Erros</th>
                </tr>
              </thead>
              <tbody>
                {p.porTarefa.map((t) => (
                  <tr key={t.tarefa}>
                    <th scope="row">{nomeTarefa(t.tarefa)}</th>
                    <td className="num">{inteiro(t.chamadas)}</td>
                    <td className="num">{reais(t.custoCentavos)}</td>
                    <td className="num">{ms(t.p95Ms)}</td>
                    <td className="num">{pct(t.taxaErro)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {p.gastoPorEmpresa.length > 0 && (
          <p className="grupo-ajuda">
            Gasto do mês por empresa:{" "}
            {p.gastoPorEmpresa
              .map(
                (e) => `${e.empresa === "sem empresa" ? "sem empresa informada" : e.empresa} ${reais(e.custoCentavos)}`,
              )
              .join(" · ")}
          </p>
        )}
      </section>
    </div>
  );
}

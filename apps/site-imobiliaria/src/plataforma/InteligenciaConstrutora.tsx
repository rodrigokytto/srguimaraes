import { lazy, Suspense, useState } from "react";
import { Link } from "react-router-dom";
import { api, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import AcompanhamentoConstrutora from "./AcompanhamentoConstrutora";
import { Carregando, Erro } from "./comum";
import { DiagnosticoTerritorial, FontesEstrategicas } from "./EstrategiaConstrutora";
import "./grupo.css";
import "./inteligencia-construtora.css";

import SinaisConstrutora from "./SinaisConstrutora";

const GrafoConstrutora = lazy(() => import("./GrafoConstrutora"));
type Dados = Awaited<ReturnType<typeof api.construtora.inteligencia.query>>;
const reais = (v: number | null) =>
  v === null
    ? "Não disponível"
    : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v);
const data = (v: string | null) =>
  v
    ? new Date(v.length === 10 ? `${v}T12:00:00Z` : v).toLocaleDateString("pt-BR", { timeZone: "America/Cuiaba" })
    : "Não informada";

export default function InteligenciaConstrutora() {
  const [periodo, setPeriodo] = useState<"historico" | "60_meses">("60_meses");
  const [cidade, setCidade] = useState("");
  const [aba, setAba] = useState<"visao" | "grafo" | "referencias">("visao");
  const [pagina, setPagina] = useState(0);
  const r = useCarregar(
    () => api.construtora.inteligencia.query({ site: SITE, periodo, ...(cidade ? { cidade } : {}) }),
    [cidade, periodo],
  );
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Conectando obras e referências da região…" />;
  const d = r.dados;
  return (
    <div className="grupo-pagina ict-pagina" aria-busy={r.carregando}>
      <header className="plat-topo">
        <div>
          <span className="grupo-eyebrow">{d.empresa.nome} · Inteligência territorial</span>
          <h1>Construir com visão de mercado</h1>
          <p>Nossas obras, empreendimentos observados e referências públicas, com a origem de cada informação.</p>
        </div>
      </header>
      <div className="grupo-topo">
        <Link to="/plataforma/construtora">Gerenciar nossas obras</Link>
        <Link to="/plataforma/integracoes">Controlar fontes e coletas</Link>
      </div>
      {d.exemplo && (
        <p className="grupo-aviso" role="note">
          Portfólio de exemplo do ambiente local. Não representa obras reais da empresa.
        </p>
      )}
      <div className="ict-filtros grupo-cartao">
        <div>
          <label htmlFor="ict-cidade">Cidade</label>
          <select
            id="ict-cidade"
            value={cidade}
            onChange={(e) => {
              setCidade(e.target.value);
              setPagina(0);
            }}
          >
            <option value="">Toda a região</option>
            {d.cidades.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="ict-periodo">Período</label>
          <select
            id="ict-periodo"
            value={periodo}
            onChange={(e) => {
              setPeriodo(e.target.value as "historico" | "60_meses");
              setPagina(0);
            }}
          >
            <option value="60_meses">Últimos 60 meses</option>
            <option value="historico">Todo o histórico disponível</option>
          </select>
        </div>
        <button type="button" onClick={r.recarregar} disabled={r.carregando}>
          {r.carregando ? "Consultando…" : "Atualizar visão"}
        </button>
        <span className="grupo-ajuda">Atualiza os registros disponíveis; a coleta é controlada na Central.</span>
      </div>
      {r.carregando ? (
        <Carregando texto="Atualizando o recorte…" />
      ) : (
        <>
          <p role="note">
            {periodo === "60_meses"
              ? `Recorte de ${d.cobertura.temporal.de} a ${d.cobertura.temporal.ate}. ${d.cobertura.temporal.excluidos} registros externos fora do recorte, incluindo ${d.cobertura.temporal.semData} sem data válida.`
              : "Exibindo todo o histórico disponível, incluindo registros sem data."}{" "}
            {d.cobertura.temporal.criterio}
          </p>
          <section className="ict-indicadores" aria-label="Resumo do recorte">
            <article className="grupo-cartao">
              <span>Obras próprias cadastradas</span>
              <strong>{d.resumo.obrasProprias}</strong>
              <small>Dentro da região e cidade selecionadas</small>
            </article>
            <article className="grupo-cartao">
              <span>Empreendimentos observados</span>
              <strong>{d.resumo.empreendimentosObservados ?? "—"}</strong>
              <small>Amostra das fontes; não é o total do mercado</small>
            </article>
            <article className="grupo-cartao">
              <span>Vendas do mercado</span>
              <strong>Sem base validada</strong>
              <small>Anúncios e financiamentos não comprovam vendas</small>
            </article>
          </section>
          <section className="grupo-cartao">
            <h2>O que sabemos deste recorte</h2>
            <p>
              <strong>
                {d.cobertura.estado === "amostra_observada"
                  ? "Amostra regional disponível"
                  : d.cobertura.estado === "indisponivel"
                    ? "Consulta regional indisponível"
                    : "Aguardando coleta regional"}
              </strong>{" "}
              · Última coleta: {data(d.cobertura.coletadoEm)}
            </p>
            <details>
              <summary>Cobertura e limites dos dados</summary>
              <ul>
                {d.cobertura.limitacoes.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </details>
          </section>
          <nav className="ict-abas" aria-label="Visões da inteligência">
            {(
              [
                ["visao", "Decisões e comparativos"],
                ["grafo", "Grafo da construtora"],
                ["referencias", "Fontes e referências"],
              ] as const
            ).map(([a, rotulo]) => (
              <button key={a} type="button" aria-pressed={aba === a} onClick={() => setAba(a)}>
                {rotulo}
              </button>
            ))}
          </nav>
          {aba === "visao" && (
            <>
              <AcompanhamentoConstrutora key={cidade} dados={d} />
              <DiagnosticoTerritorial dados={d} />
              <SinaisConstrutora key={cidade} dados={d} recarregar={r.recarregar} />
              <section className="grupo-cartao">
                <h2>Próximos estudos</h2>
                <p className="grupo-ajuda">
                  Sinais determinísticos para revisão da equipe. Não são recomendações automáticas de investimento.
                </p>
                <div className="ict-estudos">
                  {d.oportunidades.length ? (
                    d.oportunidades.map((o) => (
                      <article key={o.id}>
                        <h3>{o.titulo}</h3>
                        <p>{o.motivo}</p>
                        <p>{o.proximoPasso}</p>
                        {o.id.startsWith("estudo:") ? (
                          <button type="button" onClick={() => setAba("grafo")}>
                            Explorar relações
                          </button>
                        ) : (
                          <Link to={o.link}>Abrir próximo passo</Link>
                        )}
                      </article>
                    ))
                  ) : (
                    <p>Nenhum estudo gerado com os dados disponíveis. Explore as referências e confira a cobertura.</p>
                  )}
                </div>
              </section>
              <section className="grupo-cartao">
                <h2>Nossas obras e contexto regional</h2>
                {!d.obras.length ? (
                  <p>
                    Nenhuma obra cadastrada neste recorte.{" "}
                    <Link to="/plataforma/construtora">Conectar o portfólio</Link>
                  </p>
                ) : (
                  <div className="ict-tabela">
                    <table>
                      <caption>Obras próprias, sem dados de clientes</caption>
                      <thead>
                        <tr>
                          <th scope="col">Obra</th>
                          <th scope="col">Cidade / bairro</th>
                          <th scope="col">Situação</th>
                          <th scope="col">Conclusão prevista</th>
                          <th scope="col">Área construída</th>
                        </tr>
                      </thead>
                      <tbody>
                        {d.obras.map((o) => (
                          <tr key={o.id}>
                            <th scope="row">
                              <Link to={o.link}>{o.codigo}</Link>
                            </th>
                            <td>
                              {o.cidade} / {o.bairro}
                            </td>
                            <td>{o.situacao}</td>
                            <td>{data(o.fimPrevisto)}</td>
                            <td>{o.areaConstruidaM2 === null ? "Não informada" : `${o.areaConstruidaM2} m²`}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
              <section className="grupo-cartao">
                <h2>Histórico das nossas obras</h2>
                <p className="grupo-ajuda">
                  Somente datas reais cadastradas. Ausência de linha não significa ausência de construção na cidade. O
                  ano corrente é parcial.
                </p>
                {d.historicoProprio.length ? (
                  <div className="ict-tabela">
                    <table>
                      <caption>Conclusões e entregas são eventos distintos</caption>
                      <thead>
                        <tr>
                          <th scope="col">Ano</th>
                          <th scope="col">Obras concluídas</th>
                          <th scope="col">Obras entregues</th>
                        </tr>
                      </thead>
                      <tbody>
                        {d.historicoProprio.map((h) => (
                          <tr key={h.ano}>
                            <th scope="row">{h.ano}</th>
                            <td>{h.concluidas}</td>
                            <td>{h.entregues}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p>Ainda não há datas reais de conclusão ou entrega neste portfólio.</p>
                )}
              </section>
            </>
          )}
          {aba === "grafo" && (
            <section className="ict-painel-grafo">
              <h2>Grafo estratégico da construtora</h2>
              <p>
                Explore o território, as empresas atribuídas pelas fontes, a situação dos empreendimentos e seus
                indicadores. Cada ligação informa a natureza da relação; empresas homônimas continuam separadas até
                confirmar sua identidade.
              </p>
              <Suspense fallback={<Carregando texto="Organizando o grafo…" />}>
                <GrafoConstrutora dados={d.grafo} />
              </Suspense>
              <p className="grupo-ajuda">
                A tabela abaixo oferece os mesmos empreendimentos e fontes, sem depender do desenho.
              </p>
              {d.grafo.limitado && (
                <p className="grupo-aviso">
                  Grafo limitado a 400 nós. Filtre uma cidade para aprofundar; a tabela continua disponível.
                </p>
              )}
            </section>
          )}
          {aba === "referencias" && <Referencias dados={d} />}
          {aba !== "referencias" && (
            <section className="grupo-cartao">
              <h2>Empreendimentos observados</h2>
              <p>
                O estado abaixo é o informado pela fonte. “Concluído” não comprova entrega de chaves. Valor contratado
                MCMV não é preço de venda.
              </p>
              {d.empreendimentos.length ? (
                <>
                  <div className="ict-tabela">
                    <table>
                      <caption>{d.empreendimentos.length} empreendimento(s) na amostra deste recorte</caption>
                      <thead>
                        <tr>
                          <th scope="col">Empreendimento / empresa</th>
                          <th scope="col">Cidade</th>
                          <th scope="col">Situação na fonte</th>
                          <th scope="col">Unidades informadas</th>
                          <th scope="col">Contrato MCMV / unidade</th>
                          <th scope="col">Evidência</th>
                        </tr>
                      </thead>
                      <tbody>
                        {d.empreendimentos.slice(pagina * 25, (pagina + 1) * 25).map((e) => (
                          <tr key={e.id}>
                            <th scope="row">
                              {e.nome}
                              <small>{e.construtora}</small>
                            </th>
                            <td>{e.cidade}</td>
                            <td>{e.situacaoFonte}</td>
                            <td>{e.unidades ?? "Não informado"}</td>
                            <td>{reais(e.valorPorUnidade)}</td>
                            <td>
                              {e.url ? (
                                <a href={e.url} target="_blank" rel="noreferrer">
                                  Abrir fonte<span className="ict-sr"> de {e.nome}</span>
                                </a>
                              ) : (
                                "Link não disponível"
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="ict-paginacao">
                    <button type="button" disabled={pagina === 0} onClick={() => setPagina((p) => p - 1)}>
                      Anterior
                    </button>
                    <span>
                      Página {pagina + 1} de {Math.ceil(d.empreendimentos.length / 25)}
                    </span>
                    <button
                      type="button"
                      disabled={(pagina + 1) * 25 >= d.empreendimentos.length}
                      onClick={() => setPagina((p) => p + 1)}
                    >
                      Próxima
                    </button>
                  </div>
                </>
              ) : (
                <p>
                  {d.cobertura.estado === "amostra_observada"
                    ? "Nenhum empreendimento observado neste filtro; isso não comprova ausência de concorrentes."
                    : "Sem coleta regional disponível para listar empreendimentos."}
                </p>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}

function Referencias({ dados: d }: { dados: Dados }) {
  return (
    <>
      <FontesEstrategicas dados={d} />
      <section className="grupo-cartao">
        <h2>Financiamento habitacional observado</h2>
        <p>
          Base sintética MCMV: janela de 12 meses até{" "}
          {d.cobertura.referenciaFinanciamentos ?? "referência indisponível"}. Valores de financiamento não equivalem a
          vendas ou preço de tabela.
        </p>
        {d.financiamentos.length ? (
          <div className="ict-tabela">
            <table>
              <caption>Financiamentos por município na janela publicada</caption>
              <thead>
                <tr>
                  <th scope="col">Cidade</th>
                  <th scope="col">Unidades financiadas</th>
                  <th scope="col">Financiamento médio</th>
                </tr>
              </thead>
              <tbody>
                {d.financiamentos.map((f) => (
                  <tr key={f.cidade}>
                    <th scope="row">{f.cidade}</th>
                    <td>{f.unidades12m}</td>
                    <td>{reais(f.financiamentoMedio12m)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p>Sem referência de financiamento disponível neste recorte.</p>
        )}
      </section>
      <section className="grupo-cartao">
        <h2>Referência de custo estadual</h2>
        {d.custo ? (
          <>
            <p>
              <strong>{reais(d.custo.valorM2)} / m²</strong> · {d.custo.uf} · referência {d.custo.referencia}
            </p>
            <p>
              Consultado em {data(d.custo.consultadoEm)}. Custo médio estadual não substitui orçamento, terreno, frete
              ou padrão de acabamento.
            </p>
            <a href={d.custo.url} target="_blank" rel="noreferrer">
              {d.custo.fonte}
            </a>
          </>
        ) : (
          <p>SINAPI ainda sem referência disponível. Colete a fonte em Decisões e comparativos.</p>
        )}
      </section>
      <section className="grupo-cartao">
        <h2>Rastreabilidade e próximos dados</h2>
        {d.referencias.length ? (
          <ul>
            {d.referencias.map((f) => (
              <li key={`${f.fonte}:${f.arquivo}`}>
                <strong>{f.fonte}</strong> — {f.arquivo} · {f.referencia ?? "sem data de referência"}
              </li>
            ))}
          </ul>
        ) : (
          <p>Nenhum arquivo regional coletado disponível.</p>
        )}
        <p>
          Alvarás, habite-se e vendas por bairro aguardam uma base municipal ou registral homologada. Não há ranking de
          bairros mais vendidos sem transações verificadas.
        </p>
        <Link to="/plataforma/integracoes">Conferir fontes na Central de Integrações</Link>
      </section>
    </>
  );
}

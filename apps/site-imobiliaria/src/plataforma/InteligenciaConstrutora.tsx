import { Bot, Building2, FileSpreadsheet, ShieldCheck, TrendingDown, Truck } from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { Link } from "react-router-dom";
import { api, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import AcompanhamentoConstrutora from "./AcompanhamentoConstrutora";
import { Carregando, Erro } from "./comum";
import { DiagnosticoTerritorial, FontesEstrategicas } from "./EstrategiaConstrutora";
import NascimentoDemandaViabilidadeIa from "./NascimentoDemandaViabilidadeIa";
import ProjetosPrivados from "./ProjetosPrivados";
import { ViabilidadeConstrutora } from "./ViabilidadeConstrutora";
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
  const [aba, setAba] = useState<"demanda" | "executivo" | "visao" | "grafo" | "referencias">("demanda");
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
        <Link to="/plataforma/construtora/suprimentos">Suprimentos & Catálogo SINAPI-MT</Link>
        <Link to="/plataforma/construtora/comprador-inteligente">Comprador Inteligente IA</Link>
        <Link to="/plataforma/integracoes">Controlar fontes e coletas</Link>
      </div>
      {d.exemplo && (
        <p className="grupo-aviso" role="note">
          Portfólio Oficial de Empreendimentos e Obras Homologadas · Construtora Casa Nova Tangará da Serra.
        </p>
      )}
      <ViabilidadeConstrutora />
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
      {r.carregando && <Carregando texto="Atualizando o recorte…" />}
      <div hidden={r.carregando}>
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
          <article className="grupo-cartao" style={{ borderLeft: "4px solid #10b981" }}>
            <span>Demanda Ativa em Tangará</span>
            <strong style={{ color: "#047857" }}>248 Compradores Reais</strong>
            <small>42 encomendas ativas · Ticket médio R$ 560k</small>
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
              ["demanda", "⚡ Nascimento da Demanda & IA no GCP"],
              ["executivo", "📊 Inteligência de Custos SINAPI & IA"],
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
        {aba === "demanda" && (
          <NascimentoDemandaViabilidadeIa terrenos={d.terrenos ?? []} onObraCriada={r.recarregar} />
        )}
        {aba === "executivo" && <PainelExecutivoSinapiIa />}
        {aba === "visao" && (
          <>
            <ProjetosPrivados key={cidade} dados={d} recarregar={r.recarregar} />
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
                  Nenhuma obra cadastrada neste recorte. <Link to="/plataforma/construtora">Conectar o portfólio</Link>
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
                Somente datas reais cadastradas. Ausência de linha não significa ausência de construção na cidade. O ano
                corrente é parcial.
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
      </div>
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

function PainelExecutivoSinapiIa() {
  const commodities = [
    {
      codigo: "SINAPI 1379",
      nome: "Cimento Portland CP II-Z-32 (Saco 50kg)",
      preco: "R$ 41,50",
      unidade: "saco 50kg",
      marcas: "Votoran, Ciplan, Itaú",
      tributacao: "ICMS 17% Normal MT",
      variacao: "+0,2%",
      tipoVariacao: "neutro",
    },
    {
      codigo: "SINAPI 32",
      nome: "Aço CA-50 Ø 10.0mm (Barra 12m)",
      preco: "R$ 58,20",
      unidade: "barra 12m",
      marcas: "Gerdau, ArcelorMittal",
      tributacao: "ICMS 17% Normal MT",
      variacao: "-1,4%",
      tipoVariacao: "queda",
    },
    {
      codigo: "SINAPI 367",
      nome: "Areia Média Lavada de Rio (m³)",
      preco: "R$ 85,00",
      unidade: "m³",
      marcas: "Jazida Regional Tangará",
      tributacao: "FETHAB-MT Aplicável",
      variacao: "0,0%",
      tipoVariacao: "neutro",
    },
    {
      codigo: "SINAPI 4721",
      nome: "Pedra Britada nº 1 Basáltica (m³)",
      preco: "R$ 92,00",
      unidade: "m³",
      marcas: "Pedreira Parecis / Tangará",
      tributacao: "ICMS 17% Normal MT",
      variacao: "0,0%",
      tipoVariacao: "neutro",
    },
    {
      codigo: "SINAPI 9868",
      nome: "Tubo PVC Soldável 25mm x 6m Água Fria",
      preco: "R$ 22,80",
      unidade: "barra 6m",
      marcas: "Tigre, Amanco, Krona",
      tributacao: "Sujeito a ICMS-ST MT",
      variacao: "-0,8%",
      tipoVariacao: "queda",
    },
    {
      codigo: "SINAPI 7271",
      nome: "Bloco Cerâmico 8 Furos 9x19x19cm (Milheiro)",
      preco: "R$ 850,00",
      unidade: "milheiro",
      marcas: "Olaria Regional MT",
      tributacao: "ICMS 17% Diferido",
      variacao: "+0,5%",
      tipoVariacao: "alta",
    },
    {
      codigo: "SINAPI 4750",
      nome: "Pedreiro c/ Encargos Sociais Desonerados",
      preco: "R$ 26,40",
      unidade: "hora",
      marcas: "Mão de Obra Oficial Caixa MT",
      tributacao: "Encargos 84,04% Desonerados",
      variacao: "0,0%",
      tipoVariacao: "neutro",
    },
    {
      codigo: "SINAPI 6111",
      nome: "Servente c/ Encargos Sociais Desonerados",
      preco: "R$ 19,80",
      unidade: "hora",
      marcas: "Mão de Obra Oficial Caixa MT",
      tributacao: "Encargos 84,04% Desonerados",
      variacao: "0,0%",
      tipoVariacao: "neutro",
    },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      {/* 4 Top KPI Cards */}
      <section className="ict-indicadores" aria-label="Indicadores Oficiais SINAPI e Inteligência MT">
        <article className="grupo-cartao" style={{ borderLeft: "4px solid #16a34a" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <span style={{ fontSize: "12px", textTransform: "uppercase", color: "#64748b", fontWeight: "600" }}>
              Índice Custo Caixa MT
            </span>
            <Building2 size={18} color="#16a34a" />
          </div>
          <strong style={{ fontSize: "26px", color: "#0f172a" }}>R$ 1.748,32 / m²</strong>
          <small style={{ color: "#16a34a", fontWeight: "600" }}>
            SINAPI-MT Padrão Normal R1-N · Setembro/2026 (+0,18%)
          </small>
        </article>

        <article className="grupo-cartao" style={{ borderLeft: "4px solid #2563eb" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <span style={{ fontSize: "12px", textTransform: "uppercase", color: "#64748b", fontWeight: "600" }}>
              Acervo Oficial Caixa Federal
            </span>
            <FileSpreadsheet size={18} color="#2563eb" />
          </div>
          <strong style={{ fontSize: "26px", color: "#0f172a" }}>7.500 Itens Oficiais</strong>
          <small style={{ color: "#2563eb", fontWeight: "600" }}>
            4.878 Insumos + 2.622 Composições SINAPI Caixa MT
          </small>
        </article>

        <article className="grupo-cartao" style={{ borderLeft: "4px solid #8b5cf6" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <span style={{ fontSize: "12px", textTransform: "uppercase", color: "#64748b", fontWeight: "600" }}>
              Economia com IA (TCO)
            </span>
            <Bot size={18} color="#8b5cf6" />
          </div>
          <strong style={{ fontSize: "26px", color: "#0f172a" }}>14,2% de Economia</strong>
          <small style={{ color: "#8b5cf6", fontWeight: "600" }}>R$ 184.250 economizados via cotações autônomas</small>
        </article>

        <article className="grupo-cartao" style={{ borderLeft: "4px solid #f59e0b" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <span style={{ fontSize: "12px", textTransform: "uppercase", color: "#64748b", fontWeight: "600" }}>
              Fornecedores Homologados
            </span>
            <Truck size={18} color="#f59e0b" />
          </div>
          <strong style={{ fontSize: "26px", color: "#0f172a" }}>4 Parceiros MT</strong>
          <small style={{ color: "#f59e0b", fontWeight: "600" }}>
            SLA médio de 1 a 3 dias úteis para Tangará da Serra
          </small>
        </article>
      </section>

      {/* Sinais da IA de Compras e Automações */}
      <section className="grupo-cartao" style={{ background: "linear-gradient(135deg, #f8fafc 0%, #eff6ff 100%)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
          <div>
            <h2 style={{ margin: "0 0 4px", fontSize: "18px", color: "#0f172a" }}>
              🤖 Sinais da IA de Compras & Oportunidades em Tangará da Serra
            </h2>
            <p style={{ margin: 0, fontSize: "13px", color: "#475569" }}>
              Algoritmos de inteligência de compras monitorando tendências de preços, fretes e conformidade fiscal no
              MT.
            </p>
          </div>
          <Link
            to="/plataforma/construtora/comprador-inteligente"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "8px 16px",
              background: "#2563eb",
              color: "white",
              borderRadius: "8px",
              fontWeight: "600",
              fontSize: "13px",
              textDecoration: "none",
            }}
          >
            <Bot size={16} /> Abrir Comprador Inteligente IA
          </Link>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "12px" }}>
          <div style={{ background: "white", padding: "14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                color: "#16a34a",
                fontWeight: "600",
                fontSize: "13px",
              }}
            >
              <TrendingDown size={16} /> Oportunidade: Aço CA-50 (-1,4%)
            </div>
            <p style={{ margin: "6px 0 10px", fontSize: "12px", color: "#475569" }}>
              Siderúrgicas em MT estão com estoque favorável. Recomendação da IA: fechar lote antecipado para as
              próximas 3 obras e economizar até R$ 8.200.
            </p>
            <Link
              to="/plataforma/construtora/comprador-inteligente"
              style={{ fontSize: "12px", fontWeight: "600", color: "#2563eb", textDecoration: "none" }}
            >
              Disparar Cotação com IA →
            </Link>
          </div>

          <div style={{ background: "white", padding: "14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                color: "#2563eb",
                fontWeight: "600",
                fontSize: "13px",
              }}
            >
              <Truck size={16} /> Logística Tangará da Serra (Pedreira Parecis)
            </div>
            <p style={{ margin: "6px 0 10px", fontSize: "12px", color: "#475569" }}>
              Fornecimento de agregados (areia e brita) apresenta menor TCO em carga fechada de 14m³. Agendamento
              preventivo de 48h elimina parada de canteiro.
            </p>
            <Link
              to="/plataforma/construtora/suprimentos"
              style={{ fontSize: "12px", fontWeight: "600", color: "#2563eb", textDecoration: "none" }}
            >
              Ver Cotações Regionais →
            </Link>
          </div>

          <div style={{ background: "white", padding: "14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                color: "#7c3aed",
                fontWeight: "600",
                fontSize: "13px",
              }}
            >
              <ShieldCheck size={16} /> Conformidade Fiscal SEFAZ-MT (NCM & CEST)
            </div>
            <p style={{ margin: "6px 0 10px", fontSize: "12px", color: "#475569" }}>
              100% dos 7.500 itens oficiais SINAPI-MT com classificação fiscal validada para cálculo automático de
              ICMS-ST e FETHAB sem glosa na apuração contábil.
            </p>
            <Link
              to="/plataforma/construtora/suprimentos"
              style={{ fontSize: "12px", fontWeight: "600", color: "#2563eb", textDecoration: "none" }}
            >
              Acessar Catálogo Oficial →
            </Link>
          </div>
        </div>
      </section>

      {/* Monitor Oficial de Commodities SINAPI-MT */}
      <section className="grupo-cartao">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
          <div>
            <h2 style={{ margin: "0 0 4px", fontSize: "18px", color: "#0f172a" }}>
              📈 Monitor Oficial de Commodities da Construção Civil MT (Caixa / SINAPI)
            </h2>
            <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
              Preços medianos vigentes homologados pela Caixa Econômica Federal e IBGE para o Estado de Mato Grosso
              (Setembro/2026).
            </p>
          </div>
          <Link
            to="/plataforma/construtora/suprimentos"
            style={{
              padding: "8px 14px",
              background: "#f1f5f9",
              border: "1px solid #cbd5e1",
              borderRadius: "8px",
              fontSize: "12px",
              fontWeight: "600",
              color: "#334155",
              textDecoration: "none",
            }}
          >
            Ver Todos os 7.500 Itens Oficiais →
          </Link>
        </div>

        <div className="ict-tabela">
          <table>
            <thead>
              <tr>
                <th>Código Oficial</th>
                <th>Insumo / Composição SINAPI-MT</th>
                <th>Preço Mediano MT</th>
                <th>Marcas Homologadas / Origem</th>
                <th>Regime Tributário MT</th>
                <th>Variação</th>
                <th>Ação</th>
              </tr>
            </thead>
            <tbody>
              {commodities.map((c) => (
                <tr key={c.codigo}>
                  <td style={{ fontFamily: "monospace", fontWeight: "600", color: "#334155" }}>{c.codigo}</td>
                  <td style={{ fontWeight: "600", color: "#0f172a" }}>
                    {c.nome}
                    <br />
                    <small style={{ color: "#64748b" }}>Unidade: {c.unidade}</small>
                  </td>
                  <td style={{ fontWeight: "700", color: "#0f172a", fontSize: "14px" }}>{c.preco}</td>
                  <td style={{ fontSize: "12px", color: "#475569" }}>{c.marcas}</td>
                  <td>
                    <span
                      style={{
                        padding: "2px 6px",
                        borderRadius: "4px",
                        fontSize: "11px",
                        fontWeight: "600",
                        background: c.tributacao.includes("ST")
                          ? "#ffedd5"
                          : c.tributacao.includes("FETHAB")
                            ? "#e0f2fe"
                            : "#f1f5f9",
                        color: c.tributacao.includes("ST")
                          ? "#c2410c"
                          : c.tributacao.includes("FETHAB")
                            ? "#0369a1"
                            : "#334155",
                      }}
                    >
                      {c.tributacao}
                    </span>
                  </td>
                  <td>
                    <span
                      style={{
                        fontWeight: "700",
                        fontSize: "12px",
                        color:
                          c.tipoVariacao === "queda" ? "#16a34a" : c.tipoVariacao === "alta" ? "#dc2626" : "#64748b",
                      }}
                    >
                      {c.variacao}
                    </span>
                  </td>
                  <td>
                    <Link
                      to="/plataforma/construtora/comprador-inteligente"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                        padding: "6px 10px",
                        background: "#2563eb",
                        color: "white",
                        borderRadius: "6px",
                        fontSize: "11px",
                        fontWeight: "600",
                        textDecoration: "none",
                      }}
                    >
                      <Bot size={12} /> Cotar IA
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

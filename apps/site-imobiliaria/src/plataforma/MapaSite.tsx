import { Component, lazy, type ReactNode, Suspense, useCallback, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api, type Entradas, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";
import "./mapa-site.css";
import IndicadoresMapa, { dinheiroMapa } from "./IndicadoresMapa";
import type { CamadaMapa } from "./mapa-site-tipos";

type Tipo = Entradas["admin"]["plataforma"]["mapaSite"]["tipo"];
const TIPOS: { valor: NonNullable<Tipo>; nome: string }[] = [
  ["casa", "Casa"],
  ["casa_condominio", "Casa em condomínio"],
  ["sobrado", "Sobrado"],
  ["apartamento", "Apartamento"],
  ["kitnet", "Kitnet"],
  ["terreno", "Terreno"],
  ["sala_comercial", "Sala comercial"],
  ["predio_comercial", "Prédio comercial"],
  ["barracao", "Galpão"],
  ["chacara", "Chácara"],
  ["fazenda", "Fazenda"],
  ["sitio", "Sítio"],
  ["outro", "Outros"],
].map(([valor, nome]) => ({ valor: valor as NonNullable<Tipo>, nome: nome! }));
const MapaCalor = lazy(() => import("./MapaCalor"));
const CAMADAS: { chave: CamadaMapa; nome: string; unidade: string }[] = [
  { chave: "contratosConfirmados", nome: "Vendas confirmadas", unidade: "contratos próprios confirmados no período" },
  { chave: "ofertas", nome: "Oferta atual", unidade: "imóveis" },
  { chave: "buscas", nome: "Interesse por bairro", unidade: "incidências de busca" },
  { chave: "semResultado", nome: "Buscas sem resultado", unidade: "incidências sem resultado" },
  { chave: "pedidos", nome: "Pedidos", unidade: "pedidos no período" },
  { chave: "novasPublicacoes", nome: "Novas publicações", unidade: "publicações do estoque atual no período" },
  {
    chave: "visualizacoesAcumuladas",
    nome: "Visualizações acumuladas",
    unidade: "visualizações acumuladas, sem recorte por data",
  },
  { chave: "precoVendaMediano", nome: "Preço de venda", unidade: "reais de preço mediano anunciado de venda" },
  { chave: "precoAluguelMediano", nome: "Preço de locação", unidade: "reais de preço mediano anunciado por mês" },
];

class ProtecaoMapa extends Component<{ children: ReactNode }, { falhou: boolean }> {
  state = { falhou: false };
  static getDerivedStateFromError() {
    return { falhou: true };
  }
  render() {
    return this.state.falhou ? (
      <p role="alert">Não foi possível abrir o mapa interativo. Os dados continuam disponíveis na lista de bairros.</p>
    ) : (
      this.props.children
    );
  }
}

export default function MapaSite({ dias }: { dias: number }) {
  const [finalidade, setFinalidade] = useState<"venda" | "aluguel" | undefined>(),
    [tipo, setTipo] = useState<Tipo>();
  const [tipos, setTipos] = useState<NonNullable<Tipo>[]>([]);
  const [janela, setJanela] = useState(0);
  const [inicio, setInicio] = useState(""),
    [fim, setFim] = useState("");
  const [precoMin, setPrecoMin] = useState(""),
    [precoMax, setPrecoMax] = useState(""),
    [quartos, setQuartos] = useState("");
  const [avancado, setAvancado] = useState<{
    inicio?: string;
    fim?: string;
    precoMin?: number;
    precoMax?: number;
    quartosMin?: number;
  }>({});
  const [erroFiltro, setErroFiltro] = useState("");
  const [mostrarCalor, setMostrarCalor] = useState(true),
    [mostrarOferta, setMostrarOferta] = useState(true),
    [mostrarDemanda, setMostrarDemanda] = useState(true);
  const [ordem, setOrdem] = useState<"ofertas" | "buscas" | "semResultado" | "novasPublicacoes" | "bairro">("buscas");
  const r = useCarregar(
    () =>
      api.imobiliaria.admin.plataforma.mapaSite.query({
        site: SITE,
        dias: janela || dias,
        finalidade,
        tipo,
        tipos,
        ...avancado,
      }),
    [dias, finalidade, tipo, tipos, janela, avancado],
  );
  const [aberto, setAberto] = useState(false),
    [camada, setCamada] = useState<CamadaMapa>("ofertas"),
    [raio, setRaio] = useState(45),
    [termo, setTermo] = useState(""),
    [faltas, setFaltas] = useState(false),
    [selecionada, setSelecionada] = useState("");
  const selecionar = useCallback((chave: string) => setSelecionada(chave), []);
  const regioes = useMemo(
    () =>
      (r.dados?.regioes ?? [])
        .filter(
          (x) =>
            (!faltas || (x.ofertas === 0 && x.buscas > 0)) &&
            x.bairro
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "")
              .toLowerCase()
              .includes(
                termo
                  .normalize("NFD")
                  .replace(/[\u0300-\u036f]/g, "")
                  .toLowerCase(),
              ),
        )
        .sort((a, b) =>
          ordem === "bairro"
            ? a.bairro.localeCompare(b.bairro, "pt-BR")
            : b[ordem] - a[ordem] || a.bairro.localeCompare(b.bairro, "pt-BR"),
        ),
    [r.dados, termo, faltas, ordem],
  );
  const detalhe = regioes.find((x) => x.chave === selecionada);
  const meta = CAMADAS.find((c) => c.chave === camada)!;
  return (
    <section className="plat-painel mapa-site" aria-label="Análise territorial do site">
      <header className="plat-painel-topo">
        <div>
          <h2 id="mapa-site-titulo">Mapa de calor de Tangará da Serra</h2>
          <p>Oferta e interesse por região do imóvel. A origem geográfica dos visitantes ainda não é coletada.</p>
        </div>
        <button
          type="button"
          className="plat-botao sec"
          aria-expanded={aberto}
          aria-controls="mapa-site-corpo"
          onClick={() => setAberto(!aberto)}
        >
          {aberto ? "Recolher mapa territorial" : "Abrir mapa territorial"}
        </button>
      </header>
      {aberto && (
        <div id="mapa-site-corpo" className="plat-painel-corpo">
          <div className="mapa-site-filtros">
            <label>
              Finalidade do mapa
              <select
                value={finalidade ?? ""}
                onChange={(e) => {
                  setFinalidade((e.target.value as typeof finalidade) || undefined);
                  setAvancado((a) => ({ ...a, precoMin: undefined, precoMax: undefined }));
                  setPrecoMin("");
                  setPrecoMax("");
                  setSelecionada("");
                }}
              >
                <option value="">Venda e locação</option>
                <option value="venda">Venda</option>
                <option value="aluguel">Locação</option>
              </select>
            </label>
            <label>
              Tipo de imóvel no mapa
              <select
                value={tipo ?? ""}
                onChange={(e) => {
                  setTipo((e.target.value as Tipo) || undefined);
                  setTipos([]);
                  setSelecionada("");
                }}
              >
                <option value="">Todos os tipos</option>
                <option value="casa">Casa</option>
                <option value="casa_condominio">Casa em condomínio</option>
                <option value="sobrado">Sobrado</option>
                <option value="apartamento">Apartamento</option>
                <option value="kitnet">Kitnet</option>
                <option value="terreno">Terreno</option>
                <option value="sala_comercial">Sala comercial</option>
                <option value="predio_comercial">Prédio</option>
                <option value="barracao">Galpão</option>
                <option value="chacara">Chácara</option>
                <option value="fazenda">Fazenda</option>
                <option value="sitio">Sítio</option>
                <option value="outro">Outros</option>
              </select>
            </label>
            <label>
              Buscar bairro no mapa
              <input type="search" value={termo} onChange={(e) => setTermo(e.target.value)} />
            </label>
            <label className="mapa-site-check">
              <input type="checkbox" checked={faltas} onChange={(e) => setFaltas(e.target.checked)} />
              Somente bairros com procura e sem oferta
            </label>
          </div>
          <details className="mapa-site-ranking">
            <summary>Combinar vários tipos de imóveis ({tipos.length || (tipo ? 1 : 0)} selecionados)</summary>
            <fieldset className="mapa-site-tipos">
              <legend>Tipos incluídos no mapa</legend>
              {TIPOS.map((t) => (
                <label className="mapa-site-check" key={t.valor}>
                  <input
                    type="checkbox"
                    checked={tipos.includes(t.valor) || tipo === t.valor}
                    onChange={(e) => {
                      const atuais = tipos.length ? tipos : tipo ? [tipo] : [];
                      setTipos(
                        e.target.checked ? [...new Set([...atuais, t.valor])] : atuais.filter((x) => x !== t.valor),
                      );
                      setTipo(undefined);
                      setSelecionada("");
                    }}
                  />
                  {t.nome}
                </label>
              ))}
              <button
                type="button"
                className="plat-botao sec"
                onClick={() => {
                  setTipo(undefined);
                  setTipos([]);
                }}
              >
                Todos os tipos
              </button>
            </fieldset>
          </details>
          <details className="mapa-site-ranking">
            <summary>Período, preço e características</summary>
            <form
              className="mapa-site-filtros"
              onSubmit={(e) => {
                e.preventDefault();
                setErroFiltro("");
                if ((precoMin || precoMax) && !finalidade) {
                  setErroFiltro("Selecione venda ou locação para filtrar por preço.");
                  return;
                }
                if (precoMin && precoMax && Number(precoMin) > Number(precoMax)) {
                  setErroFiltro("O preço mínimo deve ser menor ou igual ao máximo.");
                  return;
                }
                if (Boolean(inicio) !== Boolean(fim)) {
                  setErroFiltro("Informe as duas datas do período.");
                  return;
                }
                setAvancado({
                  inicio: inicio || undefined,
                  fim: fim || undefined,
                  precoMin: precoMin ? Number(precoMin) : undefined,
                  precoMax: precoMax ? Number(precoMax) : undefined,
                  quartosMin: quartos ? Number(quartos) : undefined,
                });
                setSelecionada("");
              }}
            >
              <label>
                Período do mapa
                <select
                  aria-label="Período do mapa"
                  value={janela}
                  onChange={(e) => {
                    setJanela(Number(e.target.value));
                    setInicio("");
                    setFim("");
                    setAvancado((a) => ({ ...a, inicio: undefined, fim: undefined }));
                  }}
                >
                  <option value="0">Da tela · {dias} dias</option>
                  <option value="7">7 dias</option>
                  <option value="30">30 dias</option>
                  <option value="90">90 dias</option>
                  <option value="180">180 dias</option>
                </select>
              </label>
              <label>
                Data inicial (UTC)
                <input type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} />
              </label>
              <label>
                Data final (UTC)
                <input type="date" value={fim} onChange={(e) => setFim(e.target.value)} />
              </label>
              <label>
                Preço mínimo anunciado (R$)
                <input type="number" min="0" step="1" value={precoMin} onChange={(e) => setPrecoMin(e.target.value)} />
              </label>
              <label>
                Preço máximo anunciado (R$)
                <input type="number" min="0" step="1" value={precoMax} onChange={(e) => setPrecoMax(e.target.value)} />
              </label>
              <label>
                Quartos mínimos
                <input
                  type="number"
                  min="0"
                  max="50"
                  step="1"
                  value={quartos}
                  onChange={(e) => setQuartos(e.target.value)}
                />
              </label>
              <button type="submit" className="plat-botao">
                Aplicar período e faixa
              </button>
              <button
                type="button"
                className="plat-botao sec"
                onClick={() => {
                  setInicio("");
                  setFim("");
                  setPrecoMin("");
                  setPrecoMax("");
                  setQuartos("");
                  setJanela(0);
                  setAvancado({});
                  setErroFiltro("");
                }}
              >
                Limpar período e faixa
              </button>
            </form>
          </details>
          {erroFiltro && <p role="alert">{erroFiltro}</p>}
          {r.erro ? (
            <Erro mensagem={r.erro} tentar={r.recarregar} />
          ) : !r.dados ? (
            <Carregando />
          ) : (
            <>
              <div className="mapa-site-cobertura" role="status">
                <span>
                  <strong>{r.dados.bairrosComCentro}</strong> bairros com referência espacial
                </span>
                <span>
                  <strong>{r.dados.bairrosSemCentro}</strong> sem localização
                </span>
                <span>
                  <strong>{r.dados.buscasLocalizadasPorBairro}</strong> buscas com bairro/cidade
                </span>
              </div>
              <fieldset className="mapa-site-camadas">
                <legend>Camada do calor</legend>
                {CAMADAS.map((c) => (
                  <button
                    key={c.chave}
                    className="plat-botao sec"
                    type="button"
                    aria-pressed={camada === c.chave}
                    disabled={
                      (c.chave === "pedidos" && !r.dados?.pedidosDisponiveis) ||
                      (c.chave === "contratosConfirmados" && !r.dados?.vendasDisponiveis)
                    }
                    onClick={() => setCamada(c.chave)}
                  >
                    {c.nome}
                  </button>
                ))}
              </fieldset>
              <fieldset className="mapa-site-tipos">
                <legend>Mostrar no mapa</legend>
                <label className="mapa-site-check">
                  <input type="checkbox" checked={mostrarCalor} onChange={(e) => setMostrarCalor(e.target.checked)} />
                  Calor
                </label>
                <label className="mapa-site-check">
                  <input type="checkbox" checked={mostrarOferta} onChange={(e) => setMostrarOferta(e.target.checked)} />
                  Oferta · pontos verdes
                </label>
                <label className="mapa-site-check">
                  <input
                    type="checkbox"
                    checked={mostrarDemanda}
                    onChange={(e) => setMostrarDemanda(e.target.checked)}
                  />
                  Demanda · círculos laranja
                </label>
              </fieldset>
              <div className="mapa-site-legenda">
                <span aria-hidden="true" className="mapa-site-gradiente" />
                <span>
                  Menor → maior intensidade relativa de {meta.unidade}. Máximo:{" "}
                  {Math.max(0, ...regioes.filter((x) => x.centro).map((x) => x[camada] ?? 0))}. Escala recalculada no
                  recorte.
                </span>
                <label>
                  Raio do calor{" "}
                  <input
                    type="range"
                    min="20"
                    max="80"
                    value={raio}
                    onChange={(e) => setRaio(Number(e.target.value))}
                  />
                  <output>{raio}px</output>
                </label>
              </div>
              <ProtecaoMapa>
                <Suspense fallback={<Carregando texto="Preparando mapa interativo…" />}>
                  <MapaCalor
                    regioes={regioes}
                    camada={camada}
                    raio={raio}
                    selecionada={selecionada}
                    selecionar={selecionar}
                    mostrarCalor={mostrarCalor}
                    mostrarOferta={mostrarOferta}
                    mostrarDemanda={mostrarDemanda}
                  />
                </Suspense>
              </ProtecaoMapa>
              {!regioes.some((x) => x.centro && (x[camada] ?? 0) > 0) && (
                <p role="status">
                  Não há pontos localizados para esta camada e estes filtros. Consulte os bairros abaixo ou escolha
                  outra camada.
                </p>
              )}
              {detalhe && (
                <p role="status">
                  <a href="#mapa-site-detalhes">Ver detalhes de {detalhe.bairro}</a>
                </p>
              )}
              <p className="mapa-site-nota">
                {r.dados.referencia} Oferta é atual; buscas e pedidos correspondem ao período aplicado. Uma busca pode
                mencionar vários bairros: as incidências por bairro não são visitantes únicos.
              </p>
              <p className="mapa-site-nota">
                {r.dados.buscasSemRegiao} buscas amplas ou sem recorte suficiente ficaram fora do calor;{" "}
                {r.dados.ofertasSemReferencia} imóveis sem referência espacial.{" "}
                {r.dados.pedidosDisponiveis
                  ? `${r.dados.pedidosSemRegiao} pedidos sem imóvel/região elegível.`
                  : "Pedidos indisponíveis para este perfil."}
              </p>
              <IndicadoresMapa dados={r.dados} />
              <p className="mapa-site-nota">
                Os indicadores gerais seguem os filtros de tipo, finalidade, período, preço e quartos. A busca por
                bairro e a opção de falta de oferta restringem o mapa e a lista abaixo.
              </p>
              <p className="mapa-site-nota">
                Período aplicado (UTC): {new Date(r.dados.desde).toLocaleDateString("pt-BR", { timeZone: "UTC" })} a{" "}
                {new Date(r.dados.ate).toLocaleDateString("pt-BR", { timeZone: "UTC" })}. Estoque e preços são atuais.
                Datas e faixas só mudam ao aplicar.
              </p>
              <label className="mapa-site-ordenar">
                Ordenar bairros por
                <select
                  aria-label="Ordenar bairros por"
                  value={ordem}
                  onChange={(e) => setOrdem(e.target.value as typeof ordem)}
                >
                  <option value="buscas">Maior procura</option>
                  <option value="ofertas">Maior oferta</option>
                  <option value="semResultado">Buscas sem resultado</option>
                  <option value="novasPublicacoes">Novas publicações</option>
                  <option value="bairro">Nome do bairro</option>
                </select>
              </label>
              <div className="mapa-site-conteudo">
                <section className="mapa-site-lista" aria-label="Bairros do mapa">
                  {regioes.length ? (
                    regioes.map((x) => (
                      <button
                        key={x.chave}
                        type="button"
                        aria-pressed={selecionada === x.chave}
                        onClick={() => selecionar(x.chave)}
                      >
                        <strong>{x.bairro}</strong>
                        <span>
                          {x.ofertas} imóveis · {x.buscas} buscas · {x.semResultado} sem resultado
                        </span>
                        <small>
                          {x.centro ? "Centro aproximado disponível" : "Sem localização · aparece somente nesta lista"}
                        </small>
                      </button>
                    ))
                  ) : (
                    <p>Nenhum bairro atende a estes filtros.</p>
                  )}
                </section>
                <section
                  id="mapa-site-detalhes"
                  tabIndex={-1}
                  className="mapa-site-detalhe"
                  aria-label="Detalhes do bairro"
                  aria-live="polite"
                >
                  {detalhe ? (
                    <>
                      <h3>{detalhe.bairro}</h3>
                      <dl>
                        <div>
                          <dt>Contratos próprios confirmados no período</dt>
                          <dd>{detalhe.contratosConfirmados ?? "Indisponível para este perfil/fonte"}</dd>
                        </div>
                        <div>
                          <dt>Imóveis distintos em contratos confirmados</dt>
                          <dd>{detalhe.imoveisVendidos ?? "Indisponível"}</dd>
                        </div>
                        {detalhe.valorConfirmadoCentavos !== null && (
                          <div>
                            <dt>Valor dos contratos confirmados</dt>
                            <dd>{dinheiroMapa(detalhe.valorConfirmadoCentavos / 100)}</dd>
                          </div>
                        )}
                        <div>
                          <dt>Oferta atual</dt>
                          <dd>{detalhe.ofertas} imóveis</dd>
                        </div>
                        <div>
                          <dt>Interesse registrado</dt>
                          <dd>{detalhe.buscas} incidências de busca</dd>
                        </div>
                        <div>
                          <dt>Sem resultado na busca</dt>
                          <dd>{detalhe.semResultado}</dd>
                        </div>
                        <div>
                          <dt>Pedidos no período</dt>
                          <dd>{detalhe.pedidos ?? "Sem permissão de consulta"}</dd>
                        </div>
                        <div>
                          <dt>Novas publicações do estoque no período</dt>
                          <dd>{detalhe.novasPublicacoes}</dd>
                        </div>
                        <div>
                          <dt>Visualizações acumuladas do estoque</dt>
                          <dd>{detalhe.visualizacoesAcumuladas}</dd>
                        </div>
                        <div>
                          <dt>Mediana anunciada de venda</dt>
                          <dd>{dinheiroMapa(detalhe.precoVendaMediano)}</dd>
                        </div>
                        <div>
                          <dt>Mediana anunciada mensal de locação</dt>
                          <dd>{dinheiroMapa(detalhe.precoAluguelMediano)}</dd>
                        </div>
                        <div>
                          <dt>Incidências de procura por oferta atual</dt>
                          <dd>
                            {detalhe.ofertas
                              ? (detalhe.buscas / detalhe.ofertas).toLocaleString("pt-BR", { maximumFractionDigits: 2 })
                              : "Sem oferta para comparar"}
                          </dd>
                        </div>
                      </dl>
                      <p className="mapa-site-nota">
                        Procura por oferta compara incidências do período com estoque atual; não é taxa de conversão nem
                        previsão de venda.
                      </p>
                      <p>
                        {detalhe.ofertas === 0 && detalhe.buscas > 0
                          ? "Oportunidade de captação: há procura registrada sem oferta atual neste recorte."
                          : "Compare o interesse com o acervo e acompanhe o atendimento dos pedidos."}
                      </p>
                      <p>
                        Referência geográfica:{" "}
                        {detalhe.fonteCentroUrl ? (
                          <a href={detalhe.fonteCentroUrl} target="_blank" rel="noreferrer">
                            {detalhe.fonteCentro}
                          </a>
                        ) : (
                          (detalhe.fonteCentro ?? "Sem localização confirmada")
                        )}
                        . Posição aproximada do bairro.
                      </p>
                      <h4>Critérios de procura mais registrados</h4>
                      {detalhe.criterios.length ? (
                        <ul>
                          {detalhe.criterios.map((c) => (
                            <li key={`${c.finalidade}:${c.tipos.join(",")}:${c.precoMin}:${c.precoMax}`}>
                              {c.buscas} busca(s) ·{" "}
                              {c.finalidade === "aluguel" ? "locação" : (c.finalidade ?? "finalidade não informada")} ·{" "}
                              {c.tipos.length ? c.tipos.join(", ").replaceAll("_", " ") : "tipo não informado"}
                              {c.precoMin !== null
                                ? ` · a partir de ${c.precoMin.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}`
                                : ""}
                              {c.precoMax !== null
                                ? ` · até ${c.precoMax.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}`
                                : ""}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p>Ainda não há critérios de busca registrados para este bairro e recorte.</p>
                      )}
                      <h4>
                        Amostra do acervo ({detalhe.imoveis.length} de {detalhe.ofertas})
                      </h4>
                      {detalhe.imoveis.map((i) => (
                        <p key={i.id}>
                          <Link to={`/plataforma/imoveis/${i.id}`}>
                            {i.codigo} · {i.titulo}
                          </Link>
                        </p>
                      ))}
                      <Link
                        className="plat-botao sec"
                        to={`/plataforma/imoveis?q=${encodeURIComponent(detalhe.bairro)}`}
                      >
                        Abrir acervo do bairro
                      </Link>
                    </>
                  ) : (
                    <p>Selecione um bairro na lista ou um ponto no mapa para ver os detalhes e as oportunidades.</p>
                  )}
                </section>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}

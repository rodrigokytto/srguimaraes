import { Component, lazy, type ReactNode, Suspense, useCallback, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api, type Entradas, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";
import "./mapa-site.css";
import type { CamadaMapa } from "./mapa-site-tipos";

type Tipo = Entradas["admin"]["plataforma"]["mapaSite"]["tipo"];
const MapaCalor = lazy(() => import("./MapaCalor"));
const CAMADAS: { chave: CamadaMapa; nome: string; unidade: string }[] = [
  { chave: "ofertas", nome: "Oferta atual", unidade: "imóveis" },
  { chave: "buscas", nome: "Interesse por bairro", unidade: "incidências de busca" },
  { chave: "semResultado", nome: "Buscas sem resultado", unidade: "incidências sem resultado" },
  { chave: "pedidos", nome: "Pedidos", unidade: "pedidos no período" },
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
  const r = useCarregar(
    () => api.imobiliaria.admin.plataforma.mapaSite.query({ site: SITE, dias, finalidade, tipo }),
    [dias, finalidade, tipo],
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
      (r.dados?.regioes ?? []).filter(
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
      ),
    [r.dados, termo, faltas],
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
                    disabled={c.chave === "pedidos" && !r.dados?.pedidosDisponiveis}
                    onClick={() => setCamada(c.chave)}
                  >
                    {c.nome}
                  </button>
                ))}
              </fieldset>
              <div className="mapa-site-legenda">
                <span aria-hidden="true" className="mapa-site-gradiente" />
                <span>
                  Menor → maior concentração relativa de {meta.unidade}. Máximo:{" "}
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
                {r.dados.referencia} Oferta é atual; buscas e pedidos correspondem aos {dias} dias selecionados. Uma
                busca pode mencionar vários bairros: as incidências por bairro não são visitantes únicos.
              </p>
              <p className="mapa-site-nota">
                {r.dados.buscasSemRegiao} buscas amplas ou sem recorte suficiente ficaram fora do calor;{" "}
                {r.dados.ofertasSemReferencia} imóveis sem referência espacial.{" "}
                {r.dados.pedidosDisponiveis
                  ? `${r.dados.pedidosSemRegiao} pedidos sem imóvel/região elegível.`
                  : "Pedidos indisponíveis para este perfil."}
              </p>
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
                      </dl>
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

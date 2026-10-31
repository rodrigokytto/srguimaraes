import { ExternalLink } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { api, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { ConciliacaoAcervo } from "./ConciliacaoAcervo";
import { AvisoTeste, BotaoTodos, Carregando, Erro, milhoes, numero, Painel, quando, usePaineis } from "./comum";
import MapaSite from "./MapaSite";

const PERIODOS = [7, 30, 90] as const;
const GRUPOS_ETAPA: Record<string, string> = {
  "Pedidos (visita, proposta, contato)": "pedidos",
  "Visitas agendadas": "visitas",
  Propostas: "propostas",
  "Negócios fechados": "ganhos",
};

export function SitePortais() {
  const [dias, setDias] = useState<(typeof PERIODOS)[number]>(30);
  const r = useCarregar(() => api.imobiliaria.admin.plataforma.site.query({ site: SITE, dias }), [dias]);
  const paineis = usePaineis("site", ["procura", "qualidade", "mercado", "funil", "portais", "vistos"]);

  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando />;
  const d = r.dados;
  const maxOferta = Math.max(1, ...d.procura.map((p) => p.oferta));
  const maxItem = Math.max(1, ...d.resumo.itens.map((i) => i.quantidade));
  const topoFunil = Math.max(1, ...d.funil.map((f) => f.quantidade));

  return (
    <>
      <header className="plat-topo">
        <div>
          <h1>Site e portais</h1>
          <p>
            O que as pessoas procuram no site, o que o acervo oferece e o que falta para vender mais. Tudo calculado com
            o acervo e as buscas reais.
          </p>
        </div>
        <div className="plat-acoes">
          <fieldset className="plat-filtros" aria-label="Período">
            {PERIODOS.map((p) => (
              <button key={p} type="button" aria-pressed={dias === p} onClick={() => setDias(p)}>
                {p} dias
              </button>
            ))}
          </fieldset>
          <a className="plat-botao" href="/" target="_blank" rel="noreferrer">
            <ExternalLink aria-hidden="true" /> Abrir o site
          </a>
          <Link className="plat-botao sec" to={`/plataforma/funil?dias=${dias}`}>
            Operar pedidos
          </Link>
          <BotaoTodos paineis={paineis} />
        </div>
      </header>
      <AvisoTeste />
      <p>
        Eventos de {new Date(d.periodo.desde).toLocaleString("pt-BR")} a{" "}
        {new Date(d.periodo.ate).toLocaleString("pt-BR")}. Estoque consultado em{" "}
        {new Date(d.consultadoEm).toLocaleString("pt-BR")}.
      </p>
      <MapaSite dias={dias} />

      <section aria-label="Números do site" className="plat-numeros">
        <div className="plat-numero">
          <span>Imóveis no site</span>
          <strong>{numero(d.resumo.total)}</strong>
          <small>
            {d.resumo.venda} venda · {d.resumo.aluguel} locação
          </small>
        </div>
        <div className="plat-numero">
          <span>Buscas em {d.dias} dias</span>
          <strong>{numero(d.buscas.total)}</strong>
          <small>
            {d.buscas.escritas} escritas · {d.buscas.semResultado} sem resultado
          </small>
        </div>
        <div className="plat-numero">
          <span>Abaixo da mediana anunciada</span>
          <strong>{d.resumo.abaixoDoBairro}</strong>
          <small>de {d.resumo.comComparacao} com comparação</small>
        </div>
        <div className="plat-numero">
          <span>No feed dos portais</span>
          <strong>{d.portais.noFeed}</strong>
          <small>{d.portais.foraDoFeed.length} fora por falta de foto ou texto</small>
        </div>
      </section>
      <ConciliacaoAcervo dados={d.resumo.conciliacao} />

      <Painel
        id="procura"
        titulo="Procura × oferta"
        sub="O que as pessoas buscaram e quantos imóveis atendem hoje."
        paineis={paineis}
      >
        {d.procura.length ? (
          <div className="plat-linhas">
            <div className="plat-linha cabeca">
              <span style={{ flex: "3 1 240px" }}>Busca</span>
              <span style={{ flex: "0 0 80px" }}>Vezes</span>
              <span style={{ flex: "1 1 160px" }}>Imóveis que atendem</span>
              <span style={{ flex: "2 1 220px" }}>O que fazer</span>
            </div>
            {d.procura.map((p) => (
              <div className="plat-linha" key={p.frase}>
                <span style={{ flex: "3 1 240px", minWidth: 0 }}>
                  “{p.frase}” <small style={{ color: "var(--p-texto3)" }}>· {quando(p.ultimaEm)}</small>
                </span>
                <span className="num" style={{ flex: "0 0 80px" }}>
                  {p.buscas}
                </span>
                <span style={{ flex: "1 1 160px", display: "flex", alignItems: "center", gap: 8 }}>
                  <strong className="num" style={{ width: 32 }}>
                    {p.oferta}
                  </strong>
                  <span className="plat-barra">
                    <span
                      className={p.situacao === "boa" ? "" : "laranja"}
                      style={{ width: `${Math.max(3, (p.oferta / maxOferta) * 100)}%` }}
                    />
                  </span>
                </span>
                <span
                  style={{
                    flex: "2 1 220px",
                    fontSize: 13,
                    color: p.situacao === "boa" ? "var(--p-texto2)" : "var(--p-alerta)",
                    fontWeight: p.situacao === "boa" ? 400 : 600,
                  }}
                >
                  {p.acao}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="plat-vazio">
            Ainda não há buscas neste período. Cada busca feita no site (escrita ou pelos filtros) aparece aqui,
            agrupada, com quantos imóveis atendem.
          </p>
        )}
      </Painel>

      <Painel
        id="qualidade"
        titulo="Qualidade do acervo"
        sub="Anúncios que perdem visitas por falta de foto, texto ou dado."
        paineis={paineis}
        acoes={
          <Link className="plat-botao sec peq" to="/plataforma/agentes">
            Ver sugestões
          </Link>
        }
      >
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: 10 }}>
          {d.problemas.map((p) => (
            <details key={p.chave} className="plat-sugestao">
              <summary
                style={{ cursor: "pointer", listStyle: "none", display: "flex", flexDirection: "column", gap: 8 }}
              >
                <span style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                  <strong>{p.nome}</strong>
                  <strong className="num" style={{ fontSize: 22 }}>
                    {p.quantidade}
                  </strong>
                </span>
                <span className="plat-barra">
                  <span
                    className="laranja"
                    style={{ width: `${(p.quantidade / Math.max(1, d.resumo.total)) * 100}%` }}
                  />
                </span>
                <span style={{ fontSize: 13, color: "var(--p-texto2)" }}>{p.porque}</span>
                <span style={{ fontSize: 13, color: "var(--p-verde-escuro)", fontWeight: 500 }}>{p.agente}</span>
              </summary>
              {p.exemplos.length > 0 && (
                <ul style={{ margin: "6px 0 0", paddingLeft: 18, fontSize: 13 }}>
                  {p.exemplos.map((e) => (
                    <li key={e.id}>
                      <Link to={`/plataforma/imoveis/${e.id}`}>{e.codigo}</Link> · {e.bairro}
                    </li>
                  ))}
                  {p.quantidade > p.exemplos.length && <li>e mais {p.quantidade - p.exemplos.length}</li>}
                </ul>
              )}
            </details>
          ))}
        </div>
      </Painel>

      <Painel
        id="mercado"
        titulo="Mercado e preço do m²"
        sub="Tipos, itens mais anunciados e comparação com o bairro."
        paineis={paineis}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="plat-chips">
            {d.resumo.tipos.map((t) => (
              <span key={t.tipo} style={{ fontFamily: "inherit", fontSize: 13 }}>
                {t.nome} <strong>{t.quantidade}</strong>
              </span>
            ))}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 20 }}>
            <div style={{ flex: "1 1 300px", minWidth: 0, display: "flex", flexDirection: "column", gap: 8 }}>
              <strong style={{ fontSize: 14 }}>Itens mais anunciados</strong>
              {d.resumo.itens.map((i) => (
                <div key={i.nome} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 14 }}>
                  <span style={{ flex: "0 0 150px" }}>{i.nome}</span>
                  <span className="plat-barra">
                    <span style={{ width: `${(i.quantidade / maxItem) * 100}%` }} />
                  </span>
                  <span className="num" style={{ flex: "0 0 36px", textAlign: "right" }}>
                    {i.quantidade}
                  </span>
                </div>
              ))}
            </div>
            <div
              style={{
                flex: "1 1 300px",
                minWidth: 0,
                background: "#f4f5f2",
                borderRadius: 10,
                padding: 14,
                display: "flex",
                flexDirection: "column",
                gap: 8,
                fontSize: 14,
              }}
            >
              <strong>Selo de preço no site</strong>
              <p style={{ margin: 0 }}>
                <strong>{d.resumo.abaixoDoBairro}</strong> imóveis estão 10% ou mais abaixo da mediana do m² do bairro e{" "}
                <strong>{d.resumo.acimaDoBairro}</strong> estão 20% ou mais acima (comparando com pelo menos 4
                parecidos). O site mostra o selo em cada anúncio.
              </p>
              <p style={{ margin: 0 }}>
                Valor anunciado à venda: <strong>{milhoes(d.resumo.valorAnunciado)}</strong> em {d.resumo.bairros}{" "}
                bairros. <strong>{d.resumo.ate400mil}</strong> imóveis custam até R$ 400 mil.
              </p>
            </div>
          </div>
        </div>
      </Painel>

      <Painel
        id="funil"
        titulo="Funil do site"
        sub={`Pedidos dos últimos ${d.dias} dias. Visualizações são acumuladas; buscas e visualizações são contagens independentes. Pedidos representam o estado atual, incluindo etapas posteriores. Não há taxa de conversão de pessoas sem uma jornada comum de eventos.`}
        paineis={paineis}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {d.funil.map((f) => (
            <div
              key={f.etapa}
              style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", fontSize: 14 }}
            >
              <span style={{ flex: "0 0 230px" }}>
                {GRUPOS_ETAPA[f.etapa] ? (
                  <Link
                    to={`/plataforma/funil?dias=${dias}&grupo=${GRUPOS_ETAPA[f.etapa]}`}
                    aria-label={`Abrir ${f.etapa.toLowerCase()} dos últimos ${dias} dias`}
                  >
                    {f.etapa}
                  </Link>
                ) : (
                  f.etapa
                )}
              </span>
              <span className="plat-barra alta" style={{ flex: "1 1 200px" }}>
                <span
                  style={{ width: `${f.quantidade ? Math.max(1, Math.sqrt(f.quantidade / topoFunil) * 100) : 0}%` }}
                />
              </span>
              <strong className="num" style={{ flex: "0 0 70px", textAlign: "right" }}>
                {numero(f.quantidade)}
              </strong>
              <small style={{ flex: "0 0 170px", color: "var(--p-texto3)" }}>{f.taxa ?? ""}</small>
            </div>
          ))}
        </div>
      </Painel>

      <Painel
        id="portais"
        titulo="Portais"
        sub="ZAP Imóveis, Viva Real e OLX leem o mesmo feed VRSync."
        paineis={paineis}
        acoes={
          <Link className="plat-botao sec peq" to="/plataforma/importar">
            Feed e importação
          </Link>
        }
      >
        <div className="plat-linhas">
          <div className="plat-linha">
            <span style={{ flex: "1 1 200px" }}>Endereço do feed</span>
            <span className="mono" style={{ flex: "3 1 300px", minWidth: 0, overflowWrap: "anywhere" }}>
              {d.portais.feed}?token=…
            </span>
          </div>
          <div className="plat-linha">
            <span style={{ flex: "1 1 200px" }}>Anúncios no feed</span>
            <strong className="num">{d.portais.noFeed}</strong>
            <small style={{ color: "var(--p-texto3)" }}>{d.portais.comAvisos} com avisos de área, foto ou preço</small>
          </div>
          {d.portais.foraDoFeed.slice(0, 12).map((f) => (
            <div className="plat-linha" key={f.codigo}>
              <span className="plat-etiqueta alerta">fora</span>
              <Link to={`/plataforma/imoveis?q=${encodeURIComponent(f.codigo)}`}>{f.codigo}</Link>
              <span style={{ flex: 1, minWidth: 0, fontSize: 13, color: "var(--p-texto2)" }}>{f.motivo}</span>
            </div>
          ))}
        </div>
      </Painel>

      <Painel
        id="vistos"
        titulo="Mais vistos"
        sub="Muita visita e nenhum pedido costuma ser preço, foto ou descrição."
        paineis={paineis}
      >
        {d.maisVistos.length ? (
          <div className="plat-linhas">
            {d.maisVistos.map((m) => (
              <div className="plat-linha" key={m.id}>
                <Link to={`/plataforma/imoveis/${m.id}`} style={{ flex: "0 0 80px" }}>
                  {m.codigo}
                </Link>
                <span style={{ flex: 1, minWidth: 0 }}>{m.titulo}</span>
                <span className="num">{m.visualizacoes} visitas</span>
                <Link className={`plat-etiqueta ${m.pedidos ? "" : "aviso"}`} to={`/plataforma/pedidos?imovel=${m.id}`}>
                  {m.pedidos} pedidos
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <p className="plat-vazio">Ainda não há visitas registradas nos anúncios.</p>
        )}
      </Painel>
    </>
  );
}

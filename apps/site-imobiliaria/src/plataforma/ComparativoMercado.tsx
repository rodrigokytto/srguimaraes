import { AlertTriangle, ExternalLink, Info, Lightbulb, TrendingUp } from "lucide-react";
import { useState } from "react";
import { api, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";
import { GraficoConcorrentesTodosBairros } from "./GraficoConcorrentesTodosBairros";
import "./comparativo-mercado.css";

/*
 * Comparativo de mercado do grafo: nossas unidades × anúncios públicos do radar, no mesmo padrão.
 * Os anúncios vêm da coleta diária (06:20, Cuiabá); juros (BCB) e custo do m² (SINAPI) da rotina diária.
 */

type Resposta = Awaited<ReturnType<typeof api.leiloes.mercado.comparar.query>>;
type RespImovel = Extract<Resposta, { tipo: "imovel" }>;
type RespBairro = Extract<Resposta, { tipo: "bairro" }>;
type RespRegiao = Extract<Resposta, { tipo: "regiao" }>;
type Operacao = RespImovel["operacoes"][number];
type InsightMercado = Operacao["insights"][number];
export type AlvoComparativo =
  | { tipo: "imovel"; id: string; rotulo: string }
  | { tipo: "bairro"; bairro: string }
  | { tipo: "regiao" };

// Valores pequenos (m² de aluguel) com centavos; os demais, inteiros.
const reais = (v: number | null | undefined) =>
  v === null || v === undefined
    ? "—"
    : new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
        maximumFractionDigits: Math.abs(v) < 100 ? 2 : 0,
      }).format(v);
const posicaoTexto = (posicao: string | null, dif: number | null) =>
  posicao === null
    ? "amostra insuficiente"
    : `${posicao === "acima" ? "acima da faixa" : posicao === "abaixo" ? "abaixo da faixa" : "dentro da faixa"} · ${
        dif === null ? "" : `${num(Math.abs(dif), 1)}% ${dif >= 0 ? "acima" : "abaixo"} da mediana`
      }`;
const num = (v: number | null | undefined, casas = 0) =>
  v === null || v === undefined ? "—" : v.toLocaleString("pt-BR", { maximumFractionDigits: casas });
const pct = (v: number | null | undefined) => (v === null || v === undefined ? "—" : `${num(v, 1)}%`);
const dia = (s: string | null | undefined) =>
  s ? new Date(s).toLocaleDateString("pt-BR", { timeZone: "America/Cuiaba" }) : "—";
const NOME_TIPO: Record<string, string> = {
  casa: "Casa",
  apartamento: "Apartamento",
  terreno: "Terreno",
  rural: "Rural",
  comercial: "Comercial",
  galpao: "Galpão",
  outro: "Outro",
};
const NOME_OPERACAO: Record<string, string> = { venda: "Venda", locacao: "Locação", leilao: "Leilão" };
const NOME_FONTE: Record<string, string> = {
  acervo: "Guimarães Construtora",
  kcf: "KCF",
  olx: "OLX",
  denilson: "Denilson",
  caixa: "Caixa",
  parceiro: "Parceiro",
  facebook: "Marketplace",
  golin: "Golin",
  hc: "HC Negócios",
  consorte: "Consorte",
  "portal-cerrado": "Portal do Cerrado",
  kalari: "Kalari (Sapezal)",
  casarao: "Casarão (Sapezal)",
  brolio: "Brolio (Campo Novo)",
  casaecia: "Casa E Cia (Diamantino)",
  captura: "Captura do corretor",
};
const fonte = (f: string) => NOME_FONTE[f] ?? f;

function ListaInsights({ itens }: { itens: InsightMercado[] }) {
  if (!itens.length) return null;
  return (
    <ul className="cmp-insights">
      {itens.map((i) => (
        <li key={i.texto} className={`cmp-insight ${i.nivel}`}>
          {i.nivel === "atencao" ? (
            <AlertTriangle aria-hidden="true" />
          ) : i.nivel === "oportunidade" ? (
            <Lightbulb aria-hidden="true" />
          ) : i.tipo === "tendencia" ? (
            <TrendingUp aria-hidden="true" />
          ) : (
            <Info aria-hidden="true" />
          )}
          <span>{i.texto}</span>
        </li>
      ))}
    </ul>
  );
}

/** Barra da faixa de mercado (1º quartil, mediana, 3º quartil) com a posição do nosso m². */
function Faixa({ o }: { o: Operacao }) {
  if (!o.faixa || o.alvo.precoM2 === null)
    return (
      <p className="cmp-nota">Sem faixa de mercado: amostra de {o.amostra} anúncio(s) com área no mesmo padrão.</p>
    );
  const f = o.faixa;
  const min = Math.min(f.min, o.alvo.precoM2),
    max = Math.max(f.max, o.alvo.precoM2);
  const pos = (v: number) => `${max === min ? 50 : ((v - min) / (max - min)) * 100}%`;
  return (
    <figure className="cmp-faixa">
      <div
        className="cmp-faixa-barra"
        role="img"
        aria-label={`Faixa do m² de ${reais(f.p25)} a ${reais(f.p75)}, mediana ${reais(f.mediana)}; o nosso é ${reais(o.alvo.precoM2)}`}
      >
        <span
          className="cmp-faixa-quartis"
          style={{ left: pos(f.p25), width: `calc(${pos(f.p75)} - ${pos(f.p25)})` }}
        />
        <span className="cmp-faixa-mediana" style={{ left: pos(f.mediana) }} />
        <span className={`cmp-faixa-nosso ${o.posicao ?? ""}`} style={{ left: pos(o.alvo.precoM2) }} />
      </div>
      <figcaption>
        <span>Mín. {reais(f.min)}</span>
        <span>
          Faixa {reais(f.p25)} – {reais(f.p75)} · mediana {reais(f.mediana)}/m²
        </span>
        <span>Máx. {reais(f.max)}</span>
      </figcaption>
      <p className="cmp-nota">
        {f.n} anúncios do mesmo padrão {f.escopo === "bairro" ? "no bairro" : "na cidade"}. Nosso:{" "}
        <strong>{reais(o.alvo.precoM2)}/m²</strong>{" "}
        <span className={`plat-etiqueta ${o.posicao === "acima" ? "alerta" : o.posicao === "abaixo" ? "aviso" : ""}`}>
          {posicaoTexto(o.posicao, o.diferencaMedianaPct)}
        </span>
      </p>
    </figure>
  );
}

function Custos({ o }: { o: Operacao }) {
  const c = o.alvo.custos;
  return (
    <div className="cmp-custos">
      {c.aquisicao && (
        <section>
          <h4>Para comprar (além do preço)</h4>
          <dl>
            {c.aquisicao.itens.map((i) => (
              <div key={i.id}>
                <dt title={i.fonte}>
                  {i.nome}
                  {!i.confirmado && " *"}
                </dt>
                <dd>{reais(i.valor)}</dd>
              </div>
            ))}
            <div className="total">
              <dt>Total ({pct(c.aquisicao.percentualDoPreco)} do preço)</dt>
              <dd>{reais(c.aquisicao.total)}</dd>
            </div>
          </dl>
        </section>
      )}
      <section>
        <h4>{o.alvo.anuncio.operacao === "locacao" ? "Por mês, para quem aluga" : "Por mês, para quem compra"}</h4>
        <dl>
          {c.mensal.parcela !== null && (
            <div>
              <dt title="80% financiado, 360 meses, Price, taxa média do Banco Central; sem seguros e TR">
                Parcela estimada
              </dt>
              <dd>{reais(c.mensal.parcela)}</dd>
            </div>
          )}
          {c.mensal.aluguel !== null && (
            <div>
              <dt>Aluguel</dt>
              <dd>{reais(c.mensal.aluguel)}</dd>
            </div>
          )}
          <div>
            <dt>Condomínio</dt>
            <dd>{reais(c.mensal.condominio)}</dd>
          </div>
          <div>
            <dt>IPTU (1/12)</dt>
            <dd>{reais(c.mensal.iptu)}</dd>
          </div>
          <div className="total">
            <dt>Total mensal</dt>
            <dd>{reais(c.mensal.total)}</dd>
          </div>
        </dl>
        {c.mensal.avisos.length > 0 && <p className="cmp-nota">{c.mensal.avisos.join(" ")}</p>}
      </section>
      {c.reposicao !== null && (
        <section>
          <h4>Custo de construir hoje</h4>
          <dl>
            <div>
              <dt title="IBGE/SINAPI MT, sem terreno, projetos e BDI">Área × custo médio do m²</dt>
              <dd>{reais(c.reposicao)}</dd>
            </div>
            <div className="total">
              <dt>Preço ÷ custo de construção</dt>
              <dd>{num(o.alvo.anuncio.preco / c.reposicao, 2)}×</dd>
            </div>
          </dl>
        </section>
      )}
    </div>
  );
}

function TabelaComparaveis({ o }: { o: Operacao }) {
  const a = o.alvo.anuncio;
  const linhas = [
    {
      chave: "nosso",
      nosso: true,
      fonte: "Guimarães Construtora",
      bairro: a.bairro,
      preco: a.preco,
      area: a.area,
      m2: o.alvo.precoM2,
      quartos: a.quartos,
      suites: a.suites,
      banheiros: a.banheiros,
      vagas: a.vagas,
      condominio: a.condominioMensal,
      iptu: a.iptuAnual,
      dias: o.alvo.diasAnunciado,
      queda: null as number | null,
      nota: null as number | null,
      campos: [] as Operacao["comparaveis"][number]["campos"],
      url: a.url,
      mensal: o.alvo.custos.mensal.total,
    },
    ...o.comparaveis.map((c) => ({
      chave: `${c.anuncio.fonte}:${c.anuncio.referencia}`,
      nosso: false,
      fonte: c.anuncio.concorrente ?? fonte(c.anuncio.fonte),
      bairro: c.anuncio.bairro,
      preco: c.anuncio.preco,
      area: c.anuncio.area,
      m2: c.precoM2,
      quartos: c.anuncio.quartos,
      suites: c.anuncio.suites,
      banheiros: c.anuncio.banheiros,
      vagas: c.anuncio.vagas,
      condominio: c.anuncio.condominioMensal,
      iptu: c.anuncio.iptuAnual,
      dias: c.diasAnunciado,
      queda: c.quedaPrecoPct,
      nota: c.nota,
      campos: c.campos,
      url: c.anuncio.url,
      mensal: c.custos.mensal.total,
    })),
  ];
  return (
    <div className="cmp-rolagem">
      <table className="cmp-tabela">
        <caption>
          {o.comparaveis.length} de {o.totalNoPadrao} anúncios do mesmo padrão, do mais parecido ao menos parecido
        </caption>
        <thead>
          <tr>
            <th scope="col">Origem</th>
            <th scope="col">Bairro</th>
            <th scope="col" className="num">
              Preço
            </th>
            <th scope="col" className="num">
              Área
            </th>
            <th scope="col" className="num">
              R$/m²
            </th>
            <th scope="col" className="num" title="Quartos / suítes / banheiros / vagas">
              Qt/Su/Bh/Vg
            </th>
            <th scope="col" className="num">
              Condomínio
            </th>
            <th scope="col" className="num">
              IPTU/ano
            </th>
            <th scope="col" className="num" title="Parcela ou aluguel + condomínio + IPTU">
              Mensal
            </th>
            <th scope="col" className="num">
              No radar
            </th>
            <th scope="col" className="num" title="Nota de 0 a 100: bairro, área, quartos, banheiros, suítes e vagas">
              Semelhança
            </th>
            <th scope="col">
              <span className="so-leitor">Link</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {linhas.map((l) => (
            <tr key={l.chave} className={l.nosso ? "nosso" : ""}>
              <th scope="row">{l.fonte}</th>
              <td>{l.bairro || "—"}</td>
              <td className="num">
                {reais(l.preco)}
                {l.queda !== null && <small className="cmp-queda"> {pct(l.queda)}</small>}
              </td>
              <td className="num">{l.area ? `${num(l.area)} m²` : "—"}</td>
              <td className="num">{reais(l.m2)}</td>
              <td className="num">
                {[l.quartos, l.suites, l.banheiros, l.vagas].map((x) => (x ?? "–").toString()).join("/")}
              </td>
              <td className="num">{reais(l.condominio)}</td>
              <td className="num">{reais(l.iptu)}</td>
              <td className="num">{reais(l.mensal)}</td>
              <td className="num">{l.dias === null ? "—" : `${l.dias} d`}</td>
              <td
                className="num"
                title={l.campos.map((c) => `${c.campo}: ${c.situacao.replace("_", " ")} (+${c.pontos})`).join(" · ")}
              >
                {l.nota === null ? "—" : l.nota}
              </td>
              <td>
                <a href={l.url} target="_blank" rel="noopener noreferrer" aria-label={`Abrir anúncio de ${l.fonte}`}>
                  <ExternalLink aria-hidden="true" />
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Imovel({ r, rotulo }: { r: RespImovel; rotulo: string }) {
  if (!r.encontrado)
    return (
      <p className="cmp-nota">
        {rotulo} não está publicado com preço no acervo: o comparativo usa os imóveis publicados no site.
      </p>
    );
  return (
    <>
      {r.operacoes.map((o) => (
        <section key={o.alvo.anuncio.referencia} className="cmp-bloco">
          <header className="cmp-bloco-topo">
            <h3>
              {NOME_OPERACAO[o.alvo.anuncio.operacao]} · {reais(o.alvo.anuncio.preco)}
              {o.alvo.anuncio.area ? ` · ${num(o.alvo.anuncio.area)} m²` : ""}
            </h3>
            <span className="cmp-nota">
              {o.alvo.diasAnunciado !== null ? `Anunciado há ${o.alvo.diasAnunciado} dias` : ""}
              {o.diasMercado ? ` · mercado: mediana de ${Math.round(o.diasMercado.mediana)} dias no radar` : ""}
            </span>
          </header>
          <Faixa o={o} />
          <ListaInsights itens={o.insights} />
          <Custos o={o} />
          {o.comparaveis.length > 0 ? (
            <TabelaComparaveis o={o} />
          ) : (
            <p className="cmp-nota">Nenhum anúncio de terceiros no mesmo padrão nesta cidade, na coleta de hoje.</p>
          )}
        </section>
      ))}
    </>
  );
}

function Bairro({ r }: { r: RespBairro }) {
  const b = r.bairro;
  const [modoVisao, setModoVisao] = useState<"bairro" | "grafico">("bairro");
  return (
    <>
      <p className="cmp-nota">
        {b.totalNossos} unidade(s) nossas e {b.totalMercado} anúncio(s) de terceiros no {b.bairro} ({b.cidade}).
      </p>
      <ListaInsights itens={b.insights} />
      <div style={{ display: "flex", alignItems: "center", gap: "8px", margin: "10px 0 16px 0", flexWrap: "wrap" }}>
        <span style={{ fontSize: "12px", fontWeight: 700, color: "#64748b" }}>Modo de Visualização:</span>
        <div className="pilulas">
          <button
            type="button"
            className={modoVisao === "bairro" ? "ativo" : ""}
            onClick={() => setModoVisao("bairro")}
            style={{ fontWeight: 700 }}
          >
            📍 Amostras deste Bairro ({b.bairro})
          </button>
          <button
            type="button"
            className={modoVisao === "grafico" ? "ativo" : ""}
            onClick={() => setModoVisao("grafico")}
            style={{ fontWeight: 700 }}
          >
            📊 Gráfico Consolidado de Todos os Bairros (Áudio 03)
          </button>
        </div>
      </div>
      {modoVisao === "grafico" ? (
        <GraficoConcorrentesTodosBairros bairroDestacado={b.bairro} />
      ) : (
        <>
          <div className="cmp-rolagem">
            <table className="cmp-tabela">
              <caption>Por tipo e operação</caption>
              <thead>
                <tr>
                  <th scope="col">Tipo</th>
                  <th scope="col" className="num">
                    Nossas
                  </th>
                  <th scope="col" className="num">
                    Mercado
                  </th>
                  <th scope="col" className="num">
                    Participação
                  </th>
                  <th scope="col" className="num">
                    m² mercado (mediana)
                  </th>
                  <th scope="col" className="num">
                    m² nossas (mediana)
                  </th>
                  <th scope="col" className="num">
                    Preço mediano mercado
                  </th>
                  <th scope="col">Evolução (90 dias)</th>
                  <th scope="col">Fontes</th>
                </tr>
              </thead>
              <tbody>
                {b.grupos.map((g) => (
                  <tr key={`${g.tipo}-${g.operacao}`}>
                    <th scope="row">
                      {NOME_TIPO[g.tipo]} · {NOME_OPERACAO[g.operacao]}
                    </th>
                    <td className="num">{g.nossos}</td>
                    <td className="num">{g.mercado}</td>
                    <td className="num">{pct(g.participacaoPct)}</td>
                    <td className="num">
                      {g.medianaM2Mercado
                        ? `${reais(g.medianaM2Mercado.mediana)} (${g.medianaM2Mercado.n})`
                        : "amostra < 3"}
                    </td>
                    <td className="num">{reais(g.medianaM2Nossos?.mediana)}</td>
                    <td className="num">{reais(g.precoMedianoMercado?.mediana)}</td>
                    <td>
                      {g.evolucao.length >= 2
                        ? `${reais(g.evolucao[0]!.mediana)} → ${reais(g.evolucao.at(-1)!.mediana)}`
                        : g.evolucao.length === 1
                          ? `desde ${g.evolucao[0]!.dia}`
                          : "—"}
                    </td>
                    <td>{g.fontes.map(fonte).join(", ") || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {b.grupos.some((g) => g.unidades.length) && (
            <div className="cmp-rolagem">
              <table className="cmp-tabela">
                <caption>Nossas unidades no bairro × faixa do mercado</caption>
                <thead>
                  <tr>
                    <th scope="col">Imóvel</th>
                    <th scope="col" className="num">
                      Preço
                    </th>
                    <th scope="col" className="num">
                      R$/m²
                    </th>
                    <th scope="col">Operação</th>
                    <th scope="col">Posição</th>
                    <th scope="col" className="num">
                      Amostra
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {b.grupos.flatMap((g) =>
                    g.unidades.map((u) => (
                      <tr key={`${u.id}-${g.operacao}`}>
                        <th scope="row">{u.titulo}</th>
                        <td className="num">{reais(u.preco)}</td>
                        <td className="num">{reais(u.precoM2)}</td>
                        <td>{NOME_OPERACAO[g.operacao]}</td>
                        <td>{posicaoTexto(u.posicao, u.diferencaMedianaPct)}</td>
                        <td className="num">{u.amostra}</td>
                      </tr>
                    )),
                  )}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  );
}

function Regiao({ r }: { r: RespRegiao }) {
  const g = r.regiao;
  const opcoes = [...new Set(g.ranking.map((l) => `${l.tipo}|${l.operacao}`))];
  const [filtro, setFiltro] = useState(opcoes.includes("casa|venda") ? "casa|venda" : (opcoes[0] ?? ""));
  const [modoVisao, setModoVisao] = useState<"grafico" | "tabela">("grafico");
  const linhas = g.ranking.filter((l) => `${l.tipo}|${l.operacao}` === filtro);
  return (
    <>
      <div style={{ display: "flex", alignItems: "center", gap: "8px", margin: "8px 0 14px 0", flexWrap: "wrap" }}>
        <span style={{ fontSize: "12px", fontWeight: 700, color: "#64748b" }}>Modo de Visualização:</span>
        <div className="pilulas">
          <button
            type="button"
            className={modoVisao === "grafico" ? "ativo" : ""}
            onClick={() => setModoVisao("grafico")}
            style={{ fontWeight: 700 }}
          >
            📊 Gráfico Consolidado de Todos os Bairros (Áudio 03)
          </button>
          <button
            type="button"
            className={modoVisao === "tabela" ? "ativo" : ""}
            onClick={() => setModoVisao("tabela")}
            style={{ fontWeight: 700 }}
          >
            📋 Tabela Detalhada de Amostras
          </button>
        </div>
      </div>

      {modoVisao === "grafico" && <GraficoConcorrentesTodosBairros />}
      <p className="cmp-nota">
        {g.totalNossos} unidades nossas e {g.totalMercado} anúncios de terceiros nas cidades do radar.{" "}
        {g.porFonte.map((f) => `${fonte(f.fonte)}: ${f.anuncios}`).join(" · ")}
      </p>
      <ListaInsights itens={g.insights} />
      {opcoes.length > 0 ? (
        <>
          <label className="cmp-filtro">
            Tipo e operação{" "}
            <select value={filtro} onChange={(e) => setFiltro(e.target.value)}>
              {opcoes.map((o) => {
                const [t, op] = o.split("|");
                return (
                  <option key={o} value={o}>
                    {NOME_TIPO[t!]} · {NOME_OPERACAO[op!]}
                  </option>
                );
              })}
            </select>
          </label>
          <div className="cmp-rolagem">
            <table className="cmp-tabela">
              <caption>Ranking pela mediana do m² anunciado (amostra mínima de 3)</caption>
              <thead>
                <tr>
                  <th scope="col">Cidade</th>
                  <th scope="col">Bairro</th>
                  <th scope="col" className="num">
                    Mediana m²
                  </th>
                  <th scope="col" className="num">
                    Faixa (1º–3º quartil)
                  </th>
                  <th scope="col" className="num">
                    Amostra
                  </th>
                  <th scope="col" className="num">
                    Nossas (mediana m²)
                  </th>
                </tr>
              </thead>
              <tbody>
                {linhas.map((l) => (
                  <tr key={`${l.cidade}-${l.bairro}`}>
                    <th scope="row">{l.cidade}</th>
                    <td>{l.bairro || "Cidade toda"}</td>
                    <td className="num">{reais(l.mediana)}</td>
                    <td className="num">
                      {reais(l.p25)} – {reais(l.p75)}
                    </td>
                    <td className="num">{l.n}</td>
                    <td className="num">{l.nossos ? `${reais(l.nossos.mediana)} (${l.nossos.n})` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <p className="cmp-nota">Ainda não há amostra de 3 anúncios com área no mesmo padrão para montar o ranking.</p>
      )}
    </>
  );
}

export default function ComparativoMercado({ alvo }: { alvo: AlvoComparativo }) {
  const chave = JSON.stringify(alvo);
  const r = useCarregar(
    () =>
      api.leiloes.mercado.comparar.query({
        site: SITE,
        alvo:
          alvo.tipo === "imovel"
            ? { tipo: "imovel", id: alvo.id }
            : alvo.tipo === "bairro"
              ? { tipo: "bairro", bairro: alvo.bairro }
              : { tipo: "regiao" },
      }),
    [chave],
  );
  const titulo =
    alvo.tipo === "imovel"
      ? `Comparativo de mercado · ${alvo.rotulo}`
      : alvo.tipo === "bairro"
        ? `Comparativo de mercado · ${alvo.bairro}`
        : "Comparativo de mercado · região";
  return (
    <section className="plat-painel cmp" aria-labelledby="cmp-titulo">
      <div className="plat-painel-topo">
        <h2 id="cmp-titulo">{titulo}</h2>
        <p>
          Nossas unidades × anúncios públicos de Tangará da Serra e região, no mesmo padrão. Atualizado uma vez por dia.
        </p>
      </div>
      <div className="plat-painel-corpo">
        {r.erro ? (
          <Erro mensagem={r.erro} tentar={r.recarregar} />
        ) : !r.dados ? (
          <Carregando texto="Comparando com o mercado da região…" />
        ) : (
          <>
            {r.dados.tipo === "imovel" && alvo.tipo === "imovel" && <Imovel r={r.dados} rotulo={alvo.rotulo} />}
            {r.dados.tipo === "bairro" && <Bairro r={r.dados} />}
            {r.dados.tipo === "regiao" && <Regiao r={r.dados} />}
            <details className="cmp-fontes">
              <summary>Fontes, datas e limites</summary>
              <p className="cmp-nota">{r.dados.aviso}</p>
              <ul>
                {r.dados.atualizacao.map((e) => (
                  <li key={e.fonte}>
                    <strong>{fonte(e.fonte)}</strong>: {e.estado === "concluida" ? "coletado" : e.estado} em{" "}
                    {dia(e.concluidaEm)}
                    {e.recebidos !== null ? ` · ${e.recebidos} anúncios` : ""}
                  </li>
                ))}
                {r.dados.referencias.map((x) => (
                  <li key={x.id} title={x.fonte}>
                    <strong>{x.nome}</strong>: {x.valor ?? "indisponível"}
                    {x.referencia ? ` (${x.referencia})` : ""}
                  </li>
                ))}
              </ul>
              <p className="cmp-nota">
                * Alíquota de ITBI fora de Tangará não conferida na lei do município. Passe o mouse sobre cada custo
                para ver a fonte.
              </p>
            </details>
          </>
        )}
      </div>
    </section>
  );
}

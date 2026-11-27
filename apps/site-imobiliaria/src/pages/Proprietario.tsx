import { CalendarCheck, Eye, HandCoins, Lightbulb, Search } from "lucide-react";
import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { ExplicacaoPrecoModelo } from "../components/ExplicacaoPrecoModelo";
import { api, SITE } from "../lib/api";
import { dataCurta, reais } from "../lib/formato";
import { useCarregar, useSite } from "../lib/marca";
import { useSeo } from "../lib/seo";

const FORMA: Record<string, string> = {
  a_vista: "à vista",
  financiamento: "financiamento",
  permuta: "permuta",
  outro: "outra forma",
};
const STATUS: Record<string, string> = {
  novo: "nova",
  em_atendimento: "em análise",
  visita_agendada: "em análise",
  proposta: "em negociação",
  ganho: "aceita",
  perdido: "encerrada",
};

/** Portal do proprietário: link privado com como o anúncio está indo e o que fazer para vender mais rápido. */
export function Proprietario() {
  const { token = "" } = useParams();
  const site = useSite();
  useSeo({ titulo: `Seu anúncio · ${site.marca.nomeCurto}` });
  useEffect(() => {
    // Link privado: fora do Google.
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);
  const r = useCarregar(() => api.imobiliaria.publico.proprietario.query({ site: SITE, token }), [token]);

  if (r.erro) {
    return (
      <div className="conteudo pagina">
        <h1>Link indisponível</h1>
        <p>{r.erro}</p>
      </div>
    );
  }
  if (!r.dados)
    return (
      <div className="conteudo pagina">
        <span className="girando" aria-busy="true" />
      </div>
    );
  const d = r.dados;
  return (
    <div className="conteudo pagina proprietario">
      <header className="proprietario-topo">
        {d.imovel.foto && <img src={d.imovel.foto} alt="" />}
        <div>
          <span className="rotulo">
            Seu anúncio na {site.marca.nome} · {d.imovel.codigo}
          </span>
          <h1>{d.imovel.titulo}</h1>
          <p>
            {d.imovel.bairro}
            {d.imovel.preco ? ` · ${reais(d.imovel.preco)}` : ""}
            {d.imovel.publicadoEm ? ` · no ar desde ${dataCurta(d.imovel.publicadoEm)}` : ""}
          </p>
          <Link to={`/imovel/${d.imovel.slug}`}>Ver o anúncio como o comprador vê</Link>
        </div>
      </header>

      <section className="proprietario-numeros" aria-label="Números do anúncio">
        <div>
          <Eye aria-hidden="true" />
          <strong>{d.numeros.visualizacoes}</strong>
          <span>visitas ao anúncio</span>
        </div>
        <div>
          <CalendarCheck aria-hidden="true" />
          <strong>{d.numeros.visitas}</strong>
          <span>pedidos de visita</span>
        </div>
        <div>
          <HandCoins aria-hidden="true" />
          <strong>{d.numeros.propostas}</strong>
          <span>propostas</span>
        </div>
        <div>
          <Search aria-hidden="true" />
          <strong>{d.numeros.buscasQueAtende}</strong>
          <span>buscas no site que o seu imóvel atende (90 dias)</span>
        </div>
      </section>

      {d.hedonico && (
        <section className="proprietario-bloco">
          <h2>Preço comparado ao modelo do acervo</h2>
          <p>
            Valor estimado para um imóvel como o seu: <strong>{reais(d.hedonico.valorEstimado)}</strong>. O seu preço
            está{" "}
            <strong>
              {d.hedonico.posicao === "acima"
                ? "acima da faixa"
                : d.hedonico.posicao === "abaixo"
                  ? "abaixo da faixa"
                  : "dentro da faixa"}
            </strong>{" "}
            de 80%.
          </p>
          <ExplicacaoPrecoModelo
            metodo={d.hedonico.metodo}
            modelo={{
              r2: d.hedonico.r2,
              amostra: d.hedonico.amostra,
              faixa80: d.hedonico.faixa80,
              coeficientes: d.hedonico.coeficientes,
            }}
            observacaoModelo={null}
            aviso={d.avisoPreco}
          />
        </section>
      )}

      {!d.hedonico && (
        <section className="proprietario-bloco">
          <h2>Modelo de preço</h2>
          {d.observacaoModelo && <p className="nota">{d.observacaoModelo}</p>}
          <p className="aviso-preco" role="note">
            {d.avisoPreco}
          </p>
        </section>
      )}

      {d.mercado && (
        <section className="proprietario-bloco">
          <h2>Preço comparado ao bairro</h2>
          <p>
            Seu imóvel: <strong>R$ {d.mercado.precoM2.toLocaleString("pt-BR")}/m²</strong>. Mediana de{" "}
            {d.mercado.amostra} imóveis parecidos em {d.imovel.bairro}:{" "}
            <strong>R$ {d.mercado.medianaBairro.toLocaleString("pt-BR")}/m²</strong> (
            {d.mercado.diferencaPct > 0 ? "+" : ""}
            {d.mercado.diferencaPct}%).
          </p>
        </section>
      )}

      <section className="proprietario-bloco">
        <h2>
          <Lightbulb aria-hidden="true" /> O que fazer para vender mais rápido
        </h2>
        <ul>
          {d.recomendacoes.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </section>

      {d.propostas.length > 0 && (
        <section className="proprietario-bloco">
          <h2>Propostas</h2>
          <ul>
            {d.propostas.map((p) => (
              <li key={`${String(p.data)}-${p.valor}`}>
                {dataCurta(p.data)}: <strong>{reais(p.valor)}</strong>, {FORMA[p.forma] ?? p.forma},{" "}
                {STATUS[p.status] ?? p.status}
              </li>
            ))}
          </ul>
          <p className="nota">Os dados de quem propôs ficam com o corretor (LGPD). Fale com ele para responder.</p>
        </section>
      )}

      <section className="proprietario-bloco">
        <h2>Linha do tempo</h2>
        <ul className="linha-tempo">
          {d.linhaDoTempo.map((l) => (
            <li key={`${String(l.data)}-${l.texto}`}>
              <time>{dataCurta(l.data)}</time> {l.texto}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

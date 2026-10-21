import { ArrowUpRight, Calculator, KeyRound, SearchCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { BuscaFrase } from "../components/BuscaFrase";
import { CartaoEsqueleto, CartaoImovel } from "../components/CartaoImovel";
import { Foto } from "../components/Foto";
import { api, SITE } from "../lib/api";
import { precos } from "../lib/formato";
import { useCarregar, useSite } from "../lib/marca";
import { useSeo } from "../lib/seo";

export function Inicio() {
  const site = useSite();
  useSeo({
    titulo: `${site.marca.nome} · Imóveis em ${site.contatos.cidade}`,
    descricao: `${site.marca.slogan}. Casas, apartamentos, terrenos e salas comerciais com atendimento no WhatsApp.`,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "RealEstateAgent",
      name: site.marca.nome,
      telephone: site.contatos.telefoneFixo,
      email: site.contatos.email,
      address: { "@type": "PostalAddress", streetAddress: site.contatos.endereco, addressLocality: site.contatos.cidade, addressRegion: site.contatos.uf, addressCountry: "BR" },
      url: site.urlPublica,
    },
  });
  const venda = useCarregar(() => api.imobiliaria.publico.buscar.query({ site: SITE, filtros: { finalidade: "venda", porPagina: 8 } }), []);
  const aluguel = useCarregar(() => api.imobiliaria.publico.buscar.query({ site: SITE, filtros: { finalidade: "aluguel", ordem: "recentes", porPagina: 4 } }), []);
  const todos = useCarregar(() => api.imobiliaria.publico.buscar.query({ site: SITE, filtros: { porPagina: 1 } }), []);

  const bairros = todos.dados?.facetas.bairros ?? [];
  const vitrine = venda.dados?.itens.find((i) => i.destaque && i.fotos.length);
  const destaques = (venda.dados?.itens ?? []).filter((i) => i.id !== vitrine?.id).slice(0, 6);

  return (
    <>
      <section className="abertura">
        <div className="conteudo abertura-grade">
          <div className="abertura-busca">
            <h1>Seu próximo endereço em {site.contatos.cidade}.</h1>
            <BuscaFrase bairros={bairros.map((b) => b.nome)} />
            <p className="abertura-codigo">
              Já tem o código do anúncio? <Link to="/imoveis">Busque pelo código</Link>
            </p>
          </div>
          {vitrine ? (
            <Link to={`/imovel/${vitrine.slug}`} className="vitrine">
              <Foto src={vitrine.fotos[0]?.url} alt={vitrine.titulo} prioridade />
              <span className="vitrine-legenda">
                <span className="vitrine-bairro">{vitrine.bairro}</span>
                <span className="vitrine-titulo">{vitrine.titulo}</span>
                <strong>{precos(vitrine)[0]?.valor}</strong>
              </span>
            </Link>
          ) : (
            <div className="vitrine vitrine-vazia" />
          )}
        </div>
      </section>

      <section className="secao conteudo">
        <div className="secao-topo">
          <h2>Casas e terrenos à venda</h2>
          <Link to="/imoveis?finalidade=venda" className="link-forte">Ver todos <ArrowUpRight aria-hidden="true" /></Link>
        </div>
        <div className="grade-cartoes">
          {venda.carregando
            ? Array.from({ length: 6 }, (_, n) => <CartaoEsqueleto key={n} />)
            : destaques.map((i, n) => <CartaoImovel key={i.id} imovel={i} finalidade="venda" prioridade={n < 3} />)}
        </div>
        {venda.erro && <p className="erro">{venda.erro}</p>}
      </section>

      <section className="secao secao-faixa">
        <div className="conteudo">
          <div className="secao-topo">
            <h2>Acabaram de entrar para alugar</h2>
            <Link to="/imoveis?finalidade=aluguel" className="link-forte">Ver aluguéis <ArrowUpRight aria-hidden="true" /></Link>
          </div>
          <div className="grade-cartoes grade-4">
            {aluguel.carregando
              ? Array.from({ length: 4 }, (_, n) => <CartaoEsqueleto key={n} />)
              : aluguel.dados?.itens.map((i) => <CartaoImovel key={i.id} imovel={i} finalidade="aluguel" />)}
          </div>
        </div>
      </section>

      {bairros.length > 0 && (
        <section className="secao conteudo bairros">
          <h2>Procure pelo bairro</h2>
          <ul className="bairros-lista">
            {bairros.map((b) => (
              <li key={b.nome}>
                <Link to={`/imoveis?bairros=${encodeURIComponent(b.nome)}`}>
                  <span>{b.nome}</span>
                  <span className="bairro-total">{b.total}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="secao conteudo ajuda">
        <h2>Não achou o que procura?</h2>
        <div className="ajuda-linhas">
          <Link to="/encomendar" className="ajuda-linha">
            <SearchCheck aria-hidden="true" />
            <span>
              <strong>Encomende o imóvel</strong>
              <span>Conte o que você procura. Quando entrar um parecido, você é o primeiro a saber.</span>
            </span>
          </Link>
          <Link to="/financiamento" className="ajuda-linha">
            <Calculator aria-hidden="true" />
            <span>
              <strong>Simule o financiamento</strong>
              <span>Veja a parcela, a entrada e a renda que os bancos costumam pedir.</span>
            </span>
          </Link>
          <Link to="/anunciar" className="ajuda-linha">
            <KeyRound aria-hidden="true" />
            <span>
              <strong>Venda ou alugue o seu</strong>
              <span>Avaliação gratuita, fotos e anúncio nos principais portais.</span>
            </span>
          </Link>
        </div>
      </section>
    </>
  );
}

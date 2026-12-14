import {
  ArrowRight,
  ArrowUpRight,
  BellRing,
  Building2,
  Calculator,
  Compass,
  KeyRound,
  SearchCheck,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bolso } from "../components/Bolso";
import { BuscaNatural } from "../components/BuscaNatural";
import { CartaoEsqueleto, CartaoImovel } from "../components/CartaoImovel";
import { Colecoes } from "../components/Colecoes";
import { Foto } from "../components/Foto";
import { MapaBairrosInicio } from "../components/MapaBairrosInicio";
import { api, SITE } from "../lib/api";
import { precos } from "../lib/formato";
import { ehGuimaraesConstrutora, useCarregar, useSite } from "../lib/marca";
import { useSeo } from "../lib/seo";
import { noBairro } from "../lib/texto";
import { ultimaVisita } from "../lib/visita";
import "./inicio-editorial.css";

export function Inicio() {
  const site = useSite();
  const ehGuimaraes = ehGuimaraesConstrutora(site);
  const navegar = useNavigate();
  useSeo({
    titulo: `${site.marca.nome} · Imóveis em ${site.contatos.cidade}`,
    descricao: `${site.marca.slogan}. Casas, apartamentos, terrenos, chácaras e salas comerciais com atendimento no WhatsApp.`,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "RealEstateAgent",
      name: site.marca.nome,
      telephone: site.contatos.telefoneFixo,
      email: site.contatos.email,
      address: {
        "@type": "PostalAddress",
        streetAddress: site.contatos.endereco,
        addressLocality: site.contatos.cidade,
        addressRegion: site.contatos.uf,
        addressCountry: "BR",
      },
      url: site.urlPublica,
    },
  });
  const desde = useMemo(() => ultimaVisita(), []);
  const destaques = useCarregar(
    () => api.imobiliaria.publico.buscar.query({ site: SITE, filtros: { finalidade: "venda", porPagina: 9 } }),
    [],
  );
  const recentes = useCarregar(
    () => api.imobiliaria.publico.buscar.query({ site: SITE, filtros: { ordem: "recentes", porPagina: 4 } }),
    [],
  );
  const todos = useCarregar(() => api.imobiliaria.publico.buscar.query({ site: SITE, filtros: { porPagina: 1 } }), []);
  const novidades = useCarregar(
    () => (desde ? api.imobiliaria.publico.novidades.query({ site: SITE, desde }) : Promise.resolve({ total: 0 })),
    [desde],
  );

  const bairros =
    todos.dados?.facetas.bairros.filter(
      (b) =>
        !["nao informado", "nao informada", "nao cadastrado", "sem bairro", ""].includes(
          b.nome
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .trim()
            .toLowerCase(),
        ),
    ) ?? [];
  const capa = (destaques.dados?.itens ?? []).filter((i) => i.fotos.length).slice(0, 3);
  const lista = (destaques.dados?.itens ?? []).filter((i) => !capa.slice(0, 1).some((c) => c.id === i.id)).slice(0, 6);

  return (
    <>
      <section className="abertura abertura-editorial">
        <div className="conteudo abertura-grade">
          <div className="abertura-busca">
            <span className="inicio-local">
              <span aria-hidden="true" /> {site.contatos.cidade} e região
            </span>
            <h1>
              {ehGuimaraes ? (
                <>
                  Construção, engenharia e imóveis.
                  <br />
                  <em>Solidez que constrói. Confiança que realiza.</em>
                </>
              ) : (
                <>
                  Encontre seu imóvel.
                  <br />
                  <em>Viva seu próximo capítulo.</em>
                </>
              )}
            </h1>
            <p className="inicio-introducao">
              {ehGuimaraes
                ? "Construção civil, engenharia de precisão e compra e venda de imóveis. Conheça nossos projetos e realize seus investimentos com a Guimarães Construtora."
                : `Mais do que ver anúncios. Descubra o que combina com seus planos, entenda os custos e escolha com a ${site.marca.nome} ao seu lado.`}
            </p>
            <nav className="inicio-caminhos" aria-label="Como você quer começar">
              <Link to="/imoveis?finalidade=venda">Comprar</Link>
              {!ehGuimaraes && <Link to="/imoveis?finalidade=aluguel">Alugar</Link>}
              {ehGuimaraes && <Link to="/imoveis?tipo=terreno">Construir ou Lançamentos</Link>}
              <Link to="/anunciar">
                Vender ou anunciar <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            </nav>
            <div className="inicio-selecao">
              <Link className="botao" to="/descobrir">
                <Sparkles size={18} aria-hidden="true" />
                Criar minha seleção
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <span>
                Suas prioridades. Imóveis reais.
                <br />
                Motivos para escolher.
              </span>
            </div>
            <span className="inicio-busca-rotulo">Já sabe o que procura? Escreva do seu jeito.</span>
            <BuscaNatural />
            {novidades.dados && novidades.dados.total > 0 && (
              <Link to="/imoveis?ordem=recentes" className="novidades">
                <BellRing aria-hidden="true" />
                {novidades.dados.total} {novidades.dados.total === 1 ? "imóvel novo" : "imóveis novos"} desde a sua
                última visita
              </Link>
            )}
            <p className="abertura-total">
              {todos.dados
                ? ehGuimaraes
                  ? `${todos.dados.total} imóveis e oportunidades selecionadas · compra, venda e construção.`
                  : `${todos.dados.total} anúncios do acervo próprio para consultar · venda e locação.`
                : " "}
            </p>
          </div>
          <div className="inicio-vitrine">
            <div className="mosaico" aria-hidden={capa.length === 0}>
              {capa.map((i, n) => (
                <Link
                  key={i.id}
                  to={`/imovel/${i.slug}`}
                  className={`mosaico-item mosaico-${n}`}
                  tabIndex={n === 0 ? 0 : -1}
                >
                  <Foto src={i.fotos[0]?.url} alt={i.titulo} prioridade={n === 0} />
                  {n === 0 && (
                    <span className="mosaico-legenda">
                      <span>{i.bairro}</span>
                      <strong>{precos(i)[0]?.valor}</strong>
                    </span>
                  )}
                </Link>
              ))}
            </div>
            <div className="inicio-vitrine-nota">
              <Compass size={23} aria-hidden="true" />
              <div>
                <strong>Uma escolha com mais contexto.</strong>
                <span>Compare opções. Entenda o que falta confirmar.</span>
              </div>
            </div>
          </div>
        </div>
      </section>
      {ehGuimaraes ? (
        <section
          className="conteudo"
          style={{
            margin: "40px auto",
            padding: "36px 32px",
            background: "linear-gradient(135deg, #0b192c 0%, #1e293b 100%)",
            borderRadius: "20px",
            color: "#ffffff",
            boxShadow: "0 15px 35px rgba(11, 25, 44, 0.25)",
            border: "1.5px solid rgba(224, 83, 26, 0.35)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-end",
              flexWrap: "wrap",
              gap: "16px",
              marginBottom: "28px",
            }}
          >
            <div>
              <span
                style={{
                  background: "#E0531A",
                  color: "#ffffff",
                  padding: "4px 12px",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: 800,
                  letterSpacing: "0.5px",
                  textTransform: "uppercase",
                  display: "inline-block",
                  marginBottom: "8px",
                }}
              >
                Guimarães Construtora & Engenharia
              </span>
              <h2
                style={{
                  fontSize: "clamp(22px, 3vw, 32px)",
                  fontWeight: 900,
                  margin: "0 0 6px 0",
                  letterSpacing: "-0.5px",
                  color: "#ffffff",
                }}
              >
                Solidez que constrói. Confiança que realiza.
              </h2>
              <p style={{ margin: 0, fontSize: "15px", color: "#cbd5e1", maxWidth: "680px", lineHeight: 1.5 }}>
                Do projeto executivo à entrega das chaves. Tecnologia de ponta, 24 CPUs analíticas de engenharia,
                índices oficiais CUB-MT / SINAPI e inteligência artificial ao vivo para o seu empreendimento.
              </p>
            </div>
            <Link
              to="/simulador-obra"
              style={{
                background: "#E0531A",
                color: "#ffffff",
                padding: "12px 24px",
                borderRadius: "10px",
                fontWeight: 800,
                fontSize: "14px",
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                boxShadow: "0 4px 15px rgba(224, 83, 26, 0.4)",
              }}
            >
              <Calculator size={18} /> Simular Custos de Obra <ArrowRight size={18} />
            </Link>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "18px" }}>
            <Link
              to="/simulador-obra"
              style={{
                background: "rgba(255, 255, 255, 0.05)",
                border: "1px solid rgba(255, 255, 255, 0.12)",
                borderRadius: "14px",
                padding: "20px",
                textDecoration: "none",
                color: "#ffffff",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "12px",
              }}
            >
              <div>
                <div
                  style={{
                    background: "rgba(224, 83, 26, 0.2)",
                    width: "40px",
                    height: "40px",
                    borderRadius: "10px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: "12px",
                  }}
                >
                  <Calculator size={22} color="#E0531A" />
                </div>
                <h3 style={{ fontSize: "16px", fontWeight: 800, margin: "0 0 6px 0", color: "#ffffff" }}>
                  Simulador de Custos Online
                </h3>
                <p style={{ margin: 0, fontSize: "13px", color: "#94a3b8", lineHeight: 1.5 }}>
                  Calcule o investimento por m² da sua casa, sobrado ou edifício com base no CUB-MT oficial.
                </p>
              </div>
              <strong
                style={{ fontSize: "13px", color: "#fb923c", display: "inline-flex", alignItems: "center", gap: "4px" }}
              >
                Fazer simulação <ArrowUpRight size={14} />
              </strong>
            </Link>

            <Link
              to="/portal"
              style={{
                background: "rgba(255, 255, 255, 0.05)",
                border: "1px solid rgba(255, 255, 255, 0.12)",
                borderRadius: "14px",
                padding: "20px",
                textDecoration: "none",
                color: "#ffffff",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "12px",
              }}
            >
              <div>
                <div
                  style={{
                    background: "rgba(30, 58, 138, 0.4)",
                    width: "40px",
                    height: "40px",
                    borderRadius: "10px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: "12px",
                  }}
                >
                  <Building2 size={22} color="#60a5fa" />
                </div>
                <h3 style={{ fontSize: "16px", fontWeight: 800, margin: "0 0 6px 0", color: "#ffffff" }}>
                  Portal do Cliente em Tempo Real
                </h3>
                <p style={{ margin: 0, fontSize: "13px", color: "#94a3b8", lineHeight: 1.5 }}>
                  Acompanhe sua obra diariamente com fotos em alta resolução, Curva S, medições e RDO.
                </p>
              </div>
              <strong
                style={{ fontSize: "13px", color: "#60a5fa", display: "inline-flex", alignItems: "center", gap: "4px" }}
              >
                Acessar portal <ArrowUpRight size={14} />
              </strong>
            </Link>

            <Link
              to="/construtora/ia-hub"
              style={{
                background: "rgba(255, 255, 255, 0.05)",
                border: "1px solid rgba(255, 255, 255, 0.12)",
                borderRadius: "14px",
                padding: "20px",
                textDecoration: "none",
                color: "#ffffff",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "12px",
              }}
            >
              <div>
                <div
                  style={{
                    background: "rgba(124, 58, 237, 0.3)",
                    width: "40px",
                    height: "40px",
                    borderRadius: "10px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: "12px",
                  }}
                >
                  <Sparkles size={22} color="#c084fc" />
                </div>
                <h3 style={{ fontSize: "16px", fontWeight: 800, margin: "0 0 6px 0", color: "#ffffff" }}>
                  Copiloto de IA & Consultoria
                </h3>
                <p style={{ margin: 0, fontSize: "13px", color: "#94a3b8", lineHeight: 1.5 }}>
                  Modelos Gemini 2.5 Flash e DeepSeek-R1 para tirar dúvidas de normas ABNT e cálculos de traço.
                </p>
              </div>
              <strong
                style={{ fontSize: "13px", color: "#c084fc", display: "inline-flex", alignItems: "center", gap: "4px" }}
              >
                Abrir Copiloto IA <ArrowUpRight size={14} />
              </strong>
            </Link>

            <Link
              to="/construtora/predios-engenharia"
              style={{
                background: "rgba(224, 83, 26, 0.12)",
                border: "1.5px solid rgba(224, 83, 26, 0.4)",
                borderRadius: "14px",
                padding: "20px",
                textDecoration: "none",
                color: "#ffffff",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "12px",
              }}
            >
              <div>
                <div
                  style={{
                    background: "#E0531A",
                    width: "40px",
                    height: "40px",
                    borderRadius: "10px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: "12px",
                  }}
                >
                  <Building2 size={22} color="#ffffff" />
                </div>
                <h3 style={{ fontSize: "16px", fontWeight: 800, margin: "0 0 6px 0", color: "#ffffff" }}>
                  Engenharia Predial & Torres Verticais
                </h3>
                <p style={{ margin: 0, fontSize: "13px", color: "#fed7aa", lineHeight: 1.5 }}>
                  NBR 12721, Linha de Balanço de lajes, tráfego de elevadores NBR NM 207, Raio-X BIM 4D e fundações
                  profundas NBR 6122.
                </p>
              </div>
              <strong
                style={{ fontSize: "13px", color: "#fb923c", display: "inline-flex", alignItems: "center", gap: "4px" }}
              >
                Explorar Engenharia Vertical <ArrowUpRight size={14} />
              </strong>
            </Link>

            <Link
              to="/plataforma/propostas-orcamentos-erp"
              style={{
                background: "rgba(255, 255, 255, 0.05)",
                border: "1px solid rgba(255, 255, 255, 0.12)",
                borderRadius: "14px",
                padding: "20px",
                textDecoration: "none",
                color: "#ffffff",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "12px",
              }}
            >
              <div>
                <div
                  style={{
                    background: "rgba(34, 197, 94, 0.25)",
                    width: "40px",
                    height: "40px",
                    borderRadius: "10px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: "12px",
                  }}
                >
                  <ShieldCheck size={22} color="#4ade80" />
                </div>
                <h3 style={{ fontSize: "16px", fontWeight: 800, margin: "0 0 6px 0", color: "#ffffff" }}>
                  Orçamentos & 24 CPUs Analíticas
                </h3>
                <p style={{ margin: 0, fontSize: "13px", color: "#94a3b8", lineHeight: 1.5 }}>
                  Composições de preço unitário detalhadas com materiais, mão de obra e insumos SINAPI-MT.
                </p>
              </div>
              <strong
                style={{ fontSize: "13px", color: "#4ade80", display: "inline-flex", alignItems: "center", gap: "4px" }}
              >
                Ver Composições <ArrowUpRight size={14} />
              </strong>
            </Link>
          </div>
        </section>
      ) : (
        <section className="conteudo inicio-inteligencia" aria-label="Inteligência para sua próxima escolha">
          <div className="inicio-inteligencia-titulo">
            <span className="inicio-sobretitulo">TECNOLOGIA QUE AJUDA A DECIDIR</span>
            <h2>
              Menos dúvida.
              <br />
              Mais direção.
            </h2>
            <p>Ferramentas para dar o próximo passo com informação.</p>
          </div>
          <Link to="/descobrir">
            <Sparkles aria-hidden="true" />
            <span>01 · DESCOBRIR</span>
            <h3>Uma seleção que faz sentido</h3>
            <p>Orçamento, bairro e prioridades cruzados com o acervo. Com apoio de IA quando disponível.</p>
            <strong>
              Montar minha seleção <ArrowUpRight size={16} aria-hidden="true" />
            </strong>
          </Link>
          <Link to="/favoritos">
            <SearchCheck aria-hidden="true" />
            <span>02 · COMPARAR</span>
            <h3>Olhe além da foto</h3>
            <p>Guarde favoritos e compare área, preço por m² e despesas informadas, com as lacunas à vista.</p>
            <strong>
              Comparar minhas escolhas <ArrowUpRight size={16} aria-hidden="true" />
            </strong>
          </Link>
          <Link to="/financiamento">
            <ShieldCheck aria-hidden="true" />
            <span>03 · PLANEJAR</span>
            <h3>Decida com os pés no chão</h3>
            <p>Explore entrada e parcelas estimadas. A análise e a aprovação continuam com a instituição financeira.</p>
            <strong>
              Planejar meu próximo passo <ArrowUpRight size={16} aria-hidden="true" />
            </strong>
          </Link>
        </section>
      )}

      <section className="secao conteudo">
        <h2>Comece por aqui</h2>
        <Colecoes />
      </section>

      <section className="secao conteudo">
        <div className="secao-topo">
          <h2>Destaques da {site.marca.nomeCurto}</h2>
          <Link to="/imoveis?finalidade=venda" className="link-forte">
            Ver todos à venda <ArrowUpRight aria-hidden="true" />
          </Link>
        </div>
        <div className="grade-cartoes">
          {destaques.carregando
            ? Array.from({ length: 6 }, (_, n) => <CartaoEsqueleto key={`esqueleto-${n.toString()}`} />)
            : lista.map((i, n) => <CartaoImovel key={i.id} imovel={i} finalidade="venda" prioridade={n < 3} />)}
        </div>
        {destaques.erro && <p className="erro">{destaques.erro}</p>}
      </section>

      <section className="secao faixa-bolso">
        <div className="conteudo bolso-grade">
          <div>
            <h2>Quanto cabe no seu bolso?</h2>
            <p>
              Diga a renda da família e quanto tem de entrada. Em cada anúncio você passa a ver a parcela estimada e se
              ela cabe no seu orçamento.
            </p>
          </div>
          <Bolso aoAplicar={(max) => navegar(`/imoveis?finalidade=venda&precoMax=${max}`)} />
        </div>
      </section>

      <section className="secao conteudo">
        <div className="secao-topo">
          <h2>Acabaram de chegar</h2>
          <Link to="/imoveis?ordem=recentes" className="link-forte">
            Ver os mais novos <ArrowUpRight aria-hidden="true" />
          </Link>
        </div>
        <div className="grade-cartoes grade-4">
          {recentes.carregando
            ? Array.from({ length: 4 }, (_, n) => <CartaoEsqueleto key={`esqueleto-${n.toString()}`} />)
            : recentes.dados?.itens.map((i) => <CartaoImovel key={i.id} imovel={i} />)}
        </div>
      </section>

      <section className="secao faixa-proprietario">
        <div className="conteudo proprietario-grade">
          <div>
            <span className="rotulo-claro">
              {ehGuimaraes ? "Para quem quer vender ou construir" : "Para quem quer vender ou alugar"}
            </span>
            <h2>Quanto vale o seu imóvel? Descubra agora.</h2>
            <p>
              Estimativa na hora pelos imóveis parecidos do bairro. Se anunciar com a {site.marca.nomeCurto}, você ganha
              um link só seu para acompanhar visitas, propostas e o preço comparado ao bairro, sem precisar ligar para
              saber como está indo.
            </p>
            <div className="acoes-linha">
              <Link to="/quanto-vale" className="botao botao-grande">
                Ver quanto vale
              </Link>
              <Link to="/anunciar" className="botao botao-contorno-claro">
                Anunciar meu imóvel
              </Link>
            </div>
          </div>
          <ul className="proprietario-vantagens">
            <li>
              <Calculator aria-hidden="true" />
              <span>
                <strong>Avaliação instantânea</strong> Mediana do m² dos parecidos, com faixa e quantos entraram na
                conta.
              </span>
            </li>
            <li>
              <SearchCheck aria-hidden="true" />
              <span>
                <strong>Quem procura um imóvel como o seu</strong> Mostramos quantas buscas do site o seu imóvel atende.
              </span>
            </li>
            <li>
              <BellRing aria-hidden="true" />
              <span>
                <strong>Acompanhamento em tempo real</strong> Visitas, propostas e o que fazer para vender mais rápido.
              </span>
            </li>
          </ul>
        </div>
      </section>

      {bairros.length > 0 && (
        <section className="secao conteudo bairros">
          <h2>Procure pelo bairro no mapa ou na lista</h2>
          <MapaBairrosInicio bairros={bairros} />
          <ul className="bairros-lista">
            {bairros.slice(0, 36).map((b) => (
              <li key={b.nome}>
                <Link to={`/imoveis?bairros=${encodeURIComponent(b.nome)}`} title={`Imóveis ${noBairro(b.nome)}`}>
                  <span>{b.nome}</span>
                  <span className="bairro-total">{b.total}</span>
                </Link>
              </li>
            ))}
          </ul>
          {bairros.length > 36 && (
            <Link to="/imoveis" className="link-forte">
              Todos os {bairros.length} bairros na busca
            </Link>
          )}
        </section>
      )}

      <section className="secao conteudo" aria-label="Escolha com mais informação">
        <h2>Uma decisão melhor começa com uma comparação clara</h2>
        <p>
          Guarde os imóveis no coração e compare preço por m², despesas mensais e dados a confirmar antes de visitar.
        </p>
        <Link to="/favoritos" className="botao botao-contorno">
          Comparar meus favoritos
        </Link>
      </section>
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
              <strong>{ehGuimaraes ? "Venda o seu imóvel" : "Venda ou alugue o seu"}</strong>
              <span>Avaliação gratuita, fotos e anúncio nos principais portais.</span>
            </span>
          </Link>
        </div>
      </section>
    </>
  );
}

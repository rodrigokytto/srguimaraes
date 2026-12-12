import {
  Bath,
  BedDouble,
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  Expand,
  Heart,
  MapPin,
  MessageCircle,
  QrCode,
  Ruler,
  Share2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CartaoImovel } from "../components/CartaoImovel";
import { DadosAnuncio } from "../components/DadosAnuncio";
import { FormularioPedido } from "../components/FormularioPedido";
import { Foto } from "../components/Foto";
import { MapaLocalizacaoImovel } from "../components/MapaLocalizacaoImovel";
import { ModalQrCodeTour } from "../components/ModalQrCodeTour";
import { PreAnaliseCompra } from "../components/PreAnaliseCompra";
import { Simulador } from "../components/Simulador";
import { LinkTour360 } from "../components/tour360/LinkTour360";
import { VideosImovel } from "../components/VideosImovel";
import { api, type ImovelPublico, SITE } from "../lib/api";
import { useFavoritos } from "../lib/favoritos";
import { area, haQuanto, linkWhatsApp, num, precos, reais, TIPOS } from "../lib/formato";
import { useCarregar, useSite } from "../lib/marca";
import { useSeo } from "../lib/seo";
import { noBairro } from "../lib/texto";
import { videosDoImovel } from "../lib/videos";
import { NaoEncontrado } from "./NaoEncontrado";

export function Detalhe() {
  const { slug = "" } = useParams();
  const site = useSite();
  const r = useCarregar(() => api.imobiliaria.publico.detalhe.query({ site: SITE, chave: slug }), [slug]);
  const i = r.dados?.imovel;
  // biome-ignore lint/correctness/useExhaustiveDependencies: reposiciona a página quando o imóvel da rota muda.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  useEffect(() => {
    if (!i) return;
    if (window.location.hash === "#videos" || window.location.hash === "#videos-imovel") {
      const timer = setTimeout(() => {
        const el = document.getElementById("videos") || document.getElementById("videos-imovel");
        if (el) el.scrollIntoView({ behavior: "smooth" });
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [i]);

  useSeo({
    titulo: i ? `${i.titulo} · ${i.bairro} · ${site.marca.nomeCurto}` : site.marca.nome,
    descricao: i
      ? `${TIPOS[i.tipo]} ${i.finalidades.includes("venda") ? "à venda" : "para alugar"} no ${i.bairro}, ${i.cidade}. ${precos(
          i,
        )
          .map((p) => `${p.rotulo}: ${p.valor}`)
          .join(". ")}. Código ${i.codigo}.`
      : undefined,
    imagem: i?.fotos[0]?.url,
    jsonLd: i
      ? {
          "@context": "https://schema.org",
          "@type": "RealEstateListing",
          name: i.titulo,
          url: `${site.urlPublica.replace(/\/$/, "")}/imovel/${i.slug}`,
          image: i.fotos.map((f) => f.url),
          datePosted: i.publicadoEm,
          offers: precos(i)
            .filter((p) => p.valor !== "Sob consulta")
            .map((p) => ({
              "@type": "Offer",
              price: p.rotulo === "Venda" ? i.precoVenda : i.precoAluguel,
              priceCurrency: "BRL",
              businessFunction:
                p.rotulo === "Venda"
                  ? "http://purl.org/goodrelations/v1#Sell"
                  : "http://purl.org/goodrelations/v1#LeaseOut",
            })),
          address: { "@type": "PostalAddress", addressLocality: i.cidade, addressRegion: i.uf, addressCountry: "BR" },
        }
      : null,
  });

  if (r.erro) return <NaoEncontrado mensagem="Este imóvel não está mais disponível. Veja outros parecidos na busca." />;
  if (!i || !r.dados)
    return (
      <div className="conteudo detalhe-carregando" aria-busy="true">
        <span className="girando" />
      </div>
    );
  return <DetalheImovel imovel={i} similares={r.dados.similares} />;
}

function proximosDias(qtd: number) {
  const dias: { valor: string; semana: string; dia: string }[] = [];
  const d = new Date();
  while (dias.length < qtd) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() === 0) continue; // domingo sem visitas
    dias.push({
      valor: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`,
      semana: d.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", ""),
      dia: d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).replace(".", ""),
    });
  }
  return dias;
}

function DetalheImovel({ imovel: i, similares }: { imovel: ImovelPublico; similares: ImovelPublico[] }) {
  const site = useSite();
  const { eFavorito, alternar } = useFavoritos();
  const fotos = useMemo(() => [...i.fotos].sort((a, b) => a.ordem - b.ordem), [i.fotos]);
  const [atual, setAtual] = useState(0);
  const [tela, setTela] = useState(false);
  const [aba, setAba] = useState<"visita" | "proposta" | "interesse">("visita");
  const [dia, setDia] = useState<string | null>(null);
  const [periodo, setPeriodo] = useState<"manha" | "tarde" | "noite">("manha");
  const [valorProposta, setValorProposta] = useState("");
  const [forma, setForma] = useState<"a_vista" | "financiamento" | "permuta" | "outro">("financiamento");
  const [copiado, setCopiado] = useState(false);
  const [mostrarQrTour, setMostrarQrTour] = useState(false);
  const dias = useMemo(() => proximosDias(8), []);
  const reservado = i.status === "reservado";
  const vende = i.finalidades.includes("venda");
  const m2 = area(i);

  const passar = useCallback(
    (d: number) => setAtual((a) => (a + d + fotos.length) % Math.max(fotos.length, 1)),
    [fotos.length],
  );
  useEffect(() => {
    if (!tela) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTela(false);
      if (e.key === "ArrowRight") passar(1);
      if (e.key === "ArrowLeft") passar(-1);
    };
    window.addEventListener("keydown", tecla);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", tecla);
      document.body.style.overflow = "";
    };
  }, [tela, passar]);

  const whats = linkWhatsApp(
    i.finalidades.includes("venda")
      ? site.contatos.whatsappVendas
      : site.contatos.whatsappLocacao || site.contatos.whatsappVendas,
    `Olá! Tenho interesse no imóvel ${i.codigo} (${i.titulo}).`,
  );
  const compartilhar = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: i.titulo, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopiado(true);
        setTimeout(() => setCopiado(false), 2000);
      }
    } catch {
      /* compartilhamento cancelado */
    }
  };

  const compartilharWhatsApp = () => {
    const linkImovel = window.location.href;
    const precoFormatado = i.precoVenda
      ? reais(i.precoVenda)
      : i.precoAluguel
        ? `${reais(i.precoAluguel)}/mês`
        : "Sob consulta";
    const texto = `🏡 *${i.titulo}*\n📍 ${i.bairro}, ${i.cidade} - ${i.uf}\n💰 *Valor:* ${precoFormatado}\n📐 *Área:* ${m2 || "Consulte"} | 🛏 *Quartos:* ${i.quartos || "—"}${i.suites ? ` (${i.suites} suítes)` : ""} | 🚗 *Vagas:* ${i.vagas || "—"}\n\n📱 *Tour Virtual e Fotos completas:*\n${linkImovel}\n\nCódigo: *${i.codigo}*`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(texto)}`, "_blank");
  };

  const specs = [
    i.quartos > 0 && {
      icone: BedDouble,
      valor: i.quartos,
      rotulo: i.quartos === 1 ? "quarto" : "quartos",
      extra: i.suites ? `${i.suites} suíte${i.suites > 1 ? "s" : ""}` : null,
    },
    i.banheiros > 0 && {
      icone: Bath,
      valor: i.banheiros,
      rotulo: i.banheiros === 1 ? "banheiro" : "banheiros",
      extra: null,
    },
    i.vagas > 0 && { icone: Car, valor: i.vagas, rotulo: i.vagas === 1 ? "vaga" : "vagas", extra: null },
    m2 && {
      icone: Ruler,
      valor: m2,
      rotulo: i.areaConstruida ? "construídos" : "de terreno",
      extra: i.areaConstruida && i.areaTerreno ? `terreno ${num(i.areaTerreno)} m²` : null,
    },
  ].filter(Boolean) as { icone: typeof Bath; valor: string | number; rotulo: string; extra: string | null }[];

  return (
    <article className="detalhe">
      <div className="conteudo">
        <nav className="trilha" aria-label="Você está em">
          <Link to="/">Início</Link>
          <span aria-hidden="true">/</span>
          <Link to={`/imoveis?finalidade=${vende ? "venda" : "aluguel"}`}>{vende ? "Comprar" : "Alugar"}</Link>
          <span aria-hidden="true">/</span>
          <Link to={`/imoveis?bairros=${encodeURIComponent(i.bairro)}`}>{i.bairro}</Link>
        </nav>

        <section className="galeria-rolagem so-celular-bloco" aria-label="Fotos do imóvel">
          {fotos.map((f, n) => (
            <button
              key={f.url}
              type="button"
              onClick={() => {
                setAtual(n);
                setTela(true);
              }}
              aria-label={`Ver foto ${n + 1} de ${fotos.length}`}
            >
              <Foto src={f.url} alt={f.legenda ?? `${i.titulo}, foto ${n + 1}`} prioridade={n === 0} />
              <span className="galeria-contador">
                {n + 1}/{fotos.length}
              </span>
            </button>
          ))}
          {fotos.length === 0 && <Foto alt={i.titulo} />}
        </section>
        <div className={`galeria so-desktop-bloco galeria-${Math.min(fotos.length, 3)}`}>
          <button
            type="button"
            className="galeria-principal"
            onClick={() => fotos.length && setTela(true)}
            aria-label="Ver fotos em tela cheia"
          >
            <Foto src={fotos[0]?.url} alt={fotos[0]?.legenda ?? i.titulo} prioridade />
          </button>
          {fotos.slice(1, 3).map((f, n) => (
            <button
              key={f.url}
              type="button"
              className="galeria-lado"
              onClick={() => {
                setAtual(n + 1);
                setTela(true);
              }}
              aria-label={`Ver foto ${n + 2}`}
            >
              <Foto src={f.url} alt={f.legenda ?? `${i.titulo}, foto ${n + 2}`} />
            </button>
          ))}
          {fotos.length > 1 && (
            <button
              type="button"
              className="galeria-todas"
              onClick={() => {
                setAtual(0);
                setTela(true);
              }}
            >
              <Expand aria-hidden="true" /> {fotos.length} fotos
            </button>
          )}
          {reservado && <span className="selo selo-reservado galeria-selo">Reservado</span>}
        </div>
      </div>

      <div className="conteudo detalhe-grade">
        <div className="detalhe-principal">
          {videosDoImovel(i).length > 0 && (
            <a className="botao botao-contorno" href="#videos-imovel">
              Assistir aos vídeos do imóvel ({videosDoImovel(i).length})
            </a>
          )}
          <header className="detalhe-cabeca">
            <p className="detalhe-local">
              <MapPin aria-hidden="true" /> {i.bairro}, {i.cidade} - {i.uf}
              {i.nomeCondominio && <> · Condomínio {i.nomeCondominio}</>}
            </p>
            <h1>{i.titulo}</h1>
            <div className="detalhe-acoes">
              <span className="codigo disponivel">
                {i.status === "reservado"
                  ? "Reservado"
                  : i.atualizadoEm || i.publicadoEm
                    ? `Anúncio atualizado ${haQuanto(i.atualizadoEm || i.publicadoEm)}`
                    : "Disponibilidade a confirmar"}
              </span>
              <span className="codigo">Código {i.codigo}</span>
              {i.status !== "reservado" && <small>Confirme a disponibilidade com a equipe antes de agendar.</small>}
              <button
                type="button"
                className={`botao-texto ${eFavorito(i.codigo) ? "ativo" : ""}`}
                aria-pressed={eFavorito(i.codigo)}
                onClick={() => alternar(i.codigo)}
              >
                <Heart aria-hidden="true" /> {eFavorito(i.codigo) ? "Nos favoritos" : "Favoritar"}
              </button>
              <button type="button" className="botao-texto" onClick={compartilhar}>
                <Share2 aria-hidden="true" /> {copiado ? "Link copiado" : "Compartilhar"}
              </button>
              <button
                type="button"
                className="botao-texto"
                onClick={compartilharWhatsApp}
                title="Compartilhar ficha completa com fotos e tour no WhatsApp"
              >
                <MessageCircle aria-hidden="true" /> WhatsApp
              </button>
              <button
                type="button"
                className="botao-texto"
                onClick={() => setMostrarQrTour(true)}
                title="Abrir QR Code para fazer o Tour Virtual pelo celular"
              >
                <QrCode aria-hidden="true" /> Tour no celular
              </button>
            </div>
          </header>

          {specs.length > 0 && (
            <ul className="specs">
              {specs.map((s) => (
                <li key={s.rotulo}>
                  <s.icone aria-hidden="true" />
                  <span>
                    <strong>{s.valor}</strong> {s.rotulo}
                    {s.extra && <small>{s.extra}</small>}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <DadosAnuncio imovel={i} />
          <section className="detalhe-secao">
            <h2>Sobre o imóvel</h2>
            {i.descricao.split(/\n{2,}/).map((p, n) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: texto estático sem estado ou reordenação.
              <p key={n}>{p}</p>
            ))}
          </section>

          <div className="detalhe-midia">
            <VideosImovel key={i.id} videos={videosDoImovel(i)} />
            {i.fichaDetalhada && (
              <section className="ficha-publica" aria-labelledby="ficha-titulo">
                <h2 id="ficha-titulo">Mais detalhes para escolher seu imóvel</h2>
                <dl className="ficha-dados">
                  {Object.entries({
                    Condição: (
                      {
                        novo: "Novo",
                        usado: "Usado",
                        em_construcao: "Em construção",
                        na_planta: "Na planta",
                      } as Record<string, string>
                    )[i.fichaDetalhada.condicao ?? ""],
                    Conservação: (
                      { excelente: "Excelente", boa: "Boa", requer_reforma: "Requer reforma" } as Record<string, string>
                    )[i.fichaDetalhada.conservacao ?? ""],
                    Mobiliado: ({ sim: "Sim", parcial: "Parcialmente", nao: "Não" } as Record<string, string>)[
                      i.fichaDetalhada.mobiliado ?? ""
                    ],
                    Acessibilidade: ({ sim: "Sim", parcial: "Parcial", nao: "Não" } as Record<string, string>)[
                      i.fichaDetalhada.acessibilidade ?? ""
                    ],
                    "Ano de construção": i.fichaDetalhada.anoConstrucao,
                    Andar: i.fichaDetalhada.andar === 0 ? "Térreo" : i.fichaDetalhada.andar,
                    Elevador:
                      i.fichaDetalhada.elevador === undefined ? undefined : i.fichaDetalhada.elevador ? "Sim" : "Não",
                    "Orientação solar": i.fichaDetalhada.orientacaoSolar,
                  })
                    .filter(([, v]) => v !== undefined)
                    .map(([k, v]) => (
                      <div key={k}>
                        <dt>{k}</dt>
                        <dd>{v}</dd>
                      </div>
                    ))}
                </dl>
                {(i.fichaDetalhada.ambientes?.length ?? 0) > 0 && (
                  <>
                    <h3>Conheça os ambientes</h3>
                    <ul className="ambientes-publicos">
                      {i.fichaDetalhada.ambientes?.map((a, n) => (
                        // biome-ignore lint/suspicious/noArrayIndexKey: lista pública sem estado; ambientes podem ter o mesmo nome.
                        <li key={`${a.nome}-${n}`}>
                          <strong>{a.nome}</strong>
                          {a.area ? ` · ${a.area.toLocaleString("pt-BR")} m²` : ""}
                          {a.descricao && <p>{a.descricao}</p>}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </section>
            )}
          </div>

          {i.caracteristicas.length > 0 && (
            <section className="detalhe-secao">
              <h2>O que tem</h2>
              <ul className="caracteristicas">
                {i.caracteristicas.map((c) => (
                  <li key={c}>
                    <Check aria-hidden="true" /> {c}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="detalhe-secao">
            <h2>Valores</h2>
            <dl className="valores">
              {i.precoVenda ? (
                <div>
                  <dt>Preço pedido de venda</dt>
                  <dd>{reais(i.precoVenda)}</dd>
                </div>
              ) : null}
              {i.precoAluguel ? (
                <div>
                  <dt>Aluguel anunciado</dt>
                  <dd>{reais(i.precoAluguel)}/mês</dd>
                </div>
              ) : null}
              <div>
                <dt>Condomínio</dt>
                <dd>{i.valorCondominio == null ? "Não informado" : `${reais(i.valorCondominio)}/mês`}</dd>
              </div>
              <div>
                <dt>IPTU</dt>
                <dd>{i.iptuAnual == null ? "Não informado" : `${reais(i.iptuAnual)}/ano`}</dd>
              </div>
            </dl>
            {i.mercado && (
              <div className="mercado">
                <p>
                  <strong>R$ {i.mercado.precoM2.toLocaleString("pt-BR")}/m²</strong>{" "}
                  {i.mercado.diferencaPct <= -3
                    ? `· ${Math.abs(i.mercado.diferencaPct)}% abaixo`
                    : i.mercado.diferencaPct >= 3
                      ? `· ${i.mercado.diferencaPct}% acima`
                      : "· próximo da mediana"}{" "}
                  da mediana anunciada de {i.mercado.amostra} {i.mercado.grupo} à venda {noBairro(i.bairro)} (R${" "}
                  {i.mercado.medianaBairro.toLocaleString("pt-BR")}/m²).
                </p>
                <p>
                  Base: área {i.mercado.base === "terreno" ? "do terreno" : "construída"}. Comparação de preços pedidos
                  no acervo, sem incluir este anúncio. Não representa preço de venda concluída nem avaliação do imóvel.
                </p>
                <div
                  className="mercado-barra"
                  role="img"
                  aria-label="Comparação do preço do metro quadrado com o bairro"
                >
                  <span className="mercado-media" style={{ left: "50%" }} />
                  <span
                    className="mercado-ponto"
                    style={{ left: `${Math.min(95, Math.max(5, 50 + i.mercado.diferencaPct))}%` }}
                  />
                </div>
                <div className="mercado-eixo">
                  <span>mais barato</span>
                  <span>mediana do acervo</span>
                  <span>mais caro</span>
                </div>
                <p className="nota">
                  Comparação pela área {i.mercado.base === "terreno" ? "do terreno" : "construída"} com os anúncios da
                  imobiliária, sem anúncios marcados como vendidos; não é avaliação oficial nem preço transacionado.
                  Calculado em {new Date(i.mercado.calculadoEm).toLocaleString("pt-BR")}. Atualizações cadastrais do
                  recorte: {new Date(i.mercado.referenciaMaisAntiga).toLocaleDateString("pt-BR")} a{" "}
                  {new Date(i.mercado.referenciaMaisRecente).toLocaleDateString("pt-BR")}.{" "}
                  {i.mercado.amostra < 20
                    ? "Amostra pequena; não representa todo o mercado local."
                    : "Amostra exclusiva do acervo próprio; não representa todo o mercado local."}
                </p>
              </div>
            )}
            <ul className="condicoes">
              {i.aceitaFinanciamento && <li>Aceita financiamento</li>}
              {i.aceitaPermuta && <li>Aceita permuta</li>}
              {i.mcmv && <li>Enquadra no Minha Casa, Minha Vida</li>}
            </ul>
          </section>

          {vende && i.precoVenda && !reservado ? (
            <PreAnaliseCompra
              key={i.id}
              imovel={i.slug}
              codigo={i.codigo}
              valor={i.precoVenda}
              financiamentoInformado={i.aceitaFinanciamento}
            />
          ) : null}

          {vende && i.precoVenda && i.aceitaFinanciamento ? (
            <section className="detalhe-secao">
              <h2>Quanto fica a parcela</h2>
              <Simulador valorInicial={i.precoVenda} compacto />
              <Link to="/financiamento" className="link-forte">
                Simulação completa e documentos para o banco
              </Link>
            </section>
          ) : null}

          <MapaLocalizacaoImovel bairro={i.bairro} cidade={i.cidade} uf={i.uf} titulo={i.titulo} />
        </div>

        <aside className="detalhe-lado" id="contato">
          <div className="painel-contato">
            <div className="painel-precos">
              {precos(i).map((p) => (
                <p key={p.rotulo}>
                  <span>{p.rotulo}</span>
                  <strong>{p.valor}</strong>
                  {p.extra && <small>{p.extra}</small>}
                </p>
              ))}
            </div>
            {vende && i.precoVenda && !reservado && (
              <a className="botao botao-largo" href="#credito-imovel">
                Gostei! Quero analisar meu financiamento
              </a>
            )}
            {whats && (
              <a className="botao botao-whats botao-largo" href={whats} target="_blank" rel="noreferrer">
                <MessageCircle aria-hidden="true" /> Conversar no WhatsApp
              </a>
            )}
            <div className="abas" role="tablist" aria-label="Como prefere seguir">
              {(
                [
                  ["visita", "Agendar visita"],
                  ["proposta", "Fazer proposta"],
                  ["interesse", "Tirar dúvida"],
                ] as const
              ).map(([v, t]) => (
                <button
                  key={v}
                  type="button"
                  role="tab"
                  aria-selected={aba === v}
                  className={aba === v ? "ativo" : ""}
                  onClick={() => setAba(v)}
                  disabled={v === "proposta" && reservado}
                >
                  {t}
                </button>
              ))}
            </div>

            {aba === "visita" && (
              <FormularioPedido
                key="visita"
                tipo="visita"
                imovel={i.slug}
                imovelCodigo={i.codigo}
                pedirMensagem={false}
                extra={() => (dia ? { visita: { data: dia, periodo } } : "Escolha um dia para a visita.")}
              >
                <fieldset className="escolha-dia">
                  <legend>Melhor dia</legend>
                  <div className="dias">
                    {dias.map((d) => (
                      <button
                        key={d.valor}
                        type="button"
                        aria-pressed={dia === d.valor}
                        className={dia === d.valor ? "ativo" : ""}
                        onClick={() => setDia(d.valor)}
                      >
                        <span>{d.semana}</span>
                        <strong>{d.dia}</strong>
                      </button>
                    ))}
                  </div>
                </fieldset>
                <fieldset>
                  <legend>Período</legend>
                  <div className="pilulas">
                    {(
                      [
                        ["manha", "Manhã"],
                        ["tarde", "Tarde"],
                        ["noite", "Fim de tarde"],
                      ] as const
                    ).map(([v, t]) => (
                      <button
                        key={v}
                        type="button"
                        aria-pressed={periodo === v}
                        className={periodo === v ? "ativo" : ""}
                        onClick={() => setPeriodo(v)}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </fieldset>
              </FormularioPedido>
            )}
            {aba === "proposta" && (
              <FormularioPedido
                key="proposta"
                tipo="proposta"
                imovel={i.slug}
                imovelCodigo={i.codigo}
                extra={() =>
                  Number(valorProposta) > 0
                    ? { proposta: { valor: Number(valorProposta), forma } }
                    : "Informe o valor da proposta."
                }
              >
                <div className="campos-dupla">
                  <div className="campo">
                    <label htmlFor="proposta-valor">Valor oferecido (R$)</label>
                    <input
                      id="proposta-valor"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      value={valorProposta}
                      onChange={(e) => setValorProposta(e.target.value)}
                      placeholder={String((vende ? i.precoVenda : i.precoAluguel) ?? "")}
                    />
                  </div>
                  <div className="campo">
                    <label htmlFor="proposta-forma">Forma de pagamento</label>
                    <select
                      id="proposta-forma"
                      value={forma}
                      onChange={(e) => setForma(e.target.value as typeof forma)}
                    >
                      <option value="financiamento">Financiamento</option>
                      <option value="a_vista">À vista</option>
                      <option value="permuta">Permuta</option>
                      <option value="outro">Outra</option>
                    </select>
                  </div>
                </div>
              </FormularioPedido>
            )}
            {aba === "interesse" && (
              <FormularioPedido
                key="interesse"
                tipo="interesse"
                imovel={i.slug}
                imovelCodigo={i.codigo}
                mensagemPadrao={`Gostaria de mais informações sobre o imóvel ${i.codigo}.`}
              />
            )}
          </div>
        </aside>
      </div>

      {similares.length > 0 && (
        <section className="secao conteudo">
          <div className="secao-topo">
            <h2>Parecidos com este</h2>
          </div>
          <div className="grade-cartoes grade-4">
            {similares.map((s) => (
              <CartaoImovel key={s.id} imovel={s} />
            ))}
          </div>
        </section>
      )}

      <div className="barra-acao so-celular">
        <span className="barra-acao-preco">
          <span>{precos(i)[0]?.rotulo}</span>
          <strong>{precos(i)[0]?.valor}</strong>
        </span>
        <span className="barra-acao-botoes">
          {whats && (
            <a
              className="botao botao-whats"
              href={whats}
              target="_blank"
              rel="noreferrer"
              aria-label="Conversar no WhatsApp"
            >
              <MessageCircle aria-hidden="true" />
            </a>
          )}
          <LinkTour360 codigo={i.codigo} />
          <a className="botao" href="#contato">
            {reservado ? "Tirar dúvida" : "Agendar visita"}
          </a>
        </span>
      </div>

      {mostrarQrTour && (
        <ModalQrCodeTour
          imovel={{
            codigo: i.codigo,
            titulo: i.titulo,
            slug: i.slug,
            bairro: i.bairro,
            cidade: i.cidade,
            precoVenda: i.precoVenda,
            precoAluguel: i.precoAluguel,
            tourUrl: i.tourUrl,
            fotoCapa: fotos[0]?.url,
          }}
          aoFechar={() => setMostrarQrTour(false)}
        />
      )}

      {tela && fotos.length > 0 && (
        <div className="tela-fotos" role="dialog" aria-modal="true" aria-label="Fotos do imóvel">
          <button type="button" className="tela-fechar" onClick={() => setTela(false)} aria-label="Fechar">
            <X aria-hidden="true" />
          </button>
          <button type="button" className="tela-seta esquerda" onClick={() => passar(-1)} aria-label="Foto anterior">
            <ChevronLeft aria-hidden="true" />
          </button>
          <figure>
            <Foto src={fotos[atual]?.url} alt={fotos[atual]?.legenda ?? `${i.titulo}, foto ${atual + 1}`} prioridade />
            <figcaption>
              {atual + 1} de {fotos.length}
              {fotos[atual]?.legenda ? ` · ${fotos[atual]?.legenda}` : ""}
            </figcaption>
          </figure>
          <button type="button" className="tela-seta direita" onClick={() => passar(1)} aria-label="Próxima foto">
            <ChevronRight aria-hidden="true" />
          </button>
        </div>
      )}
    </article>
  );
}

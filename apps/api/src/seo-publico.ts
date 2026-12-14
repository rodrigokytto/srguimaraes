/**
 * Metadados das páginas públicas do site da imobiliária, gravados no HTML antes de ele sair do servidor.
 *
 * O site é uma aplicação React: sem isto, toda página chegava com o mesmo título, sem descrição própria, sem
 * imagem de prévia e sem endereço canônico. Na prática, o link de um imóvel mandado no WhatsApp aparecia sem foto
 * nem preço, e o Google recebia 300+ páginas iguais. Aqui o servidor preenche título, descrição, prévia
 * (Open Graph/Twitter), endereço canônico e os dados estruturados (schema.org) de cada imóvel.
 */

export interface ImovelSeo {
  slug: string;
  codigo: string;
  titulo: string;
  descricao: string;
  tipo: string;
  finalidades: readonly string[];
  bairro: string;
  cidade: string;
  uf: string;
  precoVenda?: number;
  precoAluguel?: number;
  quartos: number;
  banheiros: number;
  vagas: number;
  areaConstruida?: number;
  areaTerreno?: number;
  fotos: readonly { url: string }[];
}

export interface SiteSeo {
  nome: string;
  creci: string;
  cidade: string;
  uf: string;
  telefone: string | null;
  endereco: string;
  logoUrl: string | null;
}

export interface MetaPagina {
  titulo: string;
  descricao: string;
  canonica: string;
  imagem: string | null;
  tipoOg: "website" | "product";
  jsonLd: unknown[];
}

const PAGINAS: Record<string, { titulo: string; descricao: (s: SiteSeo) => string }> = {
  "/": {
    titulo: "Construção Civil e Empreendimentos de Alto Padrão em {cidade}",
    descricao: (s) =>
      `Construção civil de alto padrão, projetos de engenharia vertical, edifícios e imóveis para compra e venda em ${s.cidade} - ${s.uf} com a ${s.nome}. Solidez que constrói. Confiança que realiza.`,
  },
  "/imoveis": {
    titulo: "Imóveis em {cidade}",
    descricao: (s) => `Veja os imóveis da ${s.nome} em ${s.cidade}: filtre por bairro, preço, quartos e financiamento.`,
  },
  "/financiamento": {
    titulo: "Simular financiamento imobiliário",
    descricao: (s) =>
      `Simule parcela, entrada e renda para financiar seu imóvel em ${s.cidade}. Atendimento da ${s.nome} do início ao registro.`,
  },
  "/quanto-vale": {
    titulo: "Quanto vale o seu imóvel?",
    descricao: (s) =>
      `Estimativa do valor do seu imóvel a partir dos imóveis parecidos do bairro em ${s.cidade}. Sem compromisso.`,
  },
  "/anunciar": {
    titulo: "Anunciar meu imóvel para vender ou alugar",
    descricao: (s) =>
      `Venda ou alugue seu imóvel com a ${s.nome}: avaliação, fotos, anúncio no site e nos portais e acompanhamento das visitas.`,
  },
  "/descobrir": {
    titulo: "Monte sua seleção de imóveis",
    descricao: (s) =>
      `Conte o que importa para você e receba os imóveis de ${s.cidade} que combinam com o seu momento.`,
  },
  "/encomendar": {
    titulo: "Encomende o imóvel que você procura",
    descricao: (s) => `Não achou? Diga o que procura em ${s.cidade} e a ${s.nome} avisa quando aparecer.`,
  },
  "/a-imobiliaria": {
    titulo: "A imobiliária",
    descricao: (s) => `${s.nome} (${s.creci}): venda e locação de imóveis em ${s.cidade} - ${s.uf}. ${s.endereco}.`,
  },
  "/loja-resolve": {
    titulo: "Serviços e manutenção para o seu imóvel",
    descricao: (s) => `Manutenção, reformas e serviços para casas e empresas em ${s.cidade}.`,
  },
  "/privacidade": {
    titulo: "Privacidade e dados pessoais",
    descricao: (s) => `Como a ${s.nome} usa e protege os seus dados pessoais.`,
  },
};

const TIPOS: Record<string, string> = {
  casa: "Casa",
  casa_condominio: "Casa em condomínio",
  apartamento: "Apartamento",
  terreno: "Terreno",
  sala_comercial: "Sala comercial",
  predio_comercial: "Prédio comercial",
  barracao: "Barracão",
  chacara: "Chácara",
  sitio: "Sítio",
  fazenda: "Fazenda",
  sobrado: "Sobrado",
  kitnet: "Kitnet",
};

const reais = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).replace(/\s/g, " ");

function cortar(texto: string, max: number) {
  const limpo = texto.replace(/\s+/g, " ").trim();
  if (limpo.length <= max) return limpo;
  const corte = limpo.slice(0, max - 1);
  return `${corte.slice(0, corte.lastIndexOf(" ") > max * 0.6 ? corte.lastIndexOf(" ") : corte.length)}…`;
}

function organizacao(site: SiteSeo, origem: string) {
  return {
    "@context": "https://schema.org",
    "@type": "RealEstateAgent",
    name: site.nome,
    url: `${origem}/`,
    ...(site.logoUrl ? { logo: new URL(site.logoUrl, origem).toString() } : {}),
    ...(site.telefone ? { telephone: site.telefone } : {}),
    address: {
      "@type": "PostalAddress",
      streetAddress: site.endereco,
      addressLocality: site.cidade,
      addressRegion: site.uf,
      addressCountry: "BR",
    },
    areaServed: `${site.cidade} - ${site.uf}`,
    identifier: site.creci,
  };
}

/** Metadados de uma rota pública. Rota desconhecida recebe os dados da página inicial com o próprio endereço. */
export function metaDaPagina(caminho: string, site: SiteSeo, origem: string, imovel?: ImovelSeo | null): MetaPagina {
  const base = origem.replace(/\/$/, "");
  const rota = (caminho.split("?")[0] ?? "/").replace(/\/+$/, "") || "/";
  const sufixo = ` · ${site.nome}`;

  if (imovel) {
    const tipo = TIPOS[imovel.tipo] ?? "Imóvel";
    const venda = imovel.finalidades.includes("venda") && imovel.precoVenda;
    const aluguel = imovel.finalidades.includes("aluguel") && imovel.precoAluguel;
    const finalidade = venda ? "à venda" : aluguel ? "para alugar" : "";
    const preco = venda
      ? reais(imovel.precoVenda!)
      : aluguel
        ? `${reais(imovel.precoAluguel!)}/mês`
        : "Preço sob consulta";
    const detalhes = [
      imovel.quartos ? `${imovel.quartos} ${imovel.quartos === 1 ? "quarto" : "quartos"}` : "",
      imovel.areaConstruida ? `${Math.round(imovel.areaConstruida)} m²` : "",
      !imovel.areaConstruida && imovel.areaTerreno ? `terreno de ${Math.round(imovel.areaTerreno)} m²` : "",
      imovel.vagas ? `${imovel.vagas} ${imovel.vagas === 1 ? "vaga" : "vagas"}` : "",
    ].filter(Boolean);
    const canonica = `${base}/imovel/${imovel.slug}`;
    const imagem = imovel.fotos[0]?.url ? new URL(imovel.fotos[0].url, base).toString() : null;
    // O preço nunca é cortado: é o que faz a pessoa abrir o link no WhatsApp ou no Google.
    const titulo = `${cortar(`${tipo} ${finalidade} no ${imovel.bairro}`, Math.max(30, 68 - preco.length))} · ${preco}`;
    const descricao = cortar(
      `${preco}. ${detalhes.join(", ")}${detalhes.length ? ". " : ""}${imovel.descricao} Código ${imovel.codigo}.`,
      160,
    );
    const anuncio = {
      "@context": "https://schema.org",
      "@type": "RealEstateListing",
      name: imovel.titulo,
      description: cortar(imovel.descricao, 500),
      url: canonica,
      ...(imagem ? { image: imovel.fotos.slice(0, 6).map((f) => new URL(f.url, base).toString()) } : {}),
      identifier: imovel.codigo,
      ...(venda || aluguel
        ? {
            offers: {
              "@type": "Offer",
              price: venda ? imovel.precoVenda : imovel.precoAluguel,
              priceCurrency: "BRL",
              availability: "https://schema.org/InStock",
              businessFunction: venda
                ? "http://purl.org/goodrelations/v1#Sell"
                : "http://purl.org/goodrelations/v1#LeaseOut",
              seller: { "@type": "RealEstateAgent", name: site.nome },
            },
          }
        : {}),
      about: {
        "@type": imovel.tipo === "apartamento" ? "Apartment" : /^(casa|sobrado)/.test(imovel.tipo) ? "House" : "Place",
        ...(imovel.quartos ? { numberOfRooms: imovel.quartos } : {}),
        ...(imovel.banheiros ? { numberOfBathroomsTotal: imovel.banheiros } : {}),
        ...(imovel.areaConstruida
          ? { floorSize: { "@type": "QuantitativeValue", value: imovel.areaConstruida, unitCode: "MTK" } }
          : {}),
        address: {
          "@type": "PostalAddress",
          addressLocality: imovel.cidade,
          addressRegion: imovel.uf,
          addressCountry: "BR",
          streetAddress: imovel.bairro,
        },
      },
    };
    const trilha = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Início", item: `${base}/` },
        {
          "@type": "ListItem",
          position: 2,
          name: venda ? "Comprar" : "Alugar",
          item: `${base}/imoveis?finalidade=${venda ? "venda" : "aluguel"}`,
        },
        { "@type": "ListItem", position: 3, name: imovel.titulo, item: canonica },
      ],
    };
    return { titulo: titulo + sufixo, descricao, canonica, imagem, tipoOg: "product", jsonLd: [anuncio, trilha] };
  }

  const pagina = PAGINAS[rota] ?? PAGINAS["/"]!;
  const finalidade = /[?&]finalidade=(venda|aluguel)/.exec(caminho)?.[1];
  let titulo = pagina.titulo.replace("{cidade}", site.cidade);
  if (rota === "/imoveis" && finalidade)
    titulo = finalidade === "venda" ? `Imóveis à venda em ${site.cidade}` : `Imóveis para alugar em ${site.cidade}`;
  const canonica =
    rota === "/imoveis" && finalidade
      ? `${base}/imoveis?finalidade=${finalidade}`
      : `${base}${rota === "/" ? "/" : rota}`;
  return {
    titulo: titulo + sufixo,
    descricao: cortar(pagina.descricao(site), 160),
    canonica,
    imagem: site.logoUrl ? new URL(site.logoUrl, base).toString() : null,
    tipoOg: "website",
    jsonLd: rota === "/" || rota === "/a-imobiliaria" ? [organizacao(site, base)] : [],
  };
}

const html = (v: string) =>
  v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** JSON dentro de <script>: sem "</" para ninguém fechar a tag com o texto de um anúncio. */
const jsonSeguro = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c").replace(/>/g, "\\u003e");

/** Troca título e descrição do index.html e acrescenta prévia, canônica e dados estruturados. */
export function injetarMeta(documento: string, meta: MetaPagina, nomeSite: string): string {
  const tags = [
    `<link rel="canonical" href="${html(meta.canonica)}" />`,
    `<meta property="og:type" content="${meta.tipoOg}" />`,
    `<meta property="og:site_name" content="${html(nomeSite)}" />`,
    `<meta property="og:locale" content="pt_BR" />`,
    `<meta property="og:title" content="${html(meta.titulo)}" />`,
    `<meta property="og:description" content="${html(meta.descricao)}" />`,
    `<meta property="og:url" content="${html(meta.canonica)}" />`,
    ...(meta.imagem
      ? [
          `<meta property="og:image" content="${html(meta.imagem)}" />`,
          `<meta name="twitter:image" content="${html(meta.imagem)}" />`,
        ]
      : []),
    `<meta name="twitter:card" content="${meta.imagem && meta.tipoOg === "product" ? "summary_large_image" : "summary"}" />`,
    `<meta name="twitter:title" content="${html(meta.titulo)}" />`,
    `<meta name="twitter:description" content="${html(meta.descricao)}" />`,
    ...meta.jsonLd.map((j) => `<script type="application/ld+json">${jsonSeguro(j)}</script>`),
  ].join("\n    ");
  let saida = documento.replace(/<title>[\s\S]*?<\/title>/, `<title>${html(meta.titulo)}</title>`);
  saida = /<meta name="description"[^>]*>/.test(saida)
    ? saida.replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${html(meta.descricao)}" />`)
    : saida.replace("</title>", `</title>\n    <meta name="description" content="${html(meta.descricao)}" />`);
  return saida.replace("</head>", `    ${tags}\n  </head>`);
}

import { type AnuncioMercado, ErroFonteMercado, type FonteMercado } from "@plataforma/mod-integracoes";
import { requisitarPublico } from "./leitura-publica.ts";
import { classificarTipoMercado } from "./radar-mercado.ts";
import { permiteRobo } from "./robots-publicos.ts";

/*
 * Concorrentes regionais (imobiliárias e construtoras) com site próprio e listagem pública.
 * Leitura conservadora: respeita robots.txt em cada caminho, não usa login, cookie nem JavaScript,
 * identifica o robô, espera entre páginas e lê no máximo `limite` anúncios por site e por dia.
 * Só entram campos do imóvel (preço, área, cômodos, bairro, link). Nome, telefone e e-mail do anunciante
 * nunca são lidos nem guardados, mesmo quando o JSON-LD do site os traz.
 */

export interface SiteConcorrente {
  id: string;
  nome: string;
  segmento: "imobiliaria" | "construtora";
  origem: string;
  cidade: string;
  /** Páginas de listagem pública (caminho absoluto; parâmetro só quando a listagem pública exige). */
  listagens: string[];
  /** Caminho de página de imóvel no site (comparado ao `pathname`). */
  detalhe: RegExp;
  limite?: number;
}

/** Levantamento de 23/10/2026: sites com listagem estática e robots que permite leitura. */
export const SITES_CONCORRENTES: SiteConcorrente[] = [
  {
    id: "pompeu",
    nome: "Pompeu Imobiliária",
    segmento: "imobiliaria",
    origem: "https://www.pompeuimobiliaria.com.br",
    cidade: "Tangará da Serra",
    listagens: ["/vendas"],
    detalhe: /^\/vendas\/\d+-[a-z0-9-]+$/,
    limite: 15,
  },
  {
    id: "mp",
    nome: "MP Imobiliária",
    segmento: "imobiliaria",
    origem: "https://mpimobiliaria.com",
    cidade: "Tangará da Serra",
    listagens: ["/imoveis"],
    detalhe: /^\/imoveis\/[a-z0-9-]+$/,
    limite: 15,
  },
  {
    id: "golin",
    nome: "Golin Imobiliária",
    segmento: "imobiliaria",
    origem: "https://www.golinimobiliaria.com.br",
    cidade: "Tangará da Serra",
    listagens: [
      "/imovel/venda/casa/tangara-da-serra",
      "/imovel/venda/apartamento/tangara-da-serra",
      "/imovel/venda/terreno/tangara-da-serra",
    ],
    detalhe: /^\/imovel\/\d+\/[a-z0-9-]+$/,
  },
  {
    id: "hc",
    nome: "HC Negócios Imobiliários",
    segmento: "imobiliaria",
    origem: "https://hcnegociosimobiliarios.com.br",
    cidade: "Tangará da Serra",
    listagens: ["/imoveis"],
    detalhe: /^\/[a-z0-9-]{12,}$/,
  },
  {
    id: "consorte",
    nome: "Consorte Imobiliária",
    segmento: "imobiliaria",
    origem: "https://consorteimobiliaria.com.br",
    cidade: "Tangará da Serra",
    listagens: ["/imoveis"],
    detalhe: /^\/[a-z0-9-]{12,}$/,
  },
  {
    id: "portal-cerrado",
    nome: "Portal do Cerrado",
    segmento: "imobiliaria",
    origem: "https://grupoportaldocerrado.com.br",
    cidade: "Tangará da Serra",
    listagens: ["/site/categoria/casa", "/site/categoria/apartamento", "/site/categoria/terreno"],
    detalhe: /^\/site\/imovel\/[a-z0-9-]+$/,
  },
  {
    id: "kalari",
    nome: "Kalari Negócios Imobiliários",
    segmento: "imobiliaria",
    origem: "https://kalarinegociosimobiliarios.com.br",
    cidade: "Sapezal",
    listagens: ["/imoveis?pretensao=comprar"],
    detalhe: /^\/imovel\/\d+\/comprar\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/,
  },
  {
    id: "casarao",
    nome: "Imobiliária Casarão (inclui lançamentos)",
    segmento: "construtora",
    origem: "https://www.imobcasarao.com.br",
    cidade: "Sapezal",
    listagens: ["/buscar/sapezal-mt-brasil/venda", "/buscar/lancamento"],
    detalhe: /^\/imoveis\/[a-z0-9-]+$/i,
  },
  {
    id: "brolio",
    nome: "Grupo Brolio",
    segmento: "imobiliaria",
    origem: "https://grupobrolio.com.br",
    cidade: "Campo Novo do Parecis",
    listagens: ["/site/"],
    detalhe: /^\/site\/imovel\/[a-z0-9-]+$/,
  },
  {
    id: "casaecia",
    nome: "Imóveis Casa E Cia",
    segmento: "imobiliaria",
    origem: "https://www.imoveiscasaecia.com.br",
    cidade: "Diamantino",
    listagens: ["/"],
    detalhe: /^\/\d+\/imoveis\/venda-[a-z0-9-]+$/,
  },
];

const CIDADES_REGIAO = [
  "Tangará da Serra",
  "Sapezal",
  "Campo Novo do Parecis",
  "Diamantino",
  "Barra do Bugres",
  "Nova Olímpia",
  "Denise",
  "Santo Afonso",
  "Nova Marilândia",
  "Arenápolis",
  "Brasnorte",
];

const entidades: Record<string, string> = { nbsp: " ", amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", sup2: "²" };
export const textoHtml = (s: string) =>
  s
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&([a-z0-9]+);/gi, (o, k: string) => {
      if (entidades[k] !== undefined) return entidades[k]!;
      // &aacute; &ccedil; &atilde; ...: letra base + acento combinado e normalização.
      const m = /^([a-z])(acute|grave|circ|tilde|cedil|uml)$/i.exec(k);
      const marca = { acute: "́", grave: "̀", circ: "̂", tilde: "̃", cedil: "̧", uml: "̈" };
      return m ? `${m[1]}${marca[m[2]!.toLowerCase() as keyof typeof marca]}`.normalize("NFC") : o;
    })
    .replace(/\s+/g, " ")
    .trim();

/** "1.500.000,00", "1500000", "400000.00" → número. */
export function numeroBr(s: string | number | undefined | null): number | null {
  if (typeof s === "number") return Number.isFinite(s) ? s : null;
  if (!s) return null;
  const t = String(s).trim();
  const n = /,\d{1,2}$/.test(t)
    ? Number(t.replace(/\./g, "").replace(",", "."))
    : /^\d{1,3}(\.\d{3})+$/.test(t)
      ? Number(t.replace(/\./g, ""))
      : Number(t);
  return Number.isFinite(n) ? n : null;
}

type No = Record<string, unknown>;
/** Todos os objetos do JSON-LD (com @graph e listas), ignorando blocos inválidos. */
function nosJsonLd(html: string): No[] {
  const nos: No[] = [];
  const visitar = (v: unknown) => {
    if (Array.isArray(v)) v.forEach(visitar);
    else if (v && typeof v === "object") {
      const o = v as No;
      nos.push(o);
      if (o["@graph"]) visitar(o["@graph"]);
    }
  };
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi))
    try {
      visitar(JSON.parse(m[1]!));
    } catch {
      // JSON-LD malformado no site: segue com as outras pistas.
    }
  return nos;
}
const tipos = (o: No) => [o["@type"]].flat().map(String);
const precoDe = (o: unknown): number | null => {
  if (!o || typeof o !== "object") return null;
  const x = o as No;
  const oferta = [x.offers].flat()[0] as No | undefined;
  return numeroBr((oferta?.price ?? x.price) as string | number | undefined);
};
const meta = (html: string, prop: string) =>
  textoHtml(
    new RegExp(`<meta[^>]+(?:property|name)="${prop}"[^>]*content="([^"]*)"`, "i").exec(html)?.[1] ??
      new RegExp(`<meta[^>]+content="([^"]*)"[^>]*(?:property|name)="${prop}"`, "i").exec(html)?.[1] ??
      "",
  );

/** Links de imóvel da listagem (HTML e ItemList do JSON-LD), com o preço da lista quando houver. */
export function linksListagem(html: string, site: SiteConcorrente) {
  const achados = new Map<string, number | null>();
  const aceitar = (bruto: string, preco: number | null) => {
    try {
      const u = new URL(bruto.startsWith("//") ? `https:${bruto}` : bruto, site.origem);
      if (u.origin !== new URL(site.origem).origin || !site.detalhe.test(u.pathname)) return;
      const chave = `${u.origin}${u.pathname}`;
      if (!achados.has(chave) || (preco && !achados.get(chave))) achados.set(chave, preco);
    } catch {
      // link inválido
    }
  };
  for (const no of nosJsonLd(html))
    if (tipos(no).includes("ItemList"))
      for (const el of [no.itemListElement].flat() as No[]) {
        const item = (el?.item ?? el) as No | string | undefined;
        const url = typeof item === "string" ? item : ((item?.url ?? el?.url) as string | undefined);
        if (url) aceitar(url, typeof item === "object" ? precoDe(item) : null);
      }
  for (const m of html.matchAll(/(?:href|data-link)="([^"#?]+)"/gi)) aceitar(m[1]!, null);
  return achados;
}

const semComodosTipo = (t: AnuncioMercado["tipo"]) => t === "terreno" || t === "rural";
const regioes = (s: string) => CIDADES_REGIAO.find((c) => s.toLowerCase().includes(c.toLowerCase()));
/**
 * Contagem plausível: o padrão com rótulo ("Quartos: 3") vem antes do solto ("3 quartos"). Entre os soltos vale o
 * último, o mais perto do preço (antes dele as páginas costumam ter filtros de busca, como "2 dormitórios").
 */
const conta = (texto: string, padroes: RegExp[]) => {
  for (const p of padroes) {
    const validos = [...texto.matchAll(new RegExp(p.source, "gi"))]
      .map((m) => Number(m[1]))
      .filter((n) => Number.isInteger(n) && n >= 0 && n <= 30);
    if (validos.length) return validos.at(-1)!;
  }
  return null;
};

/** Página de um imóvel → anúncio comparável, ou null quando a página não traz preço legível. */
export function lerDetalheConcorrente(
  html: string,
  url: string,
  site: SiteConcorrente,
  agora: Date,
  precoLista: number | null = null,
): AnuncioMercado | null {
  const nos = nosJsonLd(html);
  const imovel = nos.find((o) =>
    tipos(o).some((t) => /RealEstateListing|Product|Accommodation|House|Apartment|Residence/.test(t)),
  );
  const ofertas = [imovel?.offers].flat().filter(Boolean) as No[];
  if (ofertas.some((o) => /SoldOut|OutOfStock|Discontinued/i.test(String(o.availability ?? "")))) return null;
  const acao = nos.find((o) => tipos(o).includes("BuyAction"));
  const sobre = (imovel?.about ?? {}) as No;
  // Alguns sites põem só o código no `name` do JSON-LD ("840"): aí vale o og:title.
  const nomeLd = textoHtml(String(imovel?.name ?? ""));
  const legivel = (s: string) => (/[a-zà-ú]{3}/i.test(s) ? s : "");
  const tituloPagina = textoHtml(/<title>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? "");
  const titulo = legivel(nomeLd) || legivel(meta(html, "og:title")) || tituloPagina;
  // Estado do próprio título, sem contaminar a decisão com anúncios relacionados no rodapé.
  if (/\b(?:vendid[oa]s?|alugad[oa]s?)\b/i.test(titulo)) return null;
  if (/\b(?:aluga(?:-se)?|aluguel|loca[çc][aã]o)\b/i.test(titulo) && !/\bvend[ae]\b/i.test(titulo)) return null;
  const descricao = textoHtml(String(imovel?.description ?? ""));
  const pagina = textoHtml(html);
  // Preço: Offer do JSON-LD, BuyAction, og:title ("Venda: R$ ..."), "Valor: R$" no texto e, por fim, o da listagem.
  const precoTexto = /(?:valor(?:\s+de\s+venda)?|venda)\s*:?\s*R\$\s*([\d.]+(?:,\d{2})?)/i.exec(pagina);
  let preco =
    precoDe(imovel) ??
    precoDe(acao) ??
    numeroBr(/R\$\s*([\d.]+(?:,\d{2})?)/.exec(meta(html, "og:title"))?.[1]) ??
    numeroBr(precoTexto?.[1]) ??
    precoLista;
  if (!preco || preco < 20_000) return null;
  preco = Math.round(preco);
  // Especificações só do trecho do próprio imóvel (a página costuma listar outros imóveis abaixo).
  const janela = precoTexto ? pagina.slice(Math.max(0, precoTexto.index - 500), precoTexto.index + 120) : "";
  const specs = `${titulo} · ${descricao} · ${meta(html, "og:title")} · ${janela}`;
  const props = new Map(
    ([imovel?.additionalProperty, sobre.additionalProperty].flat().filter(Boolean) as No[]).map((p) => [
      textoHtml(String(p.name ?? "")).toLowerCase(),
      numeroBr(String(p.value ?? "").replace(/[^\d.,]/g, "")),
    ]),
  );
  const prop = (re: RegExp) => [...props.entries()].find(([k]) => re.test(k))?.[1] ?? null;
  // O caminho diz o tipo com menos ruído que o título ("casa ... terreno 550 m²").
  const pelaUrl = classificarTipoMercado(new URL(url).pathname.replace(/[-/]/g, " "));
  const tipo = pelaUrl === "outro" ? classificarTipoMercado(titulo) : pelaUrl;
  const semComodos = semComodosTipo(tipo);
  const medida =
    /(terreno\s*:?\s*)?([\d.]+(?:,\d+)?)\s*(?:m²|m2\b|metros)/i.exec(`${titulo} ${descricao}`) ??
    /(terreno\s*:?\s*)?([\d.]+(?:,\d+)?)\s*(?:m²|m2\b)/i.exec(janela);
  const areaEstruturada =
    numeroBr((sobre.floorSize as No | undefined)?.value as string | undefined) ?? prop(/área|area/);
  const construida =
    /(?:constru[çc][aã]o|[aá]rea\s+constru[ií]da|[aá]rea\s+privativa)\s*:?\s*([\d.]+(?:,\d+)?)\s*(?:m²|m2\b)/i.exec(
      `${titulo} ${descricao}`,
    );
  const area = areaEstruturada ?? numeroBr(construida?.[1]) ?? numeroBr(medida?.[2]);
  const areaDeTerreno = semComodosTipo(tipo) || (!areaEstruturada && !construida && !!medida?.[1]);
  const quartos =
    numeroBr(sobre.numberOfBedrooms as string | undefined) ??
    prop(/dormit|quarto/) ??
    conta(specs, [/(?:quartos?|dormit[óo]rios?)\s*:\s*(\d{1,2})/, /(?<![\d.,])(\d{1,2})\s*(?:dormit|quartos?\b)/]);
  const suites = prop(/su[ií]te/) ?? conta(specs, [/su[ií]tes?\s*:\s*(\d{1,2})/, /(?<![\d.,])(\d{1,2})\s*su[ií]tes?/]);
  const banheiros =
    numeroBr(sobre.numberOfBathroomsTotal as string | undefined) ??
    conta(specs, [/banheiros?\s*:\s*(\d{1,2})/, /(?<![\d.,])(\d{1,2})\s*banheiros?/]);
  const vagas =
    prop(/vaga|garag/) ?? conta(specs, [/(?:vagas?|garage[mn]s?)\s*:\s*(\d{1,2})/, /(?<![\d.,])(\d{1,2})\s*vagas?/]);
  const endereco = ((imovel?.address ?? (acao?.object as No | undefined)?.address ?? {}) as No).addressLocality;
  const cidade = regioes(`${titulo} ${String(endereco ?? "")}`) ?? site.cidade;
  const bairro =
    // "Lote | Dona Julia, Tangará da Serra, Mato Grosso | Imobiliária" (título da página no Apresenta.me)
    new RegExp(`\\|\\s*([^|,]{3,40}),\\s*${cidade}\\b`, "i").exec(tituloPagina)?.[1]?.trim() ??
    // "Casa à venda em Sapezal, Água Clara V, com 3 quartos"
    new RegExp(`em ${cidade},\\s*([^,]{3,40}),\\s*com`, "i").exec(titulo)?.[1]?.trim() ??
    /bairro\s*:?\s*([A-Za-zÀ-ú0-9 .'-]{3,40}?)(?:,|\s+em\s|\s+-|\s+Entre|\s+Cidade|$)/i
      .exec(`${titulo} · ${janela}`)?.[1]
      ?.trim() ??
    "";
  const u = new URL(url);
  const referencia = String(imovel?.sku ?? u.pathname.split("/").filter(Boolean).at(-1) ?? u.pathname).slice(0, 120);
  const limpar = (n: number | null) => (n === null || semComodos ? undefined : n);
  const anuncio: AnuncioMercado = {
    id: `${site.id}:${referencia}`.slice(0, 160),
    fonte: site.id,
    referencia,
    titulo: `${titulo || tipo} · ${site.nome}`.slice(0, 160),
    url: `${u.origin}${u.pathname}`,
    cidade,
    uf: "MT",
    bairro: bairro.slice(0, 100),
    tipo,
    operacao: "venda",
    preco,
    area: area && area > 0 && area <= 100_000_000 ? area : null,
    baseArea: area ? (areaDeTerreno ? "terreno" : "construida") : null,
    observadoEm: agora.toISOString(),
  };
  // Nunca usa geo de RealEstateAgent/Organization ou do rodapé como se fosse a localização do imóvel.
  const geo = (sobre.geo ?? imovel?.geo) as No | undefined;
  if (geo && geo.latitude !== undefined && geo.longitude !== undefined) {
    const latitude = Number(String(geo.latitude).replace(",", "."));
    const longitude = Number(String(geo.longitude).replace(",", "."));
    if (
      Number.isFinite(latitude) &&
      Number.isFinite(longitude) &&
      latitude >= -90 &&
      latitude <= 90 &&
      longitude >= -180 &&
      longitude <= 180
    )
      anuncio.localizacao = { latitude, longitude, precisao: "nao_confirmada" };
  }
  for (const [k, v] of [
    ["quartos", quartos],
    ["suites", suites],
    ["banheiros", banheiros],
    ["vagas", vagas],
  ] as const) {
    const n = limpar(v);
    if (n !== undefined && Number.isInteger(n)) anuncio[k] = n;
  }
  return anuncio;
}

async function lerTexto(requisitar: typeof fetch, url: string, robots = false) {
  const r = await requisitarPublico(requisitar, url, {
    headers: { accept: "text/html,text/plain", "user-agent": "CasaNovaRadar/1.0 (+https://casanova.kytto.com.br)" },
    redirect: "error",
    signal: AbortSignal.timeout(10_000),
  });
  // RFC 9309 §2.3.1.3: ausência confirmada de robots não é indisponibilidade do servidor.
  if (robots && [404, 410].includes(r.status)) {
    await r.body?.cancel();
    return "";
  }
  if ([401, 403].includes(r.status)) throw new ErroFonteMercado("acesso_negado");
  if (!r.ok || !r.body) throw Error("Fonte indisponível.");
  const leitor = r.body.getReader();
  const partes: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await leitor.read();
      if (done) break;
      total += value.length;
      if (total > 2_000_000) {
        await leitor.cancel();
        throw new ErroFonteMercado("limite");
      }
      partes.push(value);
    }
  } finally {
    leitor.releaseLock();
  }
  const bytes = Buffer.concat(partes);
  const inicio = new TextDecoder().decode(bytes.subarray(0, 3000));
  return /iso-8859|windows-1252/i.test(`${r.headers.get("content-type") ?? ""} ${inicio}`)
    ? new TextDecoder("windows-1252").decode(bytes)
    : new TextDecoder().decode(bytes);
}

export function fonteConcorrente(
  site: SiteConcorrente,
  deps: { requisitar?: typeof fetch; esperar?: (ms: number) => Promise<void>; agora?: () => Date } = {},
): FonteMercado {
  const requisitar = deps.requisitar ?? fetch;
  const esperar = deps.esperar ?? ((ms: number) => new Promise<void>((ok) => setTimeout(ok, ms)));
  const limite = site.limite ?? 40;
  return {
    id: site.id,
    nome: `${site.nome} · ${site.segmento === "construtora" ? "construtora/lançamentos" : "imobiliária"} (${site.cidade}, até ${limite}/dia)`,
    async coletar() {
      const robots = await lerTexto(requisitar, `${site.origem}/robots.txt`, true);
      const agora = (deps.agora ?? (() => new Date()))();
      const candidatos = new Map<string, number | null>();
      let listagensLidas = 0;
      for (const caminho of site.listagens) {
        if (!permiteRobo(robots, caminho)) continue;
        const html = await lerTexto(requisitar, `${site.origem}${caminho}`);
        listagensLidas++;
        for (const [u, p] of linksListagem(html, site)) if (!candidatos.has(u) || p) candidatos.set(u, p);
        await esperar(800);
      }
      if (!listagensLidas) throw new ErroFonteMercado("robots");
      if (!candidatos.size) throw Error("Contrato público alterado: nenhuma página de imóvel na listagem.");
      const itens: AnuncioMercado[] = [];
      for (const [url, precoLista] of [...candidatos].slice(0, limite)) {
        if (!permiteRobo(robots, new URL(url).pathname)) continue;
        try {
          const a = lerDetalheConcorrente(await lerTexto(requisitar, url), url, site, agora, precoLista);
          if (a) itens.push(a);
        } catch {
          // Página isolada fora do ar não derruba a coleta do site.
        }
        await esperar(800);
      }
      if (!itens.length) throw Error("Contrato público alterado: nenhum preço legível.");
      return [...new Map(itens.map((i) => [i.referencia, i])).values()];
    },
  };
}

export const fontesConcorrentes = (deps?: Parameters<typeof fonteConcorrente>[1]) =>
  SITES_CONCORRENTES.map((s) => fonteConcorrente(s, deps));

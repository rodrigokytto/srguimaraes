import { anuncioMercado } from "@plataforma/mod-leiloes";
import { describe, expect, it } from "vitest";
import {
  fonteConcorrente,
  lerDetalheConcorrente,
  linksListagem,
  numeroBr,
  type SiteConcorrente,
  textoHtml,
} from "./fonte-concorrentes.ts";

const site: SiteConcorrente = {
  id: "exemplo",
  nome: "Imobiliária Exemplo",
  segmento: "imobiliaria",
  origem: "https://www.exemplo.com.br",
  cidade: "Tangará da Serra",
  listagens: ["/imoveis-venda", "/privado"],
  detalhe: /^\/imovel\/\d+\/[a-z0-9-]+$/,
  limite: 3,
};
const agora = new Date("2026-10-23T10:00:00Z");
const ld = (o: unknown) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`;
// O JSON-LD dos sites traz telefone e e-mail do anunciante: o leitor deve ignorar.
const agente = ld({
  "@type": "RealEstateAgent",
  name: "Corretor Fictício",
  telephone: "(65) 90000-0001",
  email: "x@exemplo.com.br",
});

describe("leitura de concorrentes", () => {
  it("prioriza área construída sobre terreno e reconhece preço de venda", () => {
    const html = `<title>Casa à venda</title>${ld({ "@type": "RealEstateListing", description: "Terreno: 250m² Construção: 129,88m²" })}<p>Venda R$ 730.000,00</p>`;
    const a = lerDetalheConcorrente(html, `${site.origem}/imovel/1/casa`, site, agora);
    expect(a?.preco).toBe(730000);
    expect(a?.area).toBe(129.88);
    expect(a?.baseArea).toBe("construida");
  });

  it("não importa oferta estruturada encerrada", () => {
    const html = ld({
      "@type": "RealEstateListing",
      name: "Casa à venda",
      offers: { price: 730000, availability: "https://schema.org/SoldOut" },
    });
    expect(lerDetalheConcorrente(html, `${site.origem}/imovel/1/casa`, site, agora)).toBeNull();
  });

  it("não transforma anúncio de locação ou vendido em venda disponível", () => {
    for (const name of ["Casa vendida", "Terreno vendido", "Casa alugada"]) {
      const html = ld({ "@type": "RealEstateListing", name, offers: { price: 250000 } });
      expect(lerDetalheConcorrente(html, `${site.origem}/imovel/1/casa`, site, agora)).toBeNull();
    }
  });

  it("números no formato brasileiro e entidades HTML", () => {
    expect(numeroBr("1.500.000,00")).toBe(1_500_000);
    expect(numeroBr("400000.00")).toBe(400_000);
    expect(numeroBr("1.250.000")).toBe(1_250_000);
    expect(textoHtml("Tangar&aacute; &amp; Tarum&atilde; 550 m&sup2;")).toBe("Tangará & Tarumã 550 m²");
  });

  it("listagem: links de imóvel do HTML e do ItemList, com preço da lista; ignora outros domínios e parâmetros", () => {
    const html = `${ld({
      "@type": "ItemList",
      itemListElement: [
        {
          "@type": "ListItem",
          item: {
            "@type": "RealEstateListing",
            url: "https://www.exemplo.com.br/imovel/1/casa-centro",
            offers: { price: 400000 },
          },
        },
      ],
    })}<a href="/imovel/2/apartamento-jardim">x</a><a href="//www.exemplo.com.br/imovel/3/terreno-a">y</a>
      <a href="https://outro.com.br/imovel/4/casa">z</a><a href="/imovel/5/casa?utm=1">w</a><a href="/contato">c</a>`;
    const l = linksListagem(html, site);
    expect([...l.keys()]).toEqual([
      "https://www.exemplo.com.br/imovel/1/casa-centro",
      "https://www.exemplo.com.br/imovel/2/apartamento-jardim",
      "https://www.exemplo.com.br/imovel/3/terreno-a",
    ]);
    expect(l.get("https://www.exemplo.com.br/imovel/1/casa-centro")).toBe(400_000);
  });

  it("detalhe com JSON-LD (Offer, about, additionalProperty) vira anúncio válido e sem dado do anunciante", () => {
    const html = `${agente}${ld({
      "@type": "RealEstateListing",
      name: "Casa no bairro Jardim Tarumã, 3 quartos",
      sku: "CA10",
      offers: { "@type": "Offer", price: "650000.00", priceCurrency: "BRL" },
      about: {
        "@type": "House",
        floorSize: { value: 140 },
        numberOfBedrooms: 3,
        numberOfBathroomsTotal: 2,
        additionalProperty: [{ name: "Suítes", value: "1" }],
      },
    })}`;
    const a = lerDetalheConcorrente(html, "https://www.exemplo.com.br/imovel/10/casa-jardim-taruma", site, agora);
    expect(a).toMatchObject({
      id: "exemplo:CA10",
      fonte: "exemplo",
      tipo: "casa",
      preco: 650_000,
      area: 140,
      baseArea: "construida",
      quartos: 3,
      suites: 1,
      banheiros: 2,
      bairro: "Jardim Tarumã",
      cidade: "Tangará da Serra",
    });
    expect(anuncioMercado.safeParse(a).success).toBe(true);
    expect(JSON.stringify(a)).not.toMatch(/90000|@exemplo|Fictício/);
  });

  it("guarda somente a coordenada publicada do imóvel, sem inferir precisão ou usar a sede do agente", () => {
    const agencia = ld({ "@type": "RealEstateAgent", geo: { latitude: -14.1, longitude: -57.1 } });
    const anuncio = {
      "@type": "RealEstateListing",
      name: "Casa à venda",
      offers: { price: 350000 },
      about: { "@type": "House", geo: { latitude: "-14.62", longitude: "-57.49" } },
    };
    expect(
      lerDetalheConcorrente(agencia + ld(anuncio), `${site.origem}/imovel/1/casa`, site, agora)?.localizacao,
    ).toEqual({ latitude: -14.62, longitude: -57.49, precisao: "nao_confirmada" });
    expect(
      lerDetalheConcorrente(agencia + ld({ ...anuncio, about: {} }), `${site.origem}/imovel/1/casa`, site, agora)
        ?.localizacao,
    ).toBeUndefined();
  });

  it("detalhe sem JSON-LD: preço por 'Valor', contagem perto do preço (não a dos filtros) e terreno sem cômodos", () => {
    const html = `<html><head><meta property="og:title" content="Casa em Sapezal"></head><body>
      <form>Dormitórios 2 dormitórios 3 dormitórios 4 dormitórios</form>
      <h1>Casa 03 quartos</h1><p>93 m² 3 quartos (1 suíte) 1 banheiro 1 vaga</p>
      <p>Valor de venda: R$ 530.000,00</p><p>Bairro: Paraná I</p></body></html>`;
    const a = lerDetalheConcorrente(html, "https://www.exemplo.com.br/imovel/104/casa-sapezal", site, agora);
    expect(a).toMatchObject({
      preco: 530_000,
      quartos: 3,
      suites: 1,
      banheiros: 1,
      vagas: 1,
      cidade: "Sapezal",
      bairro: "Paraná I",
    });
    const t = lerDetalheConcorrente(
      `<meta property="og:title" content="Lote 300 m² - Venda: R$ 120.000,00">`,
      "https://www.exemplo.com.br/imovel/7/lote-terreno",
      site,
      agora,
    );
    expect(t).toMatchObject({ tipo: "terreno", preco: 120_000, area: 300, baseArea: "terreno" });
    expect(t).not.toHaveProperty("quartos");
    // Sem preço legível (ou só taxa de condomínio) não vira anúncio.
    expect(
      lerDetalheConcorrente("<p>Condomínio R$ 150,00</p>", "https://www.exemplo.com.br/imovel/8/casa", site, agora),
    ).toBeNull();
  });

  it("coleta respeita robots, espera entre páginas, limita por site e tolera página fora do ar", async () => {
    const paginas: Record<string, string> = {
      "/robots.txt": "User-agent: *\nDisallow: /privado\nDisallow: /imovel/3/",
      "/imoveis-venda": [
        "/imovel/1/casa-a",
        "/imovel/2/casa-b",
        "/imovel/3/casa-c",
        "/imovel/4/casa-d",
        "/imovel/5/casa-e",
      ]
        .map((h) => `<a href="${h}">.</a>`)
        .join(""),
      "/imovel/1/casa-a": `<p>Valor: R$ 300.000,00</p>`,
      "/imovel/4/casa-d": `<p>Valor: R$ 310.000,00</p>`,
    };
    const pedidos: string[] = [];
    const requisitar = (async (url: string | URL | Request) => {
      const caminho = new URL(String(url)).pathname;
      pedidos.push(caminho);
      const corpo = paginas[caminho];
      return corpo === undefined ? new Response("não", { status: 503 }) : new Response(corpo, { status: 200 });
    }) as typeof fetch;
    let esperas = 0;
    const f = fonteConcorrente(site, { requisitar, esperar: async () => void esperas++, agora: () => agora });
    const itens = await f.coletar("t", "e");
    expect(pedidos).not.toContain("/privado");
    expect(pedidos).not.toContain("/imovel/3/casa-c");
    // Limite 3 candidatos: 1, 2 (fora do ar) e 3 (proibido); o 4 não chega a ser lido.
    expect(itens.map((i) => i.preco)).toEqual([300_000]);
    expect(esperas).toBeGreaterThanOrEqual(2);
    expect(f.nome).toContain("até 3 anúncios");

    const bloqueado = fonteConcorrente(site, {
      requisitar: (async () => new Response("User-agent: *\nDisallow: /", { status: 200 })) as typeof fetch,
      esperar: async () => undefined,
    });
    await expect(bloqueado.coletar("t", "e")).rejects.toMatchObject({ motivo: "robots" });
  });
});

it("não consulta listagem quando não consegue verificar robots", async () => {
  let chamadas = 0;
  const f = fonteConcorrente(site, {
    requisitar: (async () => {
      chamadas++;
      return new Response("indisponível", { status: 503 });
    }) as typeof fetch,
    esperar: async () => {},
  });
  await expect(f.coletar("t", "e")).rejects.toThrow();
  expect(chamadas).toBe(2);
});

it.each([404, 410])(
  "coleta páginas públicas quando robots está ausente (%s), sem confundir ausência com bloqueio",
  async (status) => {
    const pedidos: string[] = [];
    const f = fonteConcorrente(
      { ...site, listagens: ["/imoveis-venda"] },
      {
        requisitar: (async (url) => {
          const caminho = new URL(String(url)).pathname;
          pedidos.push(caminho);
          if (caminho === "/robots.txt") return new Response("Não encontrado", { status });
          if (caminho === "/imoveis-venda") return new Response('<a href="/imovel/1/casa-a">Casa</a>');
          return new Response("<p>Valor: R$ 300.000,00</p>");
        }) as typeof fetch,
        esperar: async () => {},
      },
    );
    expect((await f.coletar("t", "e"))[0]?.preco).toBe(300000);
    expect(pedidos).toEqual(["/robots.txt", "/imoveis-venda", "/imovel/1/casa-a"]);
  },
);

it.each([401, 403, 429, 503])("não consulta listagem com robots bloqueado ou indisponível (%s)", async (status) => {
  const pedidos: string[] = [];
  const f = fonteConcorrente(site, {
    requisitar: (async (url) => {
      pedidos.push(String(url));
      return new Response("Indisponível", { status, headers: { "retry-after": "60" } });
    }) as typeof fetch,
    esperar: async () => {},
  });
  await expect(f.coletar("t", "e")).rejects.toThrow();
  expect(pedidos.every((u) => u.endsWith("/robots.txt"))).toBe(true);
});

it("não confunde medidas laterais 12x45 com área de 45 m²", () => {
  const h = `<title>Terreno à venda no Jardim Itália</title>${ld({ "@type": "RealEstateListing", name: "Terreno no Jardim Itália", description: "Terreno: 12x45 m² (540m²)", offers: { price: 220000 } })}`;
  expect(lerDetalheConcorrente(h, `${site.origem}/imovel/107/terreno-italia`, site, agora)).toMatchObject({
    area: 540,
    baseArea: "terreno",
  });
  for (const medida of ["12x45 m²", "12 x 45 m²", "12 × 45 m2"]) {
    const html = ld({
      "@type": "RealEstateListing",
      name: "Terreno à venda",
      description: medida,
      offers: { price: 220000 },
      additionalProperty: [{ name: "Área", value: medida }],
    });
    expect(lerDetalheConcorrente(html, `${site.origem}/imovel/107/terreno-italia`, site, agora)).toMatchObject({
      area: null,
      baseArea: null,
    });
  }
});

it("percorre paginação permitida e registra limite parcial sem contornar origem", async () => {
  const pedidos: string[] = [];
  const f = fonteConcorrente(
    { ...site, listagens: ["/imoveis-venda"], limite: 1 },
    {
      agora: () => agora,
      esperar: async () => {},
      requisitar: (async (url) => {
        const u = new URL(String(url));
        pedidos.push(u.pathname + u.search);
        if (u.pathname === "/robots.txt") return new Response("User-agent: *\nAllow: /");
        if (u.pathname === "/imoveis-venda")
          return new Response(
            u.search
              ? '<a href="/imovel/2/casa-b">Casa</a>'
              : '<a href="/imovel/1/casa-a">Casa</a><a href="/imoveis-venda?pagina=2">2</a><a href="https://externo.com/imoveis-venda?pagina=3">3</a>',
          );
        return new Response("<title>Casa à venda</title><p>Valor: R$ 300.000,00</p>");
      }) as typeof fetch,
    },
  );
  const r = await f.coletarDetalhado!("t", "e");
  expect(r.anuncios).toHaveLength(1);
  expect(r.cobertura).toMatchObject({ estado: "parcial", paginas: 2, descobertos: 2, lidos: 1, limite: 1 });
  expect(pedidos).toContain("/imoveis-venda?pagina=2");
  expect(pedidos.some((p) => p.includes("externo"))).toBe(false);
});
it("separa aluguel mensal de venda e não usa metragem linear como área", () => {
  const html = "<title>Casa para aluguel</title><p>Valor: R$ 1.500,00</p><p>Frente 9 metros</p>";
  expect(lerDetalheConcorrente(html, `${site.origem}/imovel/1/casa`, site, agora)).toMatchObject({
    operacao: "locacao",
    preco: 1500,
    area: null,
  });
});
it("descobre detalhes no sitemap público anunciado em robots e recusa redirecionamento para área bloqueada", async () => {
  const pedidos: string[] = [];
  const f = fonteConcorrente(
    { ...site, listagens: ["/imoveis-venda"] },
    {
      esperar: async () => {},
      agora: () => agora,
      requisitar: (async (url) => {
        const p = new URL(String(url)).pathname;
        pedidos.push(p);
        if (p === "/robots.txt")
          return new Response("User-agent: *\nDisallow: /privado\nSitemap: https://www.exemplo.com.br/sitemap.xml");
        if (p === "/sitemap.xml")
          return new Response(
            "<sitemapindex><sitemap><loc>https://www.exemplo.com.br/wp-sitemap-posts-imoveis-1.xml</loc></sitemap><sitemap><loc>https://www.exemplo.com.br/privado/sitemap.xml</loc></sitemap><sitemap><loc>https://externo.com/sitemap.xml</loc></sitemap></sitemapindex>",
          );
        if (p === "/wp-sitemap-posts-imoveis-1.xml")
          return new Response(
            "<urlset><url><loc>https://www.exemplo.com.br/imovel/1/casa-a</loc></url><url><loc>https://externo.com/imovel/2/casa-b</loc></url></urlset>",
          );
        if (p === "/imoveis-venda") return new Response("<p>Catálogo</p>");
        return new Response("<title>Casa</title><p>Valor: R$ 300.000,00</p>");
      }) as typeof fetch,
    },
  );
  expect(await f.coletar("t", "e")).toHaveLength(1);
  expect(pedidos).toContain("/sitemap.xml");
  expect(pedidos).toContain("/wp-sitemap-posts-imoveis-1.xml");
  expect(pedidos).not.toContain("/privado/sitemap.xml");
  expect(pedidos.filter((p) => p === "/sitemap.xml")).toHaveLength(1);
  const bloqueado = fonteConcorrente(
    { ...site, listagens: ["/imoveis-venda"] },
    {
      esperar: async () => {},
      requisitar: (async (url) =>
        new URL(String(url)).pathname === "/robots.txt"
          ? new Response("User-agent: *\nDisallow: /privado")
          : new Response(null, { status: 301, headers: { location: "/privado" } })) as typeof fetch,
    },
  );
  await expect(bloqueado.coletar("t", "e")).rejects.toThrow();
});

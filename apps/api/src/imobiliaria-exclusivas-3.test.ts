import { randomUUID } from "node:crypto";
import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { ArmazenamentoMemoria } from "@plataforma/mod-documentos";
import { type Imovel, type Lead, RepositorioMemoria } from "@plataforma/mod-imobiliaria";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import type { Sessao } from "./acesso.ts";
import { type DepsExclusivas3, registrarExclusivasImobiliaria3 } from "./imobiliaria-exclusivas-3.ts";
import { dimensoesImagem, ehEquirretangular, problemasRoteiro } from "./imobiliaria-exclusivas-3-regras.ts";

faker.seed(2911);
const TENANT = "00000000-0000-4000-8000-00000000000a";
const EMPRESA = "00000000-0000-4000-8000-0000000000a1";
const EMPRESA_B = "00000000-0000-4000-8000-0000000000b1";
const AGORA = new Date("2026-11-29T12:00:00Z");

function imovel(codigo: string, empresa = EMPRESA, extra: Partial<Imovel> = {}): Imovel {
  return {
    id: randomUUID(),
    tenantId: TENANT,
    empresaId: empresa,
    codigo,
    slug: codigo.toLowerCase(),
    status: "publicado",
    tipo: "casa",
    finalidades: ["venda"],
    titulo: `Casa ${codigo}`,
    descricao: "Casa com quintal.",
    bairro: "Jardim Europa",
    cidade: "Tangará da Serra",
    uf: "MT",
    precoVenda: 500_000,
    areaConstruida: 100,
    quartos: 3,
    suites: 1,
    banheiros: 2,
    vagas: 2,
    caracteristicas: [],
    fotos: [],
    destaque: false,
    aceitaFinanciamento: true,
    aceitaPermuta: false,
    mcmv: false,
    visualizacoes: 0,
    criadoEm: AGORA,
    atualizadoEm: AGORA,
    publicadoEm: AGORA,
    ...extra,
  };
}

function lead(extra: Partial<Lead> = {}): Lead {
  return {
    id: randomUUID(),
    protocolo: `CN-${faker.string.alphanumeric(6).toUpperCase()}`,
    tenantId: TENANT,
    empresaId: EMPRESA,
    tipo: "contato",
    status: "novo",
    imovelId: null,
    imovelCodigo: "CA1",
    nome: faker.person.fullName(),
    telefone: `659${faker.string.numeric(8)}`,
    email: null,
    mensagem: null,
    visita: null,
    proposta: null,
    encomenda: null,
    anuncio: null,
    consentimentoContato: true,
    consentimentoGrupo: false,
    origem: "site",
    utm: null,
    responsavelId: null,
    observacoesInternas: null,
    criadoEm: AGORA,
    atualizadoEm: AGORA,
    ...extra,
  };
}

const sessoes: Record<string, Sessao> = {
  gestor: {
    tenantId: TENANT,
    usuarioId: "u-gestor",
    permissoes: ["imobiliaria.lead.ler", "imobiliaria.lead.gravar"],
    site: "a",
    expiraEm: 0,
  } as Sessao,
  leitor: {
    tenantId: TENANT,
    usuarioId: "u-leitor",
    permissoes: ["imobiliaria.lead.ler"],
    site: "a",
    expiraEm: 0,
  } as Sessao,
  outra: { tenantId: TENANT, usuarioId: "u-b", permissoes: ["*"], site: "b", expiraEm: 0 } as Sessao,
};
const como = (s: string) => ({ authorization: `Bearer ${s}` });

/** Cabeçalho PNG sintético (assinatura + IHDR) com as dimensões pedidas. */
function png(largura: number, altura: number): Buffer {
  const b = Buffer.alloc(64);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0);
  b.writeUInt32BE(13, 8);
  b.write("IHDR", 12, "ascii");
  b.writeUInt32BE(largura, 16);
  b.writeUInt32BE(altura, 20);
  return b;
}
/** JPEG sintético: SOI, APP0 e SOF0 com as dimensões pedidas. */
function jpeg(largura: number, altura: number): Buffer {
  const app0 = [0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 1, 1, 0, 0, 1, 0, 1, 0, 0];
  const sof = [0xff, 0xc0, 0x00, 0x11, 8, altura >> 8, altura & 255, largura >> 8, largura & 255, 3, 1, 0x22, 0];
  return Buffer.from([0xff, 0xd8, ...app0, ...sof, ...new Array(20).fill(0), 0xff, 0xd9]);
}

async function montar(opcoes: { armazenamento?: boolean; extra?: Partial<DepsExclusivas3> } = {}) {
  const repo = new RepositorioMemoria({
    sites: [
      { chave: "a", hosts: [], tenantId: TENANT, empresaId: EMPRESA } as never,
      { chave: "b", hosts: [], tenantId: TENANT, empresaId: EMPRESA_B } as never,
    ],
    imoveis: [imovel("CA1"), imovel("CA2", EMPRESA, { status: "rascunho" }), imovel("CB1", EMPRESA_B)],
  });
  const registros = new RegistrosMemoria();
  const app = Fastify({ bodyLimit: 20 * 1024 * 1024 });
  await registrarExclusivasImobiliaria3(app, {
    sessao: async (cab) => (cab?.startsWith("Bearer ") ? (sessoes[cab.slice(7)] ?? null) : null),
    site: async (c) => repo.resolverSite(c),
    imobiliaria: repo,
    registros,
    armazenamento: opcoes.armazenamento === false ? undefined : new ArmazenamentoMemoria(),
    agora: () => AGORA,
    ...opcoes.extra,
  });
  await app.ready();
  return { app, repo, registros };
}

const enviarFoto = (
  app: Awaited<ReturnType<typeof montar>>["app"],
  conteudo: Buffer,
  extra: Record<string, unknown> = {},
  sessao = "gestor",
  codigo = "CA1",
) =>
  app.inject({
    method: "POST",
    url: `/api/imobiliaria/tour360/${codigo}/fotos`,
    headers: como(sessao),
    payload: { nomeArquivo: "sala.jpg", mime: "image/jpeg", arquivoBase64: conteudo.toString("base64"), ...extra },
  });

describe("E3 tour 360° com planta: regras", () => {
  it("lê as dimensões do cabeçalho PNG e JPEG e confere a proporção 2:1", () => {
    expect(dimensoesImagem(new Uint8Array(png(4096, 2048)), "image/png")).toEqual({ largura: 4096, altura: 2048 });
    expect(dimensoesImagem(new Uint8Array(jpeg(6000, 3000)), "image/jpeg")).toEqual({ largura: 6000, altura: 3000 });
    expect(ehEquirretangular({ largura: 6000, altura: 3000 })).toBe(true);
    expect(ehEquirretangular({ largura: 4000, altura: 3000 })).toBe(false);
    expect(ehEquirretangular({ largura: 1000, altura: 500 })).toBe(false);
  });
  it("aponta referências quebradas no roteiro", () => {
    const p = problemasRoteiro(
      [{ id: "a", nome: "Sala", fotoId: "f9", x: 0.5, y: null }],
      [{ de: "a", para: "z", yaw: 0, pitch: 0 }],
      new Set(["f1"]),
      "q",
    );
    expect(p).toHaveLength(4);
  });
});

describe("E3 tour 360° com planta: rotas", () => {
  it("401 sem sessão, 403 sem permissão de gravar e 503 sem armazenamento privado", async () => {
    const { app } = await montar();
    expect((await app.inject({ method: "GET", url: "/api/imobiliaria/tour360" })).statusCode).toBe(401);
    expect((await enviarFoto(app, jpeg(6000, 3000), {}, "leitor")).statusCode).toBe(403);
    const sem = await montar({ armazenamento: false });
    const r = await enviarFoto(sem.app, jpeg(6000, 3000));
    expect(r.statusCode).toBe(503);
    expect(r.json().erro).toContain("DOCUMENTOS_GCS");
  });

  it("recusa tipo trocado (magic bytes) e foto que não é equirretangular", async () => {
    const { app } = await montar();
    expect((await enviarFoto(app, png(6000, 3000))).statusCode).toBe(415);
    const r = await enviarFoto(app, jpeg(4000, 3000));
    expect(r.statusCode).toBe(422);
    expect(r.json().erro).toContain("equirretangular");
  });

  it("caminho feliz: fotos, planta, roteiro com pontos, tour público e visualizações no funil", async () => {
    const { app, repo } = await montar();
    await repo.salvarLead(lead({ tipo: "visita" }));
    const sala = (await enviarFoto(app, jpeg(6000, 3000), { comodo: "Sala" })).json();
    expect(sala.foto.sha256).toHaveLength(64);
    expect(sala.foto).not.toHaveProperty("chaveArquivo");
    const cozinha = (await enviarFoto(app, png(4096, 2048), { mime: "image/png", comodo: "Cozinha" })).json();
    const planta = await app.inject({
      method: "POST",
      url: "/api/imobiliaria/tour360/CA1/planta",
      headers: como("gestor"),
      payload: { nomeArquivo: "planta.png", mime: "image/png", arquivoBase64: png(800, 600).toString("base64") },
    });
    expect(planta.statusCode).toBe(201);
    const [cSala, cCozinha] = cozinha.tour.comodos;
    const roteiro = await app.inject({
      method: "PUT",
      url: "/api/imobiliaria/tour360/CA1/roteiro",
      headers: como("gestor"),
      payload: {
        comodos: [
          { ...cSala, x: 0.2, y: 0.3 },
          { ...cCozinha, x: 0.7, y: 0.3 },
        ],
        pontos: [
          { de: cSala.id, para: cCozinha.id, yaw: 90, pitch: -5 },
          { de: cCozinha.id, para: cSala.id, yaw: -90, pitch: -5 },
        ],
        comodoInicial: cSala.id,
      },
    });
    expect(roteiro.statusCode).toBe(200);

    const pub = await app.inject({ method: "GET", url: "/api/publico/tour360/CA1?site=a" });
    expect(pub.statusCode).toBe(200);
    expect(pub.json().tour.pontos).toHaveLength(2);
    expect(pub.json().tour.planta).toMatchObject({ largura: 800, altura: 600 });
    const arq = await app.inject({ method: "GET", url: `/api/publico/tour360/CA1/arquivos/${sala.foto.id}?site=a` });
    expect(arq.statusCode).toBe(200);
    expect(arq.headers["content-type"]).toBe("image/jpeg");

    for (let i = 0; i < 3; i++)
      expect(
        (await app.inject({ method: "POST", url: "/api/publico/tour360/CA1/visualizacao?site=a" })).statusCode,
      ).toBe(204);
    const lista = await app.inject({ method: "GET", url: "/api/imobiliaria/tour360", headers: como("leitor") });
    const ca1 = lista.json().imoveis.find((i: { codigo: string }) => i.codigo === "CA1");
    expect(ca1.funil).toMatchObject({ visualizacoesTour: 3, visualizacoesTour30d: 3, pedidos: 1, visitas: 1 });
    expect(ca1.temPlanta).toBe(true);
  });

  it("roteiro com referência inválida é 400; imóvel em rascunho não tem tour público", async () => {
    const { app } = await montar();
    const r = await app.inject({
      method: "PUT",
      url: "/api/imobiliaria/tour360/CA1/roteiro",
      headers: como("gestor"),
      payload: {
        comodos: [{ id: "a", nome: "Sala", fotoId: "nao-existe", x: null, y: null }],
        pontos: [],
        comodoInicial: null,
      },
    });
    expect(r.statusCode).toBe(400);
    expect((await app.inject({ method: "GET", url: "/api/publico/tour360/CA2?site=a" })).statusCode).toBe(404);
    expect((await app.inject({ method: "GET", url: "/api/publico/tour360/CA1?site=a" })).statusCode).toBe(404);
  });

  it("isolamento: outra empresa não vê nem grava o tour do imóvel da empresa A", async () => {
    const { app } = await montar();
    const sala = (await enviarFoto(app, jpeg(6000, 3000), { comodo: "Sala" })).json();
    expect(
      (await app.inject({ method: "GET", url: "/api/imobiliaria/tour360/CA1", headers: como("outra") })).statusCode,
    ).toBe(404);
    expect((await enviarFoto(app, jpeg(6000, 3000), {}, "outra")).statusCode).toBe(404);
    const arq = await app.inject({
      method: "GET",
      url: `/api/imobiliaria/tour360/CB1/arquivos/${sala.foto.id}`,
      headers: como("outra"),
    });
    expect(arq.statusCode).toBe(404);
    expect((await app.inject({ method: "GET", url: "/api/publico/tour360/CA1?site=b" })).statusCode).toBe(404);
  });
});

describe("E9 relatório de investimento", () => {
  const sgs = (valor = "14,90", data = "27/11/2026") =>
    (async () => new Response(JSON.stringify([{ data, valor }]), { status: 200 })) as unknown as typeof fetch;
  /** Acervo da empresa A: aluguéis no bairro e preços de venda por ano de entrada (2024 e 2026). */
  const acervo = () => {
    const lista: Imovel[] = [imovel("ALVO", EMPRESA, { precoVenda: 600_000, areaConstruida: 120 })];
    for (const [n, aluguel] of [2000, 2400, 2200].entries())
      lista.push(
        imovel(`AL${n}`, EMPRESA, {
          finalidades: ["aluguel"],
          precoVenda: undefined,
          precoAluguel: aluguel,
          areaConstruida: 100,
        }),
      );
    for (const [n, m2] of [4000, 4200, 4100].entries())
      lista.push(imovel(`V24${n}`, EMPRESA, { precoVenda: m2 * 100, dataCaptacaoOriginal: "2024-03-10" }));
    for (const [n, m2] of [4800, 5000, 4900].entries())
      lista.push(imovel(`V26${n}`, EMPRESA, { precoVenda: m2 * 100, dataCaptacaoOriginal: "2026-02-01" }));
    lista.push(imovel("CB9", EMPRESA_B, { precoAluguel: 99_999, areaConstruida: 10 }));
    return lista;
  };
  const montarE9 = async (requisitar?: typeof fetch) => {
    const m = await montar({ extra: { requisitar } });
    for (const i of acervo()) await m.repo.salvarImovel(i);
    return m;
  };

  it("regras: aluguel pela mediana do acervo com n, valorização composta e CDI da SGS 4389", async () => {
    const a = acervo().filter((i) => i.empresaId === EMPRESA);
    const { aluguelReferencia, valorizacaoAcervo, lerSgs4389 } = await import("./imobiliaria-exclusivas-3-regras.ts");
    const conv = (i: Imovel) => ({ ...i, entrada: (i.dataCaptacaoOriginal ?? "2026-11-29").slice(0, 10) });
    const alvo = conv(a[0]!);
    expect(aluguelReferencia(alvo, a.map(conv))).toMatchObject({
      origem: "acervo_bairro_tipo",
      n: 3,
      medianaM2: 22,
      aluguelMensal: 2640,
    });
    const v = valorizacaoAcervo(alvo, a.map(conv));
    expect(v.serie.map((s) => [s.ano, s.n])).toEqual([
      [2024, 3],
      [2026, 3],
    ]);
    expect(v.taxaAnualPct).toBeCloseTo(((4900 / 4100) ** 0.5 - 1) * 100, 1);
    expect(lerSgs4389([{ data: "27/11/2026", valor: "14.90" }], "x")).toMatchObject({
      taxaAnualPct: 14.9,
      data: "2026-11-27",
    });
    expect(lerSgs4389({ erro: 1 }, "x")).toBeNull();
    expect(aluguelReferencia(alvo, [])).toMatchObject({ origem: "sem_registro", aluguelMensal: null });
  });

  it("401 sem sessão e 403 para gerar relatório sem permissão de gravar", async () => {
    const { app } = await montarE9(sgs());
    expect((await app.inject({ method: "GET", url: "/api/imobiliaria/investimento/ALVO" })).statusCode).toBe(401);
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/api/imobiliaria/investimento/ALVO/relatorio",
          headers: como("leitor"),
        })
      ).statusCode,
    ).toBe(403);
  });

  it("caminho feliz: yield, valorização e CDI com fonte e data; relatório versionado com SHA-256 e HTML", async () => {
    let chamadas = 0;
    const requisitar = (async (url: string) => {
      chamadas++;
      expect(url).toContain("bcdata.sgs.4389");
      return new Response(JSON.stringify([{ data: "27/11/2026", valor: "14,90" }]), { status: 200 });
    }) as unknown as typeof fetch;
    const { app } = await montarE9(requisitar);
    const r = await app.inject({ method: "GET", url: "/api/imobiliaria/investimento/ALVO", headers: como("leitor") });
    expect(r.statusCode).toBe(200);
    const rel = r.json().relatorio;
    expect(rel.yieldBrutoAnualPct).toBeCloseTo((2640 * 12 * 100) / 600_000, 2);
    expect(rel.cdi).toMatchObject({ taxaAnualPct: 14.9, data: "2026-11-27", serie: 4389, origem: "consulta" });
    expect(rel.cdi.fonte).toContain("SGS 4389");
    expect(rel.comparacao.diferencaParaCdiPp).not.toBeNull();
    await app.inject({ method: "GET", url: "/api/imobiliaria/investimento/ALVO", headers: como("leitor") });
    expect(chamadas).toBe(1);
    const g = await app.inject({
      method: "POST",
      url: "/api/imobiliaria/investimento/ALVO/relatorio",
      headers: como("gestor"),
    });
    expect(g.statusCode).toBe(201);
    expect(g.json()).toMatchObject({ versao: 1 });
    expect(g.json().sha256).toHaveLength(64);
    const h = await app.inject({
      method: "GET",
      url: "/api/imobiliaria/investimento/ALVO/relatorios/1",
      headers: como("leitor"),
    });
    expect(h.headers["content-type"]).toContain("text/html");
    expect(h.body).toContain("SGS 4389");
  });

  it("BCB fora do ar e sem cache: CDI sem registro, nada inventado; imóvel sem preço é 422", async () => {
    const falha = (async () => new Response("erro", { status: 503 })) as unknown as typeof fetch;
    const { app, repo } = await montarE9(falha);
    const r = await app.inject({ method: "GET", url: "/api/imobiliaria/investimento/ALVO", headers: como("leitor") });
    expect(r.json().relatorio.cdi).toBeNull();
    expect(r.json().relatorio.avisoCdi).toContain("HTTP 503");
    expect(r.json().relatorio.comparacao.diferencaParaCdiPp).toBeNull();
    await repo.salvarImovel(imovel("SEMPRECO", EMPRESA, { precoVenda: undefined }));
    expect(
      (await app.inject({ method: "GET", url: "/api/imobiliaria/investimento/SEMPRECO", headers: como("leitor") }))
        .statusCode,
    ).toBe(422);
  });

  it("isolamento: outra empresa não abre o relatório e o acervo de B não entra na conta de A", async () => {
    const { app } = await montarE9(sgs());
    expect(
      (await app.inject({ method: "GET", url: "/api/imobiliaria/investimento/ALVO", headers: como("outra") }))
        .statusCode,
    ).toBe(404);
    const r = await app.inject({ method: "GET", url: "/api/imobiliaria/investimento/ALVO", headers: como("leitor") });
    expect(r.json().relatorio.aluguel.n).toBe(3);
  });
});

describe("E10 gêmeo digital do bairro (OpenStreetMap)", () => {
  const LAT = -14.62;
  const LON = -57.49;
  const overpass = {
    elements: [
      {
        type: "node",
        id: 1,
        lat: -14.621,
        lon: -57.49,
        tags: { amenity: "school", name: "Escola Estadual Sintética" },
      },
      { type: "way", id: 2, center: { lat: -14.625, lon: -57.495 }, tags: { amenity: "pharmacy" } },
      { type: "node", id: 3, lat: -14.6201, lon: -57.4901, tags: { highway: "bus_stop" } },
      { type: "node", id: 4, lat: -14.62, lon: -57.49, tags: { shop: "clothes" } },
    ],
  };
  const montarE10 = async (requisitar?: typeof fetch) => {
    const m = await montar({ extra: { requisitar, urlOverpass: "https://overpass.exemplo.invalid/api/interpreter" } });
    await m.repo.salvarImovel(imovel("GEO1", EMPRESA, { latitude: LAT, longitude: LON }));
    return m;
  };

  it("regras: consulta Overpass com as categorias, distância haversine e categoria vazia como sem registro", async () => {
    const { consultaOverpass, lerOverpass, resumoBairro, distanciaM } = await import(
      "./imobiliaria-exclusivas-3-regras.ts"
    );
    expect(consultaOverpass(LAT, LON, 1500)).toContain(`nwr(around:1500,${LAT},${LON})["amenity"~"^(school`);
    expect(distanciaM(LAT, LON, -14.621, LON)).toBe(111);
    const eq = lerOverpass(overpass, LAT, LON)!;
    expect(eq.map((x) => x.categoria)).toEqual(["transporte", "escola", "saude"]);
    const r = resumoBairro(eq);
    expect(r.find((c) => c.categoria === "escola")).toMatchObject({
      total: 1,
      maisProximoM: 111,
      situacao: "com_registro",
    });
    expect(r.find((c) => c.categoria === "seguranca")).toMatchObject({
      total: 0,
      maisProximoM: null,
      situacao: "sem_registro",
    });
    expect(lerOverpass({ nada: 1 }, LAT, LON)).toBeNull();
  });

  it("401 sem sessão; 403 sem permissão de atualizar", async () => {
    const { app } = await montarE10();
    expect((await app.inject({ method: "GET", url: "/api/imobiliaria/bairro/GEO1" })).statusCode).toBe(401);
    expect(
      (await app.inject({ method: "POST", url: "/api/imobiliaria/bairro/GEO1/atualizar", headers: como("leitor") }))
        .statusCode,
    ).toBe(403);
  });

  it("caminho feliz: consulta gravada com data e fonte; sem consulta é sem registro; sem coordenada é 422", async () => {
    const corpos: string[] = [];
    const requisitar = (async (url: string, init: RequestInit) => {
      expect(url).toBe("https://overpass.exemplo.invalid/api/interpreter");
      corpos.push(String(init.body));
      return new Response(JSON.stringify(overpass), { status: 200 });
    }) as unknown as typeof fetch;
    const { app } = await montarE10(requisitar);
    const antes = await app.inject({ method: "GET", url: "/api/imobiliaria/bairro/GEO1", headers: como("leitor") });
    expect(antes.json().bairro).toMatchObject({ consultado: false, categorias: null });
    expect(antes.json().bairro.mensagem).toContain("Sem registro");
    const r = await app.inject({
      method: "POST",
      url: "/api/imobiliaria/bairro/GEO1/atualizar",
      headers: como("gestor"),
      payload: { raioM: 1000 },
    });
    expect(r.statusCode).toBe(200);
    expect(decodeURIComponent(corpos[0]!)).toContain("around:1000");
    const depois = (
      await app.inject({ method: "GET", url: "/api/imobiliaria/bairro/GEO1", headers: como("leitor") })
    ).json().bairro;
    expect(depois).toMatchObject({
      consultado: true,
      consultadoEm: AGORA.toISOString(),
      raioM: 1000,
      desatualizado: false,
    });
    expect(depois.fonte).toContain("OpenStreetMap");
    expect(depois.equipamentos).toHaveLength(3);
    expect(
      (await app.inject({ method: "POST", url: "/api/imobiliaria/bairro/CA1/atualizar", headers: como("gestor") }))
        .statusCode,
    ).toBe(422);
  });

  it("Overpass fora do ar vira 502 sem gravar nada inventado", async () => {
    const { app } = await montarE10((async () => new Response("x", { status: 504 })) as unknown as typeof fetch);
    const r = await app.inject({
      method: "POST",
      url: "/api/imobiliaria/bairro/GEO1/atualizar",
      headers: como("gestor"),
    });
    expect(r.statusCode).toBe(502);
    const g = await app.inject({ method: "GET", url: "/api/imobiliaria/bairro/GEO1", headers: como("leitor") });
    expect(g.json().bairro.consultado).toBe(false);
  });

  it("isolamento: outra empresa não lê nem atualiza o bairro do imóvel da empresa A", async () => {
    const { app } = await montarE10();
    expect(
      (await app.inject({ method: "GET", url: "/api/imobiliaria/bairro/GEO1", headers: como("outra") })).statusCode,
    ).toBe(404);
    expect(
      (await app.inject({ method: "POST", url: "/api/imobiliaria/bairro/GEO1/atualizar", headers: como("outra") }))
        .statusCode,
    ).toBe(404);
  });
});

describe("E11 assistente de condomínio", () => {
  const cpf = () => faker.string.numeric(11);
  const emissor = () => {
    const pedidos: { valorCentavos: number; clienteCpfCnpj: string; referenciaExterna: string }[] = [];
    return {
      pedidos,
      emitir: async (p: { valorCentavos: number; clienteCpfCnpj: string; referenciaExterna: string }) => {
        pedidos.push(p);
        return {
          provedor: "asaas" as const,
          asaasId: `pay_${pedidos.length}`,
          nossoNumero: "1",
          linhaDigitavel: "00000.00000 00000.000000 00000.000000 0 00000000000000",
          codigoBarras: "0",
          pixQrCode: "",
          pixCopiaECola: "000201",
          bankSlipUrl: `https://sandbox.asaas.com/b/pdf/pay_${pedidos.length}`,
          invoiceUrl: "",
          ambiente: "homologacao" as const,
        };
      },
    };
  };
  const criar = async (app: Awaited<ReturnType<typeof montar>>["app"], sessao = "gestor") =>
    app.inject({
      method: "POST",
      url: "/api/imobiliaria/condominios",
      headers: como(sessao),
      payload: {
        nome: "Residencial Sintético",
        imovelCodigo: "CA1",
        unidades: [
          { identificacao: "101", fracaoIdeal: 1, responsavelNome: faker.person.fullName() },
          { identificacao: "102", fracaoIdeal: 1, responsavelNome: faker.person.fullName() },
          { identificacao: "201", fracaoIdeal: 2, responsavelNome: faker.person.fullName() },
        ],
      },
    });
  const despesa = (app: Awaited<ReturnType<typeof montar>>["app"], id: string, extra: Record<string, unknown> = {}) =>
    app.inject({
      method: "POST",
      url: `/api/imobiliaria/condominios/${id}/despesas`,
      headers: como("gestor"),
      payload: {
        competencia: "2026-11",
        descricao: "Limpeza",
        categoria: "ordinaria",
        valorCentavos: 100_001,
        ...extra,
      },
    });

  it("regras: rateio fecha no centavo por fração e em partes iguais; redação da IA com valor estranho é recusada", async () => {
    const { ratear, pautaPorRegra, redacaoPautaConfere } = await import("./imobiliaria-exclusivas-3-regras.ts");
    const u = [
      { id: "a", fracaoIdeal: 1 },
      { id: "b", fracaoIdeal: 1 },
      { id: "c", fracaoIdeal: 2 },
    ];
    expect(ratear(100_001, u, "fracao")).toEqual([25_000, 25_000, 50_001]);
    expect(ratear(100, u, "igual")).toEqual([34, 33, 33]);
    // Frações que somam zero (ou inválidas) não viram NaN: o rateio é recusado com erro claro.
    const zeradas = [
      { id: "a", fracaoIdeal: 0 },
      { id: "b", fracaoIdeal: 0 },
    ];
    expect(() => ratear(1_000, zeradas, "fracao")).toThrow(/fração ideal/i);
    expect(() => ratear(1_000, [{ id: "a", fracaoIdeal: Number.NaN }], "fracao")).toThrow(/fração ideal/i);
    expect(() =>
      ratear(
        1_000,
        [
          { id: "a", fracaoIdeal: -1 },
          { id: "b", fracaoIdeal: 2 },
        ],
        "fracao",
      ),
    ).toThrow(/fração ideal/i);
    expect(ratear(1_000, zeradas, "igual")).toEqual([500, 500]);
    const itens = pautaPorRegra({
      competencia: "2026-11",
      despesas: [
        {
          id: "1",
          competencia: "2026-11",
          descricao: "Pintura",
          categoria: "extraordinaria",
          valorCentavos: 500_000,
          rateio: "fracao",
        },
      ],
      boletosVencidos: 0,
      valorVencidoCentavos: 0,
      assuntosExtras: [],
    });
    expect(itens.map((i) => i.titulo)).toEqual([
      "Prestação de contas de 11/2026",
      "Aprovação de despesa extraordinária: Pintura",
    ]);
    expect(redacaoPautaConfere("Aprovar a pintura de R$ 5.000,00.", itens)).toBe(true);
    expect(redacaoPautaConfere("Aprovar a pintura de R$ 9.999,00.", itens)).toBe(false);
  });

  it("401 sem sessão, 403 sem permissão de gravar e 503 nos boletos sem Asaas", async () => {
    const { app } = await montar();
    expect((await app.inject({ method: "GET", url: "/api/imobiliaria/condominios" })).statusCode).toBe(401);
    expect((await criar(app, "leitor")).statusCode).toBe(403);
    const c = (await criar(app)).json().condominio;
    await despesa(app, c.id);
    const r = await app.inject({
      method: "POST",
      url: `/api/imobiliaria/condominios/${c.id}/boletos`,
      headers: como("gestor"),
      payload: {
        competencia: "2026-11",
        vencimento: "2026-12-10",
        pagadores: [{ unidadeId: c.unidades[0].id, cpfCnpj: cpf() }],
      },
    });
    expect(r.statusCode).toBe(503);
    expect(r.json().erro).toContain("ASAAS_API_KEY");
  });

  it("caminho feliz: rateio das despesas gravadas, pauta por regra sem IA e boletos no Asaas sem gravar CPF", async () => {
    const e = emissor();
    const { app, registros } = await montar({ extra: { cobranca: e } });
    const c = (await criar(app)).json().condominio;
    await despesa(app, c.id);
    await despesa(app, c.id, { descricao: "Pintura da fachada", categoria: "extraordinaria", valorCentavos: 400_000 });
    await despesa(app, c.id, { competencia: "2026-10", valorCentavos: 999 });
    const rateio = (
      await app.inject({
        method: "GET",
        url: `/api/imobiliaria/condominios/${c.id}/rateio?competencia=2026-11`,
        headers: como("leitor"),
      })
    ).json().rateio;
    expect(rateio.totalCentavos).toBe(500_001);
    expect(rateio.unidades.map((u: { valorCentavos: number }) => u.valorCentavos)).toEqual([125_000, 125_000, 250_001]);

    const p = await app.inject({
      method: "POST",
      url: `/api/imobiliaria/condominios/${c.id}/pauta`,
      headers: como("gestor"),
      payload: { competencia: "2026-11", dataAssembleia: "2026-12-15" },
    });
    expect(p.statusCode).toBe(201);
    expect(p.json().pauta.origem).toBe("regra");
    expect(p.json().pauta.texto).toContain("Pintura da fachada");

    const docs = c.unidades.map(() => cpf());
    const b = await app.inject({
      method: "POST",
      url: `/api/imobiliaria/condominios/${c.id}/boletos`,
      headers: como("gestor"),
      payload: {
        competencia: "2026-11",
        vencimento: "2026-12-10",
        pagadores: c.unidades.map((u: { id: string }, n: number) => ({ unidadeId: u.id, cpfCnpj: docs[n] })),
      },
    });
    expect(b.statusCode).toBe(201);
    expect(b.json().boletos).toHaveLength(3);
    expect(e.pedidos.map((x) => x.valorCentavos)).toEqual([125_000, 125_000, 250_001]);
    const gravado = JSON.stringify(
      await registros.transacao(TENANT, (tx) => tx.listar("imob_condominio_boleto", EMPRESA)),
    );
    for (const d of docs) expect(gravado).not.toContain(d);
    // Idempotente por unidade e competência.
    await app.inject({
      method: "POST",
      url: `/api/imobiliaria/condominios/${c.id}/boletos`,
      headers: como("gestor"),
      payload: {
        competencia: "2026-11",
        vencimento: "2026-12-10",
        pagadores: [{ unidadeId: c.unidades[0].id, cpfCnpj: docs[0] }],
      },
    });
    expect(e.pedidos).toHaveLength(3);
  });

  it("com o Cérebro, o edital é redigido pela IA e conferido; valor inventado cai para regra", async () => {
    const boa = await montar({
      extra: { redigir: async () => ({ texto: "Edital: prestação de contas de 11/2026 com despesas gravadas." }) },
    });
    const c1 = (await criar(boa.app)).json().condominio;
    const p1 = await boa.app.inject({
      method: "POST",
      url: `/api/imobiliaria/condominios/${c1.id}/pauta`,
      headers: como("gestor"),
      payload: { competencia: "2026-11", dataAssembleia: "2026-12-15" },
    });
    expect(p1.json().pauta.origem).toBe("ia");
    const ruim = await montar({
      extra: { redigir: async () => ({ texto: "Rateio extra de R$ 77.777,00 aprovado." }) },
    });
    const c2 = (await criar(ruim.app)).json().condominio;
    const p2 = await ruim.app.inject({
      method: "POST",
      url: `/api/imobiliaria/condominios/${c2.id}/pauta`,
      headers: como("gestor"),
      payload: { competencia: "2026-11", dataAssembleia: "2026-12-15" },
    });
    expect(p2.json().pauta.origem).toBe("regra");
    expect(p2.json().pauta.texto).not.toContain("77.777");
  });

  it("isolamento: outra empresa não vê o condomínio e não usa imóvel de outra empresa", async () => {
    const { app } = await montar();
    const c = (await criar(app)).json().condominio;
    expect(
      (await app.inject({ method: "GET", url: `/api/imobiliaria/condominios/${c.id}`, headers: como("outra") }))
        .statusCode,
    ).toBe(404);
    const lista = await app.inject({ method: "GET", url: "/api/imobiliaria/condominios", headers: como("outra") });
    expect(lista.json().condominios).toEqual([]);
    expect((await criar(app, "outra")).statusCode).toBe(404);
  });
});

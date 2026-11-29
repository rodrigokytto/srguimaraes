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

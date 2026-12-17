import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { CaixaAprovacao } from "@plataforma/mod-ia";
import fastify from "fastify";
import { describe, expect, it } from "vitest";
import type { Sessao } from "./acesso.ts";
import { criarPublicacaoDireta, registrarPublicacaoDiretaRotas } from "./redes-publicacao-direta.ts";

const T = "00000000-0000-4000-8000-00000000000a";
const EMP_A = "00000000-0000-4000-8000-0000000000e1";
const EMP_B = "00000000-0000-4000-8000-0000000000e2";
const IG = "17841400000000001";
const PAGINA = "100000000000001";
const PERM = ["imobiliaria.midia.publicar"];
const BASE = "/api/redes/publicacao-direta";

/** A sessão leva a empresa no "site" (a do teste resolve direto). */
const sessao = async (req: { headers: { authorization?: string } }): Promise<Sessao | null> => {
  const t = req.headers.authorization?.replace(/^Bearer /, "");
  if (!t) return null;
  const [site, permissoes = ""] = t.split(":");
  return { tenantId: T, usuarioId: `usuario-${site}`, permissoes: permissoes.split(","), site: site!, expiraEm: 0 };
};
const auth = (empresa: string, perms = PERM) => ({ authorization: `Bearer ${empresa}:${perms.join(",")}` });

type Chamada = { metodo: string; url: URL; corpo: URLSearchParams; autorizacao: string };
/** Graph API falsa: responde por caminho; a resposta pode ser trocada no meio do teste. */
function graphFalsa(respostas: Record<string, (c: Chamada) => { status?: number; corpo: unknown }>) {
  const chamadas: Chamada[] = [];
  const buscar = (async (entrada: string | URL, init: RequestInit = {}) => {
    const url = new URL(String(entrada));
    const c: Chamada = {
      metodo: init.method ?? "GET",
      url,
      corpo: new URLSearchParams(init.body ? String(init.body) : ""),
      autorizacao: new Headers(init.headers).get("authorization") ?? "",
    };
    chamadas.push(c);
    const caminho = url.pathname.replace(/^\/v\d+\.0\//, "");
    const chave = `${c.metodo} ${caminho}`;
    const r = respostas[chave]?.(c);
    if (!r) return new Response(JSON.stringify({ error: { message: `sem resposta para ${chave}` } }), { status: 404 });
    return new Response(JSON.stringify(r.corpo), {
      status: r.status ?? 200,
      headers: { "content-type": "application/json" },
    });
  }) as typeof fetch;
  return { buscar, chamadas };
}

function montar(respostas: Parameters<typeof graphFalsa>[0] = {}, inicio = Date.parse("2026-11-30T12:00:00Z")) {
  let agora = inicio;
  const relogio = {
    agora: () => agora,
    avancar: (ms: number) => {
      agora += ms;
    },
  };
  const caixa = new CaixaAprovacao(new RegistrosMemoria(), relogio.agora);
  const repo = new RegistrosMemoria();
  const graph = graphFalsa(respostas);
  const servico = criarPublicacaoDireta({
    repo,
    caixa,
    segredo: "segredo-de-teste-com-mais-de-16",
    buscar: graph.buscar,
    agora: relogio.agora,
  });
  const app = fastify();
  return {
    app,
    caixa,
    repo,
    graph,
    servico,
    relogio,
    async iniciar() {
      await registrarPublicacaoDiretaRotas(app, {
        servico,
        sessao,
        empresa: async (s) => ({ [EMP_A]: EMP_A, [EMP_B]: EMP_B })[s.site] ?? null,
      });
      return this;
    },
  };
}

const tokenIg = `EAAG${faker.string.alphanumeric(40)}`;
const tokenPagina = `EAAG${faker.string.alphanumeric(40)}`;
async function configurar(app: ReturnType<typeof fastify>, empresa = EMP_A) {
  const r = await app.inject({
    method: "PUT",
    url: `${BASE}/config`,
    headers: auth(empresa),
    payload: {
      versaoGraph: "v23.0",
      instagram: { contaId: IG, nome: "Conta profissional", token: tokenIg },
      facebook: { paginaId: PAGINA, nome: "Página", token: tokenPagina },
    },
  });
  expect(r.statusCode).toBe(200);
  return r;
}
const imagem = (n = 1) => ({ url: `https://midia.exemplo.com.br/fotos/${n}.jpg`, tipo: "imagem" as const });
async function solicitar(app: ReturnType<typeof fastify>, corpo: Record<string, unknown>, empresa = EMP_A) {
  return app.inject({ method: "POST", url: `${BASE}/publicacoes`, headers: auth(empresa), payload: corpo });
}

const igFeliz = {
  [`POST ${IG}/media`]: (c: Chamada) => ({
    corpo: {
      id: c.corpo.get("is_carousel_item") ? `9000${c.corpo.get("image_url")?.slice(-5, -4)}` : "17900000000000001",
    },
  }),
  "GET 17900000000000001": () => ({ corpo: { id: "17900000000000001", status_code: "FINISHED" } }),
  [`POST ${IG}/media_publish`]: () => ({ corpo: { id: "17950000000000001" } }),
  "GET 17950000000000001": () => ({
    corpo: { id: "17950000000000001", permalink: "https://www.instagram.com/p/abc/" },
  }),
};

describe("publicação direta nas redes (Instagram e Página do Facebook)", () => {
  it("401 sem sessão e 403 sem a permissão de publicar", async () => {
    const { app } = await montar().iniciar();
    expect((await app.inject({ method: "GET", url: `${BASE}/publicacoes` })).statusCode).toBe(401);
    const r = await app.inject({ method: "GET", url: `${BASE}/publicacoes`, headers: auth(EMP_A, ["ia.usar"]) });
    expect(r.statusCode).toBe(403);
  });

  it("sem token da conta: 503 honesto e nada vai para a caixa", async () => {
    const { app, caixa } = await montar().iniciar();
    const r = await solicitar(app, { rede: "instagram", formato: "imagem", legenda: "Oi", midias: [imagem()] });
    expect(r.statusCode).toBe(503);
    expect(r.json().erro).toContain("token");
    expect(await caixa.listar(T, true)).toEqual([]);
  });

  it("token fica cifrado e nunca volta na configuração", async () => {
    const { app, repo } = await montar().iniciar();
    const r = await configurar(app);
    expect(r.payload).not.toContain(tokenIg);
    const lido = await app.inject({ method: "GET", url: `${BASE}/config`, headers: auth(EMP_A) });
    expect(lido.json().configuracao).toMatchObject({
      versaoGraph: "v23.0",
      instagram: { contaId: IG, tokenGuardado: true },
      facebook: { paginaId: PAGINA, tokenGuardado: true },
    });
    expect(lido.payload).not.toContain(tokenIg);
    const guardado = await repo.transacao(T, (tx) => tx.listar<unknown>("imobiliaria.redes.direta.config"));
    expect(JSON.stringify(guardado)).not.toContain(tokenIg);
    expect(JSON.stringify(guardado)).not.toContain(tokenPagina);
  });

  it("aprovação humana obrigatória: nada é publicado antes; aprovado na caixa, publica a imagem e grava o id", async () => {
    const m = await montar(igFeliz).iniciar();
    await configurar(m.app);
    const r = await solicitar(m.app, {
      rede: "instagram",
      formato: "imagem",
      legenda: "Guimarães no centro",
      midias: [imagem()],
    });
    expect(r.statusCode).toBe(202);
    const pub = r.json().publicacao;
    expect(pub).toMatchObject({ estado: "aguardando_aprovacao" });
    const [item] = await m.caixa.listar(T, true, "pendente");
    expect(item).toMatchObject({ tipo: "publicacao_rede", ref: { publicacaoId: pub.id, empresaId: EMP_A } });

    // Sem aprovação: o processamento não chama a rede.
    expect(await m.servico.processar(T, EMP_A)).toBe(false);
    const p0 = await m.app.inject({ method: "POST", url: `${BASE}/processar`, headers: auth(EMP_A) });
    expect(p0.json()).toEqual({ ok: true, processado: false });
    expect(m.graph.chamadas).toEqual([]);

    // Agente não aprova: só pessoa.
    await expect(m.caixa.decidir(T, item!.id, "aprovar", "agente:marketing", "ok")).rejects.toThrow(/pessoa/);
    await m.caixa.decidir(T, item!.id, "aprovar", "usuario-gerente", "ok");
    expect(await m.servico.processar(T, EMP_A)).toBe(true);

    const criar = m.graph.chamadas.find((c) => c.metodo === "POST" && c.url.pathname.endsWith(`${IG}/media`));
    expect(criar?.corpo.get("image_url")).toBe(imagem().url);
    expect(criar?.corpo.get("caption")).toBe("Guimarães no centro");
    expect(criar?.autorizacao).toBe(`Bearer ${tokenIg}`);
    expect(criar?.url.search).not.toContain(tokenIg);
    const lista = await m.app.inject({ method: "GET", url: `${BASE}/publicacoes`, headers: auth(EMP_A) });
    expect(lista.json().publicacoes[0]).toMatchObject({
      estado: "publicado",
      idExterno: "17950000000000001",
      url: "https://www.instagram.com/p/abc/",
      aprovadoPor: "usuario-gerente",
    });
  });

  it("edição na caixa troca a legenda; rejeição nunca publica", async () => {
    const m = await montar(igFeliz).iniciar();
    await configurar(m.app);
    const a = (
      await solicitar(m.app, { rede: "instagram", formato: "imagem", legenda: "Rascunho", midias: [imagem()] })
    ).json().publicacao;
    const b = (
      await solicitar(m.app, { rede: "instagram", formato: "imagem", legenda: "Outro", midias: [imagem(2)] })
    ).json().publicacao;
    const itens = await m.caixa.listar(T, true, "pendente");
    const itemA = itens.find((i) => i.ref.publicacaoId === a.id)!;
    const itemB = itens.find((i) => i.ref.publicacaoId === b.id)!;
    await m.caixa.decidir(T, itemA.id, "editar", "usuario-gerente", "ajuste", "Legenda revisada pela gerente");
    await m.caixa.decidir(T, itemB.id, "rejeitar", "usuario-gerente", "fora da campanha");
    while (await m.servico.processar(T, EMP_A));
    const legendas = m.graph.chamadas.filter((c) => c.corpo.get("caption")).map((c) => c.corpo.get("caption"));
    expect(legendas).toEqual(["Legenda revisada pela gerente"]);
    const lista = (await m.servico.listar(T, EMP_A)).map((p) => [p.id, p.estado]);
    expect(lista).toEqual(
      expect.arrayContaining([
        [a.id, "publicado"],
        [b.id, "rejeitado"],
      ]),
    );
  });

  it("carrossel no Instagram: cria os itens, o contêiner CAROUSEL e publica", async () => {
    const m = await montar(igFeliz).iniciar();
    await configurar(m.app);
    await solicitar(m.app, {
      rede: "instagram",
      formato: "carrossel",
      legenda: "Três ambientes",
      midias: [imagem(1), imagem(2), imagem(3)],
    });
    const [item] = await m.caixa.listar(T, true, "pendente");
    await m.caixa.decidir(T, item!.id, "aprovar", "usuario-gerente", "");
    await m.servico.processar(T, EMP_A);
    const posts = m.graph.chamadas.filter((c) => c.metodo === "POST" && c.url.pathname.endsWith(`${IG}/media`));
    expect(posts.slice(0, 3).every((c) => c.corpo.get("is_carousel_item") === "true")).toBe(true);
    expect(posts[3]?.corpo.get("media_type")).toBe("CAROUSEL");
    expect(posts[3]?.corpo.get("children")).toBe("90001,90002,90003");
    expect((await m.servico.listar(T, EMP_A))[0]).toMatchObject({ estado: "publicado" });
  });

  it("reels: espera o processamento do vídeo pela fila e publica quando termina", async () => {
    let status = "IN_PROGRESS";
    const m = await montar({
      ...igFeliz,
      "GET 17900000000000001": () => ({ corpo: { id: "17900000000000001", status_code: status } }),
    }).iniciar();
    await configurar(m.app);
    await solicitar(m.app, {
      rede: "instagram",
      formato: "reels",
      legenda: "Tour",
      midias: [{ url: "https://midia.exemplo.com.br/tour.mp4", tipo: "video" }],
    });
    const [item] = await m.caixa.listar(T, true, "pendente");
    await m.caixa.decidir(T, item!.id, "aprovar", "usuario-gerente", "");
    await m.servico.processar(T, EMP_A);
    expect((await m.servico.listar(T, EMP_A))[0]).toMatchObject({ estado: "processando" });
    expect(m.graph.chamadas.find((c) => c.corpo.get("media_type") === "REELS")?.corpo.get("video_url")).toContain(
      "tour.mp4",
    );
    status = "FINISHED";
    expect(await m.servico.processar(T, EMP_A)).toBe(false); // ainda não chegou a hora de consultar de novo
    m.relogio.avancar(60_000);
    await m.servico.processar(T, EMP_A);
    expect((await m.servico.listar(T, EMP_A))[0]).toMatchObject({
      estado: "publicado",
      idExterno: "17950000000000001",
    });
  });

  it("Página do Facebook: foto em /photos e texto com link em /feed", async () => {
    const m = await montar({
      [`POST ${PAGINA}/photos`]: () => ({ corpo: { id: "200000000000001", post_id: `${PAGINA}_300000000000001` } }),
      [`POST ${PAGINA}/feed`]: () => ({ corpo: { id: `${PAGINA}_300000000000002` } }),
    }).iniciar();
    await configurar(m.app);
    await solicitar(m.app, { rede: "facebook", formato: "imagem", legenda: "Foto", midias: [imagem()] });
    await solicitar(m.app, {
      rede: "facebook",
      formato: "texto",
      legenda: "Visite o site",
      link: "https://guimaraes.exemplo.com.br/imovel/1",
    });
    for (const i of await m.caixa.listar(T, true, "pendente"))
      await m.caixa.decidir(T, i.id, "aprovar", "usuario-gerente", "");
    while (await m.servico.processar(T, EMP_A));
    const foto = m.graph.chamadas.find((c) => c.url.pathname.endsWith("/photos"));
    expect(foto?.corpo.get("url")).toBe(imagem().url);
    expect(foto?.corpo.get("caption")).toBe("Foto");
    expect(foto?.autorizacao).toBe(`Bearer ${tokenPagina}`);
    const feed = m.graph.chamadas.find((c) => c.url.pathname.endsWith("/feed"));
    expect(feed?.corpo.get("message")).toBe("Visite o site");
    expect(feed?.corpo.get("link")).toBe("https://guimaraes.exemplo.com.br/imovel/1");
    const lista = await m.servico.listar(T, EMP_A);
    expect(lista.map((p) => p.estado)).toEqual(["publicado", "publicado"]);
    expect(lista.map((p) => p.idExterno).sort()).toEqual([`${PAGINA}_300000000000001`, `${PAGINA}_300000000000002`]);
  });

  it("erro do provedor: grava falhou com a mensagem da Meta como veio", async () => {
    const m = await montar({
      [`POST ${IG}/media`]: () => ({
        status: 400,
        corpo: {
          error: {
            message: "(#9004) Only photo or video can be accepted as media type.",
            type: "OAuthException",
            code: 9004,
            error_subcode: 2207052,
            fbtrace_id: "Abc",
          },
        },
      }),
    }).iniciar();
    await configurar(m.app);
    await solicitar(m.app, { rede: "instagram", formato: "imagem", legenda: "x", midias: [imagem()] });
    const [item] = await m.caixa.listar(T, true, "pendente");
    await m.caixa.decidir(T, item!.id, "aprovar", "usuario-gerente", "");
    await m.servico.processar(T, EMP_A);
    const [p] = await m.servico.listar(T, EMP_A);
    expect(p).toMatchObject({
      estado: "falhou",
      erroProvedor: {
        status: 400,
        codigo: 9004,
        subcodigo: 2207052,
        mensagem: "(#9004) Only photo or video can be accepted as media type.",
      },
    });
    expect(p?.erro).toContain("(#9004) Only photo or video can be accepted as media type.");
    expect(JSON.stringify(p)).not.toContain(tokenIg);
  });

  it("isolamento entre empresas: B não vê, não usa o token de A e a aprovação de A não toca B", async () => {
    const m = await montar(igFeliz).iniciar();
    await configurar(m.app, EMP_A);
    const semTokenB = await solicitar(
      m.app,
      { rede: "instagram", formato: "imagem", legenda: "B", midias: [imagem()] },
      EMP_B,
    );
    expect(semTokenB.statusCode).toBe(503);
    await solicitar(m.app, { rede: "instagram", formato: "imagem", legenda: "A", midias: [imagem()] }, EMP_A);
    const listaB = await m.app.inject({ method: "GET", url: `${BASE}/publicacoes`, headers: auth(EMP_B) });
    expect(listaB.json().publicacoes).toEqual([]);
    const configB = await m.app.inject({ method: "GET", url: `${BASE}/config`, headers: auth(EMP_B) });
    expect(configB.json().configuracao.instagram).toBeNull();
    const [item] = await m.caixa.listar(T, true, "pendente");
    await m.caixa.decidir(T, item!.id, "aprovar", "usuario-gerente", "");
    expect(await m.servico.processar(T, EMP_B)).toBe(false);
    expect(m.graph.chamadas).toEqual([]);
    expect(await m.servico.processar(T, EMP_A)).toBe(true);
  });

  it("agendamento: aprovado antes da hora espera a data marcada", async () => {
    const m = await montar(igFeliz).iniciar();
    await configurar(m.app);
    const r = await solicitar(m.app, {
      rede: "instagram",
      formato: "imagem",
      legenda: "Amanhã",
      midias: [imagem()],
      agendadoPara: "2026-12-01T12:00:00Z",
    });
    expect(r.json().publicacao.agendadoPara).toBe("2026-12-01T12:00:00.000Z");
    const [item] = await m.caixa.listar(T, true, "pendente");
    await m.caixa.decidir(T, item!.id, "aprovar", "usuario-gerente", "");
    expect(await m.servico.processar(T, EMP_A)).toBe(false);
    m.relogio.avancar(24 * 3600_000);
    expect(await m.servico.processar(T, EMP_A)).toBe(true);
    expect((await m.servico.listar(T, EMP_A))[0]).toMatchObject({ estado: "publicado" });
  });

  it("valida formato por rede e só aceita mídia em HTTPS público", async () => {
    const { app } = await montar().iniciar();
    await configurar(app);
    const textoNoInstagram = await solicitar(app, { rede: "instagram", formato: "texto", legenda: "x" });
    expect(textoNoInstagram.statusCode).toBe(400);
    const interna = await solicitar(app, {
      rede: "facebook",
      formato: "imagem",
      legenda: "x",
      midias: [{ url: "http://169.254.169.254/x.jpg", tipo: "imagem" }],
    });
    expect(interna.statusCode).toBe(400);
  });
});

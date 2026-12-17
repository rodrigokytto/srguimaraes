import { randomUUID } from "node:crypto";
import { RegistrosMemoria } from "@plataforma/db";
import { imoveisDemonstracao, RepositorioMemoria, siteGuimaraes } from "@plataforma/mod-imobiliaria";
import Fastify from "fastify";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Sessao } from "./acesso.ts";
import { registrarImoveisMidia } from "./imoveis-midia.ts";
import { type ArmazemVideos, BLOCO_VIDEO, LIMITE_VIDEO } from "./imoveis-midia-gcs.ts";

const site = siteGuimaraes(),
  modelo = imoveisDemonstracao()[0]!;
const arquivo = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypisom0000")]);
const apps: ReturnType<typeof Fastify>[] = [];
afterEach(async () => {
  await Promise.all(apps.splice(0).map((a) => a.close()));
});
async function montar(configurado = true) {
  const repo = new RepositorioMemoria({ sites: [site], imoveis: [{ ...modelo, status: "rascunho" }] });
  const sessoes = new Map<string, { recebido: number; tamanho: number }>();
  const storage: ArmazemVideos = {
    iniciar: vi.fn(async (_chave, _mime, tamanho) => {
      const id = randomUUID();
      sessoes.set(id, { tamanho, recebido: 0 });
      return id;
    }),
    consultar: vi.fn(async (id) => {
      const e = sessoes.get(id)!;
      return { recebido: e.recebido, concluido: e.recebido === e.tamanho };
    }),
    enviar: vi.fn(async (id, _mime, inicio, _tamanho, bytes) => {
      const e = sessoes.get(id)!;
      e.recebido = inicio + bytes.length;
      return { recebido: e.recebido, concluido: e.recebido === e.tamanho };
    }),
    abrir: vi.fn(async (_chave, range) =>
      range
        ? new Response(arquivo.subarray(0, 4), {
            status: 206,
            headers: { "content-length": "4", "content-range": `bytes 0-3/${arquivo.length}` },
          })
        : new Response(arquivo),
    ),
  };
  const sessao: Sessao = {
    site: "guimaraes",
    tenantId: site.tenantId,
    usuarioId: "corretor",
    permissoes: ["imobiliaria.imovel.gravar"],
    expiraEm: Date.now() + 100000,
  };
  const app = Fastify();
  const corposLidos = vi.fn();
  app.addHook("preParsing", async () => {
    corposLidos();
  });
  apps.push(app);
  await registrarImoveisMidia(app, {
    repo,
    registros: new RegistrosMemoria(),
    armazenamento: configurado ? storage : undefined,
    habilitado: () => true,
    sessao: async (h) =>
      h === "Bearer equipe"
        ? sessao
        : h === "Bearer outro"
          ? { ...sessao, usuarioId: "outro" }
          : h === "Bearer leitura"
            ? { ...sessao, permissoes: ["imobiliaria.ler"] }
            : h === "Bearer tenant"
              ? { ...sessao, tenantId: randomUUID() }
              : null,
  });
  const headers = { authorization: "Bearer equipe", "x-midia-request": "1" };
  const payload = {
    site: "guimaraes",
    imovelId: modelo.id,
    nome: "visita.mp4",
    mime: "video/mp4",
    tamanho: arquivo.length,
  };
  const criar = () => app.inject({ method: "POST", url: "/api/imoveis-midia/envios", headers, payload });
  return { app, repo, storage, headers, payload, criar, corposLidos };
}
describe("vídeos de imóveis — autorização e publicação", () => {
  it("exige sessão, permissão, tenant e marcador de escrita", async () => {
    const { app, headers, payload } = await montar();
    for (const [auth, status] of [
      ["", 401],
      ["Bearer leitura", 403],
      ["Bearer tenant", 404],
    ] as const) {
      expect(
        (
          await app.inject({
            method: "POST",
            url: "/api/imoveis-midia/envios",
            headers: { ...headers, authorization: auth },
            payload,
          })
        ).statusCode,
      ).toBe(status);
    }
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/api/imoveis-midia/envios",
          headers: { authorization: headers.authorization },
          payload,
        })
      ).statusCode,
    ).toBe(403);
  });
  it("confere sessão, permissão, empresa e autoria antes de ler o corpo do vídeo", async () => {
    const { app, headers, corposLidos, storage, criar } = await montar();
    const { id } = (await criar()).json();
    corposLidos.mockClear();
    for (const [authorization, status] of [
      ["", 401],
      ["Bearer leitura", 403],
      ["Bearer outro", 404],
      ["Bearer tenant", 404],
    ] as const) {
      const r = await app.inject({
        method: "PUT",
        url: `/api/imoveis-midia/envios/${id}?site=guimaraes`,
        headers: { ...headers, authorization, "content-type": "application/octet-stream", "x-midia-inicio": "0" },
        payload: arquivo,
      });
      expect(r.statusCode).toBe(status);
    }
    expect(corposLidos).not.toHaveBeenCalled();
    expect(storage.enviar).not.toHaveBeenCalled();
  });
  it("informa configuração ausente e limita tamanho e formato antes de gravar", async () => {
    const sem = await montar(false);
    expect((await sem.criar()).statusCode).toBe(503);
    const { app, headers, payload, storage } = await montar();
    for (const dados of [
      { ...payload, tamanho: LIMITE_VIDEO + 1 },
      { ...payload, mime: "text/html" },
    ])
      expect(
        (await app.inject({ method: "POST", url: "/api/imoveis-midia/envios", headers, payload: dados })).statusCode,
      ).toBe(400);
    expect(storage.iniciar).not.toHaveBeenCalled();
  });
  it("envia e recupera progresso sem revelar a credencial; bloqueia outro usuário", async () => {
    const { app, criar, headers, storage } = await montar();
    const inicio = await criar();
    expect(inicio.statusCode).toBe(200);
    const e = inicio.json();
    expect(e).not.toHaveProperty("sessao");
    expect(e.bloco).toBe(BLOCO_VIDEO);
    const url = `/api/imoveis-midia/envios/${e.id}?site=guimaraes`;
    expect((await app.inject({ url, headers: { authorization: "Bearer outro" } })).statusCode).toBe(404);
    const r = await app.inject({
      method: "PUT",
      url,
      headers: { ...headers, "content-type": "application/octet-stream", "x-midia-inicio": "0" },
      payload: arquivo,
    });
    expect(r.json()).toMatchObject({ concluido: true, recebido: arquivo.length });
    const repetido = await app.inject({
      method: "PUT",
      url,
      headers: { ...headers, "content-type": "application/octet-stream", "x-midia-inicio": "0" },
      payload: arquivo,
    });
    expect(repetido.json().concluido).toBe(true);
    expect(storage.enviar).toHaveBeenCalledTimes(1);
  });
  it("rejeita arquivo disfarçado e offset fora do progresso confirmado", async () => {
    const { app, criar, headers, storage } = await montar();
    const e = (await criar()).json();
    const url = `/api/imoveis-midia/envios/${e.id}?site=guimaraes`;
    const h = { ...headers, "content-type": "application/octet-stream", "x-midia-inicio": "0" };
    expect(
      (await app.inject({ method: "PUT", url, headers: h, payload: Buffer.alloc(arquivo.length) })).statusCode,
    ).toBe(415);
    const r = await app.inject({ method: "PUT", url, headers: { ...h, "x-midia-inicio": "1" }, payload: arquivo });
    expect(r.json()).toMatchObject({ recebido: 0, concluido: false });
    expect(storage.enviar).not.toHaveBeenCalled();
  });
  it("só transmite vídeo vinculado a anúncio visível, suporta range e retira acesso ao despublicar", async () => {
    const { app, repo, criar, headers } = await montar();
    const e = (await criar()).json();
    const r = await app.inject({
      method: "PUT",
      url: `/api/imoveis-midia/envios/${e.id}?site=guimaraes`,
      headers: { ...headers, "content-type": "application/octet-stream", "x-midia-inicio": "0" },
      payload: arquivo,
    });
    const url = r.json().url;
    expect((await app.inject({ url })).statusCode).toBe(404);
    await repo.salvarImovel({
      ...modelo,
      status: "publicado",
      videos: [{ url, titulo: "Visita completa", descricao: "", categoria: "visita_completa" as const, ordem: 0 }],
    });
    const leitura = await app.inject({ url, headers: { range: "bytes=0-3" } });
    expect(leitura.statusCode).toBe(206);
    expect(leitura.headers["content-range"]).toBe(`bytes 0-3/${arquivo.length}`);
    expect(leitura.rawPayload).toEqual(arquivo.subarray(0, 4));
    expect((await app.inject({ url, headers: { range: "bytes=0-1,3-4" } })).statusCode).toBe(416);
    await repo.salvarImovel({
      ...modelo,
      status: "inativo",
      videos: [{ url, titulo: "Visita completa", descricao: "", categoria: "visita_completa" as const, ordem: 0 }],
    });
    expect((await app.inject({ url })).statusCode).toBe(404);
  });
  it("retoma pelo progresso remoto após uma resposta perdida, sem reenviar bytes já confirmados", async () => {
    const { app, headers, payload, storage } = await montar();
    const tamanho = 256 * 1024 + 16;
    const e = (
      await app.inject({ method: "POST", url: "/api/imoveis-midia/envios", headers, payload: { ...payload, tamanho } })
    ).json();
    const caminho = `/api/imoveis-midia/envios/${e.id}?site=guimaraes`;
    const primeiro = Buffer.alloc(256 * 1024);
    arquivo.copy(primeiro);
    const original = storage.enviar;
    vi.spyOn(storage, "enviar").mockImplementationOnce(async (...args) => {
      await original(...args);
      throw Error("Resposta perdida após persistir");
    });
    const h = { ...headers, "content-type": "application/octet-stream", "x-midia-inicio": "0" };
    expect((await app.inject({ method: "PUT", url: caminho, headers: h, payload: primeiro })).statusCode).toBe(503);
    expect((await app.inject({ url: caminho, headers })).json()).toMatchObject({
      recebido: 256 * 1024,
      concluido: false,
    });
    expect((await app.inject({ method: "PUT", url: caminho, headers: h, payload: primeiro })).json().recebido).toBe(
      256 * 1024,
    );
    const final = await app.inject({
      method: "PUT",
      url: caminho,
      headers: { ...h, "x-midia-inicio": String(256 * 1024) },
      payload: Buffer.alloc(16),
    });
    expect(final.json()).toMatchObject({ recebido: tamanho, concluido: true });
  });

  it("limita a criação de sessões por pessoa e dia", async () => {
    const { criar, storage } = await montar();
    for (let n = 0; n < 20; n++) expect((await criar()).statusCode).toBe(200);
    expect((await criar()).statusCode).toBe(429);
    expect(storage.iniciar).toHaveBeenCalledTimes(20);
  });
});

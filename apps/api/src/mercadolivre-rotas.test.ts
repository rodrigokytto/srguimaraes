import Fastify from "fastify";
import { expect, it, vi } from "vitest";
import type { Sessao } from "./acesso.ts";
import type { criarOAuthMercadoLivre } from "./mercadolivre-oauth.ts";
import { ErroOAuthMercadoLivre } from "./mercadolivre-oauth.ts";
import { registrarMercadoLivre } from "./mercadolivre-rotas.ts";

it("rotas exigem sessão, ambas permissões, origem principal e confirmação; callback não vaza código", async () => {
  const app = Fastify();
  const diagnostico = vi.spyOn(app.log, "warn");
  let permissoes = ["construtora.orcar"];
  const oauth = {
    estado: vi.fn().mockResolvedValue({ configurado: false }),
    iniciar: vi
      .fn()
      .mockResolvedValue({ url: "https://auth.mercadolivre.com.br/authorization", cookie: "nonce-seguro" }),
    concluir: vi.fn().mockRejectedValue(Error("segredo-nunca-expor")),
  } as unknown as ReturnType<typeof criarOAuthMercadoLivre>;
  registrarMercadoLivre(app, {
    oauth,
    sessao: async (header) =>
      header
        ? ({
            tenantId: "tenant",
            usuarioId: "equipe",
            site: "guimaraes",
            permissoes,
            expiraEm: Date.now() + 1000,
          } satisfies Sessao)
        : null,
  });
  expect((await app.inject({ url: "/painel/mercadolivre" })).statusCode).toBe(401);
  const req = {
    method: "POST" as const,
    url: "/painel/mercadolivre/iniciar",
    headers: { authorization: "Bearer teste", origin: "https://nossaguimaraes.kytto.com.br" },
    payload: { confirmado: true },
  };
  expect((await app.inject(req)).statusCode).toBe(403);
  permissoes = [...permissoes, "automacao.administrar"];
  expect((await app.inject({ ...req, headers: { ...req.headers, origin: "https://outro.exemplo" } })).statusCode).toBe(
    400,
  );
  expect((await app.inject({ ...req, payload: { confirmado: false } })).statusCode).toBe(400);
  const inicio = await app.inject(req);
  expect(inicio.statusCode).toBe(200);
  expect(inicio.headers["set-cookie"]).toContain("HttpOnly; Secure; SameSite=Lax");
  expect(inicio.body).not.toContain("nonce-seguro");
  const fim = await app.inject({
    url: "/integracoes/mercadolivre/callback?state=x&code=segredo-do-codigo",
    headers: { cookie: "__Secure-guimaraes-ml=nonce-seguro" },
  });
  expect(fim.statusCode).toBe(303);
  expect(fim.headers.location).toMatch(/mercadolivre=erro&motivo=interna&referencia=/);
  expect(fim.headers.location).not.toMatch(/segredo-do-codigo|segredo-nunca-expor|state=/);
  expect(fim.headers["cache-control"]).toBe("no-store");
  expect(fim.body).not.toMatch(/segredo-do-codigo|segredo-nunca-expor/);
  expect(oauth.concluir).toHaveBeenCalledWith("x", "segredo-do-codigo", "nonce-seguro");
  expect(JSON.stringify(diagnostico.mock.calls)).not.toMatch(/segredo-do-codigo|segredo-nunca-expor|nonce-seguro/);
  expect(diagnostico).toHaveBeenCalledWith(
    expect.objectContaining({ evento: "mercadolivre.oauth.falhou", motivo: "interna" }),
    expect.any(String),
  );
  vi.mocked(oauth.concluir).mockRejectedValue(new ErroOAuthMercadoLivre("expirada", "mensagem-interna-nao-refletida"));
  const expirado = await app.inject({ url: "/integracoes/mercadolivre/callback?state=x&code=outro-codigo" });
  expect(expirado.statusCode).toBe(303);
  expect(expirado.headers.location).toContain("motivo=expirada");
  expect(expirado.headers.location).not.toContain("mensagem-interna");
  const negado = await app.inject({ url: "/integracoes/mercadolivre/callback?error=segredo-injetado" });
  expect(negado.headers.location).toContain("motivo=provedor");
  expect(JSON.stringify(diagnostico.mock.calls)).not.toContain("segredo-injetado");
  await app.close();
});

it("teste de leitura exige ambas permissões, valida item, separa tenant e limita rodadas sem revelar erros", async () => {
  const app = Fastify();
  const permissoes = ["construtora.orcar"];
  const ler = vi
    .fn()
    .mockResolvedValue({ registros: [{ sku: "MLB123456", valorCentavos: 100 }], coletadoEm: "2026-10-25T12:00:00Z" });
  const oauth = { credencial: vi.fn().mockResolvedValue("token-ficticio") } as unknown as ReturnType<
    typeof criarOAuthMercadoLivre
  >;
  registrarMercadoLivre(app, {
    oauth,
    sessao: async () => ({
      tenantId: "empresa-A",
      usuarioId: "equipe",
      site: "guimaraes",
      permissoes,
      expiraEm: Date.now() + 1000,
    }),
    testarLeitura: ler,
  });
  const req = {
    method: "POST" as const,
    url: "/painel/mercadolivre/testar",
    headers: { authorization: "Bearer ficticio" },
    payload: { codigo: "MLB123456", cep: "78300000", confirmado: true },
  };
  expect((await app.inject(req)).statusCode).toBe(403);
  permissoes.push("automacao.administrar");
  expect((await app.inject({ ...req, payload: { ...req.payload, codigo: "https://evil.test" } })).statusCode).toBe(400);
  const r = await app.inject(req);
  expect(r.statusCode).toBe(200);
  expect(r.body).not.toContain("token-ficticio");
  expect(oauth.credencial).toHaveBeenCalledWith("empresa-A");
  expect(ler).toHaveBeenCalledWith(
    [expect.objectContaining({ codigo: "MLB123456", cep: "78300000" })],
    "token-ficticio",
  );
  expect((await app.inject(req)).statusCode).toBe(429);
  await app.close();
});

it("falha do provedor não revela token/corpo e não impede teste de outra empresa", async () => {
  const app = Fastify();
  let tenantId = "empresa-A";
  const oauth = { credencial: vi.fn().mockResolvedValue("token-ficticio-nao-retornar") } as unknown as ReturnType<
    typeof criarOAuthMercadoLivre
  >;
  const testarLeitura = vi.fn().mockRejectedValue(Error("corpo-sigiloso-do-provedor"));
  registrarMercadoLivre(app, {
    oauth,
    sessao: async () => ({
      tenantId,
      usuarioId: "equipe",
      site: "guimaraes",
      permissoes: ["construtora.orcar", "automacao.administrar"],
      expiraEm: Date.now() + 1000,
    }),
    testarLeitura,
  });
  const req = {
    method: "POST" as const,
    url: "/painel/mercadolivre/testar",
    headers: { authorization: "Bearer ficticio" },
    payload: { codigo: "MLB123456", cep: "78300000", confirmado: true },
  };
  const r = await app.inject(req);
  expect(r.statusCode).toBe(409);
  expect(r.body).not.toMatch(/corpo-sigiloso|token-ficticio/);
  expect(r.headers["cache-control"]).toBe("no-store");
  tenantId = "empresa-B";
  expect((await app.inject(req)).statusCode).toBe(409);
  expect(oauth.credencial).toHaveBeenLastCalledWith("empresa-B");
  await app.close();
});

it("diagnóstico identifica recusa de acesso sem refletir corpo do provedor", async () => {
  const { ErroLeituraLoja } = await import("./fontes-lojas.ts");
  const app = Fastify();
  registrarMercadoLivre(app, {
    oauth: { credencial: async () => "ficticio" } as unknown as ReturnType<typeof criarOAuthMercadoLivre>,
    sessao: async () => ({
      tenantId: "empresa-A",
      usuarioId: "equipe",
      site: "guimaraes",
      permissoes: ["*"],
      expiraEm: Date.now() + 1000,
    }),
    testarLeitura: async () => {
      throw new ErroLeituraLoja(403);
    },
  });
  const r = await app.inject({
    method: "POST",
    url: "/painel/mercadolivre/testar",
    headers: { authorization: "Bearer ficticio" },
    payload: { codigo: "MLB123456", cep: "78300000", confirmado: true },
  });
  expect(r.statusCode).toBe(409);
  expect(r.json()).toMatchObject({ motivo: "acesso" });
  expect(r.body).not.toContain("ficticio");
  await app.close();
});

it("diagnóstico da aplicação usa ID do servidor, sessão e confirmação, sem aceitar outro app", async () => {
  const app = Fastify();
  let permissoes = ["construtora.orcar"];
  const diagnosticar = vi
    .fn()
    .mockResolvedValue({ conta: { http: 200, ativa: true }, aplicacao: { http: 403, ativa: null, escopos: [] } });
  const credencial = vi.fn().mockResolvedValue("credencial-ficticia");
  registrarMercadoLivre(app, {
    oauth: { credencial } as unknown as ReturnType<typeof criarOAuthMercadoLivre>,
    aplicacaoId: "123456",
    diagnosticar,
    sessao: async () => ({
      tenantId: "empresa-A",
      usuarioId: "equipe",
      site: "guimaraes",
      permissoes,
      expiraEm: Date.now() + 1000,
    }),
  });
  const req = {
    method: "POST" as const,
    url: "/painel/mercadolivre/diagnostico",
    headers: { authorization: "Bearer ficticio" },
    payload: { confirmado: true },
  };
  expect((await app.inject(req)).statusCode).toBe(403);
  permissoes = ["*"];
  expect((await app.inject({ ...req, payload: { confirmado: true, appId: "999" } as never })).statusCode).toBe(400);
  const r = await app.inject(req);
  expect(r.statusCode).toBe(200);
  expect(r.body).not.toContain("credencial");
  expect(credencial).toHaveBeenCalledWith("empresa-A");
  expect(diagnosticar).toHaveBeenCalledWith("123456", "credencial-ficticia");
  expect((await app.inject(req)).statusCode).toBe(429);
  await app.close();
});

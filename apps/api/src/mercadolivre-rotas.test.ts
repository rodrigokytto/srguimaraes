import Fastify from "fastify";
import { expect, it, vi } from "vitest";
import type { Sessao } from "./acesso.ts";
import type { criarOAuthMercadoLivre } from "./mercadolivre-oauth.ts";
import { registrarMercadoLivre } from "./mercadolivre-rotas.ts";

it("rotas exigem sessão, ambas permissões, origem principal e confirmação; callback não vaza código", async () => {
  const app = Fastify();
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
            site: "casanova",
            permissoes,
            expiraEm: Date.now() + 1000,
          } satisfies Sessao)
        : null,
  });
  expect((await app.inject({ url: "/painel/mercadolivre" })).statusCode).toBe(401);
  const req = {
    method: "POST" as const,
    url: "/painel/mercadolivre/iniciar",
    headers: { authorization: "Bearer teste", origin: "https://nossacasa.kytto.com.br" },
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
    headers: { cookie: "__Secure-casanova-ml=nonce-seguro" },
  });
  expect(fim.statusCode).toBe(400);
  expect(fim.body).not.toMatch(/segredo-do-codigo|segredo-nunca-expor/);
  expect(oauth.concluir).toHaveBeenCalledWith("x", "segredo-do-codigo", "nonce-seguro");
  await app.close();
});

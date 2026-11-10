import { RegistrosMemoria } from "@plataforma/db";
import { criarPortalFornecedores } from "@plataforma/mod-construtora";
import Fastify from "fastify";
import { expect, it } from "vitest";
import { registrarPortalFornecedores } from "./fornecedores-rotas.ts";

it("rotas públicas não expõem dados sem convite e não permitem cache", async () => {
  const app = Fastify();
  await registrarPortalFornecedores(
    app,
    criarPortalFornecedores({
      repo: new RegistrosMemoria(),
      empresa: async () => ({ id: "teste" }),
      origem: "https://example.test",
    }),
  );
  app.get("/rota-posterior", async () => ({ ok: true }));
  try {
    expect((await app.inject({ method: "GET", url: "/rota-posterior" })).statusCode).toBe(200);
    const r = await app.inject({ method: "POST", url: "/api/fornecedor/acessar" });
    expect(r.statusCode).toBe(400);
    expect(r.headers["cache-control"]).toBe("no-store");
    expect(r.json()).not.toHaveProperty("solicitacao");
    const p = await app.inject({ method: "POST", url: "/api/fornecedor/proposta", payload: {} });
    expect(p.statusCode).toBe(400);
  } finally {
    await app.close();
  }
});

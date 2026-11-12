import { RegistrosMemoria } from "@plataforma/db";
import { criarPortalFornecedores } from "@plataforma/mod-construtora";
import Fastify from "fastify";
import { expect, it, vi } from "vitest";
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

it("limita convites válidos separadamente e agrupa credenciais inválidas por IP", async () => {
  const app = Fastify();
  const token = (segredo: string) =>
    `00000000-0000-4000-8000-000000000001.${"a".repeat(64)}.${segredo.padStart(64, "0")}`;
  const servico = criarPortalFornecedores({
    repo: new RegistrosMemoria(),
    empresa: async () => ({ id: "teste" }),
    origem: "https://example.test",
  });
  vi.spyOn(servico, "acessar").mockImplementation(async (acesso) => {
    if (acesso !== token("b") && acesso !== token("c")) throw Error("Convite indisponível.");
    return {
      solicitacao: { titulo: "Cotação fictícia", destino: "Canteiro de teste", prazoResposta: "2026-12-01", itens: [] },
      fornecedor: "Fornecedor fictício",
      proposta: null,
      correcao: null,
      anexos: [],
      anexosDisponiveis: false,
    };
  });
  registrarPortalFornecedores(app, servico);
  const acessar = (segredo: string) =>
    app.inject({
      method: "POST",
      url: "/api/fornecedor/acessar",
      headers: { authorization: `Bearer ${token(segredo)}` },
    });
  try {
    expect((await acessar("c")).statusCode).toBe(200);
    for (let n = 0; n < 40; n++) {
      expect((await acessar("b")).statusCode).toBe(200);
    }
    expect((await acessar("b")).statusCode).toBe(429);
    for (let n = 0; n < 38; n++) expect((await acessar((n + 100).toString(16))).statusCode).toBe(400);
    expect((await acessar("eee")).statusCode).toBe(429);
    expect((await acessar("c")).statusCode).toBe(200);
  } finally {
    await app.close();
  }
});

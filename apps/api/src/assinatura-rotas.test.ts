import type { ServicoAssinaturas } from "@plataforma/mod-documentos";
import Fastify from "fastify";
import { expect, it, vi } from "vitest";
import { registrarAssinaturaPublica } from "./assinatura-rotas.ts";

it("limita a conferência pública antes de ler outro PDF, compartilhando a cota entre GET e POST", async () => {
  const app = Fastify();
  const lerCorpo = vi.fn(),
    verificar = vi.fn(async () => ({ integra: true }));
  app.addHook("preParsing", async () => {
    lerCorpo();
  });
  registrarAssinaturaPublica(app, {
    servico: () => ({ verificar }) as unknown as ServicoAssinaturas,
    resolverSite: async () => ({ tenantId: "tenant-teste" }),
  });
  try {
    const url = "/verificar-assinatura/api/TESTE-0000-0001",
      remoteAddress = "192.0.2.31";
    for (let i = 0; i < 60; i++) expect((await app.inject({ url, remoteAddress })).statusCode).toBe(200);
    lerCorpo.mockClear();
    const r = await app.inject({ method: "POST", url, remoteAddress, payload: { conteudoBase64: "JVBERi0=" } });
    expect(r.statusCode).toBe(429);
    expect(lerCorpo).not.toHaveBeenCalled();
    expect(verificar).toHaveBeenCalledTimes(60);
    expect(r.headers["cache-control"]).toBe("no-store");
  } finally {
    await app.close();
  }
});

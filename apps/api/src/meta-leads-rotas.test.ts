import Fastify from "fastify";
import { expect, it, vi } from "vitest";
import { registrarLeadsMeta } from "./meta-leads-rotas.ts";

it("rotas Meta não expõem segredo, requerem configuração e protegem processamento", async () => {
  const app = Fastify();
  await registrarLeadsMeta(app, { entrada: undefined, sessao: async () => null, empresas: [], workerToken: undefined });
  try {
    expect(
      (await app.inject({ method: "GET", url: "/integracoes/meta/webhook?hub.verify_token=segredo" })).statusCode,
    ).toBe(503);
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/painel/meta/leads/processar",
          payload: { empresaId: "00000000-0000-4000-8000-000000000011" },
        })
      ).statusCode,
    ).toBe(403);
    expect((await app.inject({ method: "POST", url: "/interno/meta/leads/processar" })).statusCode).toBe(403);
  } finally {
    await app.close();
  }
});

it("recebe os bytes originais e confirma somente após persistir, sem interpretar JSON antes da assinatura", async () => {
  const app = Fastify(),
    receber = vi.fn<(corpo: Buffer, assinatura?: string) => Promise<{ aceitos: number }>>(async () => ({ aceitos: 1 }));
  await registrarLeadsMeta(app, {
    entrada: {
      receber,
      verificar: () => "123",
      estado: async () => [],
      processar: async () => ({ processados: 0 }),
      configurar: async () => ({ versao: 1, habilitado: true }),
    },
    sessao: async () => null,
    empresas: [],
    workerToken: "token-ficticio",
  });
  try {
    const original = '{ "object": "page" }';
    const r = await app.inject({
      method: "POST",
      url: "/integracoes/meta/webhook",
      headers: { "content-type": "application/json", "x-hub-signature-256": "sha256=teste" },
      payload: original,
    });
    expect(r.statusCode).toBe(200);
    expect(receber.mock.calls[0]).toEqual([Buffer.from(original), "sha256=teste"]);
    receber.mockRejectedValue(Error("token-privado-nao-propagar"));
    const negado = await app.inject({ method: "POST", url: "/integracoes/meta/webhook", payload: original });
    expect(negado.statusCode).toBe(503);
    expect(negado.body).not.toContain("privado");
  } finally {
    await app.close();
  }
});

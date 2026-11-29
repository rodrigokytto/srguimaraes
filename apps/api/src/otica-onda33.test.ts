import fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarOticaOnda33 } from "./otica-onda33.ts";

describe("Ótica da onda 33: rotas com lojas, NFC-e, estoque e OS fixos saíram", () => {
  it("todas respondem 410 sem devolver loja, CNPJ, chave de NFC-e ou nome de exemplo", async () => {
    const app = fastify();
    await registrarOticaOnda33(app);
    for (const [method, url] of [
      ["POST", "/api/otica/vendas/pdv-balcao"],
      ["POST", "/api/otica/receitas/registro-sensivel-lgpd"],
      ["POST", "/api/otica/relacionamento/regua-disparo-recompra-weibull"],
      ["POST", "/api/otica/ia/especialista-estoque"],
      ["POST", "/api/otica/laboratorio/ordem-servico-os"],
      ["GET", "/api/otica/gestao/indicadores-reais-lojas"],
    ] as const) {
      const r = await app.inject({ method, url, ...(method === "POST" ? { payload: { clienteNome: "X" } } : {}) });
      expect(r.statusCode, url).toBe(410);
      expect(r.payload).not.toMatch(/CNPJ|\d{2}\.\d{3}\.\d{3}\/\d{4}|Tangará|chave|5126/i);
    }
  });
});

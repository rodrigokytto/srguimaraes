import Fastify from "fastify";
import { expect, it, vi } from "vitest";
import { registrarRecuperacaoEventos, TIPOS_REPLAY_PEDIDOS } from "./eventos-servidor.ts";

it("replay exige segredo, resolve o site no servidor e restringe tipos antes de recuperar", async () => {
  const app = Fastify();
  const tenantId = "00000000-0000-4000-8000-000000000001";
  const resolver = vi.fn(async () => ({ tenantId }));
  const pedidos = vi.fn(async () => ({ selecionados: 1, entregues: 1, falhas: 0 }));
  const barramento = vi.fn(async () => ({ selecionados: 2, entregues: 2, falhas: 0 }));
  registrarRecuperacaoEventos(app, { segredo: () => "segredo-ficticio", resolverSite: resolver, pedidos, barramento });
  const url = "/interno/eventos/reprocessar";
  expect(
    (await app.inject({ method: "POST", url, payload: { site: "guimaraes", escopo: "pedidos" } })).statusCode,
  ).toBe(404);
  expect(resolver).not.toHaveBeenCalled();
  const headers = { "x-agendador-token": "segredo-ficticio" };
  expect(
    (await app.inject({ method: "POST", url, headers, payload: { site: "guimaraes", escopo: "qualquer" } })).statusCode,
  ).toBe(400);
  const r = await app.inject({
    method: "POST",
    url,
    headers,
    payload: { site: "guimaraes", escopo: "pedidos", limite: 20 },
  });
  expect(r.statusCode).toBe(200);
  expect(resolver).toHaveBeenCalledWith("guimaraes");
  expect(pedidos).toHaveBeenCalledWith(tenantId, 20);
  expect(barramento).toHaveBeenCalledWith(tenantId, 20, TIPOS_REPLAY_PEDIDOS);
  expect(r.json()).toEqual({
    pedidos: { selecionados: 1, entregues: 1, falhas: 0 },
    barramento: { selecionados: 2, entregues: 2, falhas: 0 },
  });
  resolver.mockResolvedValueOnce(null as never);
  expect(
    (await app.inject({ method: "POST", url, headers, payload: { site: "ausente", escopo: "pedidos" } })).statusCode,
  ).toBe(404);
  expect(pedidos).toHaveBeenCalledTimes(1);
  // Compatibilidade: replay administrativo anterior mantém tenant explícito, sem abrir a rota.
  await app.inject({ method: "POST", url, headers, payload: { tenantId, limite: 10 } });
  expect(barramento).toHaveBeenLastCalledWith(tenantId, 10, undefined);
  await app.close();
});

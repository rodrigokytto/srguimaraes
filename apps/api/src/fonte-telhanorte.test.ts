import { expect, it, vi } from "vitest";
import { coletarTelhanorte } from "./fonte-telhanorte.ts";

const produto = {
  productId: "123",
  productName: "Cimento fictício 50 kg",
  brand: "Marca teste",
  link: "https://www.telhanorte.com.br/teste/p",
  items: [
    {
      itemId: "456",
      measurementUnit: "un",
      unitMultiplier: 1,
      sellers: [{ sellerId: "1", commertialOffer: { Price: 38.9, IsAvailable: true } }],
    },
  ],
};
it("normaliza preço, marca e SKU sem tokens, checkout ou estoque presumido", async () => {
  const buscar = vi.fn<typeof fetch>(async (u) =>
    String(u).endsWith("/robots.txt") ? new Response("User-agent: *\nDisallow: /checkout") : Response.json([produto]),
  );
  const r = await coletarTelhanorte(buscar);
  expect(r.registros).toHaveLength(1);
  expect(r.registros[0]).toMatchObject({
    sku: "456:1",
    valorCentavos: 3890,
    marca: "Marca teste",
    disponibilidade: "anunciada",
  });
  expect(r.registros[0]?.freteEstimadoCentavos).toBeUndefined();
  expect(buscar.mock.calls.every(([u, o]) => !String(u).includes("checkout") && (o?.method ?? "GET") === "GET")).toBe(
    true,
  );
});
it("respeita robots, 403, 429 e rejeita preços, links ou moedas ambíguos", async () => {
  const buscar = vi.fn<typeof fetch>(async () => new Response("User-agent: *\nDisallow: /api/"));
  await expect(coletarTelhanorte(buscar)).rejects.toThrow();
  expect(buscar).toHaveBeenCalledTimes(1);
  for (const status of [403, 429])
    await expect(
      coletarTelhanorte(async (u) =>
        String(u).endsWith("robots.txt") ? new Response("User-agent: *") : new Response("", { status }),
      ),
    ).rejects.toThrow();
  for (const p of [
    { ...produto, link: "https://evil.test/p" },
    {
      ...produto,
      items: [{ ...produto.items[0], sellers: [{ sellerId: "1", commertialOffer: { Price: 0, IsAvailable: true } }] }],
    },
  ])
    await expect(
      coletarTelhanorte(async (u) =>
        String(u).endsWith("robots.txt") ? new Response("User-agent: *") : Response.json([p]),
      ),
    ).rejects.toThrow();
});

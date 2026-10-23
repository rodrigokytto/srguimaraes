import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import { IndicadoresEconomicos, interpretarSerieEconomica } from "./economia.ts";

const agora = new Date("2026-10-22T12:00:00Z");
const meses = Array.from({ length: 12 }, (_, i) => ({
  data: `01/${String(i + 1).padStart(2, "0")}/2025`,
  valor: "1.00",
}));
describe("indicadores econômicos verificáveis", () => {
  it("compõe inflação de 12 meses consecutivos sem somar taxas", () => {
    const r = interpretarSerieEconomica("ipca", meses, new Date("2026-01-22T12:00:00Z"));
    expect(r.acumulado12Meses).toBeCloseTo((1.01 ** 12 - 1) * 100, 8);
    expect(r.unidade).toBe("percentual_ao_mes");
  });
  it("aceita deflação e recusa acumulado com competência faltante", () => {
    const r = interpretarSerieEconomica("ipca", [{ data: "01/09/2026", valor: "-0.20" }], agora);
    expect(r.valor).toBe(-0.2);
    expect(r.acumulado12Meses).toBeNull();
  });
  for (const ponto of [
    { data: "04/11/2026", valor: "15.00" },
    { data: "31/02/2026", valor: "15.00" },
    { data: "22/10/2026", valor: "NaN" },
    { data: "22/10/2026", valor: "-1" },
  ])
    it(`rejeita Selic incompatível ${JSON.stringify(ponto)}`, () =>
      expect(() => interpretarSerieEconomica("selic", [ponto], agora)).toThrow());
  it("recusa competências duplicadas em inflação", () =>
    expect(() =>
      interpretarSerieEconomica(
        "ipca",
        [
          { data: "01/09/2026", valor: "1" },
          { data: "01/09/2026", valor: "2" },
        ],
        agora,
      ),
    ).toThrow());
  it("isola empresas e preserva último dado válido ao falhar", async () => {
    let falhar = false;
    const f = (async (url: string | URL | Request, init?: RequestInit) => {
      expect(String(url)).toContain("dataFinal=22%2F10%2F2026");
      expect(init?.redirect).toBe("error");
      return falhar
        ? new Response("indisponível", { status: 503 })
        : new Response(JSON.stringify([{ data: "01/09/2026", valor: "0.82" }]));
    }) as typeof fetch;
    const s = new IndicadoresEconomicos(new RegistrosMemoria(), f, () => agora);
    await s.atualizar("00000000-0000-4000-8000-000000000001", "00000000-0000-4000-8000-000000000011", "ator");
    expect(
      (
        await s.consultar("00000000-0000-4000-8000-000000000001", "00000000-0000-4000-8000-000000000011")
      ).indicadores.find((i) => i.id === "ipca")?.observacao?.valor,
    ).toBe(0.82);
    expect(
      (
        await s.consultar("00000000-0000-4000-8000-000000000002", "00000000-0000-4000-8000-000000000011")
      ).indicadores.every((i) => !i.observacao),
    ).toBe(true);
    expect(
      (
        await s.consultar("00000000-0000-4000-8000-000000000001", "00000000-0000-4000-8000-000000000012")
      ).indicadores.every((i) => !i.observacao),
    ).toBe(true);
    falhar = true;
    const r = await s.atualizar("00000000-0000-4000-8000-000000000001", "00000000-0000-4000-8000-000000000011", "ator");
    expect(r.indicadores.find((i) => i.id === "ipca")).toMatchObject({
      observacao: { valor: 0.82 },
      ultimaTentativa: { estado: "falha" },
    });
  });
});

it("separa falha de uma série e reclassifica dado antigo como defasado sem nova rede", async () => {
  let hoje = new Date("2026-10-22T12:00:00Z");
  let chamadas = 0;
  const f = (async (url: string | URL | Request) => {
    chamadas++;
    return String(url).includes("433")
      ? new Response("erro", { status: 503 })
      : new Response(JSON.stringify([{ data: "22/10/2026", valor: "13.75" }]));
  }) as typeof fetch;
  const s = new IndicadoresEconomicos(new RegistrosMemoria(), f, () => hoje);
  const tenant = "00000000-0000-4000-8000-000000000001",
    empresa = "00000000-0000-4000-8000-000000000011";
  const r = await s.atualizar(tenant, empresa, "ator");
  expect(r.indicadores.find((i) => i.id === "selic")?.estado).toBe("atual");
  expect(r.indicadores.find((i) => i.id === "ipca")?.estado).toBe("ausente");
  hoje = new Date("2026-11-22T12:00:00Z");
  expect((await s.consultar(tenant, empresa)).indicadores.find((i) => i.id === "selic")?.estado).toBe("defasado");
  expect(chamadas).toBe(2);
});

it("usa a data civil de Cuiabá mesmo quando o UTC já virou o dia", () => {
  expect(() =>
    interpretarSerieEconomica("selic", [{ data: "23/10/2026", valor: "13.75" }], new Date("2026-10-23T01:00:00Z")),
  ).toThrow();
});

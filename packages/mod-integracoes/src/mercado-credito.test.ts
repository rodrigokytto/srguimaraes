import { describe, expect, it } from "vitest";
import { consultarMercadoCredito } from "./mercado-credito.ts";

const registro = {
  InicioPeriodo: "2026-10-01",
  FimPeriodo: "2026-10-07",
  codigoSegmento: "1",
  codigoModalidade: "221101",
  Modalidade: "Crédito pessoal não consignado - Prefixado",
  InstituicaoFinanceira: "Instituição de teste",
  TaxaJurosAoMes: 2,
  TaxaJurosAoAno: 26.82,
  cnpj8: "00000000",
  Posicao: 1,
};
const agora = new Date("2026-10-22T12:00:00Z");
describe("mercado público de crédito", () => {
  it("consulta somente modalidade escolhida e retém um período", async () => {
    const fetcher = (async (url: string | URL | Request, opcoes?: RequestInit) => {
      expect(String(url)).toContain("codigoModalidade%20eq%20'221101'");
      expect(opcoes?.redirect).toBe("error");
      return new Response(
        JSON.stringify({ value: [registro, { ...registro, InicioPeriodo: "2026-09-01", FimPeriodo: "2026-09-07" }] }),
      );
    }) as typeof fetch;
    const r = await consultarMercadoCredito("pessoal", fetcher, agora);
    expect(r.instituicoes).toHaveLength(1);
    expect(r.instituicoes[0]?.taxaMensal).toBe(2);
  });
  for (const alteracao of [
    { codigoModalidade: "903201" },
    { TaxaJurosAoMes: -1 },
    { InicioPeriodo: "2026-02-30" },
    { FimPeriodo: "2027-01-01" },
    { InicioPeriodo: "2025-01-01", FimPeriodo: "2025-01-07" },
  ]) {
    it(`rejeita dado incompatível ${JSON.stringify(alteracao)}`, async () => {
      const f = (async () => new Response(JSON.stringify({ value: [{ ...registro, ...alteracao }] }))) as typeof fetch;
      await expect(consultarMercadoCredito("pessoal", f, agora)).rejects.toThrow();
    });
  }
  it("recusa modalidade fora da lista sem consultar rede", async () => {
    let chamadas = 0;
    const f = (async () => {
      chamadas++;
      return new Response();
    }) as typeof fetch;
    await expect(consultarMercadoCredito("garantia" as "pessoal", f, agora)).rejects.toThrow();
    expect(chamadas).toBe(0);
  });
});

it("não usa taxas anômalas de períodos antigos na comparação atual", async () => {
  const f = (async () =>
    new Response(
      JSON.stringify({
        value: [
          registro,
          { ...registro, InicioPeriodo: "2020-01-01", FimPeriodo: "2020-01-07", TaxaJurosAoAno: 999999999 },
        ],
      }),
    )) as typeof fetch;
  expect((await consultarMercadoCredito("pessoal", f, agora)).instituicoes).toHaveLength(1);
});

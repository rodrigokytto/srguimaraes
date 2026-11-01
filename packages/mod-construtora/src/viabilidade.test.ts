import { expect, it } from "vitest";
import { simularViabilidade } from "./viabilidade.ts";

it("cenários reconciliam centavos, fluxo, capital necessário e taxa de desconto explícita", () => {
  const e = {
    terrenoCentavos: 10000,
    obraCentavos: 20000,
    outrosCentavos: 1000,
    unidades: 2,
    precoUnidadeCentavos: 30000,
    mesesObra: 2,
    inicioRecebimentos: 2,
    mesesRecebimentos: 2,
    despesasVendaPercentual: 0,
    taxaDescontoAnual: 0,
  };
  const r = simularViabilidade(e),
    b = r.cenarios.find((c) => c.nome === "Base")!;
  expect(b.receitaCentavos).toBe(60000);
  expect(b.custoCentavos).toBe(31000);
  expect(b.resultadoCentavos).toBe(29000);
  expect(b.vplCentavos).toBe(29000);
  expect(b.fluxo.reduce((a, m) => a + m.liquidoCentavos, 0)).toBe(29000);
  expect(b.capitalNecessarioCentavos).toBeGreaterThan(10000);
  expect(r.cenarios[0]!.resultadoCentavos).toBeLessThan(b.resultadoCentavos);
  expect(
    simularViabilidade({ ...e, taxaDescontoAnual: 20 }).cenarios.find((c) => c.nome === "Base")!.vplCentavos,
  ).toBeLessThan(b.vplCentavos);
  expect(() => simularViabilidade({ ...e, mesesObra: 0 })).toThrow();
});

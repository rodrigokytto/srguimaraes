import { describe, expect, it } from "vitest";
import { centroCustoDaObra, curvaSFinanceira } from "./financeiro-obra.ts";

describe("curva S financeira da obra (previsto do cronograma × realizado do razão)", () => {
  it("acumula as despesas pagas até cada data e corta depois da data de status", () => {
    const previsto = [
      { data: "2026-10-01", previstoCentavos: 0 },
      { data: "2026-10-08", previstoCentavos: 50_000 },
      { data: "2026-10-15", previstoCentavos: 120_000 },
    ];
    const curva = curvaSFinanceira(
      previsto,
      [
        { data: "2026-10-03", valorCentavos: 30_000 },
        { data: "2026-10-09", valorCentavos: 10_000 },
      ],
      "2026-10-10",
    );
    expect(curva).toEqual([
      { data: "2026-10-01", previstoCentavos: 0, realizadoCentavos: 0 },
      { data: "2026-10-08", previstoCentavos: 50_000, realizadoCentavos: 30_000 },
      { data: "2026-10-15", previstoCentavos: 120_000, realizadoCentavos: null },
    ]);
  });

  it("sem cronograma não inventa curva", () => {
    expect(curvaSFinanceira([], [{ data: "2026-10-01", valorCentavos: 1 }], "2026-10-10")).toEqual([]);
    expect(centroCustoDaObra("abc")).toBe("cc-obra-abc");
  });
});

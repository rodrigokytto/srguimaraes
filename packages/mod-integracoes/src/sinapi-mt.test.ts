import { describe, expect, it } from "vitest";
import { interpretarSinapiMt } from "./sinapi-mt.ts";

const agora = new Date("2026-10-31T12:00:00Z");
const base = () =>
  ["48", "2119", "2120", "1196", "1198"].map((id) => ({
    id,
    variavel: "Dado fictício",
    unidade: ["1196", "1198"].includes(id) ? "%" : "Reais",
    resultados: [
      {
        series: [
          {
            localidade: { id: "51", nivel: { id: "N3" } },
            serie: {
              "202609": id === "48" ? "2000" : id === "2119" ? "1200" : id === "2120" ? "800" : "-0.1",
            } as Record<string, string>,
          },
        ],
      },
    ],
  }));
describe("SINAPI estadual", () => {
  it("preserva competência mensal e componentes, inclusive variação negativa", () => {
    expect(interpretarSinapiMt(base(), agora)).toEqual([
      { periodo: "202609", custoM2: 2000, materialM2: 1200, maoObraM2: 800, variacaoMes: -0.1, variacao12Meses: -0.1 },
    ]);
  });
  it("recusa outra UF, unidade errada, ausência e soma inconsistente", () => {
    for (const alterar of [
      (d: ReturnType<typeof base>) => {
        d[0]!.resultados[0]!.series[0]!.localidade.id = "35";
      },
      (d: ReturnType<typeof base>) => {
        d[0]!.unidade = "Pessoas";
      },
      (d: ReturnType<typeof base>) => {
        d[0]!.resultados[0]!.series[0]!.serie["202609"] = "-";
      },
      (d: ReturnType<typeof base>) => {
        d[0]!.resultados[0]!.series[0]!.serie["202609"] = "2300";
      },
    ]) {
      const d = base();
      alterar(d);
      expect(() => interpretarSinapiMt(d, agora)).toThrow();
    }
  });
  it("recusa mês futuro e períodos divergentes entre componentes", () => {
    const d = base();
    d[0]!.resultados[0]!.series[0]!.serie = { "202611": "2000" };
    expect(() => interpretarSinapiMt(d, agora)).toThrow();
  });
});

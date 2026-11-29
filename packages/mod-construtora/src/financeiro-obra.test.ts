import { describe, expect, it } from "vitest";
import {
  ALIQUOTAS_RET,
  apurarRetObra,
  centroCustoDaObra,
  curvaSFinanceira,
  fimDaCompetencia,
  vencimentoDarfRet,
} from "./financeiro-obra.ts";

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

describe("apuração do RET (Lei 10.931/2004)", () => {
  it("alíquotas somam 4% e 1%", () => {
    for (const a of Object.values(ALIQUOTAS_RET)) expect(a.irpj + a.csll + a.pis + a.cofins).toBe(a.total);
  });

  it("4% sobre a receita recebida no mês, com IRPJ 1,26%, CSLL 0,66%, PIS 0,37% e COFINS 1,71%", () => {
    const r = apurarRetObra({
      competencia: "2026-11",
      regime: "ret_geral_4pct",
      cnpjPatrimonioAfetacao: "00000000000191",
      recebimentos: [
        { data: "2026-11-05", valorCentavos: 10_000_000 },
        { data: "2026-11-30", valorCentavos: 5_000_000 },
        { data: "2026-10-31", valorCentavos: 99_999_999 },
        { data: "2026-12-01", valorCentavos: 99_999_999 },
      ],
    });
    expect(r.baseCentavos).toBe(15_000_000);
    expect(r.quantidadeRecebimentos).toBe(2);
    expect(r.totalCentavos).toBe(600_000);
    expect(r.tributos).toEqual({
      irpjCentavos: 189_000,
      csllCentavos: 99_000,
      pisCentavos: 55_500,
      cofinsCentavos: 256_500,
    });
    expect(r.darf).toMatchObject({
      codigoReceita: "4095",
      periodoApuracao: "2026-11-30",
      vencimento: "2026-12-18", // 20/12/2026 é domingo: antecipa para sexta, 18/12
      valorPrincipalCentavos: 600_000,
      abaixoDoMinimo: false,
    });
  });

  it("1% de interesse social, código parametrizável, soma dos tributos fecha com o total e DARF mínimo", () => {
    const r = apurarRetObra({
      competencia: "2026-03",
      regime: "ret_social_1pct",
      cnpjPatrimonioAfetacao: "00000000000191",
      codigoReceita: "9999",
      recebimentos: [{ data: "2026-03-10", valorCentavos: 33_333 }],
    });
    const t = r.tributos;
    expect(t.irpjCentavos + t.csllCentavos + t.pisCentavos + t.cofinsCentavos).toBe(r.totalCentavos);
    expect(r.totalCentavos).toBe(333);
    expect(r.darf.codigoReceita).toBe("9999");
    expect(r.darf.abaixoDoMinimo).toBe(true);
  });

  it("sem recebimento a base é zero (nada fixo) e competência inválida é recusada", () => {
    const r = apurarRetObra({
      competencia: "2026-02",
      regime: "ret_geral_4pct",
      cnpjPatrimonioAfetacao: "x",
      recebimentos: [],
    });
    expect(r.totalCentavos).toBe(0);
    expect(r.darf.abaixoDoMinimo).toBe(false);
    expect(() =>
      apurarRetObra({
        competencia: "2026-13",
        regime: "ret_geral_4pct",
        cnpjPatrimonioAfetacao: "x",
        recebimentos: [],
      }),
    ).toThrow();
  });

  it("vencimento no dia 20 do mês seguinte e fim de competência", () => {
    expect(vencimentoDarfRet("2026-12")).toBe("2027-01-20"); // quarta-feira
    expect(vencimentoDarfRet("2026-05")).toBe("2026-06-19"); // 20/06/2026 é sábado
    expect(fimDaCompetencia("2028-02")).toBe("2028-02-29");
  });
});

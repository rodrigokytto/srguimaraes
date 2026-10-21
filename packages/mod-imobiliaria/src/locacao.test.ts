import { describe, expect, it } from "vitest";
import { fatorAcumulado, multaRescisoria, reajustarAluguel, variacoesDoBcb } from "./locacao.ts";

describe("Lei do Inquilinato", () => {
  it("acumula o índice mês a mês", () => {
    expect(fatorAcumulado([1, 2])).toBeCloseTo(1.0302, 6);
  });

  it("reajusta pelos 12 meses e não reduz sem cláusula", () => {
    const alta = reajustarAluguel(2000, Array(12).fill(0.5));
    expect(alta.variacaoPct).toBeCloseTo(6.17, 2);
    expect(alta.novoValor).toBe(2123.36);
    expect(reajustarAluguel(2000, Array(12).fill(-0.2)).novoValor).toBe(2000);
    expect(reajustarAluguel(2000, Array(12).fill(-0.2), { permitirReducao: true }).reduziu).toBe(true);
    expect(() => reajustarAluguel(2000, [1, 2])).toThrow(/12 meses/);
  });

  it("multa proporcional ao prazo que falta e isenção por transferência", () => {
    expect(multaRescisoria({ aluguel: 1500, alugueisDeMulta: 3, prazoContratoMeses: 30, mesesCumpridos: 12 })).toMatchObject({ valor: 2700, mesesRestantes: 18 });
    expect(multaRescisoria({ aluguel: 1500, alugueisDeMulta: 3, prazoContratoMeses: 30, mesesCumpridos: 40 }).valor).toBe(0);
    expect(multaRescisoria({ aluguel: 1500, alugueisDeMulta: 3, prazoContratoMeses: 30, mesesCumpridos: 2, transferenciaDeEmprego: true }).valor).toBe(0);
  });

  it("lê a série do Banco Central", async () => {
    const falso = (async () => new Response(JSON.stringify([{ data: "01/01/2026", valor: "0.27" }, { data: "01/02/2026", valor: "-0.10" }]))) as typeof fetch;
    expect(await variacoesDoBcb("igpm", "01/01/2026", "01/02/2026", falso)).toEqual([0.27, -0.1]);
  });
});

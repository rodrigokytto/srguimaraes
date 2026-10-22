import { describe, expect, it } from "vitest";
import { calcularIndicadores, parcelaPrice, sac, taxaMensal, type ValoresDossie } from "./calculos.ts";
import { avaliarRegras, REGRAS_PADRAO } from "./regras.ts";

const base: ValoresDossie = {
  valorBemCentavos: 37_500_000,
  entradaCentavos: 7_500_000,
  prazoMeses: 360,
  taxaAnualPercent: 10,
  sistema: "PRICE",
  aluguelCentavos: 0,
  compromissosMensaisCentavos: 0,
};
const casal = [
  { papel: "titular", rendaMensalCentavos: 800_000 },
  { papel: "conjuge", rendaMensalCentavos: 400_000 },
  { papel: "fiador", rendaMensalCentavos: 5_000_000 },
];

describe("cálculos de parcela (conferidos à mão)", () => {
  it("taxa mensal equivalente a 10% a.a. efetivos", () => {
    expect(taxaMensal(10)).toBeCloseTo(0.0079741404, 9);
    expect((1 + taxaMensal(10)) ** 12).toBeCloseTo(1.1, 12);
  });
  it("Price: R$ 300 mil, 360 meses, 10% a.a. → R$ 2.537,67", () => {
    expect(Math.round(parcelaPrice(30_000_000, 360, taxaMensal(10)))).toBe(253_767);
    expect(parcelaPrice(150_000, 10, 0)).toBe(15_000);
  });
  it("SAC: primeira R$ 3.225,58, última R$ 839,98, juros totais R$ 431.799,70", () => {
    const s = sac(30_000_000, 360, taxaMensal(10));
    expect(Math.round(s.amortizacao)).toBe(83_333);
    expect(Math.round(s.primeira)).toBe(322_558);
    expect(Math.round(s.ultima)).toBe(83_998);
    expect(Math.round(s.totalJuros)).toBe(43_179_970);
  });
  it("indicadores: renda composta sem o fiador, comprometimento e LTV", () => {
    const price = calcularIndicadores("financiamento_imobiliario", base, casal);
    expect(price).toMatchObject({
      rendaCompostaCentavos: 1_200_000,
      valorFinanciadoCentavos: 30_000_000,
      parcelaInicialCentavos: 253_767,
      parcelaFinalCentavos: 253_767,
      totalJurosCentavos: 61_356_209,
      comprometimentoRenda: 0.2115,
      ltv: 0.8,
      rendaSobreAluguel: null,
    });
    const s = calcularIndicadores("financiamento_imobiliario", { ...base, sistema: "SAC" }, casal);
    expect(s.parcelaInicialCentavos).toBe(322_558);
    expect(s.comprometimentoRenda).toBe(0.2688);
    // Dívidas existentes entram no comprometimento: (3.225,58 + 1.000) / 12.000.
    expect(
      calcularIndicadores(
        "financiamento_imobiliario",
        { ...base, sistema: "SAC", compromissosMensaisCentavos: 100_000 },
        casal,
      ).comprometimentoRenda,
    ).toBe(0.3521);
  });
  it("locação: renda ÷ aluguel; crediário sem LTV", () => {
    const loc = calcularIndicadores(
      "locacao_fiador",
      { ...base, valorBemCentavos: 0, entradaCentavos: 0, aluguelCentavos: 320_000 },
      [{ papel: "titular", rendaMensalCentavos: 850_000 }],
    );
    expect(loc).toMatchObject({
      rendaSobreAluguel: 2.6563,
      comprometimentoRenda: 0.3765,
      ltv: null,
      valorFinanciadoCentavos: 0,
    });
    const cred = calcularIndicadores(
      "crediario_otica",
      { ...base, valorBemCentavos: 189_000, entradaCentavos: 39_000, prazoMeses: 10, taxaAnualPercent: 0 },
      [{ papel: "titular", rendaMensalCentavos: 280_000 }],
    );
    expect(cred).toMatchObject({ valorFinanciadoCentavos: 150_000, parcelaInicialCentavos: 15_000, ltv: null });
  });
});

describe("regras de alçada declarativas", () => {
  it("dentro da política: alçada simples", () => {
    const ind = calcularIndicadores("financiamento_imobiliario", { ...base, sistema: "SAC" }, casal);
    expect(avaliarRegras("financiamento_imobiliario", ind, REGRAS_PADRAO)).toEqual({
      alcada: "simples",
      disparadas: [],
      impedimentos: [],
      semDados: [],
    });
  });
  it("LTV acima de 80% e comprometimento acima de 30% pedem dupla aprovação; acima de 50% impede", () => {
    const ltv = calcularIndicadores("financiamento_imobiliario", { ...base, entradaCentavos: 6_000_000 }, casal);
    expect(ltv.ltv).toBe(0.84);
    const r1 = avaliarRegras("financiamento_imobiliario", ltv, REGRAS_PADRAO);
    expect(r1.alcada).toBe("dupla");
    expect(r1.disparadas.map((d) => d.id)).toEqual(["ltv_80"]);
    const alto = calcularIndicadores(
      "financiamento_imobiliario",
      { ...base, compromissosMensaisCentavos: 400_000 },
      casal,
    );
    expect(alto.comprometimentoRenda).toBe(0.5448);
    const r2 = avaliarRegras("financiamento_imobiliario", alto, REGRAS_PADRAO);
    expect(r2.disparadas.map((d) => d.id)).toEqual(["comprometimento_30", "comprometimento_50"]);
    expect(r2.impedimentos).toHaveLength(1);
  });
  it("locação com renda menor que 3x o aluguel e falta de renda exigem dupla", () => {
    const loc = calcularIndicadores("locacao_fiador", { ...base, aluguelCentavos: 320_000 }, [
      { papel: "titular", rendaMensalCentavos: 850_000 },
    ]);
    expect(avaliarRegras("locacao_fiador", loc, REGRAS_PADRAO).disparadas.map((d) => d.id)).toEqual([
      "renda_3x_aluguel",
    ]);
    const semRenda = calcularIndicadores(
      "crediario_otica",
      { ...base, valorBemCentavos: 100_000, entradaCentavos: 0, prazoMeses: 5 },
      [{ papel: "titular", rendaMensalCentavos: 0 }],
    );
    const r = avaliarRegras("crediario_otica", semRenda, REGRAS_PADRAO);
    expect(r).toMatchObject({ alcada: "dupla", semDados: ["comprometimentoRenda"] });
  });
});

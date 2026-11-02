import { describe, expect, it } from "vitest";
import { calcularRepasse } from "./repasse.ts";

const entrada = {
  recebimentosConfirmadosCentavos: 200000,
  baseAdministracaoCentavos: 200000,
  taxaAdministracaoPontosBase: 1000,
  despesasAutorizadasCentavos: 10000,
  proprietarios: [
    { id: "a", participacaoPontosBase: 5000 },
    { id: "b", participacaoPontosBase: 5000 },
  ],
};
describe("prévia de repasse", () => {
  it("conserva os recebimentos e discrimina deduções", () => {
    const r = calcularRepasse(entrada);
    expect(r.administracaoCentavos).toBe(20000);
    expect(r.proprietarios.map((p) => p.valorCentavos)).toEqual([85000, 85000]);
    expect(r.liquidoCentavos + r.administracaoCentavos + r.despesasCentavos).toBe(r.recebidoCentavos);
  });
  it("distribui o centavo residual sem perder dinheiro", () => {
    const r = calcularRepasse({
      ...entrada,
      recebimentosConfirmadosCentavos: 101,
      baseAdministracaoCentavos: 0,
      despesasAutorizadasCentavos: 0,
    });
    expect(r.proprietarios.map((p) => p.valorCentavos)).toEqual([51, 50]);
  });
  it("bloqueia saldo negativo, base não recebida e dados inválidos", () => {
    for (const ajuste of [
      { despesasAutorizadasCentavos: 200001 },
      { baseAdministracaoCentavos: 200001 },
      { recebimentosConfirmadosCentavos: NaN },
      { taxaAdministracaoPontosBase: 10001 },
      { despesasAutorizadasCentavos: 0.1 },
    ])
      expect(() => calcularRepasse({ ...entrada, ...ajuste })).toThrow();
    expect(() => calcularRepasse({ ...entrada, proprietarios: [entrada.proprietarios[0]!] })).toThrow();
    expect(() =>
      calcularRepasse({ ...entrada, proprietarios: [entrada.proprietarios[0]!, entrada.proprietarios[0]!] }),
    ).toThrow();
  });
  it("preserva centavos mesmo próximo do maior inteiro seguro", () => {
    const r = calcularRepasse({
      ...entrada,
      recebimentosConfirmadosCentavos: Number.MAX_SAFE_INTEGER,
      baseAdministracaoCentavos: Number.MAX_SAFE_INTEGER,
      despesasAutorizadasCentavos: 0,
    });
    expect(BigInt(r.liquidoCentavos) + BigInt(r.administracaoCentavos)).toBe(BigInt(Number.MAX_SAFE_INTEGER));
    expect(r.proprietarios.reduce((s, p) => s + BigInt(p.valorCentavos), 0n)).toBe(BigInt(r.liquidoCentavos));
  });
});

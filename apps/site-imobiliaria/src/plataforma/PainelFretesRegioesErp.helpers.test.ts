import { describe, expect, it } from "vitest";
import { moedaParaCentavos, moedaParaEdicao } from "./PainelFretesRegioesErp.helpers";

describe("valores monetários da tabela de fretes", () => {
  it.each([
    ["12.34", 1234],
    ["12,34", 1234],
    ["15.90", 1590],
    ["15,90", 1590],
    ["1.234,56", 123456],
    ["R$ 1.234,56", 123456],
    ["1234.56", 123456],
    ["1.234", 123400],
    ["0", 0],
    ["0,00", 0],
    ["12,", 1200],
    ["", null],
    ["   ", null],
    ["inválido", null],
    ["-12,34", null],
    ["1,234", null],
    ["1.23.4", null],
    ["Infinity", null],
  ])("converte %s sem alterar a ordem de grandeza", (texto, centavos) => {
    expect(moedaParaCentavos(String(texto))).toBe(centavos);
  });
  it("preserva null distinto de zero e os centavos ao voltar para edição", () => {
    expect(moedaParaEdicao(null)).toBe("");
    expect(moedaParaEdicao(0)).toBe("0,00");
    expect(moedaParaCentavos(moedaParaEdicao(1234))).toBe(1234);
  });
});

import { describe, expect, it } from "vitest";
import { formatarReais, lerReais } from "./moeda";

describe("Valores em reais", () => {
  it.each([
    ["R$ 300.000,00", 30000000],
    ["60.000,50", 6000050],
    ["10000", 1000000],
    ["12000.25", 1200025],
    ["1.000", 100000],
    ["0,01", 1],
    ["R$ 0,00", 0],
  ])("interpreta %s sem mudar escala", (v, c) => expect(lerReais(v)).toBe(c));
  it("sempre apresenta símbolo, milhar e duas casas", () =>
    expect(formatarReais(30000000).replaceAll("\u00a0", " ")).toBe("R$ 300.000,00"));
  it.each(["", "abc", "-1", "1e5", "1,234", "1.23.456", "1,2,3", "R$ 1.234.56", "Infinity"])("rejeita %s", (v) =>
    expect(() => lerReais(v)).toThrow(),
  );
});

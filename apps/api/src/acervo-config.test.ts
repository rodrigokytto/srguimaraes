import { describe, expect, it } from "vitest";
import { usarAcervoDemonstracao } from "./acervo-config.ts";

describe("proteção do acervo publicado", () => {
  it("recusa imóveis ilustrativos em produção sem confirmação", () => {
    expect(() => usarAcervoDemonstracao({ NODE_ENV: "production", IMOB_ACERVO: "demonstracao" })).toThrow(
      /ilustrativos/,
    );
  });
  it("permite imóveis ilustrativos em produção com confirmação explícita", () => {
    expect(
      usarAcervoDemonstracao({
        NODE_ENV: "production",
        IMOB_ACERVO: "demonstracao",
        IMOB_DEMONSTRACAO_CONFIRMADA: "1",
      }),
    ).toBe(true);
  });
  it("usa o acervo real por padrão em produção", () => {
    expect(usarAcervoDemonstracao({ NODE_ENV: "production" })).toBe(false);
  });
  it("permite demonstração explícita fora de produção", () => {
    expect(usarAcervoDemonstracao({ NODE_ENV: "test", IMOB_ACERVO: "demonstracao" })).toBe(true);
    expect(usarAcervoDemonstracao({ NODE_ENV: "test" })).toBe(false);
  });
});

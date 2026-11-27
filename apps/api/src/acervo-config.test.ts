import { describe, expect, it } from "vitest";
import { usarAcervoDemonstracao, usarPessoasExemplo } from "./acervo-config.ts";

describe("proteção do acervo publicado", () => {
  it("recusa imóveis ilustrativos em produção", () => {
    expect(() => usarAcervoDemonstracao({ NODE_ENV: "production", IMOB_ACERVO: "demonstracao" })).toThrow(
      /ilustrativos/,
    );
  });
  it("nenhuma variável de confirmação libera imóveis ilustrativos em produção", () => {
    expect(() =>
      usarAcervoDemonstracao({
        NODE_ENV: "production",
        IMOB_ACERVO: "demonstracao",
        IMOB_DEMONSTRACAO_CONFIRMADA: "1",
      } as never),
    ).toThrow(/ilustrativos/);
  });
  it("usa o acervo real por padrão em produção", () => {
    expect(usarAcervoDemonstracao({ NODE_ENV: "production" })).toBe(false);
  });
  it("permite demonstração explícita fora de produção", () => {
    expect(usarAcervoDemonstracao({ NODE_ENV: "test", IMOB_ACERVO: "demonstracao" })).toBe(true);
    expect(usarAcervoDemonstracao({ NODE_ENV: "test" })).toBe(false);
  });
});

describe("pessoas de exemplo (Cliente 360)", () => {
  it("nunca em produção, mesmo pedindo", () => {
    expect(usarPessoasExemplo({ NODE_ENV: "production" })).toBe(false);
    expect(usarPessoasExemplo({ NODE_ENV: "production", PESSOAS_EXEMPLO: "1" })).toBe(false);
    expect(usarPessoasExemplo({ NODE_ENV: "production", IMOB_DEMONSTRACAO_CONFIRMADA: "1" } as never)).toBe(false);
  });
  it("fora de produção, ligadas salvo PESSOAS_EXEMPLO=0", () => {
    expect(usarPessoasExemplo({ NODE_ENV: "development" })).toBe(true);
    expect(usarPessoasExemplo({ NODE_ENV: "development", PESSOAS_EXEMPLO: "0" })).toBe(false);
  });
});

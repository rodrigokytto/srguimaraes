import { describe, expect, it } from "vitest";
import { lerChavesAnteriores } from "./chaves-versionadas.ts";

describe("configuração de rotação", () => {
  it("aceita somente mapas de chaves explícitas e não inclui o conteúdo nos erros", () => {
    expect(lerChavesAnteriores(undefined)).toEqual({});
    expect(lerChavesAnteriores(JSON.stringify({ anterior: "a".repeat(32) })).anterior).toBe("a".repeat(32));
    for (const valor of [
      "valor-privado-inválido",
      "[]",
      "null",
      '{"a":"curta"}',
      JSON.stringify({ "a.b": "a".repeat(32) }),
    ]) {
      expect(() => lerChavesAnteriores(valor)).toThrow("Configuração de chaves históricas inválida");
      try {
        lerChavesAnteriores(valor);
      } catch (e) {
        expect(String(e)).not.toContain(valor);
      }
    }
  });
});

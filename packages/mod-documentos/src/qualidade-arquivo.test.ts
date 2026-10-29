import { PNG } from "pngjs";
import { describe, expect, it } from "vitest";
import { dimensoesImagem, validarImagemColetada } from "./qualidade-arquivo.ts";

const png = (w: number, h: number) => PNG.sync.write(new PNG({ width: w, height: h }));
describe("qualidade técnica da coleta", () => {
  it("lê dimensões do conteúdo e recusa imagem insuficiente", () => {
    expect(dimensoesImagem(png(1200, 800), "image/png")).toEqual({ largura: 1200, altura: 800 });
    expect(() => validarImagemColetada(png(10, 10), "image/png")).toThrow("resolução");
  });
  it("aceita rotação do documento e recusa cabeçalho truncado", () => {
    expect(() => validarImagemColetada(png(800, 1200), "image/png")).not.toThrow();
    expect(() => validarImagemColetada(new Uint8Array([137, 80]), "image/png")).toThrow();
  });
});

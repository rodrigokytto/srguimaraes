import { expect, it } from "vitest";
import { calcularRecorte } from "./ajustar-foto";

it("gira e recorta no sistema de coordenadas correto sem alterar o original", () => {
  expect(calcularRecorte(1600, 900, 90, { superior: 10, inferior: 10, esquerda: 10, direita: 10 })).toEqual({
    larguraGirada: 900,
    alturaGirada: 1600,
    x: 90,
    y: 160,
    largura: 720,
    altura: 1280,
  });
});
it("recusa dimensões, ângulos e recortes inválidos", () => {
  expect(() => calcularRecorte(0, 900, 0, { superior: 0, inferior: 0, esquerda: 0, direita: 0 })).toThrow();
  expect(() => calcularRecorte(1600, 900, 45, { superior: 0, inferior: 0, esquerda: 0, direita: 0 })).toThrow();
  expect(() => calcularRecorte(1600, 900, 0, { superior: 100, inferior: 0, esquerda: 0, direita: 0 })).toThrow();
});

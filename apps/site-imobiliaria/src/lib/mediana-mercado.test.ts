import { expect, it } from "vitest";
import { medianaMercado } from "./mediana-mercado";

it("calcula mediana par e ímpar somente com valores informados positivos", () => {
  expect(medianaMercado([4000, 2000])).toBe(3000);
  expect(medianaMercado([9000, 2000, 4000])).toBe(4000);
  expect(medianaMercado([0, Number.NaN, -10])).toBe(0);
});

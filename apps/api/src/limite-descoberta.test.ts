import { expect, it } from "vitest";
import { criarLimiteDescoberta } from "./limite-descoberta.ts";

it("limita chamadas por origem, conta lotes e libera novamente após a janela", () => {
  let agora = 0;
  const permitir = criarLimiteDescoberta(() => agora, 2, 2);
  expect(permitir("origem-ficticia", 1)).toBe(true);
  expect(permitir("origem-ficticia", 1)).toBe(true);
  expect(permitir("origem-ficticia", 1)).toBe(false);
  expect(permitir("outra-origem-ficticia", 3)).toBe(false);
  agora = 60001;
  expect(permitir("origem-ficticia", 2)).toBe(true);
});
it("não cresce sem limite e não altera limites existentes ao saturar", () => {
  const permitir = criarLimiteDescoberta(() => 0, 2, 1);
  expect(permitir("origem-ficticia", 1)).toBe(true);
  expect(permitir("segunda-origem-ficticia", 1)).toBe(false);
  expect(permitir("origem-ficticia", 1)).toBe(true);
});

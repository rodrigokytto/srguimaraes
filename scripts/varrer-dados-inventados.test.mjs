import assert from "node:assert/strict";
import { test } from "node:test";
import { contarSuspeitos } from "./varrer-dados-inventados.mjs";

test("acusa Math.random gerando protocolo ou valor, e aceita id técnico", () => {
  assert.equal(contarSuspeitos("const protocolo = `RES-${Math.floor(Math.random() * 9000)}`;"), 1);
  assert.equal(contarSuspeitos("const valor = 100 + Math.random() * 50;"), 1);
  assert.equal(contarSuspeitos("const id = Math.random().toString(36).slice(2);"), 0);
  assert.equal(contarSuspeitos("const x = 1;"), 0);
});

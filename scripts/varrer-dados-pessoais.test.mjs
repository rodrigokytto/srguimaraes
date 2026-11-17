import assert from "node:assert/strict";
import { test } from "node:test";
import { cpfValido, varrerTexto } from "./varrer-dados-pessoais.mjs";

test("reconhece CPF válido e ignora os fictícios de teste", () => {
  assert.equal(cpfValido("52998224725"), true);
  assert.equal(cpfValido("52998224724"), false);
  assert.equal(cpfValido("11111111111"), false);
  assert.deepEqual(varrerTexto('const cpf = "529.982.247-25";'), []);
});

test("acusa CPF válido que não é de teste, sem devolver o número", () => {
  // CPF gerado só para este teste (não é de teste da lista e é válido)
  const achados = varrerTexto('x\nconst cpf = "390.533.447-05";');
  assert.deepEqual(achados, [{ tipo: "cpf", linha: 2 }]);
});

test("acusa link de perfil pessoal e ignora hash hexadecimal", () => {
  assert.equal(varrerTexto('"https://br.linkedin.com/in/fulano-de-tal"')[0]?.tipo, "perfil_social");
  assert.deepEqual(varrerTexto('"abcdef39053344705"'), []);
});

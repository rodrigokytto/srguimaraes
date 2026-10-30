import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import { ArmazemPessoasMemoria } from "./armazem.ts";
import { ServicoCliente360 } from "./cliente360.ts";
import { cpfFicticio } from "./exemplo.ts";

it("carga operacional compara somente documento válido e não aproxima pessoas por endereço ou nome", async () => {
  const tenant = randomUUID();
  const servico = new ServicoCliente360({ armazem: new ArmazemPessoasMemoria(), identificacaoPorDocumento: true });
  const entrada = {
    empresaId: randomUUID(),
    empresaTipo: "outra" as const,
    empresaNome: "Empresa fictícia",
    sistema: "teste",
    nome: "Pessoa Fictícia",
    endereco: { logradouro: "Rua Fictícia", numero: "1", cep: "78300000" },
  };
  await expect(servico.identificar(tenant, { ...entrada, idExterno: "sem-documento" }, "teste")).rejects.toThrow(
    "documento válido",
  );
  const a = await servico.identificar(
    tenant,
    { ...entrada, idExterno: "01", documento: cpfFicticio("401203305") },
    "teste",
  );
  const b = await servico.identificar(
    tenant,
    { ...entrada, idExterno: "02", documento: cpfFicticio("555666777") },
    "teste",
  );
  expect(b.pessoaId).not.toBe(a.pessoaId);
  expect(b.julgamentos).toBe(0);
  const c = await servico.identificar(
    tenant,
    { ...entrada, idExterno: "03", documento: cpfFicticio("401203305") },
    "teste",
  );
  expect(c.pessoaId).toBe(a.pessoaId);
});

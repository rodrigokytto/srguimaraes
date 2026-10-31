import { randomUUID } from "node:crypto";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { expect, it } from "vitest";
import { ArmazemPessoasMemoria } from "./armazem.ts";
import { criarModuloPessoas } from "./modulo.ts";

it("seletor exige leitura, isola tenant e retorna somente referência cadastral mínima", async () => {
  const tenant = randomUUID(),
    m = criarModuloPessoas({ armazem: new ArmazemPessoasMemoria() });
  const r = await m.servico.identificar(
    tenant,
    {
      empresaId: randomUUID(),
      empresaTipo: "outra",
      empresaNome: "Empresa fictícia",
      sistema: "teste",
      idExterno: "01",
      nome: "Aline Fictícia",
      emails: ["teste@example.invalid"],
    },
    "teste",
  );
  const caller = (t = tenant, permissoes = ["pessoas.ler"]) =>
    m.router.createCaller({
      tenantId: t,
      usuarioId: "teste",
      permissoes: new Set(permissoes),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    });
  await expect(caller(tenant, []).clientes.opcoes({ termo: "Aline" })).rejects.toThrow("pessoas.ler");
  const lista = await caller().clientes.opcoes({ termo: "Aline" });
  expect(lista).toEqual([{ id: r.pessoaId, nome: "Aline Fictícia", tipo: "PF", cidade: null }]);
  expect(JSON.stringify(lista)).not.toContain("teste@example.invalid");
  expect(await caller(randomUUID()).clientes.opcoes({ termo: "Aline" })).toEqual([]);
  expect(await caller(randomUUID()).clientes.referencia({ pessoaId: r.pessoaId })).toBeNull();
  expect(await caller().clientes.referencia({ pessoaId: r.pessoaId })).toEqual({
    id: r.pessoaId,
    nome: "Aline Fictícia",
    tipo: "PF",
  });
  await m.servico.anonimizar(tenant, r.pessoaId, "teste", "Pedido fictício de anonimização");
  expect(await caller().clientes.opcoes({ termo: "Aline" })).toEqual([]);
  expect(await caller().clientes.referencia({ pessoaId: r.pessoaId })).toBeNull();
});

import { fakerPT_BR as faker } from "@faker-js/faker";
import { expect, it } from "vitest";
import { type ArmazemPessoas, ArmazemPessoasMemoria, type Filtro } from "./armazem.ts";
import { ServicoCliente360 } from "./cliente360.ts";
import type { Pessoa360 } from "./tipos.ts";

it("resolve aliases em cadeia sem carregar pessoas alheias ou fazer consulta individual por cadastro", async () => {
  const memoria = new ArmazemPessoasMemoria();
  const tenant = faker.string.uuid(),
    outro = faker.string.uuid();
  const ids = Array.from({ length: 50 }, () => faker.string.uuid());
  await memoria.transacao(tenant, async (tx) => {
    for (const [i, id] of ids.entries())
      await tx.inserir("pessoa", {
        id,
        tenantId: tenant,
        tipo: "PF",
        nome: faker.person.fullName(),
        nomeNormalizado: "pessoa ficticia",
        documento: null,
        nascimento: null,
        status: i === 1 || i === 2 ? "fundida" : "ativa",
        fundidaEm: i === 1 ? ids[0]! : i === 2 ? ids[1]! : null,
        campos: {},
        qualidade: 0,
        criadoEm: new Date().toISOString(),
        atualizadoEm: new Date().toISOString(),
      } satisfies Pessoa360);
  });
  const filtros: Filtro[] = [];
  const restrito: ArmazemPessoas = {
    modo: "memoria",
    transacao: (t, executar) =>
      memoria.transacao(t, (tx) =>
        executar({
          ...tx,
          listar: (tabela, filtro) => {
            if (tabela === "pessoa") {
              expect(filtro && ("id" in filtro || "fundidaEm" in filtro)).toBeTruthy();
              filtros.push(filtro!);
            }
            return tx.listar(tabela, filtro);
          },
        }),
      ),
  };
  const servico = new ServicoCliente360({ armazem: restrito });
  expect(await servico.identidade(tenant, ids[2]!)).toEqual({ pessoaId: ids[0], aliases: [ids[0], ids[1], ids[2]] });
  expect(filtros.length).toBeLessThan(10);
  expect(await servico.identidade(outro, ids[0]!)).toBeNull();
  await memoria.transacao(tenant, async (tx) => {
    const [p] = await tx.listar<Pessoa360>("pessoa", { id: ids[0]! });
    await tx.salvar("pessoa", { ...p!, status: "anonimizada" });
  });
  expect(await servico.identidade(tenant, ids[2]!)).toBeNull();
});

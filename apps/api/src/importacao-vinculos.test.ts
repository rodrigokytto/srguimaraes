import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { TIPO_REGISTRO_VINCULO } from "@plataforma/mod-credito";
import { ArmazemPessoasMemoria, ServicoCliente360 } from "@plataforma/mod-pessoas";
import { describe, expect, it } from "vitest";
import { importarVinculos } from "./importacao-vinculos.ts";

const TENANT = "00000000-0000-4000-8000-0000000000a1";
const EMPRESA = "00000000-0000-4000-8360-00000000a002";

async function montar() {
  const pessoas = new ServicoCliente360({ armazem: new ArmazemPessoasMemoria() });
  for (const id of ["1", "2"])
    await pessoas.identificar(
      TENANT,
      {
        empresaId: EMPRESA,
        empresaTipo: "outra",
        empresaNome: "RH de teste",
        sistema: "nossagente",
        idExterno: id,
        nome: faker.person.fullName(),
      },
      "teste",
    );
  const credito = new RegistrosMemoria();
  return { pessoas, credito };
}

const linha = (idExterno: string, vinculo: Record<string, unknown> = {}) =>
  JSON.stringify({
    empresaId: EMPRESA,
    sistema: "nossagente",
    idExterno,
    vinculo: { empregador: "Empregador", salarioMensalCentavos: 400_000, ...vinculo },
  });

const vinculos = (credito: RegistrosMemoria) => credito.transacao(TENANT, (tx) => tx.listar(TIPO_REGISTRO_VINCULO));

describe("importarVinculos", () => {
  it("grava o vínculo na pessoa do Cliente 360 achada pela matrícula", async () => {
    const { pessoas, credito } = await montar();
    const r = await importarVinculos({
      pessoas,
      credito,
      tenantId: TENANT,
      linhas: [linha("1"), linha("2")],
      modo: "gravar",
    });
    expect(r).toMatchObject({ linhas: 2, gravados: 2, semPessoa: 0 });
    expect(await vinculos(credito)).toHaveLength(2);
  });

  it("simular resolve e valida tudo, mas não grava", async () => {
    const { pessoas, credito } = await montar();
    const r = await importarVinculos({ pessoas, credito, tenantId: TENANT, linhas: [linha("1")], modo: "simular" });
    expect(r.gravados).toBe(1);
    expect(await vinculos(credito)).toHaveLength(0);
  });

  it("conta quem não está no Cliente 360 e as linhas inválidas, sem repetir dados da linha", async () => {
    const { pessoas, credito } = await montar();
    const cnh = faker.string.numeric(11);
    const r = await importarVinculos({
      pessoas,
      credito,
      tenantId: TENANT,
      linhas: [linha("999"), "{quebrado", linha("1", { salarioMensalCentavos: -5, cnh: { numero: cnh } })],
      modo: "gravar",
    });
    expect(r.gravados).toBe(0);
    expect(r.semPessoa).toBe(1);
    expect(Object.keys(r.rejeitados).sort()).toEqual(["campo_invalido:vinculo.salarioMensalCentavos", "json_invalido"]);
    expect(JSON.stringify(r)).not.toContain(cnh);
  });

  it("ignora linhas em branco e é idempotente", async () => {
    const { pessoas, credito } = await montar();
    const linhas = [linha("1"), "", linha("1", { salarioMensalCentavos: 500_000 })];
    await importarVinculos({ pessoas, credito, tenantId: TENANT, linhas, modo: "gravar" });
    const todos = (await vinculos(credito)) as { salarioMensalCentavos: number }[];
    expect(todos).toHaveLength(1);
    expect(todos[0]!.salarioMensalCentavos).toBe(500_000);
  });
});

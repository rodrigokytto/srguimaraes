import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { fakerPT_BR as faker } from "@faker-js/faker";
import { type Banco, RegistrosMemoria } from "@plataforma/db";
import { moduloCore } from "@plataforma/mod-core";
import { criarModuloCrm } from "@plataforma/mod-crm";
import { ArmazemPessoasMemoria, criarModuloPessoas } from "@plataforma/mod-pessoas";
import { ServicoPortal } from "@plataforma/mod-portal";
import { BarramentoMemoria, montarPlataforma, RegistroServicos } from "@plataforma/modulo-sdk";
import { drizzle } from "drizzle-orm/pglite";
import { expect, it } from "vitest";

it("vincula contrato à pessoa correta e contabiliza somente receita liquidada, descontando estorno", async () => {
  const pg = new PGlite();
  try {
    const dir = new URL("../../../packages/mod-crm/migrations/", import.meta.url);
    for (const arq of readdirSync(dir)
      .filter((a) => a.endsWith(".sql"))
      .sort())
      await pg.exec(readFileSync(new URL(arq, dir), "utf8"));
    await pg.exec(
      "CREATE ROLE fechamento_teste; GRANT USAGE ON SCHEMA crm TO fechamento_teste; GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA crm TO fechamento_teste; SET ROLE fechamento_teste;",
    );
    const tenant = faker.string.uuid(),
      empresa = faker.string.uuid();
    const escopo = { tenant, empresa, ator: "teste" };
    const db = drizzle(pg) as unknown as Banco;
    const servicos = new RegistroServicos(),
      eventos = new BarramentoMemoria();
    const pessoas = criarModuloPessoas({ armazem: new ArmazemPessoasMemoria() });
    const portal = new ServicoPortal(new RegistrosMemoria(), false);
    servicos.registrar("portal.fechamento", { obter: (t: string, e: string, c: string) => portal.fechamento(t, e, c) });
    const crm = criarModuloCrm();
    const crmRouter = crm.router;
    await montarPlataforma([moduloCore, pessoas.modulo, crm], ["core", "pessoas", "crm"], {
      db,
      eventos,
      servicos,
    });
    const pessoa = await pessoas.servico.identificar(
      tenant,
      {
        empresaId: empresa,
        empresaNome: "Teste",
        empresaTipo: "imobiliaria",
        sistema: "site",
        idExterno: "teste",
        nome: faker.person.fullName(),
      },
      "teste",
    );
    await eventos.publicar("pessoas.lead.vinculado", tenant, {
      pessoaId: pessoa.pessoaId,
      leadId: faker.string.uuid(),
      empresaId: empresa,
      tipo: "visita",
      imovelId: null,
      origem: "site",
    });
    const contexto = { tenantId: tenant, usuarioId: "teste", permissoes: new Set(["*"]), db, eventos, servicos };
    const chamar = crmRouter.createCaller(contexto);
    const [o] = await chamar.oportunidades.agenda({});
    expect(await chamar.fechamento.listar({ empresaId: empresa })).toMatchObject([{ id: o!.id, contratoId: null }]);
    expect(await chamar.fechamento.listar({ empresaId: faker.string.uuid() })).toEqual([]);
    expect(
      await crmRouter
        .createCaller({ ...contexto, tenantId: faker.string.uuid() })
        .fechamento.listar({ empresaId: empresa }),
    ).toEqual([]);
    const cliente = await portal.convidar(escopo, {
      nome: faker.person.fullName(),
      login: "cliente-teste",
      papel: "comprador",
      pessoaId: pessoa.pessoaId,
    });
    const contrato = await portal.contrato(escopo, {
      clienteId: cliente.cliente.id,
      referencia: "CONTRATO-TESTE",
      titulo: "Contrato teste",
      texto: "Condições fictícias do contrato.",
      inicio: "2026-10-01",
    });
    const vinculo = { oportunidadeId: o!.id, contratoId: contrato.id };
    const vinculado = await chamar.fechamento.vincular(vinculo);
    expect(vinculado).toMatchObject({ confirmado: false });
    expect(vinculado).not.toHaveProperty("receitaLiquidaCentavos");
    expect(await chamar.fechamento.listar({ empresaId: empresa })).toMatchObject([
      { id: o!.id, contratoId: contrato.id },
    ]);
    await chamar.fechamento.vincular(vinculo);
    await portal.confirmarContrato(escopo, contrato.id, {
      data: "2026-10-01",
      evidencia: "Assinatura conferida no ensaio.",
    });
    const base = {
      clienteId: cliente.cliente.id,
      contratoId: contrato.id,
      descricao: "Teste cobrança",
      valorCentavos: 10000,
      vencimento: "2026-10-01",
      natureza: "receber" as const,
    };
    const comissao = await portal.cobrar(escopo, { ...base, classificacao: "comissao" });
    const aluguel = await portal.cobrar(escopo, { ...base, classificacao: "terceiros" });
    const liquidacao = {
      data: "2026-10-01",
      evidencia: "Liquidação conferida no ensaio.",
      tipo: "liquidacao" as const,
      valorCentavos: 10000,
    };
    await portal.conciliar(escopo, comissao.id, { ...liquidacao, referencia: "receita-1" });
    await portal.conciliar(escopo, comissao.id, { ...liquidacao, referencia: "receita-1" });
    await portal.conciliar(escopo, aluguel.id, { ...liquidacao, referencia: "aluguel-1" });
    await portal.conciliar(escopo, comissao.id, {
      ...liquidacao,
      tipo: "estorno",
      valorCentavos: 2000,
      referencia: "estorno-1",
    });
    expect(await chamar.fechamento.resumo({ oportunidadeId: o!.id })).toMatchObject({
      confirmado: true,
      receitaLiquidaCentavos: 8000,
    });
    expect(
      await crmRouter
        .createCaller({ ...contexto, tenantId: faker.string.uuid() })
        .fechamento.resumo({ oportunidadeId: o!.id }),
    ).toBeNull();
    await expect(
      crmRouter.createCaller({ ...contexto, permissoes: new Set(["crm.ler"]) }).fechamento.vincular(vinculo),
    ).rejects.toThrow(/Permissão/);
    // Ler o CRM não basta para ver receita.
    await expect(
      crmRouter
        .createCaller({ ...contexto, permissoes: new Set(["crm.ler"]) })
        .fechamento.resumo({ oportunidadeId: o!.id }),
    ).rejects.toThrow(/Permissão/);
    const outro = await portal.convidar(escopo, {
      nome: faker.person.fullName(),
      login: "outro-teste",
      papel: "comprador",
    });
    const invalido = await portal.contrato(escopo, {
      clienteId: outro.cliente.id,
      referencia: "OUTRO",
      titulo: "Outro contrato",
      texto: "Condições fictícias do contrato.",
      inicio: "2026-10-01",
    });
    await expect(chamar.fechamento.vincular({ ...vinculo, contratoId: invalido.id })).rejects.toThrow(
      /mesma empresa e pessoa/,
    );
  } finally {
    await pg.close();
  }
}, 30_000);

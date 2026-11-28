import { randomUUID } from "node:crypto";
import { RegistrosMemoria } from "@plataforma/db";
import { beforeEach, describe, expect, it } from "vitest";
import { ErroAlmoxarifado, ServicoAlmoxarifadoObra } from "./almoxarifado-obra.ts";

const TENANT = "00000000-0000-4000-8000-0000000000a1";
const EMPRESA = "00000000-0000-4000-8000-0000000000b1";
const OUTRA = "00000000-0000-4000-8000-0000000000b2";

async function criarObra(repo: RegistrosMemoria, empresa: string, codigo: string) {
  const id = randomUUID();
  await repo.transacao(TENANT, (tx) =>
    tx.salvar("obra", id, empresa, { id, empresaId: empresa, codigo, nome: `Obra sintética ${codigo}` }),
  );
  return id;
}

async function criarPedido(repo: RegistrosMemoria, empresa: string) {
  const id = randomUUID();
  await repo.transacao(TENANT, (tx) =>
    tx.salvar("compras_pedido", id, empresa, {
      id,
      numero: "PC-TESTE-0001",
      empresaId: empresa,
      status: "emitido",
      itens: [
        {
          sku: "CIM-50",
          descricao: "Cimento sintético 50 kg",
          unidade: "saco",
          quantidade: 100,
          precoUnitarioCentavos: 4000,
        },
      ],
    }),
  );
  return id;
}

describe("almoxarifado por obra (gravado por empresa)", () => {
  let repo: RegistrosMemoria;
  let servico: ServicoAlmoxarifadoObra;
  let obraA: string;
  let obraB: string;

  beforeEach(async () => {
    repo = new RegistrosMemoria();
    servico = new ServicoAlmoxarifadoObra(repo, () => new Date("2026-11-20T12:00:00Z"));
    obraA = await criarObra(repo, EMPRESA, "OB-A");
    obraB = await criarObra(repo, EMPRESA, "OB-B");
  });

  it("começa vazio: sem lançamento não há saldo nem kardex", async () => {
    const s = await servico.saldos(TENANT, EMPRESA, obraA);
    expect(s.itens).toEqual([]);
    expect(await servico.kardex(TENANT, EMPRESA, obraA, "CIM-50")).toEqual([]);
  });

  it("entrada ligada ao pedido herda preço e recalcula o custo médio ponderado", async () => {
    const pedido = await criarPedido(repo, EMPRESA);
    await servico.registrarRecebimento(TENANT, EMPRESA, "u1", {
      obraId: obraA,
      pedidoCompraId: pedido,
      responsavel: "Almoxarife teste",
      itens: [{ materialCodigo: "CIM-50", quantidade: 100 }],
    });
    await servico.registrarRecebimento(TENANT, EMPRESA, "u1", {
      obraId: obraA,
      responsavel: "Almoxarife teste",
      itens: [
        {
          materialCodigo: "cim-50",
          descricao: "Cimento",
          unidade: "saco",
          quantidade: 100,
          custoUnitarioCentavos: 4400,
        },
      ],
    });
    const s = await servico.saldos(TENANT, EMPRESA, obraA);
    expect(s.itens).toHaveLength(1);
    expect(s.itens[0]?.saldo).toBe(200);
    expect(s.itens[0]?.custoMedioCentavos).toBe(4200);
    expect(s.valorTotalCentavos).toBe(840_000);
    const recs = await servico.recebimentos(TENANT, EMPRESA, { pedidoCompraId: pedido });
    expect(recs).toHaveLength(1);
    expect(recs[0]?.itens[0]?.custoUnitarioCentavos).toBe(4000);
  });

  it("recusa item fora do pedido e pedido de outra empresa", async () => {
    const pedido = await criarPedido(repo, EMPRESA);
    await expect(
      servico.registrarRecebimento(TENANT, EMPRESA, "u1", {
        obraId: obraA,
        pedidoCompraId: pedido,
        responsavel: "Almoxarife",
        itens: [{ materialCodigo: "ACO-10", quantidade: 1 }],
      }),
    ).rejects.toThrow(/não consta no pedido/);
    const deOutra = await criarPedido(repo, OUTRA);
    await expect(
      servico.registrarRecebimento(TENANT, EMPRESA, "u1", {
        obraId: obraA,
        pedidoCompraId: deOutra,
        responsavel: "Almoxarife",
        itens: [{ materialCodigo: "CIM-50", quantidade: 1 }],
      }),
    ).rejects.toThrow(/Pedido de compra não encontrado/);
  });

  it("requisição por etapa sai pelo custo médio e é tudo ou nada", async () => {
    await servico.registrarRecebimento(TENANT, EMPRESA, "u1", {
      obraId: obraA,
      responsavel: "Almoxarife",
      itens: [
        {
          materialCodigo: "CIM-50",
          descricao: "Cimento",
          unidade: "saco",
          quantidade: 50,
          custoUnitarioCentavos: 4000,
        },
        {
          materialCodigo: "ACO-10",
          descricao: "Aço 10 mm",
          unidade: "barra",
          quantidade: 5,
          custoUnitarioCentavos: 6000,
        },
      ],
    });
    await expect(
      servico.requisitar(TENANT, EMPRESA, "u2", {
        obraId: obraA,
        etapa: "Fundação",
        solicitante: "Mestre teste",
        itens: [
          { materialCodigo: "CIM-50", quantidade: 10 },
          { materialCodigo: "ACO-10", quantidade: 6 },
        ],
      }),
    ).rejects.toBeInstanceOf(ErroAlmoxarifado);
    expect((await servico.saldos(TENANT, EMPRESA, obraA)).itens.find((i) => i.materialCodigo === "CIM-50")?.saldo).toBe(
      50,
    );

    const { requisicao } = await servico.requisitar(TENANT, EMPRESA, "u2", {
      obraId: obraA,
      etapa: "Fundação",
      unidadeObra: "Casa 01",
      solicitante: "Mestre teste",
      itens: [{ materialCodigo: "CIM-50", quantidade: 20 }],
    });
    expect(requisicao.itens[0]?.custoTotalCentavos).toBe(80_000);
    const kardex = await servico.kardex(TENANT, EMPRESA, obraA, "CIM-50");
    expect(kardex.map((m) => [m.tipo, m.quantidade, m.saldoApos])).toEqual([
      ["entrada_recebimento", 50, 50],
      ["saida_requisicao", -20, 30],
    ]);
    expect(kardex[1]?.etapa).toBe("Fundação");
    expect(kardex[1]?.unidadeObra).toBe("Casa 01");
  });

  it("transferência entre obras leva o custo médio da origem e recalcula o destino", async () => {
    await servico.registrarRecebimento(TENANT, EMPRESA, "u1", {
      obraId: obraA,
      responsavel: "Almoxarife",
      itens: [
        {
          materialCodigo: "CIM-50",
          descricao: "Cimento",
          unidade: "saco",
          quantidade: 10,
          custoUnitarioCentavos: 3000,
        },
      ],
    });
    await servico.registrarRecebimento(TENANT, EMPRESA, "u1", {
      obraId: obraB,
      responsavel: "Almoxarife",
      itens: [
        {
          materialCodigo: "CIM-50",
          descricao: "Cimento",
          unidade: "saco",
          quantidade: 10,
          custoUnitarioCentavos: 5000,
        },
      ],
    });
    await servico.transferir(TENANT, EMPRESA, "u1", {
      obraOrigemId: obraA,
      obraDestinoId: obraB,
      responsavel: "Almoxarife",
      itens: [{ materialCodigo: "CIM-50", quantidade: 10 }],
    });
    const a = await servico.saldos(TENANT, EMPRESA, obraA);
    const b = await servico.saldos(TENANT, EMPRESA, obraB);
    expect(a.itens[0]?.saldo).toBe(0);
    expect(b.itens[0]?.saldo).toBe(20);
    expect(b.itens[0]?.custoMedioCentavos).toBe(4000);
    const resumo = await servico.resumoObras(TENANT, EMPRESA);
    expect(resumo.map((r) => r.codigo)).toEqual(["OB-A", "OB-B"]);
    expect(resumo[1]?.valorTotalCentavos).toBe(80_000);
  });

  it("isola empresas: obra de outra empresa não é encontrada", async () => {
    const obraOutra = await criarObra(repo, OUTRA, "OB-X");
    await expect(servico.saldos(TENANT, EMPRESA, obraOutra)).rejects.toThrow(/Obra não encontrada/);
    expect(await servico.resumoObras(TENANT, OUTRA)).toHaveLength(1);
  });

  it("alerta de mínimo só quando o mínimo foi definido", async () => {
    await servico.registrarRecebimento(TENANT, EMPRESA, "u1", {
      obraId: obraA,
      responsavel: "Almoxarife",
      itens: [
        {
          materialCodigo: "CIM-50",
          descricao: "Cimento",
          unidade: "saco",
          quantidade: 10,
          custoUnitarioCentavos: 3000,
        },
      ],
    });
    expect((await servico.saldos(TENANT, EMPRESA, obraA)).itens[0]?.abaixoDoMinimo).toBe(false);
    await servico.definirEstoqueMinimo(TENANT, EMPRESA, { obraId: obraA, materialCodigo: "CIM-50", estoqueMinimo: 15 });
    expect((await servico.saldos(TENANT, EMPRESA, obraA)).itens[0]?.abaixoDoMinimo).toBe(true);
  });
});

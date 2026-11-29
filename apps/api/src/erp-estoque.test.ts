import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria, type RepositorioRegistros } from "@plataforma/db";
import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import { calcularCurvaAbc, registrarEstoqueErp } from "./erp-estoque.ts";
import { ServicoEventosErp } from "./erp-eventos.ts";
import { resolverSiteErp, sessoesErp } from "./erp-operacao-teste.ts";
import { ServicoTrilhaErp } from "./erp-trilha.ts";

async function montar(
  repositorio: RepositorioRegistros = new RegistrosMemoria(),
  agora: () => Date = () => new Date("2026-11-29T12:00:00Z"),
) {
  const app = Fastify();
  const deps = { repositorio, resolverSite: resolverSiteErp, sessao: sessoesErp, agora };
  const trilha = new ServicoTrilhaErp(deps);
  const eventos = new ServicoEventosErp(deps);
  await registrarEstoqueErp(app, deps, trilha, eventos);
  return { app, trilha, eventos };
}

const h = { authorization: "Bearer fin" };
const P = "/api/admin/erp/estoque";

async function produto(app: Awaited<ReturnType<typeof montar>>["app"], codigo: string, minimo = 0) {
  const r = await app.inject({
    method: "POST",
    url: `${P}/produtos`,
    headers: h,
    payload: { codigo, descricao: faker.commerce.productName(), unidade: "UN", estoqueMinimo: minimo },
  });
  expect(r.statusCode).toBe(201);
  return r.json().produto.id as string;
}

async function local(app: Awaited<ReturnType<typeof montar>>["app"], nome: string) {
  const r = await app.inject({ method: "POST", url: `${P}/locais`, headers: h, payload: { nome, tipo: "loja" } });
  return r.json().local.id as string;
}

const mover = (app: Awaited<ReturnType<typeof montar>>["app"], payload: Record<string, unknown>) =>
  app.inject({ method: "POST", url: `${P}/movimentos`, headers: h, payload });

describe("estoque geral do ERP gravado", () => {
  it("exige sessão e permissão", async () => {
    const { app } = await montar();
    for (const url of [`${P}/produtos`, `${P}/locais`, `${P}/curva-abc`]) {
      expect((await app.inject({ url })).statusCode, url).toBe(401);
      expect((await app.inject({ url, headers: { authorization: "Bearer sem" } })).statusCode, url).toBe(403);
    }
    expect((await app.inject({ method: "POST", url: "/api/otica/ia/especialista-estoque" })).statusCode).toBe(401);
    const leitor = await app.inject({
      method: "POST",
      url: `${P}/produtos`,
      headers: { authorization: "Bearer leitor" },
      payload: { codigo: "X", descricao: "Produto X" },
    });
    expect(leitor.statusCode).toBe(403);
  });

  it("calcula custo médio, saldo por local, bloqueia saldo negativo e monta o kardex", async () => {
    const { app, trilha } = await montar();
    expect((await app.inject({ url: `${P}/produtos`, headers: h })).json().produtos).toEqual([]);
    const p = await produto(app, "P-001", 5);
    const loja = await local(app, "Loja centro");
    const deposito = await local(app, "Depósito");
    expect((await mover(app, { produtoId: p, localId: loja, tipo: "entrada", quantidade: 10 })).statusCode).toBe(400);
    await mover(app, { produtoId: p, localId: loja, tipo: "entrada", quantidade: 10, custoUnitarioCentavos: 1000 });
    await mover(app, { produtoId: p, localId: loja, tipo: "entrada", quantidade: 10, custoUnitarioCentavos: 2000 });
    // (10 × 1000 + 10 × 2000) ÷ 20 = 1500
    const saida = await mover(app, { produtoId: p, localId: loja, tipo: "saida", quantidade: 4 });
    expect(saida.json().movimento).toMatchObject({ custoUnitarioCentavos: 1500, saldoLocalApos: 16 });
    const negativo = await mover(app, { produtoId: p, localId: loja, tipo: "saida", quantidade: 17 });
    expect(negativo.statusCode).toBe(409);
    const trf = await app.inject({
      method: "POST",
      url: `${P}/transferencias`,
      headers: h,
      payload: { produtoId: p, deLocalId: loja, paraLocalId: deposito, quantidade: 6 },
    });
    expect(trf.statusCode).toBe(201);
    const [lista] = (await app.inject({ url: `${P}/produtos`, headers: h })).json().produtos;
    expect(lista).toMatchObject({ saldoTotal: 16, custoMedioCentavos: 1500, valorEstoqueCentavos: 24000 });
    expect(lista.saldosPorLocal).toEqual(
      expect.arrayContaining([
        { localId: loja, quantidade: 10 },
        { localId: deposito, quantidade: 6 },
      ]),
    );
    const kardex = (await app.inject({ url: `${P}/produtos/${p}/kardex`, headers: h })).json().movimentos;
    expect(kardex.map((m: { tipo: string }) => m.tipo)).toEqual([
      "entrada",
      "entrada",
      "saida",
      "ajuste_saida",
      "ajuste_entrada",
    ]);
    expect((await trilha.verificar("33333333-3333-4333-8333-333333333333", "emp-a")).integra).toBe(true);
  });

  it("curva ABC pelo valor consumido e pelo giro, e o especialista da ótica lê o estoque gravado", async () => {
    const { app } = await montar();
    const loja = await local(app, "Loja");
    const ids: Record<string, string> = {};
    for (const [codigo, custo, sai, minimo] of [
      ["A1", 10000, 8, 0],
      ["B1", 1000, 15, 0],
      ["C1", 100, 50, 100],
      ["Z1", 500, 0, 0],
    ] as const) {
      ids[codigo] = await produto(app, codigo, minimo);
      await mover(app, {
        produtoId: ids[codigo],
        localId: loja,
        tipo: "entrada",
        quantidade: 60,
        custoUnitarioCentavos: custo,
      });
      if (sai) await mover(app, { produtoId: ids[codigo], localId: loja, tipo: "saida", quantidade: sai });
    }
    const valor = (await app.inject({ url: `${P}/curva-abc?criterio=valor`, headers: h })).json();
    expect(valor.itens.map((i: { codigo: string; classe: string }) => [i.codigo, i.classe])).toEqual([
      ["A1", "A"],
      ["B1", "B"],
      ["C1", "C"],
      ["Z1", "C"],
    ]);
    const giro = (await app.inject({ url: `${P}/curva-abc?criterio=giro`, headers: h })).json();
    expect(giro.itens[0].codigo).toBe("C1");
    const esp = await app.inject({ method: "POST", url: "/api/otica/ia/especialista-estoque", headers: h });
    expect(esp.statusCode).toBe(200);
    expect(esp.json()).toMatchObject({ origem: "regra" });
    expect(esp.json().alertasRessuprimento.map((a: { codigo: string }) => a.codigo)).toEqual(["C1"]);
  });

  it("movimento, kardex e curva ABC filtram no repositório, sem listar todos os movimentos ou saldos", async () => {
    const repo = new RegistrosMemoria();
    let agora = new Date("2026-06-01T12:00:00Z");
    const { app } = await montar(repo, () => agora);
    const loja = await local(app, "Loja");
    const deposito = await local(app, "Depósito");
    const p = await produto(app, "K-1");
    const outro = await produto(app, "K-2");
    await mover(app, { produtoId: p, localId: deposito, tipo: "entrada", quantidade: 10, custoUnitarioCentavos: 1000 });
    await mover(app, { produtoId: outro, localId: loja, tipo: "entrada", quantidade: 5, custoUnitarioCentavos: 300 });
    // Saída antiga (fora da janela de 90 dias) não entra na curva.
    await mover(app, { produtoId: outro, localId: loja, tipo: "saida", quantidade: 5 });
    agora = new Date("2026-11-29T12:00:00Z");
    const listados: string[] = [];
    const original = repo.transacao.bind(repo);
    vi.spyOn(repo, "transacao").mockImplementation((t, executar) =>
      original(t, (tx) =>
        executar({
          ...tx,
          listar: (tipo, empresa) => {
            listados.push(tipo);
            return tx.listar(tipo, empresa);
          },
        }),
      ),
    );
    // Entrada em outro local: o custo médio considera o saldo do produto em todos os locais.
    const ent = await mover(app, {
      produtoId: p,
      localId: loja,
      tipo: "entrada",
      quantidade: 10,
      custoUnitarioCentavos: 2000,
    });
    expect(ent.json().movimento.custoMedioAposCentavos).toBe(1500);
    await mover(app, { produtoId: p, localId: loja, tipo: "saida", quantidade: 2 });
    const kardex = (await app.inject({ url: `${P}/produtos/${p}/kardex`, headers: h })).json().movimentos;
    expect(kardex.map((m: { tipo: string; produtoId: string }) => [m.tipo, m.produtoId])).toEqual([
      ["entrada", p],
      ["entrada", p],
      ["saida", p],
    ]);
    const curva = (await app.inject({ url: `${P}/curva-abc?criterio=valor&dias=90`, headers: h })).json();
    expect(curva.totalSaidas).toBe(1);
    expect(curva.itens.map((i: { codigo: string; quantidadeSaida: number }) => [i.codigo, i.quantidadeSaida])).toEqual([
      ["K-1", 2],
      ["K-2", 0],
    ]);
    expect(listados).not.toContain("erp_estoque_movimento");
    expect(listados).not.toContain("erp_estoque_saldo");
  });

  it("isola produtos e movimentos por empresa", async () => {
    const { app } = await montar();
    await produto(app, "P-ISO");
    const outra = { authorization: "Bearer outra" };
    expect((await app.inject({ url: `${P}/produtos`, headers: outra })).json().produtos).toEqual([]);
    const esp = (
      await app.inject({ method: "POST", url: "/api/otica/ia/especialista-estoque", headers: outra })
    ).json();
    expect(esp.curvaAbc.itens).toEqual([]);
    expect(esp.observacao).toContain("Sem produtos");
  });

  it("calcularCurvaAbc classifica sem saída como C e soma 100%", () => {
    const c = calcularCurvaAbc(
      [
        { produtoId: "1", codigo: "1", descricao: "a", quantidadeSaida: 1, valorSaidaCentavos: 900 },
        { produtoId: "2", codigo: "2", descricao: "b", quantidadeSaida: 1, valorSaidaCentavos: 100 },
        { produtoId: "3", codigo: "3", descricao: "c", quantidadeSaida: 0, valorSaidaCentavos: 0 },
      ],
      "valor",
    );
    expect(c.map((i) => i.classe)).toEqual(["A", "B", "C"]);
    expect(c.at(-1)?.percentualAcumulado).toBe(100);
  });
});

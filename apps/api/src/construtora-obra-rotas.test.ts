import { randomUUID } from "node:crypto";
import { RegistrosMemoria } from "@plataforma/db";
import Fastify, { type FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Sessao } from "./acesso.ts";
import { registrarConstrutoraObraRotas } from "./construtora-obra-rotas.ts";

const TENANT_A = "00000000-0000-4000-8000-0000000000a1";
const TENANT_B = "00000000-0000-4000-8000-0000000000a2";
const EMPRESA: Record<string, string> = {
  [TENANT_A]: "00000000-0000-4000-8000-0000000000b1",
  [TENANT_B]: "00000000-0000-4000-8000-0000000000b2",
};

const sessoes: Record<string, Sessao> = {
  "Bearer eng-a": {
    tenantId: TENANT_A,
    usuarioId: "u-eng-a",
    permissoes: ["construtora.ler", "construtora.medir", "construtora.planejar", "construtora.orcar"],
    site: "guimaraes",
    expiraEm: Date.now() + 60_000,
  },
  "Bearer leitor-a": {
    tenantId: TENANT_A,
    usuarioId: "u-leitor-a",
    permissoes: ["construtora.ler"],
    site: "guimaraes",
    expiraEm: Date.now() + 60_000,
  },
  "Bearer sem-a": {
    tenantId: TENANT_A,
    usuarioId: "u-sem-a",
    permissoes: ["crm.comercial.ler"],
    site: "guimaraes",
    expiraEm: Date.now() + 60_000,
  },
  "Bearer eng-b": {
    tenantId: TENANT_B,
    usuarioId: "u-eng-b",
    permissoes: ["*"],
    site: "outra",
    expiraEm: Date.now() + 60_000,
  },
};

async function montarConstrutoraObra(extra: Partial<Parameters<typeof registrarConstrutoraObraRotas>[1]> = {}) {
  const repo = new RegistrosMemoria();
  const app = Fastify();
  await registrarConstrutoraObraRotas(app, {
    sessao: async (c) => (c ? (sessoes[c] ?? null) : null),
    repositorio: repo,
    resolverEmpresa: (t) => EMPRESA[t] ?? "",
    agora: () => new Date("2026-11-20T12:00:00Z"),
    ...extra,
  });
  const criarObra = async (tenant: string, codigo: string) => {
    const id = randomUUID();
    const empresa = EMPRESA[tenant] ?? "";
    await repo.transacao(tenant, (tx) =>
      tx.salvar("obra", id, empresa, { id, empresaId: empresa, codigo, nome: `Obra sintética ${codigo}` }),
    );
    return id;
  };
  return { app, repo, criarObra };
}

describe("rotas do almoxarifado por obra", () => {
  let ctx: Awaited<ReturnType<typeof montarConstrutoraObra>>;
  let app: FastifyInstance;
  beforeEach(async () => {
    ctx = await montarConstrutoraObra();
    app = ctx.app;
  });
  afterEach(() => app.close());

  it("401 sem sessão e 403 sem permissão", async () => {
    expect((await app.inject({ method: "GET", url: "/api/construtora/almoxarifado/obras" })).statusCode).toBe(401);
    expect(
      (
        await app.inject({
          method: "GET",
          url: "/api/construtora/almoxarifado/obras",
          headers: { authorization: "Bearer sem-a" },
        })
      ).statusCode,
    ).toBe(403);
    // Leitor não movimenta estoque.
    const r = await app.inject({
      method: "POST",
      url: "/api/construtora/almoxarifado/requisitar",
      headers: { authorization: "Bearer leitor-a" },
      payload: {},
    });
    expect(r.statusCode).toBe(403);
  });

  it("caminho feliz: recebe, requisita, consulta saldo e kardex gravados", async () => {
    const obra = await ctx.criarObra(TENANT_A, "OB-1");
    const h = { authorization: "Bearer eng-a" };
    const rec = await app.inject({
      method: "POST",
      url: "/api/construtora/almoxarifado/recebimentos",
      headers: h,
      payload: {
        obraId: obra,
        responsavel: "Almoxarife teste",
        notaFiscal: "NF 123",
        itens: [
          {
            materialCodigo: "CIM-50",
            descricao: "Cimento",
            unidade: "saco",
            quantidade: 40,
            custoUnitarioCentavos: 4000,
          },
        ],
      },
    });
    expect(rec.statusCode).toBe(201);
    const req = await app.inject({
      method: "POST",
      url: "/api/construtora/almoxarifado/requisitar",
      headers: h,
      payload: {
        obraId: obra,
        etapa: "Alvenaria",
        unidadeObra: "Pavimento 2",
        solicitante: "Mestre",
        itens: [{ materialCodigo: "CIM-50", quantidade: 15 }],
      },
    });
    expect(req.statusCode).toBe(201);
    const excesso = await app.inject({
      method: "POST",
      url: "/api/construtora/almoxarifado/requisitar",
      headers: h,
      payload: {
        obraId: obra,
        etapa: "Alvenaria",
        solicitante: "Mestre",
        itens: [{ materialCodigo: "CIM-50", quantidade: 999 }],
      },
    });
    expect(excesso.statusCode).toBe(409);

    const saldos = await app.inject({
      method: "GET",
      url: `/api/construtora/almoxarifado/obras/${obra}/saldos`,
      headers: { authorization: "Bearer leitor-a" },
    });
    expect(saldos.statusCode).toBe(200);
    expect(saldos.json().itens[0]).toMatchObject({ materialCodigo: "CIM-50", saldo: 25, custoMedioCentavos: 4000 });
    const kardex = await app.inject({
      method: "GET",
      url: `/api/construtora/almoxarifado/obras/${obra}/kardex/CIM-50`,
      headers: h,
    });
    expect(kardex.json().movimentos).toHaveLength(2);
    const obras = await app.inject({ method: "GET", url: "/api/construtora/almoxarifado/obras", headers: h });
    expect(obras.json().obras).toEqual([
      expect.objectContaining({ obraId: obra, materiais: 1, valorTotalCentavos: 100_000 }),
    ]);
  });

  it("isola empresas: tenant B não enxerga nem movimenta a obra do tenant A", async () => {
    const obra = await ctx.criarObra(TENANT_A, "OB-1");
    const h = { authorization: "Bearer eng-b" };
    expect(
      (await app.inject({ method: "GET", url: `/api/construtora/almoxarifado/obras/${obra}/saldos`, headers: h }))
        .statusCode,
    ).toBe(404);
    const rec = await app.inject({
      method: "POST",
      url: "/api/construtora/almoxarifado/recebimentos",
      headers: h,
      payload: {
        obraId: obra,
        responsavel: "Intruso",
        itens: [{ materialCodigo: "X", descricao: "Item", unidade: "un", quantidade: 1, custoUnitarioCentavos: 1 }],
      },
    });
    expect(rec.statusCode).toBe(404);
    expect(
      (await app.inject({ method: "GET", url: "/api/construtora/almoxarifado/obras", headers: h })).json().obras,
    ).toEqual([]);
  });
});

describe("rotas da conferência 3 vias e do carimbo do tempo", () => {
  const h = { authorization: "Bearer eng-a" };

  async function cenario(extra: Partial<Parameters<typeof registrarConstrutoraObraRotas>[1]> = {}) {
    const c = await montarConstrutoraObra({ act: () => null, ...extra });
    const obra = await c.criarObra(TENANT_A, "OB-1");
    const pedido = randomUUID();
    await c.repo.transacao(TENANT_A, (tx) =>
      tx.salvar("compras_pedido", pedido, EMPRESA[TENANT_A] ?? "", {
        id: pedido,
        numero: "PC-TESTE-9",
        empresaId: EMPRESA[TENANT_A],
        status: "emitido",
        itens: [
          {
            sku: "CIM-50",
            descricao: "Cimento sintético",
            unidade: "saco",
            quantidade: 10,
            precoUnitarioCentavos: 4000,
          },
        ],
      }),
    );
    const rec = await c.app.inject({
      method: "POST",
      url: "/api/construtora/almoxarifado/recebimentos",
      headers: h,
      payload: {
        obraId: obra,
        pedidoCompraId: pedido,
        responsavel: "Almoxarife",
        itens: [{ materialCodigo: "CIM-50", quantidade: 9 }],
      },
    });
    return { ...c, pedido, recebimentoId: rec.json().recebimento.id as string };
  }

  it("401, 403 e caminho feliz gravando divergência por item sem ACT", async () => {
    const c = await cenario();
    const corpo = (pedido: string, recebimentoId: string) => ({
      pedidoCompraId: pedido,
      recebimentoId,
      notaFiscal: { numero: "77", itens: [{ materialCodigo: "CIM-50", quantidade: 10, precoUnitarioCentavos: 4000 }] },
    });
    expect(
      (await c.app.inject({ method: "POST", url: "/api/construtora/conferencias-3vias", payload: {} })).statusCode,
    ).toBe(401);
    expect(
      (
        await c.app.inject({
          method: "POST",
          url: "/api/construtora/conferencias-3vias",
          headers: { authorization: "Bearer leitor-a" },
          payload: corpo(c.pedido, c.recebimentoId),
        })
      ).statusCode,
    ).toBe(403);
    const prep = await c.app.inject({
      method: "GET",
      url: `/api/construtora/almoxarifado/recebimentos/${c.recebimentoId}`,
      headers: h,
    });
    expect(prep.json().pedido.itens[0]).toMatchObject({ materialCodigo: "CIM-50", quantidade: 10 });
    const r = await c.app.inject({
      method: "POST",
      url: "/api/construtora/conferencias-3vias",
      headers: h,
      payload: corpo(c.pedido, c.recebimentoId),
    });
    expect(r.statusCode).toBe(201);
    const conf = r.json().conferencia;
    expect(conf.situacao).toBe("divergente");
    expect(conf.itens[0].divergencias.map((d: { tipo: string }) => d.tipo)).toEqual([
      "recebido_diverge_pedido",
      "nota_diverge_recebido",
    ]);
    expect(conf.carimbo.situacao).toBe("nao_configurada");
    const lista = await c.app.inject({
      method: "GET",
      url: "/api/construtora/conferencias-3vias",
      headers: { authorization: "Bearer leitor-a" },
    });
    expect(lista.json().conferencias).toHaveLength(1);
    const outra = await c.app.inject({
      method: "GET",
      url: "/api/construtora/conferencias-3vias",
      headers: { authorization: "Bearer eng-b" },
    });
    expect(outra.json().conferencias).toEqual([]);
    const intruso = await c.app.inject({
      method: "POST",
      url: "/api/construtora/conferencias-3vias",
      headers: { authorization: "Bearer eng-b" },
      payload: corpo(c.pedido, c.recebimentoId),
    });
    expect(intruso.statusCode).toBe(404);
    await c.app.close();
  });

  it("tolerância configurável por empresa", async () => {
    const c = await cenario();
    const put = await c.app.inject({
      method: "PUT",
      url: "/api/construtora/conferencias-3vias/tolerancia",
      headers: h,
      payload: { quantidadePercentual: 10, precoPercentual: 1 },
    });
    expect(put.statusCode).toBe(200);
    const get = await c.app.inject({
      method: "GET",
      url: "/api/construtora/conferencias-3vias/tolerancia",
      headers: h,
    });
    expect(get.json().tolerancia).toEqual({ quantidadePercentual: 10, precoPercentual: 1 });
    const outra = await c.app.inject({
      method: "GET",
      url: "/api/construtora/conferencias-3vias/tolerancia",
      headers: { authorization: "Bearer eng-b" },
    });
    expect(outra.json().tolerancia).toEqual({ quantidadePercentual: 0, precoPercentual: 0 });
    await c.app.close();
  });

  it("carimbo: sem ACT responde 503 honesto e nunca rotula ICP-Brasil", async () => {
    const c = await montarConstrutoraObra({ act: () => null });
    const hash = "a".repeat(64);
    expect(
      (await c.app.inject({ method: "POST", url: "/api/construtora/carimbo-tempo", payload: { hashSha256: hash } }))
        .statusCode,
    ).toBe(401);
    const sit = await c.app.inject({ method: "GET", url: "/api/construtora/carimbo-tempo/situacao", headers: h });
    expect(sit.json()).toMatchObject({
      configurada: false,
      icpBrasil: false,
      mensagem: "ACT não configurada (ACT_URL).",
    });
    const r = await c.app.inject({
      method: "POST",
      url: "/api/construtora/carimbo-tempo",
      headers: h,
      payload: { hashSha256: hash },
    });
    expect(r.statusCode).toBe(503);
    expect(r.json().erro).toBe("ACT não configurada (ACT_URL).");
    await c.app.close();
  });

  it("carimbo: ACT configurada que falha devolve 502 (sem rede real)", async () => {
    const c = await montarConstrutoraObra({
      act: () => ({ url: "https://act.exemplo.test/tsr" }),
      enviar: async () => new Response("indisponível", { status: 503, headers: { "content-type": "text/plain" } }),
    });
    const r = await c.app.inject({
      method: "POST",
      url: "/api/construtora/carimbo-tempo",
      headers: h,
      payload: { hashSha256: "b".repeat(64) },
    });
    expect(r.statusCode).toBe(502);
    const sit = await c.app.inject({ method: "GET", url: "/api/construtora/carimbo-tempo/situacao", headers: h });
    expect(sit.json()).toMatchObject({ configurada: true, act: "act.exemplo.test", icpBrasil: false });
    await c.app.close();
  });
});

describe("rotas da linha de balanço por obra", () => {
  const config = {
    dataInicio: "2026-11-02",
    unidades: [
      { id: "P1", nome: "Pavimento 1", sequencia: 1 },
      { id: "P2", nome: "Pavimento 2", sequencia: 2 },
    ],
    atividades: [
      {
        id: "estrutura",
        nome: "Estrutura",
        duracaoDiasPorUnidade: 5,
        tamanhoEquipe: 6,
        ritmoPlanejadoUnidadesPorSemana: 1,
      },
    ],
  };

  it("401, 403, caminho feliz e isolamento", async () => {
    const c = await montarConstrutoraObra();
    const obra = await c.criarObra(TENANT_A, "OB-L");
    const url = `/api/construtora/obras/${obra}/linha-balanco`;
    expect((await c.app.inject({ method: "GET", url })).statusCode).toBe(401);
    expect((await c.app.inject({ method: "GET", url, headers: { authorization: "Bearer sem-a" } })).statusCode).toBe(
      403,
    );
    expect(
      (
        await c.app.inject({
          method: "PUT",
          url: `${url}/configuracao`,
          headers: { authorization: "Bearer leitor-a" },
          payload: config,
        })
      ).statusCode,
    ).toBe(403);
    const vazio = await c.app.inject({ method: "GET", url, headers: { authorization: "Bearer leitor-a" } });
    expect(vazio.json()).toMatchObject({ configuracao: null, linhaBalanco: null });

    const put = await c.app.inject({
      method: "PUT",
      url: `${url}/configuracao`,
      headers: { authorization: "Bearer eng-a" },
      payload: config,
    });
    expect(put.statusCode).toBe(200);
    expect(put.json().linhaBalanco.resultado.totalUnidades).toBe(2);
    const av = await c.app.inject({
      method: "POST",
      url: `${url}/avanco`,
      headers: { authorization: "Bearer eng-a" },
      payload: { atividadeId: "estrutura", unidadeId: "P1", percentual: 100, data: "2026-11-08" },
    });
    expect(av.statusCode).toBe(200);
    expect(av.json().linhaBalanco.acompanhamento[0]).toMatchObject({
      origem: "registro_unidade",
      unidadesConcluidas: 1,
    });
    const gravada = await c.app.inject({ method: "GET", url, headers: { authorization: "Bearer leitor-a" } });
    expect(gravada.json().linhaBalanco.acompanhamento[0].unidadesConcluidas).toBe(1);

    expect((await c.app.inject({ method: "GET", url, headers: { authorization: "Bearer eng-b" } })).statusCode).toBe(
      404,
    );
    expect(
      (await c.app.inject({ method: "POST", url: `${url}/recalcular`, headers: { authorization: "Bearer eng-b" } }))
        .statusCode,
    ).toBe(404);
    await c.app.close();
  });
});

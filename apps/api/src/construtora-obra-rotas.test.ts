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
    site: "casanova",
    expiraEm: Date.now() + 60_000,
  },
  "Bearer leitor-a": {
    tenantId: TENANT_A,
    usuarioId: "u-leitor-a",
    permissoes: ["construtora.ler"],
    site: "casanova",
    expiraEm: Date.now() + 60_000,
  },
  "Bearer sem-a": {
    tenantId: TENANT_A,
    usuarioId: "u-sem-a",
    permissoes: ["crm.comercial.ler"],
    site: "casanova",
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

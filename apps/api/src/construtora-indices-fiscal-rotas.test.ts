import { RegistrosMemoria } from "@plataforma/db";
import { ServicoIndicesConstrucao } from "@plataforma/mod-construtora";
import fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import type { Sessao } from "./acesso.ts";
import { registrarConstrutoraIndicesFiscal } from "./construtora-indices-fiscal-rotas.ts";

const T1 = "00000000-0000-4000-8000-000000000001";
const T2 = "00000000-0000-4000-8000-000000000002";
const E1 = "00000000-0000-4000-8000-0000000000e1";
const E2 = "00000000-0000-4000-8000-0000000000e2";
const agora = () => new Date("2026-11-28T12:00:00Z");

const sessoes: Record<string, Sessao> = {
  "Bearer eng-a": {
    tenantId: T1,
    usuarioId: "eng-a",
    permissoes: ["construtora.ler", "construtora.orcar"],
    site: "a",
    expiraEm: Date.now() + 3_600_000,
  },
  "Bearer leitor-a": {
    tenantId: T1,
    usuarioId: "leitor-a",
    permissoes: ["construtora.ler"],
    site: "a",
    expiraEm: Date.now() + 3_600_000,
  },
  "Bearer eng-b": {
    tenantId: T2,
    usuarioId: "eng-b",
    permissoes: ["*"],
    site: "b",
    expiraEm: Date.now() + 3_600_000,
  },
  "Bearer vendas-a": {
    tenantId: T1,
    usuarioId: "vendas-a",
    permissoes: ["imobiliaria.lead.ler"],
    site: "a",
    expiraEm: Date.now() + 3_600_000,
  },
};

const sgs = (linhas: [string, string][]) =>
  new Response(JSON.stringify(linhas.map(([data, valor]) => ({ data, valor }))), { status: 200 });

async function montar(
  buscar = vi.fn(async () =>
    sgs([
      ["01/09/2026", "0.30"],
      ["01/10/2026", "0.50"],
    ]),
  ),
) {
  const repositorio = new RegistrosMemoria();
  const indices = new ServicoIndicesConstrucao({ repositorio, buscar, agora });
  const app = fastify();
  await registrarConstrutoraIndicesFiscal(app, {
    sessao: async (c) => (c ? (sessoes[c] ?? null) : null),
    empresa: async (tenant) => ({ id: tenant === T1 ? E1 : E2 }),
    indices,
  });
  return { app, buscar, repositorio };
}

const auth = (t: string) => ({ authorization: `Bearer ${t}` });

describe("rotas do monitor de índices da construtora", () => {
  it("exige sessão (401) e permissão (403)", async () => {
    const { app } = await montar();
    expect((await app.inject({ method: "GET", url: "/api/construtora/indices" })).statusCode).toBe(401);
    expect(
      (await app.inject({ method: "GET", url: "/api/construtora/indices", headers: auth("vendas-a") })).statusCode,
    ).toBe(403);
    const carga = await app.inject({
      method: "POST",
      url: "/api/construtora/indices/carga",
      headers: auth("leitor-a"),
      payload: {},
    });
    expect(carga.statusCode).toBe(403);
    expect((await app.inject({ method: "POST", url: "/api/construtora/indices/atualizar-bcb" })).statusCode).toBe(401);
  });

  it("sem carga, o monitor responde 'sem_carga' e nenhum valor", async () => {
    const { app } = await montar();
    const r = await app.inject({ method: "GET", url: "/api/construtora/indices", headers: auth("leitor-a") });
    expect(r.statusCode).toBe(200);
    const d = r.json();
    expect(d.indices.every((i: { situacao: string; ultima: unknown }) => i.situacao === "sem_carga" && !i.ultima)).toBe(
      true,
    );
  });

  it("atualiza pelo SGS (fetch simulado), grava por empresa e isola o outro tenant", async () => {
    const { app, buscar } = await montar();
    const r = await app.inject({
      method: "POST",
      url: "/api/construtora/indices/atualizar-bcb",
      headers: auth("eng-a"),
    });
    expect(r.statusCode).toBe(200);
    expect(r.json().resultado).toEqual([
      { indice: "INCC", serieSgs: 192, gravadas: 2 },
      { indice: "IPCA", serieSgs: 433, gravadas: 2 },
    ]);
    expect(buscar).toHaveBeenCalledTimes(2);

    const monitor = (
      await app.inject({ method: "GET", url: "/api/construtora/indices", headers: auth("leitor-a") })
    ).json();
    const incc = monitor.indices.find((i: { indice: string }) => i.indice === "INCC");
    expect(incc.ultima).toMatchObject({ referencia: "2026-10", valor: 0.5, serieSgs: 192 });
    expect(incc.ultima.consultadoEm).toBe("2026-11-28T12:00:00.000Z");

    const outro = (await app.inject({ method: "GET", url: "/api/construtora/indices", headers: auth("eng-b") })).json();
    expect(outro.indices.every((i: { situacao: string }) => i.situacao === "sem_carga")).toBe(true);
  });

  it("grava carga de CUB-MT com fonte e usuário da sessão, e reajusta só com o gravado", async () => {
    const { app } = await montar();
    const invalida = await app.inject({
      method: "POST",
      url: "/api/construtora/indices/carga",
      headers: auth("eng-a"),
      payload: { indice: "CUB-MT", referencia: "2026-10", valor: 2100, fonte: "Sinduscon-MT" },
    });
    expect(invalida.statusCode).toBe(400);
    for (const [referencia, valor] of [
      ["2026-01", 2000],
      ["2026-10", 2100],
    ] as const) {
      const r = await app.inject({
        method: "POST",
        url: "/api/construtora/indices/carga",
        headers: auth("eng-a"),
        payload: {
          indice: "CUB-MT",
          referencia,
          valor,
          detalhe: "R8-N",
          fonte: "Sinduscon-MT",
          fonteUrl: "https://www.sinduscon-mt.com.br/cub",
          registradoPor: "alguem-que-nao-e-a-sessao",
        },
      });
      expect(r.statusCode).toBe(200);
      expect(r.json().leitura.registradoPor).toBe("eng-a");
    }
    const reajuste = await app.inject({
      method: "POST",
      url: "/api/construtora/indices/reajuste",
      headers: auth("leitor-a"),
      payload: { indice: "CUB-MT", mesBase: "2026-01", mesReajuste: "2026-10", valorCentavos: 10_000, detalhe: "R8-N" },
    });
    expect(reajuste.json()).toMatchObject({ ok: true, calculado: true, valorReajustadoCentavos: 10_500 });
    const semIncc = await app.inject({
      method: "POST",
      url: "/api/construtora/indices/reajuste",
      headers: auth("leitor-a"),
      payload: { indice: "INCC", mesBase: "2026-01", mesReajuste: "2026-02", valorCentavos: 10_000 },
    });
    expect(semIncc.json()).toMatchObject({ ok: true, calculado: false, mesesFaltando: ["2026-02"] });

    const leituras = await app.inject({
      method: "GET",
      url: "/api/construtora/indices/leituras?indice=CUB-MT",
      headers: auth("leitor-a"),
    });
    expect(leituras.json().leituras.map((l: { referencia: string }) => l.referencia)).toEqual(["2026-10", "2026-01"]);
    const outroTenant = await app.inject({
      method: "GET",
      url: "/api/construtora/indices/leituras",
      headers: auth("eng-b"),
    });
    expect(outroTenant.json().leituras).toEqual([]);
  });
});

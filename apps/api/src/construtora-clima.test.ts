import { type FetchLike, ServicoClima } from "@plataforma/mod-construtora";
import Fastify, { type FastifyInstance } from "fastify";
import { afterEach, describe, expect, it } from "vitest";
import type { Sessao } from "./acesso.ts";
import { registrarConstrutoraClimaRotas } from "./construtora-clima-rotas.ts";

const TENANT = "00000000-0000-4000-8000-0000000000a1";
const EMPRESA = "00000000-0000-4000-8000-0000000000b1";

const sessoes: Record<string, Sessao> = {
  "Bearer eng": {
    tenantId: TENANT,
    usuarioId: "u-eng",
    site: "guimaraes",
    expiraEm: Date.now() + 60_000,
    permissoes: ["construtora.ler", "construtora.planejar"],
  },
  "Bearer sem": {
    tenantId: TENANT,
    usuarioId: "u-sem",
    site: "guimaraes",
    expiraEm: Date.now() + 60_000,
    permissoes: ["crm.comercial.ler"],
  },
};

function resposta(chuva: number[]) {
  return {
    latitude: -14.62,
    longitude: -57.49,
    daily: {
      time: chuva.map((_, i) => `2026-12-${String(16 + i).padStart(2, "0")}`),
      precipitation_sum: chuva,
      precipitation_probability_max: chuva.map(() => 70),
      weather_code: chuva.map(() => 61),
      temperature_2m_max: chuva.map(() => 30),
      temperature_2m_min: chuva.map(() => 22),
      wind_speed_10m_max: chuva.map(() => 10),
    },
  };
}

const obras = [
  {
    id: "o1",
    codigo: "OB-1",
    nome: "Residencial Tangará",
    status: "em_andamento",
    endereco: { cidade: "Tangará da Serra", uf: "MT" },
  },
  {
    id: "o2",
    codigo: "OB-2",
    nome: "Centro Logístico",
    status: "em_andamento",
    endereco: { cidade: "Cuiabá", uf: "MT" },
  },
  { id: "o3", codigo: "OB-3", nome: "Entregue", status: "entregue", endereco: { cidade: "Cuiabá", uf: "MT" } },
];

let app: FastifyInstance;
afterEach(async () => {
  await app?.close();
});

async function montar(opcoes: { fetchImpl?: FetchLike; habilitado?: boolean } = {}) {
  const f =
    opcoes.fetchImpl ??
    ((async (url: string) => ({
      ok: true,
      status: 200,
      json: async () => resposta(url.includes("-15.6014") ? [0, 0, 30, 0, 0, 0, 0] : [60, 0, 0, 0, 0, 0, 0]),
    })) as FetchLike);
  app = Fastify();
  await registrarConstrutoraClimaRotas(app, {
    sessao: async (a) => sessoes[a ?? ""] ?? null,
    listarObras: async () => obras,
    empresa: () => EMPRESA,
    clima: new ServicoClima({ fetchImpl: f }),
    habilitado: opcoes.habilitado,
  });
  await app.ready();
  return app;
}

describe("rotas de clima das obras", () => {
  it("exige sessão (401)", async () => {
    const a = await montar();
    const r = await a.inject({ method: "GET", url: "/api/construtora/clima/obras" });
    expect(r.statusCode).toBe(401);
  });
  it("exige construtora.ler (403)", async () => {
    const a = await montar();
    const r = await a.inject({
      method: "GET",
      url: "/api/construtora/clima/obras",
      headers: { authorization: "Bearer sem" },
    });
    expect(r.statusCode).toBe(403);
  });
  it("lista previsão só das obras ativas com risco", async () => {
    const a = await montar();
    const r = await a.inject({
      method: "GET",
      url: "/api/construtora/clima/obras?servico=concretagem",
      headers: { authorization: "Bearer eng" },
    });
    expect(r.statusCode).toBe(200);
    const d = r.json();
    expect(d.total).toBe(2);
    expect(d.riscoAlto).toBe(2);
    expect(d.obras.map((o: { codigo: string }) => o.codigo)).toEqual(["OB-1", "OB-2"]);
    expect(d.obras[0].previsao.dias).toHaveLength(7);
  });
  it("serviço desconhecido (400) e dias fora do intervalo (400)", async () => {
    const a = await montar();
    expect(
      (
        await a.inject({
          method: "GET",
          url: "/api/construtora/clima/obras?servico=xpto",
          headers: { authorization: "Bearer eng" },
        })
      ).statusCode,
    ).toBe(400);
    expect(
      (
        await a.inject({
          method: "GET",
          url: "/api/construtora/clima/obras?dias=99",
          headers: { authorization: "Bearer eng" },
        })
      ).statusCode,
    ).toBe(400);
  });
  it("previsão avulsa com janela de serviço", async () => {
    const a = await montar();
    const r = await a.inject({
      method: "GET",
      url: "/api/construtora/clima?cidade=Tangar%C3%A1%20da%20Serra&uf=mt&servico=pintura_externa",
      headers: { authorization: "Bearer eng" },
    });
    expect(r.statusCode).toBe(200);
    const d = r.json();
    expect(d.previsao.disponivel).toBe(true);
    expect(d.servico.id).toBe("pintura_externa");
    expect(d.previsao.resumo.chuvaSemanaMm).toBe(60);
  });
  it("avulsa exige cidade e UF válidas (400)", async () => {
    const a = await montar();
    expect(
      (
        await a.inject({
          method: "GET",
          url: "/api/construtora/clima?cidade=x&uf=MT",
          headers: { authorization: "Bearer eng" },
        })
      ).statusCode,
    ).toBe(400);
    expect(
      (
        await a.inject({
          method: "GET",
          url: "/api/construtora/clima?cidade=Cuiab%C3%A1&uf=MTX",
          headers: { authorization: "Bearer eng" },
        })
      ).statusCode,
    ).toBe(400);
  });
  it("provedor fora do ar responde 200 com disponível=false", async () => {
    const a = await montar({
      fetchImpl: (async () => ({ ok: false, status: 500, json: async () => ({}) })) as FetchLike,
    });
    const r = await a.inject({
      method: "GET",
      url: "/api/construtora/clima?cidade=Cuiab%C3%A1&uf=MT",
      headers: { authorization: "Bearer eng" },
    });
    expect(r.statusCode).toBe(200);
    expect(r.json().previsao.disponivel).toBe(false);
  });
  it("catálogo de serviços e cidades", async () => {
    const a = await montar();
    const r = await a.inject({
      method: "GET",
      url: "/api/construtora/clima/servicos",
      headers: { authorization: "Bearer eng" },
    });
    expect(r.json().servicos.length).toBeGreaterThanOrEqual(6);
    expect(r.json().cidades.length).toBeGreaterThanOrEqual(25);
  });
  it("desligado em outros sites: 404 em todas as rotas", async () => {
    const a = await montar({ habilitado: false });
    for (const url of ["/api/construtora/clima", "/api/construtora/clima/obras", "/api/construtora/clima/servicos"]) {
      expect((await a.inject({ method: "GET", url, headers: { authorization: "Bearer eng" } })).statusCode).toBe(404);
    }
  });
});

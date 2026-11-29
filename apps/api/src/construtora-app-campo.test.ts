import { randomUUID } from "node:crypto";
import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { hashRegistroCampo } from "@plataforma/mod-construtora";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import type { Sessao } from "./acesso.ts";
import { registrarConstrutoraAppCampo } from "./construtora-app-campo.ts";

const TENANT_A = "55555555-5555-4555-8555-555555555555";
const TENANT_B = "66666666-6666-4666-8666-666666666666";
const sessoes: Record<string, Sessao> = {
  "Bearer mestre": { tenantId: TENANT_A, usuarioId: "u-m", permissoes: ["construtora.diario"], site: "a", expiraEm: 0 },
  "Bearer leitor": { tenantId: TENANT_A, usuarioId: "u-l", permissoes: ["construtora.ler"], site: "a", expiraEm: 0 },
  "Bearer sem": { tenantId: TENANT_A, usuarioId: "u-s", permissoes: ["imoveis.ver"], site: "a", expiraEm: 0 },
  "Bearer outra": { tenantId: TENANT_B, usuarioId: "u-b", permissoes: ["*"], site: "b", expiraEm: 0 },
};

async function montar() {
  const app = Fastify();
  await registrarConstrutoraAppCampo(app, {
    repositorio: new RegistrosMemoria(),
    sessao: async (cab) => (cab ? (sessoes[cab] ?? null) : null),
    empresa: async (s) => ({ id: s.tenantId === TENANT_A ? "emp-a" : "emp-b", nome: "Construtora" }),
    obras: {
      listar: async (_t, e) =>
        e === "emp-a"
          ? [{ id: "obra-1", codigo: "OB-01", nome: "Obra A" }]
          : [{ id: "obra-b", codigo: "OB-B", nome: "Obra B" }],
    },
    agora: () => new Date("2026-11-28T12:00:00Z"),
  });
  return app;
}

function fvs(obraId = "obra-1") {
  const conteudo = {
    id: randomUUID(),
    obraId,
    servico: "Revestimento cerâmico",
    local: "Casa 02 · cozinha",
    itens: [
      { descricao: "Planicidade", criterio: "até 3 mm em 2 m", resultado: "conforme" as const, observacao: "" },
      { descricao: "Rejunte", criterio: "uniforme", resultado: "nao_conforme" as const, observacao: "falhas" },
    ],
    observacoes: "",
    inspecionadoEm: "2026-11-27T14:00:00.000Z",
  };
  const assinante = { nome: faker.person.fullName(), registro: null, assinadoEm: "2026-11-27T14:10:00.000Z" };
  return {
    tipo: "fvs" as const,
    conteudo,
    assinatura: { ...assinante, sha256: hashRegistroCampo({ tipo: "fvs", conteudo, assinatura: assinante }) },
  };
}

function naoConformidade(fvsId: string) {
  const conteudo = {
    id: randomUUID(),
    obraId: "obra-1",
    fvsId,
    titulo: "Rejunte com falhas",
    descricao: "Refazer rejunte da parede norte.",
    gravidade: "media" as const,
    local: "Casa 02 · cozinha",
    acaoCorretiva: "Remover e refazer",
    prazo: "2026-12-05",
    registradaEm: "2026-11-27T14:12:00.000Z",
  };
  const assinante = {
    nome: faker.person.fullName(),
    registro: "CFT sintético",
    assinadoEm: "2026-11-27T14:13:00.000Z",
  };
  return {
    tipo: "nao_conformidade" as const,
    conteudo,
    assinatura: {
      ...assinante,
      sha256: hashRegistroCampo({ tipo: "nao_conformidade", conteudo, assinatura: assinante }),
    },
  };
}

const mestre = { authorization: "Bearer mestre" };

describe("app de campo da obra: FVS e não conformidades offline (item 7)", () => {
  it("exige sessão e permissão", async () => {
    const app = await montar();
    const corpo = { dispositivoId: "aparelho-1", registros: [fvs()] };
    expect(
      (await app.inject({ method: "POST", url: "/api/construtora/app-campo/sincronizar", payload: corpo })).statusCode,
    ).toBe(401);
    expect((await app.inject({ url: "/api/construtora/obras/obra-1/fvs" })).statusCode).toBe(401);
    expect((await app.inject({ url: "/api/construtora/app-campo/obras" })).statusCode).toBe(401);
    for (const h of ["Bearer leitor", "Bearer sem"])
      expect(
        (
          await app.inject({
            method: "POST",
            url: "/api/construtora/app-campo/sincronizar",
            headers: { authorization: h },
            payload: corpo,
          })
        ).statusCode,
      ).toBe(403);
  });

  it("grava FVS e não conformidade assinadas, sem duplicar no reenvio, e recusa hash adulterado", async () => {
    const app = await montar();
    expect((await app.inject({ url: "/api/construtora/obras/obra-1/fvs", headers: mestre })).json()).toMatchObject({
      fvs: [],
      naoConformidades: [],
    });
    const f = fvs();
    const nc = naoConformidade(f.conteudo.id);
    const adulterado = fvs();
    adulterado.conteudo.itens[1]!.resultado = "conforme";
    const r = await app.inject({
      method: "POST",
      url: "/api/construtora/app-campo/sincronizar",
      headers: mestre,
      payload: { dispositivoId: "aparelho-1", registros: [f, nc, adulterado, { tipo: "x" }] },
    });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({ gravados: 2, jaSincronizados: 0, rejeitados: 2 });

    const reenvio = await app.inject({
      method: "POST",
      url: "/api/construtora/app-campo/sincronizar",
      headers: mestre,
      payload: { dispositivoId: "aparelho-1", registros: [f, nc] },
    });
    expect(reenvio.json()).toMatchObject({ gravados: 0, jaSincronizados: 2 });

    const mesmoIdOutroConteudo = structuredClone(f);
    mesmoIdOutroConteudo.conteudo.observacoes = "alterado depois";
    mesmoIdOutroConteudo.assinatura.sha256 = hashRegistroCampo(mesmoIdOutroConteudo);
    const conflito = await app.inject({
      method: "POST",
      url: "/api/construtora/app-campo/sincronizar",
      headers: mestre,
      payload: { dispositivoId: "aparelho-1", registros: [mesmoIdOutroConteudo] },
    });
    expect(conflito.json()).toMatchObject({ rejeitados: 1 });

    const lista = (await app.inject({ url: "/api/construtora/obras/obra-1/fvs", headers: mestre })).json();
    expect(lista.fvs).toHaveLength(1);
    expect(lista.fvs[0]).toMatchObject({
      statusFvs: "reprovado_com_ressalvas",
      sha256Servidor: f.assinatura.sha256,
      dispositivoId: "aparelho-1",
      sincronizadoPor: "u-m",
      empresaId: "emp-a",
    });
    expect(lista.fvs[0].conteudo.observacoes).toBe("");
    expect(lista.naoConformidades[0].conteudo.fvsId).toBe(f.conteudo.id);
  });

  it("isola as empresas: não grava em obra de outra empresa nem lista registros dela", async () => {
    const app = await montar();
    await app.inject({
      method: "POST",
      url: "/api/construtora/app-campo/sincronizar",
      headers: mestre,
      payload: { dispositivoId: "aparelho-1", registros: [fvs()] },
    });
    const outra = { authorization: "Bearer outra" };
    const invasao = await app.inject({
      method: "POST",
      url: "/api/construtora/app-campo/sincronizar",
      headers: outra,
      payload: { dispositivoId: "aparelho-2", registros: [fvs("obra-1")] },
    });
    expect(invasao.json()).toMatchObject({ gravados: 0, rejeitados: 1 });
    expect((await app.inject({ url: "/api/construtora/obras/obra-1/fvs", headers: outra })).statusCode).toBe(404);
    const obras = (await app.inject({ url: "/api/construtora/app-campo/obras", headers: outra })).json();
    expect(obras.obras.map((o: { id: string }) => o.id)).toEqual(["obra-b"]);
  });
});

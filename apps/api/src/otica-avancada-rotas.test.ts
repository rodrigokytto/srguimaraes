import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { criarModuloOtica, ReceitasMemoria } from "@plataforma/mod-otica";
import fastify from "fastify";
import { describe, expect, it } from "vitest";
import type { Sessao } from "./acesso.ts";
import { registrarOticaAvancadaRotas } from "./otica-avancada-rotas.ts";

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";
const BALCAO = ["otica.ler", "otica.vender", "otica.estoque", "otica.os", "otica.receita.ler", "otica.receita.gravar"];
const FOTO = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(2045, 7)]).toString("base64");

/** Sessões de teste: o cabeçalho "Bearer <tenant>:<perm1,perm2>" vira uma sessão daquele tenant. */
const sessao = async (req: { headers: { authorization?: string } }): Promise<Sessao | null> => {
  const t = req.headers.authorization?.replace(/^Bearer /, "");
  if (!t) return null;
  const [tenantId, permissoes = ""] = t.split(":");
  return { tenantId: tenantId!, usuarioId: "usuario-teste", permissoes: permissoes.split(","), site: "x", expiraEm: 0 };
};
const auth = (tenant: string, perms: string[]) => ({ authorization: `Bearer ${tenant}:${perms.join(",")}` });

export async function montarApp(opcoes: { leitor?: (dados: Uint8Array) => Promise<unknown> } = {}) {
  const otica = criarModuloOtica({
    repositorio: new RegistrosMemoria(),
    receitas: new ReceitasMemoria(),
    resolverEmpresa: async (tenant) => ({
      id: tenant === A ? "00000000-0000-4000-8000-0000000000e1" : "00000000-0000-4000-8000-0000000000e2",
      nome: "Óticas",
    }),
    agora: () => new Date("2026-11-20T15:00:00Z"),
    leitorReceita: opcoes.leitor ? { descricao: "Leitor de teste", ler: (a) => opcoes.leitor!(a.dados) } : undefined,
  });
  const app = fastify();
  await registrarOticaAvancadaRotas(app, { sessao, otica });
  return { app, otica };
}

describe("POST /api/otica/receitas/extrair-ia (receita lida pela foto)", () => {
  const corpo = () => ({ pessoaId: faker.string.uuid(), mime: "image/jpeg", arquivoBase64: FOTO });
  const leitura = {
    legivel: true,
    dataExame: "2026-11-10",
    profissional: { nome: "Profissional Sintético", registro: "CRM-MT 0000" },
    olhoDireito: { esferico: -1.25, cilindrico: -0.5, eixo: 90, dnp: 31.5 },
    olhoEsquerdo: { esferico: -1, cilindrico: 0, eixo: 0, dnp: 31.5 },
  };

  it("401 sem sessão e 403 sem permissão de gravar receita", async () => {
    const { app } = await montarApp({ leitor: async () => leitura });
    expect(
      (await app.inject({ method: "POST", url: "/api/otica/receitas/extrair-ia", payload: corpo() })).statusCode,
    ).toBe(401);
    const r = await app.inject({
      method: "POST",
      url: "/api/otica/receitas/extrair-ia",
      headers: auth(A, ["otica.ler", "otica.vender"]),
      payload: corpo(),
    });
    expect(r.statusCode).toBe(403);
  });

  it("503 honesto sem leitor configurado", async () => {
    const { app } = await montarApp();
    const r = await app.inject({
      method: "POST",
      url: "/api/otica/receitas/extrair-ia",
      headers: auth(A, BALCAO),
      payload: corpo(),
    });
    expect(r.statusCode).toBe(503);
    expect(r.json().erro).toContain("OTICA_LEITOR_RECEITA");
  });

  it("lê a foto pelo modelo, devolve rascunho que não vale sem conferência e deixa trilha só no tenant", async () => {
    const lidas: number[] = [];
    const { app, otica } = await montarApp({
      leitor: async (dados) => {
        lidas.push(dados.length);
        return JSON.stringify(leitura);
      },
    });
    const pedido = corpo();
    const r = await app.inject({
      method: "POST",
      url: "/api/otica/receitas/extrair-ia",
      headers: auth(A, BALCAO),
      payload: pedido,
    });
    expect(r.statusCode).toBe(200);
    const b = r.json();
    expect(lidas).toEqual([2048]);
    expect(b).toMatchObject({ ok: true, origem: "ia", leitor: "Leitor de teste", validoParaProducao: false });
    expect(b.conferencia.obrigatoria).toBe(true);
    expect(b.rascunho.olhoDireito).toMatchObject({ esferico: -1.25, cilindrico: -0.5, eixo: 90 });
    // A leitura entra na trilha da receita (sem valores), no tenant A; o tenant B não vê nada.
    const trilhaA = await otica.receitas.repo.acessos(A, "00000000-0000-4000-8000-0000000000e1");
    expect(trilhaA).toEqual([expect.objectContaining({ acao: "ler", pessoaId: pedido.pessoaId, receitaId: null })]);
    expect(JSON.stringify(trilhaA)).not.toContain("esferico");
    expect(await otica.receitas.repo.acessos(B, "00000000-0000-4000-8000-0000000000e2")).toEqual([]);
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import type { ContextoPlataforma } from "@plataforma/modulo-sdk";
import { criarRouterIntegracoesConsulta360 } from "./router-integracoes-reais.ts";

const contexto = (tenantId: string | null, permissoes: string[]) => ({
  tenantId, usuarioId: "teste", permissoes: new Set(permissoes), db: null,
  eventos: {}, servicos: {},
}) as ContextoPlataforma;
afterEach(() => vi.restoreAllMocks());
describe("rotas reais da Consulta 360", () => {
  it("exige sessão com tenant e permissão", async () => {
    const router = criarRouterIntegracoesConsulta360();
    await expect(router.createCaller(contexto(null,["*"])).integracoesBureaus()).rejects.toMatchObject({code:"UNAUTHORIZED"});
    await expect(router.createCaller(contexto("a",[])).consultarFonteAberta({tipo:"cnpj",identificador:"53338003000104"})).rejects.toMatchObject({code:"FORBIDDEN"});
  });
  it("valida entrada sem rede e retorna somente resposta real do transporte", async () => {
    const transporte = vi.spyOn(globalThis,"fetch").mockResolvedValue(Response.json({cnpj:"53338003000104",razao_social:"EMPRESA TESTE",qsa:[]}));
    const caller = criarRouterIntegracoesConsulta360().createCaller(contexto("a",["consulta360.consultar","consulta360.administrar"]));
    await expect(caller.consultarFonteAberta({tipo:"cnpj",identificador:"53338003000105"})).rejects.toMatchObject({code:"BAD_REQUEST"});
    expect(transporte).not.toHaveBeenCalled();
    expect(await caller.integracoesBureaus()).toHaveLength(4);
    const r = await caller.consultarFonteAberta({tipo:"cnpj",identificador:"53338003000104"});
    expect(r.dados).toMatchObject({razaoSocial:"EMPRESA TESTE"});
    expect(transporte).toHaveBeenCalledTimes(1);
  });
});

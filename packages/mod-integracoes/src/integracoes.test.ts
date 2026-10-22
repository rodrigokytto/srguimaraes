import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it, vi } from "vitest";
import { criarModuloIntegracoes, FONTES_PUBLICAS } from "./index.ts";

const T = "00000000-0000-4000-8000-000000000001";
const E = "00000000-0000-4000-8000-000000000011";
function criar(requisitar: typeof fetch, agora = () => new Date("2026-10-21T14:00:00Z")) {
  return criarModuloIntegracoes({
    repositorio: new RegistrosMemoria(),
    resolverEmpresa: async () => ({ id: E, nome: "Teste" }),
    pendenciasFiscal: () => ["Sem credencial"],
    feedValido: async () => true,
    iaConfigurada: false,
    requisitar,
    agora,
  });
}
describe("Integrações com estado verificável", () => {
  it("configuração não aparece como capacidade validada antes do teste", async () => {
    const m = criar(vi.fn());
    const lista = await m.listar(T, "teste");
    expect(lista.find((i) => i.id === "ibge")?.estado).toBe("configurada");
    expect(lista.find((i) => i.id === "nfse")?.estado).toBe("pendente");
    expect(lista.find((i) => i.id === "whatsapp")?.estado).toBe("pendente");
    expect(lista.find((i) => i.id === "vrsync")?.detalhe).toContain("não foram verificadas");
  });
  it("consulta somente URL oficial e usa cache sem inventar dados", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(JSON.stringify([{ id: 5107958, nome: "Tangará da Serra" }])));
    const m = criar(fetcher);
    const a = await m.verificarPublica(T, E, "ibge");
    await m.verificarPublica(T, E, "ibge");
    expect(a.estado).toBe("validada");
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher.mock.calls[0]?.[0]).toBe(FONTES_PUBLICAS.ibge.url);
    expect(fetcher.mock.calls[0]?.[1]?.redirect).toBe("error");
  });
  it("HTTP 200 com corpo inválido é falha, não integração ativa", async () => {
    const m = criar(
      vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ erro: "HTML ou contrato desconhecido" }))),
    );
    expect((await m.verificarPublica(T, E, "ibge")).estado).toBe("falha");
    expect((await m.listar(T, "teste")).find((i) => i.id === "ibge")?.estado).toBe("falha");
  });
  it("verificação vencida deixa de ser apresentada como validada", async () => {
    let momento = new Date("2026-10-21T14:00:00Z");
    const m = criar(
      vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify([{ data: "21/10/2026", valor: "14.00" }]))),
      () => momento,
    );
    await m.verificarPublica(T, E, "bcb");
    momento = new Date("2026-10-21T15:00:00Z");
    expect((await m.listar(T, "teste")).find((i) => i.id === "bcb")?.estado).toBe("configurada");
  });
  it("não expõe credenciais ou dados privados na listagem de requisitos", async () => {
    const dados = await criar(vi.fn()).listar(T, "teste");
    expect(JSON.stringify(dados)).not.toContain("authorization");
    expect(dados.find((i) => i.id === "otica")?.estado).toBe("pendente");
  });
  it("mantém a primeira onda GitHub como POC pendente, não como integração ativa", async () => {
    const dados = await criar(vi.fn()).listar(T, "teste");
    for (const id of ["pgvector", "pg-boss", "efi", "nfe-brasil-fiscal", "openfeature", "promptfoo"]) {
      const item = dados.find((i) => i.id === id);
      expect(item?.estado).toBe("pendente");
      expect(item?.referenciasGit.length).toBeGreaterThan(0);
      expect(item?.pendencias.length).toBeGreaterThan(0);
    }
  });
});

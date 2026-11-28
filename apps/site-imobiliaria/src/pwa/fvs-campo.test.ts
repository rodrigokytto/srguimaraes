import { describe, expect, it } from "vitest";
import { assinarRegistro, hashRegistroCampo, jsonCanonico } from "./fvs-campo";

const conteudo = {
  id: "6f1c1c3e-8f5a-4b7e-9a51-0c2d4e6f8a10",
  obraId: "obra-1",
  servico: "Alvenaria de vedação",
  local: "Casa 04",
  itens: [
    { descricao: "Prumo", criterio: "até 3 mm", resultado: "conforme" as const, observacao: "" },
    { descricao: "Junta", criterio: "10 a 15 mm", resultado: "nao_conforme" as const, observacao: "18 mm" },
  ],
  observacoes: "",
  inspecionadoEm: "2026-11-27T13:00:00.000Z",
};

describe("assinatura das FVS no aparelho", () => {
  it("calcula o mesmo SHA-256 canônico do servidor (vetor de mod-construtora/app-campo-inspecoes.test.ts)", async () => {
    const assinatura = { nome: "Inspetor Sintético", registro: null, assinadoEm: "2026-11-27T13:05:00.000Z" };
    expect(await hashRegistroCampo({ tipo: "fvs", conteudo, assinatura })).toBe(
      "addf2305dfc85672be7e2f8529801f3120a7dcce0041e432e59bb6dc9ef2231a",
    );
  });

  it("ordena as chaves e exige o nome de quem assina", async () => {
    expect(jsonCanonico({ b: 1, a: { d: 2, c: 3 } })).toBe('{"a":{"c":3,"d":2},"b":1}');
    await expect(assinarRegistro("fvs", conteudo, " ", null)).rejects.toThrow();
    const r = await assinarRegistro("fvs", conteudo, " Inspetor Sintético ", "", new Date("2026-11-27T13:05:00.000Z"));
    expect(r.assinatura).toEqual({
      nome: "Inspetor Sintético",
      registro: null,
      assinadoEm: "2026-11-27T13:05:00.000Z",
      sha256: "addf2305dfc85672be7e2f8529801f3120a7dcce0041e432e59bb6dc9ef2231a",
    });
  });
});

import { describe, expect, it } from "vitest";
import { FonteListaPorDocumento } from "./fontes-listas-documento.ts";

const T = "00000000-0000-4000-8000-000000000001";
const P = "00000000-0000-4000-8000-000000000021";
const CPF = "52998224725"; // dígitos válidos de exemplo; não é de cliente.

describe("listas públicas por documento", () => {
  const fonte = (vigenteAte: string | null) =>
    new FonteListaPorDocumento("tcu_inabilitados", "Inabilitados do TCU", {
      cliente: {
        async obter() {
          return {
            atualizadaEm: "2026-11-25",
            registros: [{ documento: "529.982.247-25", referencia: "TC 000.000/2020-0", vigenteAte }],
          };
        },
      },
      dados: async () => ({ tipo: "PF", nome: "Pessoa Fictícia", documento: CPF, nascimento: null }),
      agora: () => new Date("2026-11-25T12:00:00Z"),
    });
  it("encontra pelo CPF e traz a referência", async () => {
    const r = (await fonte("2030-01-01").consultar(T, P)).resumo;
    expect(r).toMatchObject({ correspondencias: 1, referencias: "TC 000.000/2020-0", vigenteAte: "2030-01-01" });
  });
  it("sanção vencida não conta", async () => {
    expect((await fonte("2025-01-01").consultar(T, P)).resumo).toMatchObject({ correspondencias: 0 });
  });
});

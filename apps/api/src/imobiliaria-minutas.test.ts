import { describe, expect, it } from "vitest";
import { aplicarRevisaoIa, textoFinalMinuta } from "./imobiliaria-minutas.ts";

const clausula = (numero: number, texto: string) => ({
  numero,
  titulo: `Cláusula ${numero}`,
  texto,
  exige: [] as string[],
  obrigatoria: false,
});

describe("minutas com revisão por IA", () => {
  it("resposta do modelo com itens inválidos e justificativas fora de lista não derruba a revisão", () => {
    const base = [clausula(1, "Texto original da cláusula.")];
    const r = aplicarRevisaoIa(
      base as never,
      JSON.stringify({
        clausulas: [null, 7, { numero: 1, texto: "Texto ajustado da cláusula." }],
        justificativas: "ok",
      }),
    );
    expect(r?.ajustadas).toBe(1);
    expect(r?.justificativas).toEqual([]);
  });

  it("nome de uma parte que contém o marcador da outra não é substituído de novo", () => {
    const texto = textoFinalMinuta(
      {
        tipoMinuta: "locacao_residencial",
        locadorOuVendedor: "Ana [LOCATARIO]",
        locatarioOuComprador: "Bruno",
      } as never,
      "CONTRATO",
      [clausula(1, "[LOCADOR] aluga a [LOCATARIO].")] as never,
    );
    expect(texto).toContain("Ana [LOCATARIO] aluga a Bruno.");
  });
});

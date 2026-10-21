import { describe, expect, it } from "vitest";
import { consolidar } from "./consolidacao.ts";

describe("consolidação do grupo", () => {
  const linhas = [
    { empresaId: "otica", receita: 742, custos: 398 },
    { empresaId: "imobiliaria", receita: 618, custos: 214 },
    { empresaId: "empreiteira", receita: 2930, custos: 2165 },
  ];

  it("elimina operações entre empresas sem mudar a margem do grupo", () => {
    const r = consolidar(linhas, [
      { id: "op1", de: "imobiliaria", para: "empreiteira", valor: 91.8, descricao: "comissão de venda" },
      { id: "op2", de: "imobiliaria", para: "otica", valor: 9.8, descricao: "aluguel da loja" },
    ]);
    const somaMargens = 344 + 404 + 765;
    expect(r.grupo.receita).toBeCloseTo(4290 - 101.6);
    expect(r.grupo.margem).toBeCloseTo(somaMargens);
    expect(r.eliminacoes.operacoes).toEqual(["op1", "op2"]);
  });

  it("deixa pendente operação com empresa fora do período", () => {
    const r = consolidar(linhas, [{ id: "op3", de: "imobiliaria", para: "loteadora", valor: 10, descricao: "x" }]);
    expect(r.pendentes).toHaveLength(1);
    expect(r.grupo.receita).toBe(4290);
  });

  it("recusa operação de uma empresa com ela mesma", () => {
    expect(() => consolidar(linhas, [{ id: "op4", de: "otica", para: "otica", valor: 1, descricao: "x" }])).toThrow();
  });
});

import { describe, expect, it } from "vitest";
import { preAnalisarCompra } from "./pre-analise.ts";

const base = {
  entrada: 100000,
  rendaMensal: 20000,
  compromissosMensais: 1000,
  prazoMeses: 360,
  taxaAnual: 10,
  sistema: "sac" as const,
  capacidadeCivilDeclarada: true,
};
const politica = { entradaMinimaPct: 20, prazoMaximoMeses: 420 };
describe("triagem explicável de compra", () => {
  it("enquadra apenas preliminarmente e identifica suas premissas", () => {
    const r = preAnalisarCompra(400000, base, politica);
    expect(r.situacao).toBe("enquadramento_preliminar");
    expect(r.aprovacaoBancaria).toBe(false);
    expect(r.premissas.limiteComprometimentoPct).toBe(30);
    expect(r.parcelaDisponivel).toBe(5000);
  });
  it("inclui compromissos existentes, sem aprovar só pela renda bruta", () => {
    const r = preAnalisarCompra(400000, { ...base, compromissosMensais: 5900 }, politica);
    expect(r.situacao).toBe("ajustes_necessarios");
    expect(r.criterios.find((c) => c.chave === "capacidade")?.atendido).toBe(false);
  });
  it("usa a entrada e prazo da política interna, sem chamar isso de regra bancária", () => {
    const r = preAnalisarCompra(
      400000,
      { ...base, entrada: 10000, prazoMeses: 420 },
      { ...politica, prazoMaximoMeses: 360 },
    );
    expect(r.criterios.filter((c) => !c.atendido).map((c) => c.chave)).toEqual(["entrada", "prazo"]);
  });
  it("exige capacidade civil declarada e mantém documentos como pendência", () => {
    const r = preAnalisarCompra(400000, { ...base, capacidadeCivilDeclarada: false }, politica);
    expect(r.situacao).toBe("ajustes_necessarios");
    expect(r.pendencias).toContain("Conferir identidade, capacidade civil e documentação dos proponentes.");
  });
  it("recusa números inválidos e entrada que cobre o imóvel", () => {
    for (const entrada of [-1, 400000, Number.NaN])
      expect(() => preAnalisarCompra(400000, { ...base, entrada }, politica)).toThrow();
    expect(() => preAnalisarCompra(400000, { ...base, rendaMensal: 0 }, politica)).toThrow();
  });
});

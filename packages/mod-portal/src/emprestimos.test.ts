import { describe, expect, it } from "vitest";
import { analisarEmprestimo } from "./emprestimos.ts";

const base = {
  modalidade: "emprestimo_pessoal" as const,
  solicitadoCentavos: 1200000,
  custosFinanciadosCentavos: 0,
  taxaMensal: 0,
  prazoMeses: 12,
  rendaCentavos: 1000000,
  compromissosCentavos: 0,
  limiteComprometimento: 30,
};
describe("Empréstimos", () => {
  it("calcula juros zero sem custos ocultos e separa taxa de CET", () => {
    const r = analisarEmprestimo(base);
    expect(r.parcelaCentavos).toBe(100000);
    expect(r.totalParcelasCentavos).toBe(1200000);
    expect(r.taxaAnualEquivalente).toBe(0);
    expect(r.concessaoAutomatica).toBe(false);
  });
  it("capitaliza custos explicitamente e calcula Price com juros mensais", () => {
    const r = analisarEmprestimo({ ...base, custosFinanciadosCentavos: 12000, taxaMensal: 2 });
    expect(r.principalCentavos).toBe(1212000);
    expect(r.parcelaCentavos).toBeGreaterThan(101000);
    expect(r.taxaAnualEquivalente).toBeCloseTo(26.824179, 5);
    expect(r.totalParcelasCentavos).toBe(r.parcelaCentavos * 12);
  });
  it("explica insuficiência de margem e estressa sem conceder ou recusar", () => {
    const r = analisarEmprestimo({ ...base, rendaCentavos: 200000, compromissosCentavos: 60000 });
    expect(r.folgaCentavos).toBe(-100000);
    expect(r.rendaNecessariaCentavos).toBe(533334);
    expect(r.cenarios).toHaveLength(3);
    expect(r.concessaoAutomatica).toBe(false);
  });
  it("consignado exige margem confirmada e nunca aprova pelo cálculo", () => {
    expect(analisarEmprestimo({ ...base, modalidade: "consignado" }).avisos.join(" ")).toContain("margem consignável");
  });
  it.each([
    { taxaMensal: -1 },
    { prazoMeses: 0 },
    { prazoMeses: 601 },
    { solicitadoCentavos: 0 },
    { rendaCentavos: 0 },
    { cpf: "proibido" },
    { taxaMensal: NaN },
  ])("recusa entrada inválida %j", (mudanca) => {
    expect(() => analisarEmprestimo({ ...base, ...mudanca })).toThrow();
  });
});

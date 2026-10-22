import { describe, expect, it } from "vitest";
import type { DossieCredito } from "./credito.ts";
import { analisarCredito, entradaAnaliseCredito, planoDossie } from "./inteligencia-credito.ts";

const base = {
  valorBemCentavos: 30000000,
  entradaCentavos: 6000000,
  rendaCentavos: 1000000,
  compromissosCentavos: 100000,
  limiteComprometimento: 30,
  taxaAnual: 10,
  prazoMeses: 360,
  custosIniciaisCentavos: 1200000,
  quedaRendaPercentual: 20,
  aumentoTaxaPontos: 2,
};
describe("Inteligência explicável de crédito", () => {
  it("calcula juros zero sem singularidade e inclui compromissos existentes", () => {
    const r = analisarCredito({ ...base, taxaAnual: 0 });
    expect(r.alternativas[0]!.primeiraParcelaCentavos).toBe(66667);
    expect(r.alternativas[1]!.totalJurosCentavos).toBe(0);
    expect(r.alternativas[0]!.folgaCentavos).toBe(133333);
    expect(r.desembolsoInicialCentavos).toBe(7200000);
  });
  it("recomenda entrada suficiente e renda calculada sem prometer aprovação", () => {
    const r = analisarCredito({ ...base, rendaCentavos: 500000 });
    for (const a of r.alternativas) {
      expect(a.entradaAdicionalCentavos).toBeGreaterThan(0);
      const ajustado = analisarCredito({
        ...base,
        rendaCentavos: 500000,
        entradaCentavos: base.entradaCentavos + a.entradaAdicionalCentavos,
      });
      expect(ajustado.alternativas.find((x) => x.sistema === a.sistema)!.folgaCentavos).toBeGreaterThanOrEqual(0);
      const renda = analisarCredito({ ...base, rendaCentavos: a.rendaNecessariaCentavos });
      expect(renda.alternativas.find((x) => x.sistema === a.sistema)!.folgaCentavos).toBeGreaterThanOrEqual(0);
    }
    expect(r.limites.join(" ")).toContain("concessão");
  });
  it("aumentar entrada reduz juros e prestação; Price não ganha etiqueta de melhor banco", () => {
    const r = analisarCredito(base),
      maior = analisarCredito({ ...base, entradaCentavos: 12000000 });
    expect(r.alternativas[1]!.primeiraParcelaCentavos).toBeLessThan(r.alternativas[0]!.primeiraParcelaCentavos);
    expect(r.alternativas[1]!.totalJurosCentavos).toBeGreaterThan(r.alternativas[0]!.totalJurosCentavos);
    expect(maior.alternativas[0]!.primeiraParcelaCentavos).toBeLessThan(r.alternativas[0]!.primeiraParcelaCentavos);
  });
  it("aplica estresse separadamente, preserva entrada e identifica falta de margem", () => {
    const r = analisarCredito(base);
    expect(r.cenarios).toHaveLength(3);
    expect(r.cenarios[1]!.rendaCentavos).toBe(800000);
    expect(r.cenarios[2]!.taxaAnual).toBe(12);
    expect(r.cenarios[1]!.alternativas[0]!.folgaCentavos).toBeLessThan(r.cenarios[0]!.alternativas[0]!.folgaCentavos);
    expect(r.cenarios[2]!.alternativas[0]!.primeiraParcelaCentavos).toBeGreaterThan(
      r.cenarios[0]!.alternativas[0]!.primeiraParcelaCentavos,
    );
  });
  it("não recomenda financiar quando os compromissos esgotam todo orçamento", () => {
    const r = analisarCredito({ ...base, compromissosCentavos: 400000 });
    expect(r.orcamentoParcelaCentavos).toBe(0);
    expect(r.alternativas[0]!.financiamentoMaximoCentavos).toBe(0);
    expect(r.alternativas[0]!.entradaAdicionalCentavos).toBe(24000000);
  });
  it.each([
    { entradaCentavos: 30000000 },
    { rendaCentavos: 0 },
    { prazoMeses: 0 },
    { taxaAnual: Number.NaN },
    { limiteComprometimento: 0 },
    { rendaCentavos: 0.5 },
    { aumentoTaxaPontos: 31 },
    { entradaCentavos: -1 },
  ])("recusa entradas inconsistentes %j", (valor) => {
    expect(entradaAnaliseCredito.safeParse({ ...base, ...valor }).success).toBe(false);
  });
  it("não limita silenciosamente a taxa de estresse nem permite dados pessoais inesperados", () => {
    const r = analisarCredito({ ...base, taxaAnual: 40 });
    expect(r.cenarios[2]!.taxaAnual).toBe(42);
    expect(entradaAnaliseCredito.safeParse({ ...base, cpf: "dado-nao-permitido" }).success).toBe(false);
  });
  it("renda de um centavo não produz infinito no cenário de queda", () => {
    const r = analisarCredito({ ...base, rendaCentavos: 1, quedaRendaPercentual: 80 });
    expect(r.cenarios[1]!.rendaCentavos).toBe(0);
    expect(r.cenarios[1]!.alternativas[0]!.comprometimentoPercentual).toBeNull();
    expect(JSON.stringify(r)).not.toContain("Infinity");
  });
  it("plano prioriza prazo e documentos; dispensa não vira prova; encerrado não reabre", () => {
    const d = {
      situacao: "documentacao",
      prazo: "2026-10-01",
      documentos: [
        { tipo: "renda", situacao: "pendente" },
        { tipo: "imovel", situacao: "dispensado" },
      ],
    } as DossieCredito;
    const p = planoDossie(d, "2026-10-22");
    expect(p.acoes[0]!.codigo).toBe("prazo");
    expect(p.acoes.some((x) => x.codigo === "documento_renda")).toBe(true);
    expect(p.acoes.some((x) => x.codigo === "dispensa_imovel")).toBe(true);
    expect(p.prontidaoDocumental).toBe(0);
    expect(planoDossie({ ...d, situacao: "cancelada" }, "2026-10-22").acoes).toEqual([]);
  });
});

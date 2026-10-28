import { describe, expect, it } from "vitest";
import { compararInstituicoes } from "./comparacao-instituicoes.ts";

const d = {
  produto: "imobiliario",
  valorBemCentavos: 30000000,
  entradaCentavos: 6000000,
  rendaCentavos: 1000000,
  compromissosCentavos: 100000,
  limiteComprometimento: 30,
};
const referencia = {
  modalidade: "imobiliario_prefixado",
  inicio: "2026-10-01",
  fim: "2026-10-07",
  consultadaEm: "2026-10-28T12:00:00Z",
  fonte: "https://olinda.bcb.gov.br/olinda/servico/taxaJuros/versao/v2/odata/",
  instituicoes: [
    { cnpjBase: "00000001", instituicao: "Banco fictício A", taxaMensal: 0.8, taxaAnual: 10.03 },
    { cnpjBase: "00000002", instituicao: "Banco fictício B", taxaMensal: 1, taxaAnual: 12.68 },
  ],
};
const op = { prazoMeses: 360, sistema: "sac" as const, instituicoes: ["00000001", "00000002"] };
const agora = new Date("2026-10-28T12:00:00Z");
describe("comparação automática de instituições", () => {
  it("calcula parcelas e capacidade, sem transformar referência em concessão", () => {
    const r = compararInstituicoes(d, referencia, op, agora);
    expect(r.cenarios).toHaveLength(2);
    expect(r.cenarios[0]!.primeiraParcelaCentavos).toBeLessThan(r.cenarios[1]!.primeiraParcelaCentavos);
    expect(r.cenarios.every((c) => c.aprovacaoBancaria === false && c.cetAnual === null)).toBe(true);
    expect(r.cenarios[0]!.totalEstimadoCentavos).toBeGreaterThan(24000000);
    expect(r.envioExterno).toBe(false);
  });
  it("não usa aquisição como referência de home equity e não inventa instituição", () => {
    expect(() => compararInstituicoes({ ...d, produto: "home_equity" }, referencia, op, agora)).toThrow(/modalidade/i);
    expect(() => compararInstituicoes(d, referencia, { ...op, instituicoes: ["ausente"] }, agora)).toThrow(
      /instituição/i,
    );
  });
  it("recusa fonte defasada ou com período futuro", () => {
    expect(() => compararInstituicoes(d, { ...referencia, fim: "2026-01-01" }, op, agora)).toThrow();
    expect(() => compararInstituicoes(d, { ...referencia, fim: "2027-01-01" }, op, agora)).toThrow();
  });
  it("simula pessoal pela taxa mensal e recusa uma modalidade diferente", () => {
    const pessoal = { ...d, produto: "emprestimo_pessoal", entradaCentavos: 0, valorBemCentavos: 1000000 };
    const r = compararInstituicoes(
      pessoal,
      { ...referencia, modalidade: "pessoal" },
      { ...op, prazoMeses: 12, sistema: "price" },
      agora,
    );
    expect(r.cenarios[0]!.primeiraParcelaCentavos).toBe(r.cenarios[0]!.ultimaParcelaCentavos);
    expect(() => compararInstituicoes(pessoal, referencia, op, agora)).toThrow(/modalidade/i);
  });
});

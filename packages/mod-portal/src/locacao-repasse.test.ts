import { expect, it } from "vitest";
import { dadosLocacao } from "./locacao-cadastro.ts";
import { simularRepasseLocacao } from "./locacao-repasse.ts";

const a = "00000000-0000-4000-8000-000000000001";
const b = "00000000-0000-4000-8000-000000000002";
const contrato = dadosLocacao.parse({
  referencia: "Fictício",
  taxaAdmTipo: "percentual",
  taxaAdmValor: 1000,
  taxaPrimeiraLocacaoCentavos: 500,
  partes: [
    { pessoaId: a, papel: "locador", percentualRepasse: 5000 },
    { pessoaId: b, papel: "locador", percentualRepasse: 5000 },
  ],
});
const entrada = { recebidoCentavos: 10001, despesasCentavos: 0, primeiraLocacao: false };
it("conserva centavos e distribui resto independentemente da ordem dos proprietários", () => {
  const r = simularRepasseLocacao(contrato, entrada);
  expect(r.administracaoCentavos).toBe(1000);
  expect(r.liquidoCentavos).toBe(9001);
  expect(r.proprietarios).toEqual([
    { id: a, valorCentavos: 4501 },
    { id: b, valorCentavos: 4500 },
  ]);
  expect(simularRepasseLocacao({ ...contrato, partes: [...contrato.partes].reverse() }, entrada)).toEqual(r);
  expect(r.modo).toBe("simulacao");
});
it("discrimina taxa fixa, primeira locação e despesas sem emitir pagamento", () => {
  const r = simularRepasseLocacao(
    { ...contrato, taxaAdmTipo: "fixa", taxaAdmValor: 200 },
    { ...entrada, primeiraLocacao: true, despesasCentavos: 301 },
  );
  expect(r).toMatchObject({
    administracaoCentavos: 200,
    primeiraLocacaoCentavos: 500,
    despesasCentavos: 301,
    liquidoCentavos: 9000,
  });
});
it("bloqueia hipóteses ausentes, rateio incompleto, deduções excedentes e valores inválidos", () => {
  expect(() => simularRepasseLocacao({ ...contrato, taxaAdmValor: null }, entrada)).toThrow(/taxa/i);
  expect(() =>
    simularRepasseLocacao({ ...contrato, taxaPrimeiraLocacaoCentavos: null }, { ...entrada, primeiraLocacao: true }),
  ).toThrow(/primeira/i);
  expect(() => simularRepasseLocacao({ ...contrato, partes: [contrato.partes[0]!] }, entrada)).toThrow();
  expect(() => simularRepasseLocacao(contrato, { ...entrada, despesasCentavos: 10000 })).toThrow(/Deduções/);
  for (const valor of [-1, 0.5, Number.NaN, Number.MAX_SAFE_INTEGER])
    expect(() => simularRepasseLocacao(contrato, { ...entrada, recebidoCentavos: valor })).toThrow();
});
it("calcula limite de valores sem multiplicação insegura e permite saldo zero", () => {
  const r = simularRepasseLocacao(contrato, { ...entrada, recebidoCentavos: 1_000_000_000_000 });
  expect(r.proprietarios.reduce((s, p) => s + p.valorCentavos, 0)).toBe(r.liquidoCentavos);
  expect(
    simularRepasseLocacao({ ...contrato, taxaAdmValor: 0 }, { ...entrada, recebidoCentavos: 0 }).liquidoCentavos,
  ).toBe(0);
});

import { expect, it } from "vitest";
import { priorizarEvidencias } from "./prioridades.ts";

it("ordena urgências com motivos e diferencia ausência de dados", () => {
  const financeiro = priorizarEvidencias("financeiro", {
    cobrancasAbertas: 3,
    valorAbertoCentavos: 30000,
    cobrancasVencidas: 2,
    valorVencidoCentavos: 15000,
    dossies: 1,
    dossiesEmRevisao: 1,
    documentosPendentes: 4,
  });
  expect(financeiro).toMatchObject({ estado: "urgente", ordem: 100 });
  expect(financeiro.motivos.join(" ")).toContain("2 cobranças vencidas");
  expect(
    priorizarEvidencias("obras", {
      obras: 0,
      planejadas: 0,
      emAndamento: 0,
      paralisadas: 0,
      prazosVencidos: 0,
      concluidas: 0,
    }).estado,
  ).toBe("ausente");
  expect(
    priorizarEvidencias("otica", {
      itensEstoque: 2,
      itensEmFalta: 1,
      itensParaRepor: 1,
      itensParados: 0,
      valorParadoCentavos: 0,
      transferenciasSugeridas: 0,
    }).ordem,
  ).toBe(85);
});
it("falha de fonte e prazo vencido pedem revisão sem prometer resultado", () => {
  const mercado = priorizarEvidencias("mercado", {
    anuncios: 12,
    referenciasExternas: 3,
    sinaisParaRevisao: 2,
    fontesComFalha: 1,
    semComparaveis: 4,
  });
  expect(mercado).toMatchObject({ estado: "atencao", ordem: 75 });
  const obra = priorizarEvidencias("obras", {
    obras: 2,
    planejadas: 0,
    emAndamento: 2,
    paralisadas: 0,
    prazosVencidos: 1,
    concluidas: 0,
  });
  expect(obra.motivos.join(" ")).toContain("não comprova atraso físico");
  expect(() => priorizarEvidencias("mercado", { anuncios: -1 })).toThrow();
});

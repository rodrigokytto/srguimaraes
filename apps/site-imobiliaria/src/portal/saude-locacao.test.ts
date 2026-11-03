import { expect, it } from "vitest";
import { resumirSaudeLocacao } from "./saude-locacao";

it("separa mensalidades internas de boletos e não apresenta ausência de integração como zero falhas", () => {
  const r = resumirSaudeLocacao([
    {
      chave: "locacao:contrato:2026-01",
      natureza: "receber",
      situacao: "paga",
      valorCentavos: 10000,
      saldoCentavos: 0,
    },
    {
      chave: "locacao:contrato:2026-02",
      natureza: "receber",
      situacao: "parcial",
      valorCentavos: 10000,
      saldoCentavos: 5000,
    },
    {
      chave: "locacao:contrato:2026-03",
      natureza: "receber",
      situacao: "vencida",
      valorCentavos: 10000,
      saldoCentavos: 10000,
    },
    {
      chave: "locacao:contrato:2026-04",
      natureza: "receber",
      situacao: "cancelada",
      valorCentavos: 10000,
      saldoCentavos: 0,
    },
    { natureza: "repasse", situacao: "aberta", valorCentavos: 90000, saldoCentavos: 90000 },
    { natureza: "receber", situacao: "aberta", valorCentavos: 90000, saldoCentavos: 90000 },
  ]);
  expect(r).toEqual({
    mensalidades: 4,
    liquidadas: 1,
    parciais: 1,
    vencidas: 1,
    canceladas: 1,
    saldoInternoCentavos: 15000,
  });
  expect(r).not.toHaveProperty("boletosEmitidos");
  expect(r).not.toHaveProperty("falhasWebhook");
});
it("base vazia não inventa recebimentos nem pendências financeiras", () => {
  expect(resumirSaudeLocacao([])).toMatchObject({ mensalidades: 0, liquidadas: 0, saldoInternoCentavos: 0 });
});

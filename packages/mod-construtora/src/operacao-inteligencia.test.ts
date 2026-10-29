import { expect, it } from "vitest";
import { resumirOperacao } from "./operacao-inteligencia.ts";

it("separa orçamento aprovado, recebimentos documentados, pedidos e medições sem inferir lucro", () => {
  const r = resumirOperacao(
    [{ id: "a" }, { id: "b" }],
    [
      { obraId: "a", versao: 1, status: "substituido", custoDiretoCentavos: 10 },
      { obraId: "a", versao: 2, status: "aprovado", custoDiretoCentavos: 100 },
      { obraId: "a", versao: 3, status: "rascunho", custoDiretoCentavos: 999 },
    ],
    [
      { obraId: "a", status: "recebido", valorCentavos: 30, documento: {} },
      { obraId: "a", status: "recebido", valorCentavos: 5, documento: null },
      { obraId: "a", status: "pedido", valorCentavos: 40, documento: null },
      { obraId: "a", status: "cancelado", valorCentavos: 100, documento: {} },
    ],
    [
      { obraId: "a", status: "aprovada", valorCentavos: 20 },
      { obraId: "a", status: "paga", valorCentavos: 10 },
      { obraId: "a", status: "rascunho", valorCentavos: 999 },
    ],
  );
  expect(r[0]).toMatchObject({
    orcamentoCentavos: 100,
    recebidoDocumentadoCentavos: 30,
    pedidosCentavos: 40,
    medidoAprovadoCentavos: 30,
    recebimentosSemDocumento: 1,
    consumoOrcamentoPct: 30,
  });
  expect(r[1]?.orcamentoCentavos).toBeNull();
  expect(r[1]?.consumoOrcamentoPct).toBeNull();
});

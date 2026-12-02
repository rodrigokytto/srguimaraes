import { describe, expect, it } from "vitest";
import { avaliarCompraNoOrcamento, controleOrcamentario } from "./controle-orcamentario.js";

const etapas = [
  { id: "e1", nome: "Fundação", totalCentavos: 100_000 },
  { id: "e2", nome: "Estrutura", totalCentavos: 200_000 },
];
const compra = (etapaId: string, valorCentavos: number, status: "pedido" | "recebido" | "cancelado") => ({
  etapaId,
  valorCentavos,
  status,
});

describe("controle orçamentário por etapa", () => {
  it("separa comprometido (pedido) de realizado (recebido) e ignora cancelado", () => {
    const r = controleOrcamentario(
      etapas,
      [compra("e1", 30_000, "pedido"), compra("e1", 50_000, "recebido"), compra("e1", 90_000, "cancelado")],
      { alertaPct: 90 },
    );
    expect(r[0]).toMatchObject({
      etapaId: "e1",
      orcadoCentavos: 100_000,
      comprometidoCentavos: 30_000,
      realizadoCentavos: 50_000,
      saldoCentavos: 20_000,
      consumoPct: 80,
      situacao: "ok",
    });
    expect(r[1]).toMatchObject({
      comprometidoCentavos: 0,
      realizadoCentavos: 0,
      saldoCentavos: 200_000,
      situacao: "ok",
    });
  });

  it("alerta ao passar do limite configurado e marca estouro acima de 100%", () => {
    expect(controleOrcamentario(etapas, [compra("e1", 90_000, "pedido")], { alertaPct: 90 })[0]?.situacao).toBe(
      "alerta",
    );
    const estourada = controleOrcamentario(etapas, [compra("e1", 100_001, "recebido")], { alertaPct: 90 })[0];
    expect(estourada?.situacao).toBe("estourado");
    expect(estourada?.saldoCentavos).toBe(-1);
  });

  it("etapa sem orçamento (zero) com gasto conta como estouro", () => {
    const r = controleOrcamentario([{ id: "e3", nome: "Extra", totalCentavos: 0 }], [compra("e3", 10, "pedido")], {
      alertaPct: 90,
    });
    expect(r[0]).toMatchObject({ consumoPct: null, situacao: "estourado" });
  });

  it("avalia a compra nova antes de gravar: passa, alerta, ou bloqueia sem justificativa", () => {
    const atuais = [compra("e1", 80_000, "recebido")];
    expect(
      avaliarCompraNoOrcamento(etapas, atuais, "e1", 5_000, { alertaPct: 90, bloquearEstouro: true }),
    ).toMatchObject({
      situacao: "ok",
      bloqueia: false,
    });
    expect(
      avaliarCompraNoOrcamento(etapas, atuais, "e1", 15_000, { alertaPct: 90, bloquearEstouro: true }),
    ).toMatchObject({
      situacao: "alerta",
      bloqueia: false,
      consumoPct: 95,
    });
    expect(
      avaliarCompraNoOrcamento(etapas, atuais, "e1", 25_000, { alertaPct: 90, bloquearEstouro: true }),
    ).toMatchObject({
      situacao: "estourado",
      bloqueia: true,
      excedenteCentavos: 5_000,
    });
    expect(
      avaliarCompraNoOrcamento(etapas, atuais, "e1", 25_000, { alertaPct: 90, bloquearEstouro: false }).bloqueia,
    ).toBe(false);
  });
});

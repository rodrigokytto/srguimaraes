import { describe, expect, it } from "vitest";
import { correspondeOferta, type OfertaComparavel } from "./correspondencias.ts";

const agora = new Date("2026-10-22T15:00:00Z");
const oferta: OfertaComparavel = {
  id: "fonte:123",
  origem: "leiloes",
  versao: "v1",
  cidade: "Tangará da Serra",
  tipo: "casa",
  operacao: "venda",
  preco: 300000,
  observadoEm: "2026-10-21T12:00:00Z",
  disponivel: true,
};
describe("Correspondência verificável de oferta externa", () => {
  it("compara cidade e orçamento sem confundir leilão, locação e venda", () => {
    expect(
      correspondeOferta(
        { cidade: "Tangara da Serra", finalidade: "venda", tipos: ["casa"], precoMax: 300000 },
        oferta,
        agora,
      ),
    ).toBe(true);
    expect(correspondeOferta({ finalidade: "aluguel" }, oferta, agora)).toBe(false);
    expect(correspondeOferta({ finalidade: "venda" }, { ...oferta, operacao: "leilao" }, agora)).toBe(false);
    expect(correspondeOferta({ precoMax: 299999 }, oferta, agora)).toBe(false);
  });
  it("não presume atributos ausentes, disponibilidade ou evidência atual", () => {
    expect(correspondeOferta({ quartosMin: 2 }, oferta, agora)).toBe(false);
    expect(correspondeOferta({ aceitaFinanciamento: true }, oferta, agora)).toBe(false);
    expect(correspondeOferta({ caracteristicas: ["piscina"] }, oferta, agora)).toBe(false);
    expect(correspondeOferta({}, { ...oferta, observadoEm: "2026-09-01T12:00:00Z" }, agora)).toBe(false);
    expect(correspondeOferta({}, { ...oferta, disponivel: false }, agora)).toBe(false);
    expect(correspondeOferta({}, { ...oferta, observadoEm: "2026-10-23T12:00:00Z" }, agora)).toBe(false);
  });
});

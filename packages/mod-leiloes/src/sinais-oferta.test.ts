import { describe, expect, it } from "vitest";
import { sinaisOferta } from "./sinais-oferta.ts";

const agora = new Date("2026-10-31T12:00:00Z");
const contexto = { operacao: "venda" as const, tipo: "casa" as const, area: 100, baseArea: "construida" as const };
const a = {
  preco: 180000,
  primeiraVezEm: "2026-10-01T12:00:00Z",
  historico: [
    { em: "2026-10-01T12:00:00Z", preco: 200000, ...contexto },
    { em: "2026-10-30T12:00:00Z", preco: 180000, ...contexto },
  ],
};
describe("sinais de ofertas observadas", () => {
  it("mede acompanhamento e mudança apenas de preços pedidos compatíveis", () => {
    expect(sinaisOferta(a, agora)).toMatchObject({
      diasAcompanhados: 30,
      mudanca: { variacaoPct: -10, anterior: 200000, atual: 180000 },
    });
  });
  it("não calcula variação para histórico legado ou mudança de finalidade, área ou preço atual", () => {
    expect(
      sinaisOferta({ ...a, historico: a.historico.map(({ em, preco }) => ({ em, preco })) }, agora).mudanca,
    ).toBeNull();
    for (const alteracao of [
      { operacao: "locacao" as const },
      { area: 110 },
      { baseArea: "terreno" as const },
      { tipo: "terreno" as const },
    ]) {
      expect(
        sinaisOferta({ ...a, historico: [a.historico[0]!, { ...a.historico[1]!, ...alteracao }] }, agora).mudanca,
      ).toBeNull();
    }
    expect(sinaisOferta({ ...a, preco: 190000 }, agora).mudanca).toBeNull();
  });
  it("não inventa idade futura e ignora preço ou data inválidos", () => {
    expect(
      sinaisOferta(
        {
          ...a,
          primeiraVezEm: "2027-01-01",
          historico: [
            { em: "inválido", preco: 1 },
            { em: "2027-01-01", preco: 1 },
            { em: a.historico[0]!.em, preco: 0 },
          ],
        },
        agora,
      ),
    ).toMatchObject({ diasAcompanhados: null, mudanca: null, historico: [] });
  });
});

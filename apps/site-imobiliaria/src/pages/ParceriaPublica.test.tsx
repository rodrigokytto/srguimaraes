import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CondicoesConvite } from "./ParceriaPublica";

describe("Aceite de parceria", () => {
  it("mostra split, comissão e validade do convite", () => {
    const html = renderToStaticMarkup(
      <CondicoesConvite
        convite={{
          nomeImobiliaria: "Imobiliária Parceira Teste",
          creci: "J-0000",
          percentualComissaoPadrao: 6,
          splitCaptadorPct: 60,
          splitParceiraPct: 40,
          validoAte: "2026-12-12T12:00:00.000Z",
        }}
      />,
    );
    expect(html).toContain("Imobiliária Parceira Teste");
    expect(html).toContain("6% do valor da transação");
    expect(html).toContain("60% para a imobiliária captadora");
    expect(html).toContain("40% para a parceira");
    expect(html).toContain("12/12/2026");
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ExplicacaoPrecoModelo } from "./ExplicacaoPrecoModelo";

const AVISO = "Baseado em preços anunciados, não em transações. Não é laudo de avaliação (NBR 14653).";

describe("ExplicacaoPrecoModelo", () => {
  it("mostra modelo hedônico com faixa de 80%, R², n, pesos e o aviso", () => {
    const html = renderToStaticMarkup(
      <ExplicacaoPrecoModelo
        metodo="Regressão hedônica do log do m²"
        modelo={{
          r2: 0.71,
          amostra: 23,
          faixa80: { min: 410_000, max: 560_000 },
          coeficientes: [{ variavel: "suites", efeitoPct: 8.2, texto: "cada suíte a mais" }],
        }}
        observacaoModelo={null}
        aviso={AVISO}
      />,
    );
    expect(html).toContain("hedônico");
    expect(html).toContain("Faixa de 80%");
    expect(html).toMatch(/R².*0,71/);
    expect(html).toContain("23");
    expect(html).toContain("+8,2%");
    expect(html).toContain("cada suíte a mais");
    expect(html).toContain("não em transações");
  });

  it("sem modelo mostra a observação e mantém o aviso", () => {
    const html = renderToStaticMarkup(
      <ExplicacaoPrecoModelo
        metodo="Mediana de preços anunciados"
        modelo={null}
        observacaoModelo="Amostra insuficiente para o modelo hedônico; usada a mediana do m²."
        aviso={AVISO}
      />,
    );
    expect(html).toContain("mediana do m²");
    expect(html).toContain("Amostra insuficiente");
    expect(html).not.toContain("Faixa de 80%");
    expect(html).toContain("não em transações");
  });
});

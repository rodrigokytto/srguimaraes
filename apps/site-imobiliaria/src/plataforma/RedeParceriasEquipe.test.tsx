import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MetricasRede } from "./RedeParceriasEquipe";

describe("Rede de parcerias da equipe", () => {
  it("sem indicação não inventa taxa de conversão", () => {
    const html = renderToStaticMarkup(
      <MetricasRede
        m={{
          parceirasAtivas: 0,
          convitesPendentes: 1,
          totalIndicacoes: 0,
          totalFechadas: 0,
          taxaConversaoPct: null,
          totalRepassesPendentesCentavos: 0,
        }}
      />,
    );
    expect(html).toContain("sem indicações");
    expect(html).toContain("<strong>1</strong> convites pendentes");
  });

  it("mostra a conversão e os repasses calculados pelo servidor", () => {
    const html = renderToStaticMarkup(
      <MetricasRede
        m={{
          parceirasAtivas: 2,
          convitesPendentes: 0,
          totalIndicacoes: 4,
          totalFechadas: 1,
          taxaConversaoPct: 25,
          totalRepassesPendentesCentavos: 1_200_000,
        }}
      />,
    );
    expect(html).toContain("25%");
    expect(html).toMatch(/R\$\s12\.000,00/);
  });
});

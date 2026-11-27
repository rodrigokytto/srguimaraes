import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import EstudioVideos from "./EstudioVideos";

describe("EstudioVideos - Estúdio de Vídeos e Renders 3D", () => {
  it("renderiza a interface completa sem erros de ícones ou FileText", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/plataforma/estudio-videos"]}>
        <EstudioVideos />
      </MemoryRouter>,
    );

    expect(html).toContain("Seu projeto, em movimento.");
    expect(html).toMatch(/Crie filmes com a identidade da (Casa Nova|Gama)/);
  });

  it("renderiza com projeto selecionado por query param sem quebrar", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/plataforma/estudio-videos?projeto=ba781454-1f7f-4bda-b98a-292b6423a11e"]}>
        <EstudioVideos />
      </MemoryRouter>,
    );

    expect(html).toContain("Seu projeto, em movimento.");
  });
});

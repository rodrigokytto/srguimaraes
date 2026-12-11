import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import KyttoIaImportarProjetoDetalhamento from "./KyttoIaImportarProjetoDetalhamento";

describe("KyttoIaImportarProjetoDetalhamento Component", () => {
  it("deve renderizar a interface completa da KyttoIA com banner, abas e seleção de projetos", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <KyttoIaImportarProjetoDetalhamento />
      </MemoryRouter>,
    );

    // Banner principal
    expect(html).toContain("KyttoIA Engenharia");
    expect(html).toContain("Importação de Projetos, Detalhamento &amp; Cotações");
    expect(html).toContain("SINAPI-MT &amp; TCPO Integrados");
    expect(html).toContain("Fornecedores Regionais de Tangará &amp; Cuiabá");
    expect(html).toContain("12 Disciplinas Construtivas");

    // Abas de entrada de projetos
    expect(html).toContain("Projetos Prontos de Tangará &amp; Cuiabá");
    expect(html).toContain("Upload de Arquivo (IFC, BIM, PDF, DWG)");
    expect(html).toContain("Memorial Descritivo &amp; Parâmetros Diretos");
  });
});

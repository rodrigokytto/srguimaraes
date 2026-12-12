import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import KyttoIaImportarProjetoDetalhamento from "./KyttoIaImportarProjetoDetalhamento";

describe("KyttoIaImportarProjetoDetalhamento Component", () => {
  it("deve renderizar a interface completa com identidade oficial Guimarães Construtora, 15 fases, Curva ABC e 34 canais", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <KyttoIaImportarProjetoDetalhamento />
      </MemoryRouter>,
    );

    // Banner principal e identidade oficial Guimarães
    expect(html).toContain("GUIMARÃES CONSTRUTORA &amp; ENGENHARIA");
    expect(html).toContain("Detalhamento Técnico de Projetos, Materiais &amp; Serviços Especializados");
    expect(html).toContain("KyttoIA v5.0 Engenharia Civil");
    expect(html).toContain("SINAPI-MT, SICRO &amp; TCPO Integrados");
    expect(html).toContain("15 Fases Canônicas de Obras");
    expect(html).toContain("Curva ABC (Classes A, B e C)");
    expect(html).toContain("Cotação em 34 Canais de Preços");

    // Abas de entrada de projetos e múltiplos anexos
    expect(html).toContain("Anexo de Múltiplos Arquivos de Projeto (DWG, IFC, BIM, PDF)");
    expect(html).toContain("Modelos Canônicos Guimarães (Tangará &amp; MT)");
    expect(html).toContain("Memorial Descritivo &amp; Parâmetros Diretos");

    // Seção de Pranchas Anexadas
    expect(html).toContain("Pranchas &amp; Arquivos Anexados");
    expect(html).toContain("ARQUITETONICO");
    expect(html).toContain("ESTRUTURAL");
    expect(html).toContain("HIDRAULICO");

    // Parâmetros de obra e 4 padrões
    expect(html).toContain("Padrão da Obra (4 Categorias)");
    expect(html).toContain("Econômico (MCMV / Popular)");
    expect(html).toContain("Médio Guimarães (Padrão de Mercado)");
    expect(html).toContain("Alto Padrão / Luxo");
    expect(html).toContain("Comercial / Corporativo");
  });
});

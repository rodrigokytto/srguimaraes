import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { ParceriasImobiliarias } from "./ParceriasImobiliarias";

describe("ParceriasImobiliarias - Rede de Co-corretagem e ERP", () => {
  it("renderiza o cabeçalho completo, badges da Reforma 2026 e abas especializadas", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <ParceriasImobiliarias />
      </MemoryRouter>,
    );

    // Título e Badges
    expect(html).toContain("Rede de Parcerias &amp; Co-Corretagem Imobiliária (CRECI-MT)");
    expect(html).toContain("Event-Driven Nossa Gente ⇄ Ultra ERP");
    expect(html).toContain("Reforma Tributária 2026 (IBS/CBS Ready)");
    expect(html).toContain("Radar IA Tangará da Serra Ativo");

    // Abas
    expect(html).toContain("Imóveis em Co-corretagem");
    expect(html).toContain("Corretores Parceiros (CRECI-MT)");
    expect(html).toContain("Radar IA Particulares Tangará");
    expect(html).toContain("Integração ERP &amp; Barramento de Eventos");
    expect(html).toContain("Minuta Jurídica Oficial CRECI-MT");

    // Botões
    expect(html).toContain("Sincronizar ERP Ultra");
  });
});

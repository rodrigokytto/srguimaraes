import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import WhatsappFilaTrex from "./WhatsappFilaTrex";

describe("WhatsappFilaTrex - Fila Oficial do WhatsApp", () => {
  it("renderiza a interface oficial da Guimarães Construtora sem erros", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/plataforma/whatsapp-fila?empresa=guimaraes"]}>
        <WhatsappFilaTrex />
      </MemoryRouter>,
    );

    expect(html).toContain("Guimarães Construtora");
    expect(html).toContain("+ Nova Conversa");
    expect(html).toContain("Com Guimaraes");
  });
});

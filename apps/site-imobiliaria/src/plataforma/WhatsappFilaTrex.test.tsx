import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import WhatsappFilaTrex from "./WhatsappFilaTrex";

describe("WhatsappFilaTrex - Fila Oficial do WhatsApp", () => {
  it("renderiza a interface oficial da Casa Nova sem erros", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/plataforma/whatsapp-fila?empresa=casanova"]}>
        <WhatsappFilaTrex />
      </MemoryRouter>,
    );

    expect(html).toContain("Casa Nova Imóveis");
    expect(html).toContain("+ Nova Conversa");
    expect(html).toContain("Com Casito");
  });
});

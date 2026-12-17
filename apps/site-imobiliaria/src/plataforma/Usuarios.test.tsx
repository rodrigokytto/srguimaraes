import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Usuarios from "./Usuarios";

describe("Tela de Gestão de Usuários e Permissões", () => {
  it("renderiza o cabeçalho e estrutura principal da tela", () => {
    const html = renderToStaticMarkup(<Usuarios />);
    expect(html).toContain("Usuários e Permissões");
    expect(html).toContain("Guimarães Construtora");
    expect(html).toContain("Gerencie os colaboradores, corretores e parceiros da plataforma");
  });
});

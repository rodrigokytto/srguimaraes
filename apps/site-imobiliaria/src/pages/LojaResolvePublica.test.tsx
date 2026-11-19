import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import LojaResolvePublica from "./LojaResolvePublica";

function renderizar(minimalista = false): string {
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[minimalista ? "/loja-resolve1" : "/loja-resolve"]}>
      <LojaResolvePublica minimalista={minimalista} />
    </MemoryRouter>,
  );
}

describe("Loja Resolve — alternativa minimalista", () => {
  it("apresenta conteúdo público conciso e busca acessível sem chamadas chamativas", () => {
    const html = renderizar(true);
    expect(html).toContain('data-testid="loja-resolve-minimalista"');
    expect(html).toContain("Sua casa em boas mãos.");
    expect(html).toContain("Buscar serviços");
    expect(html).not.toContain("URGÊNCIA 24H TGA");
    expect(html).not.toContain("4 Técnicos na Região");
    expect(html).not.toContain("Olá! Eu sou o Bob");
    expect(html).not.toContain("Chegada em até 25 minutos");
  });

  it("preserva o catálogo e não inicia um orçamento preenchido automaticamente", () => {
    const html = renderizar(true);
    expect(html).toContain("Adicionar ao orçamento");
    expect(html).toContain("R$");
    expect(html).not.toContain("3 serviços selecionados");
    expect(html).not.toContain("Ver Orçamento Completo →");
  });

  it("mantém a apresentação original quando a variante não é solicitada", () => {
    const html = renderizar();
    expect(html).not.toContain('data-testid="loja-resolve-minimalista"');
    expect(html).not.toContain("Sua casa em boas mãos.");
    expect(html).toContain("Do poço artesiano");
    expect(html).toContain("Olá! Eu sou o Bob");
  });
});

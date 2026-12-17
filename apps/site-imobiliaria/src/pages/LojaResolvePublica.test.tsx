import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import LojaResolvePublica from "./LojaResolvePublica";

function renderizar(opcoes: { minimalista?: boolean; moderna?: boolean } = {}): string {
  const rota = opcoes.moderna ? "/loja-resolve2" : opcoes.minimalista ? "/loja-resolve1" : "/loja-resolve";
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[rota]}>
      <LojaResolvePublica minimalista={opcoes.minimalista} moderna={opcoes.moderna} />
    </MemoryRouter>,
  );
}

describe("Loja Resolve — alternativa minimalista", () => {
  it("apresenta conteúdo público conciso e busca acessível sem chamadas chamativas", () => {
    const html = renderizar({ minimalista: true });
    expect(html).toContain('data-testid="loja-resolve-minimalista"');
    expect(html).toContain("Sua casa em boas mãos.");
    expect(html).toContain("Buscar serviços");
    expect(html).not.toContain("URGÊNCIA 24H TGA");
    expect(html).not.toContain("4 Técnicos na Região");
    expect(html).not.toContain("Olá! Eu sou o Bob");
    expect(html).not.toContain("Chegada em até 25 minutos");
  });

  it("preserva o catálogo e não inicia um orçamento preenchido automaticamente", () => {
    const html = renderizar({ minimalista: true });
    expect(html).toContain("Adicionar ao orçamento");
    expect(html).toContain("R$");
    expect(html).not.toContain("3 serviços selecionados");
    expect(html).not.toContain("Ver Orçamento Completo →");
  });

  it("mantém a apresentação original quando a variante não é solicitada", () => {
    const html = renderizar();
    expect(html).not.toContain('data-testid="loja-resolve-minimalista"');
    expect(html).not.toContain('data-testid="loja-resolve-moderna"');
    expect(html).not.toContain("Sua casa em boas mãos.");
    expect(html).toContain("Do poço artesiano");
    expect(html).toContain("Olá! Eu sou o Bob");
  });
});

describe("Loja Resolve — alternativa moderna (resolve2)", () => {
  it("apresenta o layout moderno com cards de fotos e busca segmentada estilo QuintoAndar/Airbnb", () => {
    const html = renderizar({ moderna: true });
    expect(html).toContain('data-testid="loja-resolve-moderna"');
    expect(html).toContain("Cuidar da sua casa nunca foi tão simples.");
    expect(html).toContain("Resolve Guimarães Tangará");
    expect(html).toContain("Versão 2 · Moderna");
    expect(html).toContain("Bairro em Tangará");
    expect(html).toContain("Como funciona a Resolve Guimarães?");
    expect(html).not.toContain("URGÊNCIA 24H TGA");
    expect(html).not.toContain("Olá! Eu sou o Bob");
  });

  it("exibe cards com fotos e botão de adicionar sem pré-seleção", () => {
    const html = renderizar({ moderna: true });
    expect(html).toContain("+ Adicionar");
    expect(html).toContain("Garantia formal de 90 dias e Nota Fiscal");
    expect(html).not.toContain("3 serviços selecionados");
  });
});

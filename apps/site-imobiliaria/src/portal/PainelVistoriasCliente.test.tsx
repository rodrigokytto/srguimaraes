import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PainelVistoriasCliente } from "./PainelVistoriasCliente";

/**
 * Relatório de testes v5.4 (C02/C03): a Área do Cliente, que o App do Cliente 4.0 abre, não pode mostrar
 * vistoria de exemplo, inventar assinatura, hash ou GPS quando a plataforma falha, nem chamar regra de IA.
 */
describe("Área do Cliente · vistorias", () => {
  const fonte = readFileSync(new URL("./PainelVistoriasCliente.tsx", import.meta.url), "utf8");

  it("começa vazia: nenhuma vistoria, contrato ou imóvel de exemplo", () => {
    const html = renderToStaticMarkup(<PainelVistoriasCliente />);
    expect(html).not.toContain("CA2588");
    expect(html).not.toContain("VIST-2026-CN");
    expect(html).not.toContain("Jardim Tarumã");
  });

  it("não tem caminho de sucesso local quando a plataforma recusa", () => {
    expect(fonte).not.toMatch(/localStorage/);
    expect(fonte).not.toMatch(/-14\.622810/);
    expect(fonte).not.toMatch(/unsplash/);
    expect(fonte).not.toMatch(/a1b2c3d4e5f60718|e3b0c44298fc1c14/);
  });

  it("não anuncia IA, ICP-Brasil ou assinatura avançada", () => {
    expect(fonte).not.toMatch(/Casito IA|com IA|por IA|visão IA|Visão Computacional/);
    expect(fonte).not.toMatch(/SELO DIGITAL ICP-BRASIL|Homologad/);
  });
});

import React from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PainelEvidenciasSociaisENoticias } from "./PainelEvidenciasSociaisENoticias";

describe("Testes do Painel de Evidências Digitais, Redes Sociais e Clipping de Notícias", () => {
  it("deve renderizar o cabeçalho de evidências e reputação ilibada", () => {
    const html = renderToString(
      React.createElement(PainelEvidenciasSociaisENoticias, {
        cpf: "117.879.987-54",
        nomeTitular: "Rodrigo Gonçalves de Oliveira",
      }),
    );

    expect(html).toContain("Evidências Digitais, Redes Sociais");
    expect(html).toContain("REPUTAÇÃO ILIBADA");
    expect(html).toContain("LinkedIn Corporativo");
    expect(html).toContain("rodrigo-goncalves-uisa");
    expect(html).toContain("Tangará da Serra");
  });
});

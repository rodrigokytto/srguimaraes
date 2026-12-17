import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import FichaOnpageCliente from "./FichaOnpageCliente";

describe("FichaOnpageCliente - Resumo Executivo em 1 Página A4", () => {
  const perfilMock = {
    pessoa: {
      id: "p0000001-0000-0000-0000-000000000001",
      nome: "Carlos Eduardo Silva",
      tipo: "PF" as const,
      qualidade: 95,
      pendencias: [],
      campos: {
        documento: { valor: "123.456.789-00", confiavel: true },
        telefone: { valor: "(65) 99988-7766", confiavel: true },
        email: { valor: "carlos.silva@email.com", confiavel: true },
        cidade: { valor: "Tangará da Serra", confiavel: true },
        uf: { valor: "MT", confiavel: true },
        renda: { valor: "18500", confiavel: true },
      },
    },
    cadastros: [],
    segmentos: [{ id: "seg-1", nome: "Comprador Alto Padrão" }],
    linhaDoTempo: [],
    scores: [],
    familia: [],
    conflitos: [],
    redirecionadoDe: null,
  };

  const resumoMock = {
    pessoas: 10,
    dadosCompletos: true,
    exemplo: false,
    podeGravar: true,
    podeCaptar: true,
    podeConsultarCrm: true,
  };

  it("renderiza o cabeçalho executivo institucional da Guimarães Construtora", () => {
    const html = renderToStaticMarkup(
      // @ts-expect-error mock simplificado para renderização estática
      <FichaOnpageCliente perfil={perfilMock} resumo={resumoMock} />,
    );
    expect(html).toContain("GUIMARÃES CONSTRUTORA · GESTÃO IMOBILIÁRIA &amp; ERP");
    expect(html).toContain("Tangará da Serra - MT");
    expect(html).toContain("CRECI J 6949");
    expect(html).not.toMatch(/Gama Patrimonial|Planejamento em Consórcio/i);
    expect(html).toContain("Ficha Executiva On-Page");
  });

  it("renderiza métricas de renda, capacidade de financiamento e qualidade", () => {
    const html = renderToStaticMarkup(
      // @ts-expect-error mock simplificado para renderização estática
      <FichaOnpageCliente perfil={perfilMock} resumo={resumoMock} />,
    );
    expect(html).toContain("Carlos Eduardo Silva");
    expect(html).toContain("95% (Ouro)");
    expect(html).toContain("Comprador Alto Padrão");
    expect(html).toContain("Extrato Bancário OFX");
  });

  it("exibe imóveis compatíveis em Tangará da Serra com código CA2660", () => {
    const html = renderToStaticMarkup(
      // @ts-expect-error mock simplificado para renderização estática
      <FichaOnpageCliente perfil={perfilMock} resumo={resumoMock} />,
    );
    expect(html).toContain("CA2660");
    expect(html).toContain("Jardim Europa");
    expect(html).toContain("96% Match");
    expect(html).toContain("SLA 24 Horas");
  });
});

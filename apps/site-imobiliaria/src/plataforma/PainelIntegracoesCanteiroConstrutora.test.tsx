import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { PainelIntegracoesCanteiroConstrutora } from "./PainelIntegracoesCanteiroConstrutora";

describe("PainelIntegracoesCanteiroConstrutora", () => {
  it("renderiza o cabeçalho, abas e estatísticas do Hub de Integrações", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <PainelIntegracoesCanteiroConstrutora />
      </MemoryRouter>,
    );

    expect(html).toContain("Hub de Integrações da Construtora &amp; Sincronização Ultra");
    expect(html).toContain("Ultra (Logística &amp; Canteiro)");
    expect(html).toContain("Nossa Gente (RH &amp; Engenharia)");
    expect(html).toContain("Todas as Integrações (40)");
    expect(html).toContain("Barramento de Eventos");
    expect(html).toContain("Topologia dos Sistemas");
    expect(html).toContain("Three-Way Match Ultra");
    expect(html).toContain("Controle FCK ABNT");
    expect(html).toContain("Telemetria Climática INMET");
    expect(html).toContain("Integrações Construtora");
    expect(html).toContain("Eventos Internos Auditados");
    expect(html).toContain("Latência Média de Entrega");
  });

  it("exibe integrações do Ultra e Nossa Gente ativas no catálogo", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <PainelIntegracoesCanteiroConstrutora />
      </MemoryRouter>,
    );

    expect(html).toContain("Ultra Almoxarifado · Three-Way Match e Kardex Canteiro");
    expect(html).toContain("Ultra Logística &amp; Frotas");
    expect(html).toContain("Ultra Estoque Multi-Obras");
    expect(html).toContain("Nossa Gente RH · SST Canteiro");
    expect(html).toContain("Nossa Gente Engenharia · ARTs e Responsáveis Técnicos");
    expect(html).toContain("SEFAZ-MT");
    expect(html).toContain("CREA-MT &amp; CONFEA");
    expect(html).toContain("Laboratório Tecnológico MT · Ensaios ABNT NBR 5739");
    expect(html).toContain("SINAPI MT (Caixa / IBGE)");
    expect(html).toContain("34 Canais de Suprimentos");
    expect(html).toContain("Ultra Balança Rodoviária");
    expect(html).toContain("Ultra Manutenção de Frotas");
    expect(html).toContain("Nossa Gente Folha");
    expect(html).toContain("Prefeitura de Tangará da Serra");
    expect(html).toContain("PBQP-H Nível A");
    expect(html).toContain("Conaz (QuintoAndar Suprimentos)");
    expect(html).toContain("Sienge Suprimentos &amp; CV");
    expect(html).toContain("Mercado Eletrônico (ME B2B)");
    expect(html).toContain("Gerdau Mais B2B");
    expect(html).toContain("Fretebras &amp; CargoX");
    expect(html).toContain("ORSE (Obras e Habitação)");
  });
});

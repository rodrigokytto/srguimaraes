import React from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PainelDiligenciaImobiliariaCartoriosTGA } from "./PainelDiligenciaImobiliariaCartoriosTGA";
import { PainelHubHibridoKytto } from "./PainelHubHibridoKytto";
import { PainelMotorAntifraudeEConsistencia } from "./PainelMotorAntifraudeEConsistencia";

describe("Testes dos Novos Painéis de Confiabilidade e Diligência", () => {
  it("PainelMotorAntifraudeEConsistencia deve renderizar métricas antifraude e triangulação de fontes", () => {
    const html = renderToString(
      React.createElement(PainelMotorAntifraudeEConsistencia, {
        cpf: "117.879.987-54",
        nomeTitular: "Rodrigo Gonçalves de Oliveira",
      }),
    );
    expect(html).toContain("Motor Cognitivo Antifraude");
    expect(html).toContain("99.9");
    expect(html).toContain("NÍVEL DIAMANTE");
    expect(html).toContain("0.01");
    expect(html).toContain("Tangará da Serra");
  });

  it("PainelDiligenciaImobiliariaCartoriosTGA deve renderizar matrículas reais de Tangará da Serra e CND IPTU", () => {
    const html = renderToString(
      React.createElement(PainelDiligenciaImobiliariaCartoriosTGA, {
        cpf: "117.879.987-54",
        nomeTitular: "Rodrigo Gonçalves de Oliveira",
      }),
    );
    expect(html).toContain("Cartórios 1º e 2º Ofício TGA");
    expect(html).toContain("41.280");
    expect(html).toContain("Reserva do Parque");
    expect(html).toContain("CND IPTU TANGARÁ DA SERRA");
    expect(html).toContain("CERTIDÕES VINTENÁRIAS NEGATIVAS");
  });

  it("PainelHubHibridoKytto deve renderizar Free First, InfoSimples e Assertiva com roteamento", () => {
    const html = renderToString(
      React.createElement(PainelHubHibridoKytto, {
        cpf: "117.879.987-54",
        nomeTitular: "Rodrigo Gonçalves de Oliveira",
      }),
    );
    expect(html).toContain("Hub Híbrido Kytto");
    expect(html).toContain("Free First");
    expect(html).toContain("InfoSimples");
    expect(html).toContain("Assertiva");
    expect(html).toContain("ROTEAMENTO DINÂMICO INTELIGENTE");
  });
});

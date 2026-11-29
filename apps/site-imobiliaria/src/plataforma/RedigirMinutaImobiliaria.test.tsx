import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ResultadoMinutaIa } from "./RedigirMinutaImobiliaria";

describe("Minuta da imobiliária", () => {
  it("mostra origem IA, ajustes aceitos e recusados, guardrails e o texto liberado", () => {
    const html = renderToStaticMarkup(
      <ResultadoMinutaIa
        r={{
          origem: "ia",
          aprovadoGuardrails: true,
          verificacaoPld: "nao_verificado",
          alertasGuardrails: [{ codigo: "PLD", severidade: "alerta", mensagem: "PLD não verificado." }],
          ajustesIa: { ajustadas: 2, recusadas: ["Cláusula 3: perderia R$ 1.000,00"], justificativas: ["clareza"] },
          minuta: { titulo: "CONTRATO DE LOCAÇÃO RESIDENCIAL", texto: "CLÁUSULA 1ª - DAS PARTES" },
          avisos: [],
        }}
      />,
    );
    expect(html).toContain("Origem: IA");
    expect(html).toContain("2 cláusulas ajustadas");
    expect(html).toContain("1 ajuste recusado");
    expect(html).toContain("perderia R$ 1.000,00");
    expect(html).toContain("Guardrails: sem bloqueios.");
    expect(html).toContain("CLÁUSULA 1ª - DAS PARTES");
  });

  it("bloqueada pelos guardrails não mostra texto e diz que é regra", () => {
    const html = renderToStaticMarkup(
      <ResultadoMinutaIa
        r={{
          origem: "regra",
          aprovadoGuardrails: false,
          verificacaoPld: "alerta_aberto",
          alertasGuardrails: [{ codigo: "OUTORGA", severidade: "bloqueio", mensagem: "Falta outorga conjugal." }],
          minuta: null,
          avisos: ["Minuta não liberada: resolva os bloqueios dos guardrails."],
        }}
      />,
    );
    expect(html).toContain("Origem: regra");
    expect(html).toContain("Falta outorga conjugal.");
    expect(html).toContain("Minuta não liberada");
    expect(html).not.toContain("<pre");
  });
});

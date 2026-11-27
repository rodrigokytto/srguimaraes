import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RespostaPerguntaDados } from "./McpPerguntarDadosIaPage";

const numeros = {
  imoveisAtivos: 12,
  vgvAcervo: 5_000_000,
  leadsEmAtendimentoNaRoleta: 3,
  leadsAguardandoAtribuicao: 1,
  contratosLocacao: null,
  cobrancasEmAtraso: 2,
  vistorias: 4,
  rateiosDeComissao: 0,
  consultadoEm: "2026-11-27T12:00:00.000Z",
};

describe("Perguntar aos dados", () => {
  it("resposta por regra diz a origem, os avisos e os números usados", () => {
    const html = renderToStaticMarkup(
      <RespostaPerguntaDados
        r={{
          origem: "regra",
          pergunta: "Quantas cobranças em atraso?",
          resposta: "Há 2 cobranças em atraso.",
          numerosUsados: numeros,
          dadosEstruturados: numeros,
          avisos: ["IA não configurada: resposta pelos indicadores."],
        }}
      />,
    );
    expect(html).toContain("Origem: regra");
    expect(html).toContain("Há 2 cobranças em atraso.");
    expect(html).toContain("IA não configurada");
    expect(html).toContain("Cobranças em atraso");
    expect(html).toContain("Contratos de locação: <strong>—</strong>");
  });

  it("resposta da IA aparece marcada como IA", () => {
    const html = renderToStaticMarkup(
      <RespostaPerguntaDados
        r={{
          origem: "ia",
          pergunta: "x?",
          resposta: "12 imóveis.",
          numerosUsados: numeros,
          dadosEstruturados: numeros,
        }}
      />,
    );
    expect(html).toContain("Origem: IA");
  });
});

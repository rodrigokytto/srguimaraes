import { describe, expect, it } from "vitest";
import {
  buscarComposicoesGuimaraes,
  COMPOSICOES_GUIMARAES,
  obterComposicoesPorEtapa,
  projetarCurvaS,
} from "./composicoes-guimaraes.ts";

describe("Composições de Engenharia Guimarães Construtora", () => {
  it("carrega a base de composições analíticas com dados consistentes", () => {
    expect(COMPOSICOES_GUIMARAES.length).toBeGreaterThanOrEqual(20);

    const alvenaria = COMPOSICOES_GUIMARAES.find((c) => c.codigo === "CPU-GUI-008");
    expect(alvenaria).toBeDefined();
    expect(alvenaria?.etapaId).toBe("alvenaria");
    expect(alvenaria?.insumos.length).toBeGreaterThan(0);
    expect(alvenaria?.custoDireto).toBeGreaterThan(0);
    expect(alvenaria?.precoVendaUnitario).toBeGreaterThan(alvenaria!.custoDireto);
  });

  it("permite filtrar composições por etapa e termo de busca", () => {
    const estruturais = obterComposicoesPorEtapa("estrutura");
    expect(estruturais.length).toBeGreaterThanOrEqual(3);

    const resultadoBusca = buscarComposicoesGuimaraes("porcelanato");
    expect(resultadoBusca.length).toBeGreaterThanOrEqual(1);
    expect(resultadoBusca[0]?.titulo.toLowerCase()).toContain("porcelanato");
  });

  it("calcula a projeção de Curva S sigmoidal com fechamento em 100%", () => {
    const orcamentoTotalCentavos = 50000000; // R$ 500.000,00
    const curva = projetarCurvaS(orcamentoTotalCentavos, 10);

    expect(curva.length).toBe(10);
    expect(curva[0]?.mes).toBe(1);
    expect(curva[9]?.mes).toBe(10);
    expect(curva[9]?.percentualPrevistoAcumulado).toBe(100);
    expect(curva[9]?.valorPrevistoAcumuladoCentavos).toBe(orcamentoTotalCentavos);
  });
});

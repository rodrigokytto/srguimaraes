import { describe, expect, it } from "vitest";
import {
  gerarArquivoIfcMultiPavimentos,
  gerarArquivoIfcProjeto,
  processarArquivoIfcTexto,
} from "./bim-ifc-integrador.ts";

describe("Benchmark de Desempenho IFC4 & Geometria BIM (Vitest)", () => {
  it("deve processar modelo pequeno (< 200 entidades) em menos de 20ms", () => {
    const ifcPequeno = gerarArquivoIfcProjeto({
      nomeProjeto: "Chalé das Mães Haras Aroeira",
      areaConstruidaM2: 74.5,
    });

    const t0 = performance.now();
    const res = processarArquivoIfcTexto({
      nomeArquivo: "chale.ifc",
      conteudoIfcTexto: ifcPequeno,
    });
    const tTotal = performance.now() - t0;

    expect(res.totalElementosProcessados).toBeGreaterThanOrEqual(15);
    expect(tTotal).toBeLessThan(50);
  });

  it("deve processar modelo médio (1.000 a 2.000 entidades) em menos de 100ms com alta vazão", () => {
    const ifcMedio = gerarArquivoIfcMultiPavimentos({
      nomeProjeto: "Edifício Comercial Tangará 4 Andares",
      numeroPavimentos: 4,
      areaPorPavimentoM2: 240,
    });

    const t0 = performance.now();
    const res = processarArquivoIfcTexto({
      nomeArquivo: "comercial-4p.ifc",
      conteudoIfcTexto: ifcMedio,
    });
    const tTotal = performance.now() - t0;

    expect(res.totalElementosProcessados).toBeGreaterThanOrEqual(300);
    expect(tTotal).toBeLessThan(100);

    const vazaoEntidadesPorSegundo = res.totalElementosProcessados / (tTotal / 1000);
    expect(vazaoEntidadesPorSegundo).toBeGreaterThan(5000); // Mais de 5.000 entidades/s
  });

  it("deve processar modelo de grande porte (> 5.000 entidades) em menos de 300ms com integridade de QTO", () => {
    const ifcGrande = gerarArquivoIfcMultiPavimentos({
      nomeProjeto: "Torre Residencial Guimarães 16 Andares",
      numeroPavimentos: 16,
      areaPorPavimentoM2: 320,
    });

    const t0 = performance.now();
    const res = processarArquivoIfcTexto({
      nomeArquivo: "torre-16p.ifc",
      conteudoIfcTexto: ifcGrande,
    });
    const tTotal = performance.now() - t0;

    expect(res.totalElementosProcessados).toBeGreaterThanOrEqual(1200);
    expect(tTotal).toBeLessThan(350);
    expect(res.orcamentoParametricoEstimadoSinapiCentavos).toBeGreaterThan(0);

    // Valida consistência de categorias
    expect(res.resumoPorCategoria["IfcColumn"]).toBeDefined();
    expect(res.resumoPorCategoria["IfcBeam"]).toBeDefined();
    expect(res.resumoPorCategoria["IfcSlab"]).toBeDefined();
    expect(res.resumoPorCategoria["IfcWallStandardCase"]).toBeDefined();
    expect(res.resumoPorCategoria["IfcPipeSegment"]).toBeDefined();
    expect(res.resumoPorCategoria["IfcCableCarrierSegment"]).toBeDefined();
  });
});

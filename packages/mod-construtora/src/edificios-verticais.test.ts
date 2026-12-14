import { describe, expect, it } from "vitest";
import { gerarParecerEngenhariaIa } from "./copiloto-engenharia-ia.ts";
import { calcularOrcamentoEdificioVertical, TIPOLOGIAS_EDIFICIOS } from "./edificios-verticais.ts";

describe("Módulo de Engenharia e Orçamentação de Edifícios Verticais", () => {
  it("deve conter as tipologias de prédios especificadas", () => {
    expect(TIPOLOGIAS_EDIFICIOS.TORRE_RESIDENCIAL_PADRAO).toBeDefined();
    expect(TIPOLOGIAS_EDIFICIOS.TORRE_RESIDENCIAL_LUXO).toBeDefined();
    expect(TIPOLOGIAS_EDIFICIOS.EDIFICIO_CORPORATIVO_OFFICES).toBeDefined();
    expect(TIPOLOGIAS_EDIFICIOS.EDIFICIO_MISTO_STUDIOS).toBeDefined();
  });

  it("deve calcular o orçamento paramétrico completo de uma torre residencial de 16 pavimentos em MT", () => {
    const relatorio = calcularOrcamentoEdificioVertical({
      nomeEdificio: "Residencial Guimarães Grand Tower",
      tipologia: "TORRE_RESIDENCIAL_PADRAO",
      uf: "MT",
      numeroPavimentosTipo: 16,
      numeroSubsolos: 2,
      unidadesPorAndar: 4,
      areaPrivativaPorUnidadeM2: 85,
    });

    expect(relatorio.id).toContain("EDIF-MT");
    expect(relatorio.edificio.totalPavimentos).toBe(20); // 2 subsolos + térreo + 16 tipo + ático
    expect(relatorio.edificio.unidadesTotais).toBe(64);

    // Áreas NBR 12.721
    expect(relatorio.areas.areaConstruidaRealTotalM2).toBeGreaterThan(6000);
    expect(relatorio.areas.areaEquivalenteConstrucaoM2).toBeGreaterThan(4000);
    expect(relatorio.areas.coeficienteEquivalenciaGeral).toBeLessThan(1.0);

    // Engenharia
    expect(relatorio.engenharia.estrutural.alturaTotalEdificioMetros).toBeGreaterThan(50);
    expect(relatorio.engenharia.estrutural.volumeConcretoTotalM3).toBeGreaterThan(1000);
    expect(relatorio.engenharia.estrutural.pesoAcoCa50Toneladas).toBeGreaterThan(80);
    expect(relatorio.engenharia.instalacoes.numeroElevadores).toBeGreaterThanOrEqual(2);
    expect(relatorio.engenharia.instalacoes.pressurizacaoEscadaExigida).toBe(true);

    // Financeiro
    expect(relatorio.financeiro.custoDiretoTotalCentavos).toBeGreaterThan(1500000000); // > 15 milhões R$
    expect(relatorio.financeiro.vgvEstimadoCentavos).toBeGreaterThan(relatorio.financeiro.precoVendaGlobalCentavos);
    expect(relatorio.financeiro.margemLucroBrutoPercentual).toBeGreaterThan(20);

    // EAP, Curva ABC e Cronograma
    expect(relatorio.eap.length).toBe(12);
    expect(relatorio.curvaAbcInsumos.length).toBeGreaterThanOrEqual(10);
    expect(relatorio.cronograma.length).toBeGreaterThanOrEqual(18);
  });

  it("deve gerar parecer executivo com o Copiloto de IA da Guimarães", () => {
    const relatorio = calcularOrcamentoEdificioVertical({
      nomeEdificio: "Edifício Infinity Guimarães",
      tipologia: "TORRE_RESIDENCIAL_LUXO",
      uf: "SP",
      numeroPavimentosTipo: 24,
      numeroSubsolos: 3,
      unidadesPorAndar: 2,
      areaPrivativaPorUnidadeM2: 220,
    });

    const parecer = gerarParecerEngenhariaIa(relatorio);

    expect(parecer.resumoExecutivo).toContain("Edifício Infinity Guimarães");
    expect(parecer.pontosAtencaoCriticos.length).toBeGreaterThan(0);
    expect(parecer.otimizacoesSugeridasPelaIa.length).toBe(4);
    expect(parecer.estrategiaComprasDiretas.some((c) => c.fabricanteHomologado.includes("Gerdau"))).toBe(true);
    expect(parecer.matrizRiscosVerticais.some((r) => r.fase.includes("Fundações"))).toBe(true);
    expect(parecer.memorialDescritivoSintetico).toContain("LEI FEDERAL 4.591/64");
  });
});

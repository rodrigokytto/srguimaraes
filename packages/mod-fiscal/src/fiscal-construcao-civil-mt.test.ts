import { describe, expect, it } from "vitest";
import {
  apurarReceitaPoc,
  calcularApuracaoRet,
  calcularIssqnConstrucaoMt,
  calcularRetencoesSubempreiteira,
} from "./fiscal-construcao-civil-mt.ts";

describe("Módulo de Gestão Fiscal e Tributária da Construção Civil (MT)", () => {
  it("deve apurar RET de 4% com detalhamento dos tributos IRPJ, CSLL, PIS e COFINS", () => {
    // Receita de R$ 500.000,00 no mês
    const apuracao = calcularApuracaoRet({
      obraId: "obra-morada-sol",
      nomeEmpreendimento: "Residencial Morada do Sol",
      cnpjPatrimonioAfetacao: "45.892.102/0002-25",
      mesAnoCompetencia: "2026-10",
      receitaBrutaVendasCentavos: 50000000,
      enquadramento: "ret_geral_4pct",
    });

    // 4% de R$ 500.000,00 = R$ 20.000,00
    expect(apuracao.valorApuradoRetCentavos).toBe(2000000);
    // Lei 10.931/2004, art. 8º: IRPJ 1,26%, CSLL 0,66%, PIS 0,37%, COFINS 1,71%
    expect(apuracao.detalhamentoTributos.irpjCentavos).toBe(630000);
    expect(apuracao.detalhamentoTributos.csllCentavos).toBe(330000);
    expect(apuracao.detalhamentoTributos.pisCentavos).toBe(185000);
    expect(apuracao.detalhamentoTributos.cofinsCentavos).toBe(855000);
    expect(apuracao.codigoReceitaDarf).toBe("4095");
    expect(apuracao.dataVencimentoDarf).toBe("2026-11-20");
  });

  it("deve apurar RET de 1% para empreendimentos de interesse social MCMV", () => {
    // Receita de R$ 200.000,00 -> 1% = R$ 2.000,00
    const apuracaoMcmv = calcularApuracaoRet({
      obraId: "obra-popular-1",
      nomeEmpreendimento: "Residencial Popular Tarumã",
      cnpjPatrimonioAfetacao: "45.892.102/0003-06",
      mesAnoCompetencia: "2026-10",
      receitaBrutaVendasCentavos: 20000000,
      enquadramento: "ret_mcmv_1pct",
    });

    expect(apuracaoMcmv.valorApuradoRetCentavos).toBe(200000);
    // art. 8º, parágrafo único: IRPJ 0,31%, CSLL 0,16%, PIS 0,09%, COFINS 0,44%
    expect(apuracaoMcmv.detalhamentoTributos).toEqual({
      irpjCentavos: 62000,
      csllCentavos: 32000,
      pisCentavos: 18000,
      cofinsCentavos: 88000,
    });
  });

  it("deve calcular ISSQN de Tangará da Serra com dedução de materiais incorporados", () => {
    // Total de notas de serviço: R$ 100.000,00
    // Deduções de materiais fornecidos: R$ 40.000,00
    // Base de cálculo efetiva: R$ 60.000,00
    // Alíquota: 4% -> ISSQN devido = R$ 2.400,00
    const issqn = calcularIssqnConstrucaoMt({
      obraId: "obra-morada-sol",
      mesAnoCompetencia: "2026-10",
      valorTotalNotasServicoCentavos: 10000000,
      deducoesLegaisMateriaisCentavos: 4000000,
      deducoesSubempreitadasCentavos: 0,
      aliquotaIssqnPercentual: 4.0,
      valorIssqnRetidoTomadorCentavos: 50000, // R$ 500 já retido
    });

    expect(issqn.baseCalculoEfetivaCentavos).toBe(6000000);
    expect(issqn.valorIssqnDevidoCentavos).toBe(240000);
    expect(issqn.valorIssqnAPagarCentavos).toBe(190000); // 2.400 - 500 = 1.900
    expect(issqn.municipio).toBe("Tangará da Serra - MT");
  });

  it("deve calcular retenções de subempreiteiras (INSS 11%, IRRF 1.5%, CSRF 4.65%)", () => {
    // Nota de R$ 10.000,00 de subempreiteiro de armação
    // Base INSS 50% = R$ 5.000,00 -> INSS 11% = R$ 550,00
    // IRRF 1.5% de R$ 10.000 = R$ 150,00
    // CSRF 4.65% de R$ 10.000 = R$ 465,00
    // Total retenções = R$ 1.165,00 -> Líquido = R$ 8.835,00
    const ret = calcularRetencoesSubempreiteira({
      numeroNotaFiscal: "NF-9821",
      prestadorCnpj: "12.345.678/0001-90",
      prestadorRazaoSocial: "Armações Tangará Ltda",
      valorBrutoNotaCentavos: 1000000,
      percentualBaseInss: 50,
    });

    expect(ret.valorInssRetidoCentavos).toBe(55000);
    expect(ret.valorIrrfRetidoCentavos).toBe(15000);
    expect(ret.valorCsrfRetidoCentavos).toBe(46500);
    expect(ret.totalRetencoesCentavos).toBe(116500);
    expect(ret.valorLiquidoAPagarSubempreiteiraCentavos).toBe(883500);
  });

  it("deve apurar receita reconhecida pelo método POC (CPC 47 / IFRS 15)", () => {
    // Contratos vendidos: R$ 10.000.000,00
    // Custo orçado total: R$ 6.000.000,00
    // Custo incorrido até agora: R$ 3.000.000,00 (50% de avanço de custos)
    // Receita acumulada reconhecida: 50% de R$ 10.000.000 = R$ 5.000.000,00
    // Receita já reconhecida anteriormente: R$ 4.000.000,00
    // Receita a reconhecer no mês: R$ 1.000.000,00
    const poc = apurarReceitaPoc({
      obraId: "obra-morada-sol",
      valorTotalContratosVendidosCentavos: 1000000000,
      custoTotalOrcadoObraCentavos: 600000000,
      custoIncorridoAcumuladoCentavos: 300000000,
      receitaReconhecidaPeriodosAnterioresCentavos: 400000000,
    });

    expect(poc.percentualPoc).toBe(50.0);
    expect(poc.receitaLiquidaAcumuladaReconhecidaCentavos).toBe(500000000);
    expect(poc.receitaAReconhecerMesAtualCentavos).toBe(100000000);
  });
});

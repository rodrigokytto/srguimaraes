import { describe, expect, it } from "vitest";
import { avaliarCincoCsCredito, type EntradaCincoCs } from "./cinco-cs-credito.ts";

describe("Motor de Análise de Risco dos 5 Cs do Crédito Imobiliário", () => {
  it("aprova com prioridade (Rating AAA) cliente de alta renda com score elevado e garantias perfeitas", () => {
    const entrada: EntradaCincoCs = {
      nomeProponente: "Cliente Teste da Silva",
      cpfProponente: "069.887.226-61",
      rendaBrutaMensalCentavos: 31_000_00, // R$ 31.000,00
      valorImovelCentavos: 85_000_000, // R$ 850.000,00
      valorFinanciamentoCentavos: 68_000_000, // R$ 680.000,00 (80%)
      prazoMeses: 360,
      sistemaAmortizacao: "SAC",
      taxaAnualPercent: 9.99,
      scoreBureau: 895,
      possuiRestricaoBacen: false,
      protestosCartorioQtd: 0,
      tempoEmpregoMeses: 48,
      regimeTrabalho: "clt",
      saldoFgtsCentavos: 8_500_000, // R$ 85.000,00
      garantiaRegularizadaCartorio: true,
      laudoEngenhariaAprovado: true,
      modalidade: "sbpe",
    };

    const resultado = avaliarCincoCsCredito(entrada);

    expect(resultado.rating).toBe("AAA");
    expect(resultado.decisaoRecomendada).toBe("aprovado_prioritario");
    expect(resultado.scoreConsolidado).toBeGreaterThanOrEqual(850);
    expect(resultado.indicadores.dtiComprometimentoPct).toBeLessThanOrEqual(25);
    expect(resultado.indicadores.ltvFinanciamentoPct).toBe(80);
    expect(resultado.dimensoes).toHaveLength(5);
    expect(resultado.dimensoes.every((d) => d.status === "excelente")).toBe(true);
    expect(resultado.auditoriaSeguranca.hashSha256).toBeDefined();
    expect(resultado.protocoloAvaliacao).toContain("5CS-TGA");
  });

  it("aprova proponente dentro da margem legal com rating AA", () => {
    const entrada: EntradaCincoCs = {
      nomeProponente: "Marcos Vinicius de Oliveira",
      cpfProponente: "541.229.871-34",
      rendaBrutaMensalCentavos: 780_000, // R$ 7.800,00
      valorImovelCentavos: 28_000_000, // R$ 280.000,00
      valorFinanciamentoCentavos: 22_400_000, // R$ 224.000,00 (80%)
      prazoMeses: 420,
      sistemaAmortizacao: "PRICE",
      taxaAnualPercent: 7.66,
      scoreBureau: 760,
      possuiRestricaoBacen: false,
      protestosCartorioQtd: 0,
      tempoEmpregoMeses: 24,
      regimeTrabalho: "clt",
      saldoFgtsCentavos: 3_800_000,
      garantiaRegularizadaCartorio: true,
      laudoEngenhariaAprovado: true,
      modalidade: "mcmv",
    };

    const resultado = avaliarCincoCsCredito(entrada);

    expect(["AAA", "AA"]).toContain(resultado.rating);
    expect(["aprovado_prioritario", "aprovado"]).toContain(resultado.decisaoRecomendada);
    expect(resultado.indicadores.dtiComprometimentoPct).toBeLessThanOrEqual(30);
    expect(resultado.indicadores.folgaMensalCentavos).toBeGreaterThanOrEqual(0);
  });

  it("recusa ou condiciona operação quando o comprometimento de renda (DTI) excede 35%", () => {
    const entrada: EntradaCincoCs = {
      nomeProponente: "Cliente com Renda Insuficiente",
      cpfProponente: "123.456.789-00",
      rendaBrutaMensalCentavos: 400_000, // R$ 4.000,00
      valorImovelCentavos: 50_000_000, // R$ 500.000,00
      valorFinanciamentoCentavos: 40_000_000, // R$ 400.000,00 (parcela fica bem acima de R$ 3.000)
      prazoMeses: 360,
      sistemaAmortizacao: "SAC",
      taxaAnualPercent: 10.5,
      scoreBureau: 650,
      possuiRestricaoBacen: false,
      protestosCartorioQtd: 0,
    };

    const resultado = avaliarCincoCsCredito(entrada);

    expect(resultado.indicadores.dtiComprometimentoPct).toBeGreaterThan(35);
    expect(resultado.decisaoRecomendada).toBe("recusado");
    expect(resultado.rating).toBe("C");
    expect(resultado.parecerMesaCredito).toContain("acima do teto legal");
  });

  it("recusa operação com restrição ativa no BACEN / SCR", () => {
    const entrada: EntradaCincoCs = {
      nomeProponente: "Cliente com Apontamento SCR",
      cpfProponente: "999.888.777-66",
      rendaBrutaMensalCentavos: 20_000_00,
      valorImovelCentavos: 60_000_000,
      valorFinanciamentoCentavos: 40_000_000,
      prazoMeses: 360,
      scoreBureau: 450,
      possuiRestricaoBacen: true,
      protestosCartorioQtd: 2,
    };

    const resultado = avaliarCincoCsCredito(entrada);

    expect(resultado.decisaoRecomendada).toBe("recusado");
    expect(resultado.rating).toBe("C");
    expect(resultado.dimensoes.find((d) => d.chave === "carater")?.status).toBe("critico");
  });
});

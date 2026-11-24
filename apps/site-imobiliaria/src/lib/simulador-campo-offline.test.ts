import { describe, expect, it } from "vitest";
import {
  calcularDistanciaMetros,
  calcularParametrosLocacao,
  calcularSimulacaoComparativa,
  calcularSimulacaoPRICE,
  calcularSimulacaoSAC,
  converterTaxaAnualParaMensal,
  validarCaptacaoCampo,
} from "./simulador-campo-offline";

describe("Simulador e Regras de Campo Offline", () => {
  it("converte taxa anual para mensal corretamente", () => {
    // 12% a.a. => ~0.9488% a.m.
    const iMensal = converterTaxaAnualParaMensal(12);
    expect(iMensal).toBeGreaterThan(0.0094);
    expect(iMensal).toBeLessThan(0.0096);

    expect(converterTaxaAnualParaMensal(0)).toBe(0);
  });

  it("calcula simulacao SAC com amortizacao constante e juros decrescentes", () => {
    const params = {
      valorImovel: 500000,
      valorEntrada: 100000,
      prazoMeses: 360,
      taxaJurosAnual: 10,
    };
    const res = calcularSimulacaoSAC(params);

    expect(res.valorFinanciado).toBe(400000);
    expect(res.amortizacaoMensal).toBeCloseTo(400000 / 360, 1);
    expect(res.primeiraParcela).toBeGreaterThan(res.ultimaParcela);
    expect(res.rendaMinimaRecomendada).toBeCloseTo(res.primeiraParcela / 0.3, 1);
    expect(res.totalPago).toBe(res.valorFinanciado + res.totalJuros);
  });

  it("calcula simulacao PRICE com parcelas fixas", () => {
    const params = {
      valorImovel: 500000,
      valorEntrada: 100000,
      prazoMeses: 360,
      taxaJurosAnual: 10,
    };
    const res = calcularSimulacaoPRICE(params);

    expect(res.valorFinanciado).toBe(400000);
    expect(res.parcelaFixa).toBeGreaterThan(0);
    expect(res.rendaMinimaRecomendada).toBeCloseTo(res.parcelaFixa / 0.3, 1);
    expect(res.totalPago).toBeCloseTo(res.parcelaFixa * 360, 0);
  });

  it("compara SAC e PRICE demonstrando economia no SAC", () => {
    const params = {
      valorImovel: 800000,
      valorEntrada: 200000,
      prazoMeses: 360,
      taxaJurosAnual: 9.5,
    };
    const comp = calcularSimulacaoComparativa(params);

    expect(comp.percentualEntrada).toBe(25);
    // SAC sempre paga menos juros totais que PRICE
    expect(comp.economiaSAC).toBeGreaterThan(0);
    expect(comp.sac.primeiraParcela).toBeGreaterThan(comp.price.parcelaFixa);
    expect(comp.sac.ultimaParcela).toBeLessThan(comp.price.parcelaFixa);
  });

  it("calcula garantias e repasse de locacao respeitando a Lei 8.245/91", () => {
    const params = {
      valorAluguel: 3500,
      taxaAdministracaoPercentual: 10,
      taxaSeguroFiancaMensalPercentual: 11,
    };
    const loc = calcularParametrosLocacao(params);

    expect(loc.valorAluguel).toBe(3500);
    expect(loc.caucaoDinheiro3x).toBe(10500); // 3x aluguel
    expect(loc.taxaAdministracaoValor).toBe(350);
    expect(loc.repasseLiquidoProprietario).toBe(3150);
    expect(loc.seguroFiancaMensal).toBe(385);
  });

  it("calcula distancia em metros entre duas coordenadas GPS de Tangará da Serra", () => {
    // Ponto 1: Praça dos Pioneiros / Centro de Tangará (-14.6225, -57.4915)
    // Ponto 2: Jardim Europa (-14.6150, -57.4800)
    const dist = calcularDistanciaMetros(-14.6225, -57.4915, -14.615, -57.48);
    expect(dist).toBeGreaterThan(500);
    expect(dist).toBeLessThan(3000);

    // Mesma coordenada deve resultar em 0 metros
    expect(calcularDistanciaMetros(-14.6225, -57.4915, -14.6225, -57.4915)).toBe(0);
  });

  it("valida campos obrigatorios de captacao em campo", () => {
    const invalido = validarCaptacaoCampo({
      tipoImovel: "",
      bairro: "",
      valorVenda: 0,
      proprietarioNome: "Ab",
      proprietarioTelefone: "123",
    });
    expect(invalido.valido).toBe(false);
    expect(invalido.erros.length).toBeGreaterThan(3);

    const valido = validarCaptacaoCampo({
      tipoImovel: "Casa em Condomínio",
      bairro: "Jardim Europa",
      valorVenda: 850000,
      proprietarioNome: "Carlos Alberto de Oliveira",
      proprietarioTelefone: "(65) 99988-7766",
      areaTerreno: 450,
    });
    expect(valido.valido).toBe(true);
    expect(valido.erros.length).toBe(0);
  });
});

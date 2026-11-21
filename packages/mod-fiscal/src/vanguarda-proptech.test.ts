import { describe, expect, it } from "vitest";
import { ServicoEsteiraCreditoHabitacional } from "./esteira-credito-habitacional.ts";
import { ServicoPrecificacaoAvm } from "./precificacao-avm.ts";
import { ServicoVistoriaVisaoComputacional } from "./vistoria-visao-computacional.ts";
import { ServicoZoneamentoTangaraSerra } from "./zoneamento-tangara-serra.ts";

describe("Esteira Autônoma de Crédito Habitacional Multibancos", () => {
  it("deve simular financiamento SAC com sucesso respeitando a margem prudencial de 30% da renda", () => {
    const resultado = ServicoEsteiraCreditoHabitacional.simularCredito({
      valorImovel: 400000,
      valorEntrada: 80000, // 20%
      saldoFgts: 20000,
      rendaFamiliarBruta: 12000,
      prazoMeses: 360,
      sistemaAmortizacao: "SAC",
    });

    expect(resultado.valorFinanciado).toBe(300000);
    expect(resultado.percentualFinanciamento).toBe(75);
    expect(resultado.elegivel).toBe(true);
    expect(resultado.primeiraPrestacao).toBeGreaterThan(resultado.ultimaPrestacao);
    expect(resultado.comprometimentoRendaPrimeiraParcela).toBeLessThanOrEqual(30.01);
    expect(resultado.tabelaResumoAmortizacao.length).toBeGreaterThan(0);
  });

  it("deve reprovar operação quando comprometimento de renda ultrapassar o limite regulatório de 30%", () => {
    const resultado = ServicoEsteiraCreditoHabitacional.simularCredito({
      valorImovel: 600000,
      valorEntrada: 120000,
      rendaFamiliarBruta: 6000, // Renda baixa para valor de 480k
      prazoMeses: 360,
      sistemaAmortizacao: "PRICE",
    });

    expect(resultado.elegivel).toBe(false);
    expect(resultado.motivoIneligibilidade).toContain("compromete");
    expect(resultado.rendaMinimaExigida).toBeGreaterThan(10000);
  });

  it("deve simular Tabela Price mantendo a prestação inicial e final equivalentes", () => {
    const resultado = ServicoEsteiraCreditoHabitacional.simularCredito({
      valorImovel: 250000,
      valorEntrada: 50000,
      rendaFamiliarBruta: 8500,
      prazoMeses: 240,
      sistemaAmortizacao: "PRICE",
    });

    expect(resultado.elegivel).toBe(true);
    expect(resultado.primeiraPrestacao).toBe(resultado.ultimaPrestacao);
  });
});

describe("Inteligência Geoespacial e Plano Diretor de Tangará da Serra (LC 317/2024)", () => {
  it("deve calcular potencial construtivo para lote no Residencial Manancial (Zona ZR_2)", () => {
    const laudo = ServicoZoneamentoTangaraSerra.avaliarViabilidadeTerreno({
      nomeBairroOuLoteamento: "Residencial Manancial",
      areaTerrenoMetros2: 360,
      usoPretendido: "RESIDENCIAL_UNIFAMILIAR",
    });

    expect(laudo.municipio).toBe("Tangará da Serra - MT");
    expect(laudo.zonaIdentificada.siglaZona).toBe("ZR_2");
    expect(laudo.potencialConstrutivo.areaMaximaConstrucaoTerreo).toBe(234); // 65% de 360
    expect(laudo.potencialConstrutivo.areaConstruidaComputavelBasica).toBe(540); // 1.5 * 360
    expect(laudo.parecerUsoPretendido.statusViabilidade).toBe("APROVADO_DIRETO");
  });

  it("deve reprovar uso residencial na Zona Industrial de Tangará da Serra", () => {
    const laudo = ServicoZoneamentoTangaraSerra.avaliarViabilidadeTerreno({
      nomeBairroOuLoteamento: "Distrito Industrial",
      areaTerrenoMetros2: 2500,
      usoPretendido: "RESIDENCIAL_MULTIFAMILIAR",
    });

    expect(laudo.zonaIdentificada.siglaZona).toBe("ZI");
    expect(laudo.parecerUsoPretendido.statusViabilidade).toBe("USO_NAO_CONFORME");
    expect(laudo.parecerUsoPretendido.justificativaTecnica).toContain("proíbe construções residenciais");
  });
});

describe("Motor de Precificação Algorítmica AVM (Tangará da Serra)", () => {
  it("deve calcular preço justo, intervalo de confiança e liquidez preditiva para casa térrea", () => {
    const laudo = ServicoPrecificacaoAvm.avaliarImovel({
      bairro: "Residencial Manancial",
      tipoImovel: "CASA_TERREA",
      areaUtilMetros2: 120,
      quartos: 3,
      suites: 1,
      vagasGaragem: 2,
      padraoAcabamento: "ALTO_PADRAO",
      estadoConservacao: "NOVO_PRIMEIRA_LOCACAO",
    });

    expect(laudo.municipio).toBe("Tangará da Serra - MT");
    expect(laudo.valorEstimadoJusto).toBeGreaterThan(450000);
    expect(laudo.faixaConfianca.valorPisoLiquidezRapida).toBeLessThan(laudo.valorEstimadoJusto);
    expect(laudo.faixaConfianca.valorTetoMaximoNegociacao).toBeGreaterThan(laudo.valorEstimadoJusto);
    expect(laudo.projecaoLocacaoMensal.aluguelSugeridoMensal).toBeGreaterThan(2000);
    expect(laudo.comparaveisAmostrais.length).toBe(3);
  });
});

describe("Vistoria Imobiliária com Inteligência Artificial e Visão Computacional", () => {
  it("deve emitir laudo pericial completo com hash de autenticidade SHA-256", () => {
    const laudo = ServicoVistoriaVisaoComputacional.emitirLaudoVistoriaCompleto({
      tipoVistoria: "ENTRADA_CHECKIN",
      codigoImovel: "AP-102",
      enderecoImovel: "Rua das Rosas, 45 - Residencial Manancial",
      locatarioOuProprietario: "Lucas Mendonça Silva",
    });

    expect(laudo.idLaudo).toContain("LVD-IN");
    expect(laudo.scoreGeralImovel).toBeGreaterThanOrEqual(90);
    expect(laudo.hashAutenticidadeSha256).toMatch(/^SHA256-[0-9a-f]{64}$/);
    expect(laudo.comodosInspecionados.length).toBeGreaterThan(0);
  });

  it("deve comparar check-in e check-out identificando avarias de responsabilidade do locatário", () => {
    const laudoEntrada = ServicoVistoriaVisaoComputacional.emitirLaudoVistoriaCompleto({
      tipoVistoria: "ENTRADA_CHECKIN",
      codigoImovel: "CS-204",
      enderecoImovel: "Av. Brasil, 1200 - Centro",
      locatarioOuProprietario: "Carlos Andrade",
    });

    const comparativo = ServicoVistoriaVisaoComputacional.compararCheckinCheckout(laudoEntrada, 82);

    expect(comparativo.deltaDesgasteGeral).toBeGreaterThan(0);
    expect(comparativo.avariasNovasNaoPresentesNoCheckin.length).toBeGreaterThan(0);
    expect(comparativo.custoTotalReparosLocatario).toBeGreaterThan(0);
    expect(comparativo.termoDevolucaoCaucaoSugerido).toBe("RETENCAO_PARCIAL");
  });
});

import { describe, expect, it } from "vitest";
import { ArredondamentoRfb, CalculadoraRtcOficialRFB } from "./receita-federal-rtc.ts";

describe("Motor Fiscal Oficial da Receita Federal (RTC / Lei Complementar 2026)", () => {
  describe("Arredondamento Bancário Half-Even (ABNT NBR 5891)", () => {
    it("arredonda corretamente valores monetários com regra de empate par", () => {
      // 2.525 com 2 casas: o 2 anterior é par, logo arredonda para 2.52 (ou 2.53 se for ímpar)
      expect(ArredondamentoRfb.halfEven(2.525, 2)).toBe(2.52);
      expect(ArredondamentoRfb.halfEven(2.535, 2)).toBe(2.54);
      expect(ArredondamentoRfb.valorMonetario(100.555)).toBe(100.56);
      expect(ArredondamentoRfb.valorMonetario(100.545)).toBe(100.54);
    });

    it("converte valores para centavos e de volta sem perdas de precisão", () => {
      expect(ArredondamentoRfb.emCentavos(1250.75)).toBe(125075);
      expect(ArredondamentoRfb.centavosParaDecimal(125075)).toBe(1250.75);
    });
  });

  describe("Cálculo Oficial RTC Item (Modo Teste 2026)", () => {
    it("calcula CBS (0,9%) e IBS (0,1%) na fase de transição de 2026", () => {
      const item = {
        numeroItem: 1,
        descricao: "Serviço Técnico de Engenharia e Avaliação Imobiliária",
        valorItem: 10000.0,
        valorFrete: 0,
        valorSeguro: 0,
        outrasDespesas: 0,
        valorDescontoIncondicional: 0,
        deducaoRedutorSocial: 0,
        percentualReducaoCbs: 0,
        percentualReducaoIbs: 0,
        percentualDiferimentoCbs: 0,
        percentualDiferimentoIbs: 0,
        aliquotaImpostoSeletivo: 0,
        regimeImobiliario: "nenhum" as const,
      };

      const memoria = CalculadoraRtcOficialRFB.calcularItem(item, { modoTeste2026: true, ano: 2026 });

      expect(memoria.baseCalculo).toBe(10000.0);
      expect(memoria.aliquotaNominalCbs).toBe(0.9);
      expect(memoria.valorDevidoCbs).toBe(90.0); // 0,9% de 10.000 = R$ 90,00
      expect(memoria.valorDevidoIbsTotal).toBe(10.0); // 0,1% de 10.000 = R$ 10,00
      expect(memoria.totalTributosRtc).toBe(100.0); // 1,0% total teste = R$ 100,00
      expect(memoria.cargaTributariaEfetivaPercentual).toBe(1.0);
    });

    it("aplica deslocamento de alíquotas para compra governamental da União", () => {
      const item = {
        numeroItem: 1,
        descricao: "Contrato de Fornecimento para Órgão da União",
        valorItem: 50000.0,
        valorFrete: 0,
        valorSeguro: 0,
        outrasDespesas: 0,
        valorDescontoIncondicional: 0,
        deducaoRedutorSocial: 0,
        percentualReducaoCbs: 0,
        percentualReducaoIbs: 0,
        percentualDiferimentoCbs: 0,
        percentualDiferimentoIbs: 0,
        aliquotaImpostoSeletivo: 0,
        regimeImobiliario: "nenhum" as const,
      };

      const memoria = CalculadoraRtcOficialRFB.calcularItem(item, {
        modoTeste2026: true,
        ano: 2026,
        enteGovernamental: "uniao",
      });

      // Em compras da União, o IBS é absorvido integralmente pela CBS
      expect(memoria.aliquotaNominalCbs).toBe(1.0); // 0,9% + 0,1% = 1,0%
      expect(memoria.valorDevidoCbs).toBe(500.0);
      expect(memoria.valorDevidoIbsTotal).toBe(0.0);
      expect(memoria.totalTributosRtc).toBe(500.0);
    });
  });

  describe("Regimes Especiais Imobiliários (Corretagem, RET e Locação)", () => {
    it("aplica a redução constitucional de 50% nos honorários de corretagem", () => {
      // Venda de imóvel de R$ 500.000 com comissão de 6% (R$ 30.000)
      const resultado = CalculadoraRtcOficialRFB.calcularOperacaoImobiliaria({
        tipoOperacao: "corretagem_venda",
        valorContratoOuReceita: 500000.0,
        percentualComissao: 6.0,
        modoTeste2026: false, // Simulação com alíquota plena da reforma
        ano: 2033,
      });

      expect(resultado.valorHonorariosCorretagem).toBe(30000.0);
      // Redução de 50%: CBS cai de 8,8% para 4,4% e IBS cai de 17,7% para 8,85%
      // Total 13,25%
      expect(resultado.cargaEfetivaPercentual).toBe(13.25);
      expect(resultado.totalTributosRtc).toBe(3975.0); // 13,25% de 30.000
      expect(resultado.honorariosLiquidos).toBe(26025.0);
    });

    it("apura DARF do RET 4% para Incorporação Imobiliária com Patrimônio de Afetação", () => {
      // Receita mensal de vendas da construtora: R$ 1.200.000,00
      const resultado = CalculadoraRtcOficialRFB.calcularOperacaoImobiliaria({
        tipoOperacao: "incorporacao_ret",
        valorContratoOuReceita: 1200000.0,
        enquadramentoRet: "ret_geral_4pct",
      });

      const ret = resultado as any;
      expect(ret.tipoOperacao).toBe("incorporacao_ret");
      expect(ret.aliquotaRetPercentual).toBe(4.0);
      expect(ret.valorTotalDarfRet).toBe(48000.0); // 4% de 1.200.000
      expect(ret.valorTotalDarfRetCentavos).toBe(4800000);
      expect(ret.codigoReceitaDarf).toBe("4095");
      expect(ret.detalhamentoTributos.irpj).toBe(20520.0); // 1,71%
      expect(ret.detalhamentoTributos.pis).toBe(4440.0); // 0,37%
      expect(ret.detalhamentoTributos.cofins).toBe(20520.0); // 1,71%
      expect(ret.detalhamentoTributos.csll).toBe(2520.0); // 0,21%
    });

    it("deduz o redutor social residencial em locações de bens imóveis", () => {
      // Aluguel residencial de R$ 2.000 com dedução social de R$ 600
      const resultado = CalculadoraRtcOficialRFB.calcularOperacaoImobiliaria({
        tipoOperacao: "locacao_residencial",
        valorContratoOuReceita: 2000.0,
        modoTeste2026: true,
        ano: 2026,
      });

      expect(resultado.valorAluguelBruto).toBe(2000.0);
      expect(resultado.deducaoRedutorSocial).toBe(600.0);
      expect(resultado.baseCalculoEfetiva).toBe(1400.0); // 2000 - 600
    });
  });

  describe("Totalização e Split Payment da RFB", () => {
    it("consolida itens múltiplos e gera liquidação split payment", () => {
      const itens = [
        {
          numeroItem: 1,
          descricao: "Taxa de Intermediação de Imóvel Residencial",
          valorItem: 15000.0,
          valorFrete: 0,
          valorSeguro: 0,
          outrasDespesas: 0,
          valorDescontoIncondicional: 0,
          deducaoRedutorSocial: 0,
          percentualReducaoCbs: 0,
          percentualReducaoIbs: 0,
          percentualDiferimentoCbs: 0,
          percentualDiferimentoIbs: 0,
          aliquotaImpostoSeletivo: 0,
          regimeImobiliario: "corretagem_imobiliaria" as const,
        },
      ];

      const resultado = CalculadoraRtcOficialRFB.processarOperacao(itens, {
        modoTeste2026: true,
        ano: 2026,
      });

      expect(resultado.totais.valorTotalOperacao).toBe(15000.0);
      expect(resultado.totais.splitPayment.retencaoTotalFisco).toBe(resultado.totais.valorTotalTributosRtc);
      expect(resultado.totais.splitPayment.valorLiquidoFornecedor).toBe(
        resultado.totais.valorTotalOperacao - resultado.totais.valorTotalTributosRtc,
      );
    });
  });

  describe("Cálculo de Módulo 11 e Chave de Acesso Oficial da NFS-e Nacional", () => {
    it("calcula corretamente o dígito verificador módulo 11 conforme algoritmo Serpro/RFB", () => {
      const chave49 = "5107909210000100000000126051111111100011112345678";
      const dv = ArredondamentoRfb.calcularModulo11(chave49);
      expect(Number.isInteger(dv)).toBe(true);
      expect(dv).toBeGreaterThanOrEqual(0);
      expect(dv).toBeLessThanOrEqual(9);
    });
  });

  describe("Comparador Oficial de Regimes Tributários", () => {
    it("compara corretagem no Lucro Presumido vs Simples vs RTC 2026 vs RTC Pleno 2033", () => {
      const comparativo = CalculadoraRtcOficialRFB.compararRegimesTributarios({
        tipoAtividade: "corretagem_imobiliaria",
        valorOperacao: 30000.0,
        aliquotaIssMunicipal: 3.0,
        aliquotaEfetivaSimples: 6.0,
      });

      expect(comparativo.valorOperacao).toBe(30000.0);
      expect(comparativo.cenarios.length).toBe(4);

      const cenarioLp = comparativo.cenarios.find((c) => c.nomeRegime.includes("Lucro Presumido"));
      const cenarioRtcPleno = comparativo.cenarios.find((c) => c.nomeRegime.includes("Regime Pleno"));

      expect(cenarioLp).toBeDefined();
      expect(cenarioRtcPleno).toBeDefined();
      expect(cenarioLp?.totalTributosDevidos).toBe(4299.0);
      expect(cenarioRtcPleno?.totalTributosDevidos).toBe(3975.0);
      expect(cenarioRtcPleno?.diferencaVsRegimeAtual).toBe(324.0);
      expect(cenarioRtcPleno?.retencaoSplitPayment).toBe(3975.0);
    });
  });

  describe("Apuração de Créditos da Construção Civil (Art. 295 PLP 68/2024)", () => {
    it("apura créditos de materiais da obra e abate do débito bruto de venda da unidade", () => {
      const apuracao = CalculadoraRtcOficialRFB.calcularCreditoConstrucaoCivil({
        valorReceitaVendaImovel: 500000.0,
        insumos: [
          { descricao: "Aço CA-50 e Vergalhões Gerdau", valorAquisicao: 60000.0, aliquotaCbs: 8.8, aliquotaIbs: 17.7 },
          { descricao: "Cimento CP II Votoran", valorAquisicao: 40000.0, aliquotaCbs: 8.8, aliquotaIbs: 17.7 },
          {
            descricao: "Esquadrias de Alumínio e Vidros",
            valorAquisicao: 30000.0,
            aliquotaCbs: 8.8,
            aliquotaIbs: 17.7,
          },
        ],
      });

      expect(apuracao.valorReceitaVendaImovel).toBe(500000.0);
      expect(apuracao.totalInsumosAquisicao).toBe(130000.0);
      expect(apuracao.creditoTotalCbs).toBe(11440.0);
      expect(apuracao.creditoTotalIbs).toBe(23010.0);
      expect(apuracao.creditoTotalApropriavel).toBe(34450.0);
      expect(apuracao.debitoBrutoTotal).toBe(66250.0);
      expect(apuracao.tributoLiquidoFinalDevido).toBe(31800.0);
      expect(apuracao.cargaTributariaEfetivaComCreditos).toBe(6.36);
    });
  });

  describe("Gerador Oficial do Espelho DANFSe Nacional (Padrão RFB / Serpro Cotec 342/2026)", () => {
    it("emite espelho de NFS-e estruturado com tags IBSCBS e XML válido", () => {
      const espelho = CalculadoraRtcOficialRFB.gerarEspelhoDanfseNacional({
        numeroNfse: 105,
        prestador: {
          cnpj: "11.222.333/0001-81",
          razaoSocial: "CASA NOVA GESTAO IMOBILIARIA LTDA",
          inscricaoMunicipal: "123456",
          endereco: "Avenida Brasil, 500, Centro",
          municipio: "Tangará da Serra",
          uf: "MT",
        },
        tomador: {
          documento: "111.222.333-44",
          tipoDocumento: "CPF",
          nomeRazaoSocial: "Cliente Exemplo Comprador",
          endereco: "Rua das Palmeiras, 120",
          municipio: "Tangará da Serra",
          uf: "MT",
        },
        servico: {
          cnae: "6821-8/01",
          descricaoCnae: "Corretagem na compra e venda e avaliação de imóveis",
          discriminacaoServico: "Honorários de Intermediação Imobiliária referente ao Loteamento Jardim Europa.",
          valorServico: 25000.0,
          aliquotaIssqn: 3.0,
        },
        regime: "corretagem_imobiliaria",
        ano: 2026,
        modoTeste2026: true,
      });

      expect(espelho.versaoLeiaute).toBe("1.01-RTC-2026");
      expect(espelho.chaveAcessoDanfse.startsWith("NFS")).toBe(true);
      expect(espelho.chaveAcessoDanfse.length).toBe(53);
      expect(espelho.tributacaoIbsCbs.percentualRedutor).toBe(50.0);
      expect(espelho.splitPayment.retencaoTotal).toBeGreaterThan(0);
      expect(espelho.splitPayment.statusIntegracao).toBe("HABILITADO_BANCO_CENTRAL_E_RFB");
      expect(espelho.xmlOficialString).toContain('<NFSe versao="1.01"');
      expect(espelho.xmlOficialString).toContain("<IBSCBS>");
      expect(espelho.xmlOficialString).toContain("<splitPayment");
    });
  });
});

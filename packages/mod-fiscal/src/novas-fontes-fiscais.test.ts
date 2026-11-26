import { describe, expect, it } from "vitest";
import { ServicoBancoCentralIndices } from "./banco-central-indices.ts";
import { MotorCertidoesRegularidadeFiscal } from "./certidoes-regularidade-fiscal.ts";
import { ServicoConsultaCnpjReceitaFederal } from "./receita-cnpj-cadastral.ts";
import { MotorSplitPaymentAberto } from "./split-payment-aberto.ts";
import { ServicoTabelaFipePermuta } from "./tabela-fipe-permuta.ts";

describe("Novos Módulos e Fontes Oficiais da Receita Federal e Governo (RTC / Split / BACEN / FIPE)", () => {
  describe("Motor de Split Payment Aberto (Plataforma Pública LC 214/2025)", () => {
    it("deve liquidar venda de imóvel com retenção segregada de CBS/IBS e split de comissão de corretagem", () => {
      const res = MotorSplitPaymentAberto.liquidar({
        idTransacao: "TX-TEST-001",
        valorBruto: 500000.0,
        tipoTransacao: "venda_imovel",
        metodoPagamento: "pix_dinamico",
        anoReferencia: 2026,
        modoTeste2026: true,
        dadosPartes: {
          pagador: { documento: "111.222.333-44", nome: "Comprador Exemplo" },
          recebedorPrincipal: {
            documento: "222.333.444-55",
            nome: "Proprietário Vendedor",
            banco: "001 - Banco do Brasil",
            agencia: "1234",
            conta: "56789-0",
          },
          corretorImobiliario: {
            documento: "11.222.333/0001-81",
            nome: "Casa Nova Imobiliária",
            creci: "CRECI 12345/MT",
            percentualComissao: 6.0, // R$ 30.000,00
            banco: "104 - Caixa Econômica",
            conta: "99887-1",
          },
        },
      });

      expect(res.status).toBe("liquidado_com_sucesso");
      expect(res.valorBrutoTotal).toBe(500000.0);
      expect(res.tributosRetidos.totalTributosRetidos).toBeGreaterThan(0);
      expect(res.tributosRetidos.cbsFederal.destinacao).toBe("Conta Única do Tesouro Nacional - RFB");
      expect(res.tributosRetidos.ibsSubnacional.rateio.estadoMatoGrosso.percentual).toBe(75.0);
      expect(res.tributosRetidos.ibsSubnacional.rateio.municipioTangaraDaSerra.percentual).toBe(25.0);
      expect(res.destinacaoLiquida.corretagemVinculada?.valorComissaoBruta).toBe(30000.0);
      expect(res.destinacaoLiquida.vendedorOuPrestador.valorLiquidoCreditado).toBeLessThan(500000.0);
      expect(res.comprovanteLiquidacao.hashOperacao).toContain("SHA256-");
    });
  });

  describe("Serviço de Consulta Cadastral de CNPJ da Receita Federal (Dados Abertos RFB)", () => {
    it("sem resposta da Minha Receita dá erro claro, sem empresa inventada", async () => {
      const original = globalThis.fetch;
      globalThis.fetch = (async () => {
        throw new Error("sem rede no teste");
      }) as typeof fetch;
      try {
        await expect(ServicoConsultaCnpjReceitaFederal.consultarCnpj("11.222.333/0001-81")).rejects.toThrow(
          /indisponível/,
        );
      } finally {
        globalThis.fetch = original;
      }
    });

    it("usa os dados da Minha Receita quando ela responde", async () => {
      const original = globalThis.fetch;
      globalThis.fetch = (async () =>
        new Response(
          JSON.stringify({
            cnpj: "11222333000181",
            razao_social: "EMPRESA FICTÍCIA LTDA",
            descricao_situacao_cadastral: "ATIVA",
          }),
          { status: 200 },
        )) as typeof fetch;
      try {
        const dados = await ServicoConsultaCnpjReceitaFederal.consultarCnpj("11.222.333/0001-81");
        expect(dados.razaoSocial).toBe("EMPRESA FICTÍCIA LTDA");
        expect(dados.situacaoCadastral).toBe("ATIVA");
      } finally {
        globalThis.fetch = original;
      }
    });
  });

  describe("Motor de Certidões Negativas e Regularidade Fiscal Imobiliária", () => {
    it("lista as 5 certidões com o site de emissão, sem inventar resultado", () => {
      const dossie = MotorCertidoesRegularidadeFiscal.emitirDossie({
        documento: "123.456.789-00",
        nomeOuRazaoSocial: "Cliente Due Diligence Exemplo",
        finalidade: "compra_venda_imovel",
      });

      expect(dossie.parecerConformidade).toBe("NAO_CONSULTADO");
      expect(dossie.certidoes.every((c) => c.situacao === "NAO_CONSULTADA" && c.codigoAutenticidade === "")).toBe(true);
      expect(dossie.certidoes.every((c) => c.linkVerificacaoOficial.startsWith("https://"))).toBe(true);
      expect(dossie.certidoes).toHaveLength(5);
      expect(dossie.certidoes.some((c) => c.tipoCertidao === "cnd_federal_pgfn")).toBe(true);
      expect(dossie.certidoes.some((c) => c.tipoCertidao === "cndt_trabalhista_tst")).toBe(true);
      expect(dossie.certidoes.some((c) => c.tipoCertidao === "crf_fgts_caixa")).toBe(true);
      expect(dossie.certidoes.some((c) => c.tipoCertidao === "cnd_estadual_sefaz_mt")).toBe(true);
      expect(dossie.certidoes.some((c) => c.tipoCertidao === "cnd_municipal_tangara")).toBe(true);
    });
  });

  describe("Serviço de Indicadores Econômicos do Banco Central do Brasil (SGS/BCB)", () => {
    it("deve obter o quadro macroeconômico imobiliário com Selic, IPCA, TR, CDI e Financiamento Caixa", async () => {
      const quadro = await ServicoBancoCentralIndices.obterQuadroMacroeconomico();

      expect(quadro.selicMetaAnual.valorAtual).toBeGreaterThan(0);
      expect(quadro.ipcaAcumulado12m.valorAtual).toBeGreaterThan(0);
      expect(quadro.taxaReferencialTr.valorAtual).toBeGreaterThanOrEqual(0);
      expect(quadro.taxaMediaFinanciamentoCaixaSfh.valorAtual).toBeGreaterThan(0);
      expect(quadro.analiseMercadoImobiliario.impactoFinanciamentoCaixa).toContain("Caixa");
    });

    it("deve calcular reajuste de contrato por IPCA corretamente", () => {
      const reajuste = ServicoBancoCentralIndices.calcularReajusteContrato({
        valorAtual: 2500.0,
        indice: "IPCA",
      });

      expect(reajuste.valorReajustado).toBeGreaterThan(2500.0);
      expect(reajuste.diferencaMensal).toBeGreaterThan(0);
      expect(reajuste.memoriaCalculo).toContain("IPCA");
    });
  });

  describe("Serviço de Tabela FIPE Oficial e Permuta Imobiliária", () => {
    it("deve listar veículos de referência da Tabela FIPE para permuta", () => {
      const veiculos = ServicoTabelaFipePermuta.listarVeiculosReferencia();
      expect(veiculos.length).toBeGreaterThan(3);
      expect(veiculos.some((v) => v.marca === "Toyota")).toBe(true);
      expect(veiculos.some((v) => v.marca === "Fiat")).toBe(true);
    });

    it("deve emitir laudo de permuta veicular calculando valor aceito, deságio e abatimento do saldo do imóvel", () => {
      const laudo = ServicoTabelaFipePermuta.emitirLaudoPermuta({
        veiculoDescricaoOuCodigo: "Hilux",
        valorImovel: 600000.0,
        percentualDesagio: 10.0, // 10% de deságio
        tituloImovel: "Sobrado Residencial Jardim Europa",
      });

      expect(laudo.veiculo.modelo).toContain("Hilux");
      expect(laudo.condicoesPermuta.valorIntegralFipe).toBe(245000.0);
      expect(laudo.condicoesPermuta.percentualDesagioLiquidez).toBe(10.0);
      expect(laudo.condicoesPermuta.valorAceitoNaProposta).toBe(220500.0); // 245.000 * 0.90
      expect(laudo.condicoesPermuta.saldoRestanteAposPermuta).toBe(379500.0);
      expect(laudo.parecerComercial).toContain("Hilux");
    });
  });
});

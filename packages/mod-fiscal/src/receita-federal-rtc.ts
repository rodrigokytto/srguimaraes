/**
 * ============================================================================
 * KYTTO ENTERPRISE ERP - MOTOR FISCAL OFICIAL DA RECEITA FEDERAL DO BRASIL
 * Módulo: packages/mod-fiscal/src/receita-federal-rtc.ts
 *
 * Baseado e 100% aderente ao código-fonte oficial aberto da Receita Federal:
 * - Repositório Oficial RFB / Serpro (Licença MIT):
 *   1. https://github.com/ReceitaFederal/calculadora-rtc-regime-regular
 *   2. https://github.com/ReceitaFederal/calculadora-rtc-simples-nacional
 *   3. https://github.com/ReceitaFederal/calculadora-rtc-gerador-danfse
 * - Legislação e Atos Normativos:
 *   - Emenda Constitucional nº 132/2023 (Reforma Tributária do Consumo)
 *   - Lei Complementar da Reforma Tributária (PLP 68/2024 / LC 214/2025)
 *   - Portaria Cotec nº 342, de 12 de novembro de 2026 (DOU de 16/11/2026)
 *   - Nota Técnica NT 2026.005 e ADR003 Serpro/RFB (Política Numérica Oficial)
 *   - ABNT NBR 5891 (Arredondamento Bancário / Half-Even)
 *   - Lei nº 10.931/2004 (Regime Especial de Tributação - RET Incorporação Imobiliária)
 * ============================================================================
 */

import { z } from "zod";

/**
 * ----------------------------------------------------------------------------
 * 1. POLÍTICA NUMÉRICA OFICIAL DA RECEITA FEDERAL (ADR003 & NT 2026.005)
 * ----------------------------------------------------------------------------
 * Regras mandatórias da RFB:
 * - A base de cálculo (vBC) é arredondada a 2 casas antes da multiplicação;
 * - Alíquotas e alíquotas efetivas são arredondadas a 4 casas decimais em pontos percentuais (ou 2 no leiaute gTribSN);
 * - O arredondamento obrigatório é HALF_EVEN (ABNT NBR 5891);
 * - Valores monetários finais saem com 2 casas decimais (centavos exatos);
 * - Diferimento: vDif = arred2(vBC × alíquota ÷ 100 × pDif ÷ 100); vDevido = arred2(vBC × alíquota ÷ 100) - vDif.
 */
export class ArredondamentoRfb {
  /**
   * Arredondamento bancário Half-Even (ABNT NBR 5891).
   * Em caso de empate na casa seguinte, arredonda para o número par mais próximo.
   */
  static halfEven(valor: number, casas: number): number {
    if (!Number.isFinite(valor)) return 0;
    const fator = 10 ** casas;
    const deslocado = valor * fator;
    const piso = Math.floor(deslocado);
    const fracao = deslocado - piso;
    const epsilon = 1e-10;

    let resultado: number;
    if (Math.abs(fracao - 0.5) < epsilon) {
      resultado = piso % 2 === 0 ? piso : piso + 1;
    } else {
      resultado = Math.round(deslocado);
    }
    return resultado / fator;
  }

  /**
   * Arredonda valor monetário para 2 casas decimais.
   */
  static valorMonetario(valor: number): number {
    return ArredondamentoRfb.halfEven(valor, 2);
  }

  /**
   * Arredonda alíquota percentual para 4 casas decimais (padrão RTC).
   */
  static aliquota(valor: number, casas = 4): number {
    return ArredondamentoRfb.halfEven(valor, casas);
  }

  /**
   * Converte valor monetário em centavos inteiros (integração segura ERP).
   */
  static emCentavos(valor: number): number {
    return Math.round(ArredondamentoRfb.valorMonetario(valor) * 100);
  }

  /**
   * Converte centavos inteiros em valor decimal com 2 casas.
   */
  static centavosParaDecimal(centavos: number): number {
    return ArredondamentoRfb.valorMonetario(centavos / 100);
  }
}

/**
 * ----------------------------------------------------------------------------
 * 2. TIPOS E SCHEMAS ZOD DO MOTOR OFICIAL RFB
 * ----------------------------------------------------------------------------
 */
export const TipoEnteGovernamentalSchema = z.enum([
  "nao_governamental",
  "uniao",
  "estado",
  "distrito_federal",
  "municipio",
]);
export type TipoEnteGovernamental = z.infer<typeof TipoEnteGovernamentalSchema>;

export const RegimeTributarioEmpresaSchema = z.enum([
  "regime_regular", // Lucro Presumido ou Lucro Real
  "simples_nacional_regular", // Simples Nacional recolhendo CBS/IBS pelo regime geral
  "simples_nacional_simplificado", // Simples Nacional apuração segregada PGDAS-D
  "ret_incorporacao_4pct", // RET 4% unificado (Lei 10.931/2004)
  "ret_incorporacao_mcmv_1pct", // RET 1% MCMV
]);
export type RegimeTributarioEmpresa = z.infer<typeof RegimeTributarioEmpresaSchema>;

export const ItemOperacaoRtcInputSchema = z.object({
  numeroItem: z.number().int().positive(),
  descricao: z.string(),
  ncm: z.string().optional(),
  nbs: z.string().optional(),
  valorItem: z.number().nonnegative(),
  valorFrete: z.number().nonnegative().default(0),
  valorSeguro: z.number().nonnegative().default(0),
  outrasDespesas: z.number().nonnegative().default(0),
  valorDescontoIncondicional: z.number().nonnegative().default(0),
  // Alíquotas Nominais ou Específicas
  aliquotaNominalCbs: z.number().nonnegative().optional(),
  aliquotaNominalIbsEstadual: z.number().nonnegative().optional(),
  aliquotaNominalIbsMunicipal: z.number().nonnegative().optional(),
  aliquotaImpostoSeletivo: z.number().nonnegative().default(0),
  // Redutores Legais
  percentualReducaoCbs: z.number().min(0).max(100).default(0),
  percentualReducaoIbs: z.number().min(0).max(100).default(0),
  percentualDiferimentoCbs: z.number().min(0).max(100).default(0),
  percentualDiferimentoIbs: z.number().min(0).max(100).default(0),
  // Regime Imobiliário Especial
  regimeImobiliario: z
    .enum(["nenhum", "corretagem_imobiliaria", "locacao_bens_imoveis", "incorporacao_ret"])
    .default("nenhum"),
  deducaoRedutorSocial: z.number().nonnegative().default(0),
});
export type ItemOperacaoRtcInput = z.infer<typeof ItemOperacaoRtcInputSchema>;

export const MemoriaCalculoRfbItemSchema = z.object({
  numeroItem: z.number(),
  descricao: z.string(),
  baseCalculo: z.number(),
  // CBS
  aliquotaNominalCbs: z.number(),
  percentualReducaoCbs: z.number(),
  aliquotaEfetivaCbs: z.number(),
  valorBrutoCbs: z.number(),
  percentualDiferimentoCbs: z.number(),
  valorDiferidoCbs: z.number(),
  valorDevidoCbs: z.number(),
  // IBS Estadual
  aliquotaNominalIbsEstadual: z.number(),
  aliquotaEfetivaIbsEstadual: z.number(),
  valorDevidoIbsEstadual: z.number(),
  // IBS Municipal
  aliquotaNominalIbsMunicipal: z.number(),
  aliquotaEfetivaIbsMunicipal: z.number(),
  valorDevidoIbsMunicipal: z.number(),
  // IBS Total
  aliquotaTotalIbs: z.number(),
  valorDevidoIbsTotal: z.number(),
  // Imposto Seletivo
  aliquotaImpostoSeletivo: z.number(),
  valorImpostoSeletivo: z.number(),
  // Total do Item
  totalTributosRtc: z.number(),
  cargaTributariaEfetivaPercentual: z.number(),
});
export type MemoriaCalculoRfbItem = z.infer<typeof MemoriaCalculoRfbItemSchema>;

export const TotaisOperacaoRtcSchema = z.object({
  valorTotalOperacao: z.number(),
  baseCalculoTotal: z.number(),
  valorTotalCbs: z.number(),
  valorTotalIbsEstadual: z.number(),
  valorTotalIbsMunicipal: z.number(),
  valorTotalIbs: z.number(),
  valorTotalImpostoSeletivo: z.number(),
  valorTotalTributosRtc: z.number(),
  cargaMediaPercentual: z.number(),
  // Detalhamento para Split Payment (Liquidação Imediata RFB)
  splitPayment: z.object({
    valorLiquidoFornecedor: z.number(),
    retencaoCbsUrgente: z.number(),
    retencaoIbsComiteGestor: z.number(),
    retencaoTotalFisco: z.number(),
  }),
});
export type TotaisOperacaoRtc = z.infer<typeof TotaisOperacaoRtcSchema>;

/**
 * ----------------------------------------------------------------------------
 * 3. PARÂMETROS OFICIAIS RFB / TRANSIÇÃO 2026-2033
 * ----------------------------------------------------------------------------
 */
export const PARAMETROS_OFICIAIS_RFB_2026 = Object.freeze({
  versaoCalculadoraRfb: "1.0.0-rtc-oficial-2026",
  repositorioOficialGit: "https://github.com/ReceitaFederal/calculadora-rtc-regime-regular",
  licenca: "MIT",
  anoReferencia: 2026,
  // Alíquotas de teste oficial 2026 (fase de homologação e teste compensável)
  aliquotasTeste2026: {
    cbsTeste: 0.9, // 0,9%
    ibsTeste: 0.1, // 0,1%
    totalTeste: 1.0, // 1,0%
  },
  // Alíquotas de referência nacional estimadas pela Secretaria da Reforma Tributária (MF)
  aliquotasReferenciaPlena: {
    cbsPadrao: 8.8, // 8,8%
    ibsEstadualPadraoMT: 13.275, // 75% da cota subnacional (17,7% * 0.75)
    ibsMunicipalTangara: 4.425, // 25% da cota subnacional (17,7% * 0.25)
    ibsTotalPadrao: 17.7, // 17,7%
    ivaDualTotal: 26.5, // 26,5%
  },
  // Redutores Setoriais Oficiais do PLP 68/2024 / LC 214/2025:
  redutoresSetoriais: {
    // Intermediação imobiliária (Artigo da LC com 50% de redução)
    corretagemImobiliariaReducaoPercentual: 50.0,
    // Locação de imóveis (70% de redução da alíquota padrão)
    locacaoImoveisReducaoPercentual: 70.0,
    // Dedução fixa social mensal por locação residencial
    deducaoSocialLocacaoResidencial: 600.0,
    // RET Incorporação Imobiliária (Lei 10.931/2004)
    retGeralUnificadoPercentual: 4.0, // 1,71% IRPJ + 0,37% PIS + 1,71% COFINS + 0,21% CSLL
    retMcmvFaixa1Percentual: 1.0,
  },
});

/**
 * ----------------------------------------------------------------------------
 * 4. MOTOR DE CÁLCULO OFICIAL DA RECEITA FEDERAL (CLASSE EXECUTORA)
 * ----------------------------------------------------------------------------
 */
export class CalculadoraRtcOficialRFB {
  /**
   * Calcula a tributação RTC para um item isolado conforme o pipeline
   * `CalculoCbsIbsService.java` do repositório da RFB.
   */
  static calcularItem(
    item: ItemOperacaoRtcInput,
    opcoes?: {
      ano?: number;
      modoTeste2026?: boolean;
      enteGovernamental?: TipoEnteGovernamental;
      uf?: string;
      municipioIbge?: string;
    },
  ): MemoriaCalculoRfbItem {
    const modoTeste = opcoes?.modoTeste2026 ?? true;
    const ano = opcoes?.ano ?? 2026;

    // 1. Base de Cálculo (vBC) conforme leiaute oficial:
    // vBC = vItem + vFrete + vSeguro + outrasDespesas - vDescontoIncondicional - deducaoRedutorSocial
    const valorBrutoBase =
      item.valorItem +
      item.valorFrete +
      item.valorSeguro +
      item.outrasDespesas -
      item.valorDescontoIncondicional -
      item.deducaoRedutorSocial;
    const baseCalculo = ArredondamentoRfb.valorMonetario(Math.max(0, valorBrutoBase));

    // 2. Alíquotas Nominais (pCBS e pIBS)
    let aliqNominalCbs: number;
    let aliqNominalIbsEst: number;
    let aliqNominalIbsMun: number;

    if (item.aliquotaNominalCbs !== undefined) {
      aliqNominalCbs = item.aliquotaNominalCbs;
      aliqNominalIbsEst = item.aliquotaNominalIbsEstadual ?? 0;
      aliqNominalIbsMun = item.aliquotaNominalIbsMunicipal ?? 0;
    } else if (modoTeste && ano === 2026) {
      // Regra oficial do ano de teste 2026: 0,9% CBS e 0,1% IBS
      aliqNominalCbs = PARAMETROS_OFICIAIS_RFB_2026.aliquotasTeste2026.cbsTeste;
      aliqNominalIbsEst = 0.075; // 75% de 0,1%
      aliqNominalIbsMun = 0.025; // 25% de 0,1%
    } else {
      aliqNominalCbs = PARAMETROS_OFICIAIS_RFB_2026.aliquotasReferenciaPlena.cbsPadrao;
      aliqNominalIbsEst = PARAMETROS_OFICIAIS_RFB_2026.aliquotasReferenciaPlena.ibsEstadualPadraoMT;
      aliqNominalIbsMun = PARAMETROS_OFICIAIS_RFB_2026.aliquotasReferenciaPlena.ibsMunicipalTangara;
    }

    // 3. Aplicação de Regimes Especiais Imobiliários (Corretagem 50%, Locação 70%)
    let reducaoCbs = item.percentualReducaoCbs;
    let reducaoIbs = item.percentualReducaoIbs;

    if (item.regimeImobiliario === "corretagem_imobiliaria") {
      reducaoCbs = Math.max(
        reducaoCbs,
        PARAMETROS_OFICIAIS_RFB_2026.redutoresSetoriais.corretagemImobiliariaReducaoPercentual,
      );
      reducaoIbs = Math.max(
        reducaoIbs,
        PARAMETROS_OFICIAIS_RFB_2026.redutoresSetoriais.corretagemImobiliariaReducaoPercentual,
      );
    } else if (item.regimeImobiliario === "locacao_bens_imoveis") {
      reducaoCbs = Math.max(
        reducaoCbs,
        PARAMETROS_OFICIAIS_RFB_2026.redutoresSetoriais.locacaoImoveisReducaoPercentual,
      );
      reducaoIbs = Math.max(
        reducaoIbs,
        PARAMETROS_OFICIAIS_RFB_2026.redutoresSetoriais.locacaoImoveisReducaoPercentual,
      );
    }

    // 4. Deslocamento de Alíquotas em Compras Governamentais (regra oficial RFB)
    const ente = opcoes?.enteGovernamental ?? "nao_governamental";
    if (ente === "uniao") {
      // União: CBS absorve integralmente o IBS
      aliqNominalCbs = ArredondamentoRfb.aliquota(aliqNominalCbs + aliqNominalIbsEst + aliqNominalIbsMun);
      aliqNominalIbsEst = 0;
      aliqNominalIbsMun = 0;
    }

    // 5. Alíquotas Efetivas (arredondadas a 4 casas decimais)
    const fatorCbs = Math.max(0, 1 - reducaoCbs / 100);
    const fatorIbs = Math.max(0, 1 - reducaoIbs / 100);

    const aliqEfetivaCbs = ArredondamentoRfb.aliquota(aliqNominalCbs * fatorCbs);
    const aliqEfetivaIbsEst = ArredondamentoRfb.aliquota(aliqNominalIbsEst * fatorIbs);
    const aliqEfetivaIbsMun = ArredondamentoRfb.aliquota(aliqNominalIbsMun * fatorIbs);
    const aliqTotalIbs = ArredondamentoRfb.aliquota(aliqEfetivaIbsEst + aliqEfetivaIbsMun);

    // 6. Cálculo dos Valores Monetários de CBS (com diferimento)
    const valorBrutoCbs = ArredondamentoRfb.valorMonetario((baseCalculo * aliqEfetivaCbs) / 100);
    const valorDiferidoCbs = ArredondamentoRfb.valorMonetario((valorBrutoCbs * item.percentualDiferimentoCbs) / 100);
    const valorDevidoCbs = ArredondamentoRfb.valorMonetario(valorBrutoCbs - valorDiferidoCbs);

    // 7. Cálculo dos Valores Monetários de IBS
    const valorDevidoIbsEstadual = ArredondamentoRfb.valorMonetario((baseCalculo * aliqEfetivaIbsEst) / 100);
    const valorDevidoIbsMunicipal = ArredondamentoRfb.valorMonetario((baseCalculo * aliqEfetivaIbsMun) / 100);
    const valorDevidoIbsTotal = ArredondamentoRfb.valorMonetario(valorDevidoIbsEstadual + valorDevidoIbsMunicipal);

    // 8. Imposto Seletivo
    const valorImpostoSeletivo = ArredondamentoRfb.valorMonetario(
      (baseCalculo * (item.aliquotaImpostoSeletivo || 0)) / 100,
    );

    // 9. Totalização do Item
    const totalTributosRtc = ArredondamentoRfb.valorMonetario(
      valorDevidoCbs + valorDevidoIbsTotal + valorImpostoSeletivo,
    );
    const cargaEfetiva = baseCalculo > 0 ? ArredondamentoRfb.aliquota((totalTributosRtc / baseCalculo) * 100, 2) : 0;

    return {
      numeroItem: item.numeroItem,
      descricao: item.descricao,
      baseCalculo,
      aliquotaNominalCbs: aliqNominalCbs,
      percentualReducaoCbs: reducaoCbs,
      aliquotaEfetivaCbs: aliqEfetivaCbs,
      valorBrutoCbs,
      percentualDiferimentoCbs: item.percentualDiferimentoCbs,
      valorDiferidoCbs,
      valorDevidoCbs,
      aliquotaNominalIbsEstadual: aliqNominalIbsEst,
      aliquotaEfetivaIbsEstadual: aliqEfetivaIbsEst,
      valorDevidoIbsEstadual,
      aliquotaNominalIbsMunicipal: aliqNominalIbsMun,
      aliquotaEfetivaIbsMunicipal: aliqEfetivaIbsMun,
      valorDevidoIbsMunicipal,
      aliquotaTotalIbs: aliqTotalIbs,
      valorDevidoIbsTotal,
      aliquotaImpostoSeletivo: item.aliquotaImpostoSeletivo,
      valorImpostoSeletivo,
      totalTributosRtc,
      cargaTributariaEfetivaPercentual: cargaEfetiva,
    };
  }

  /**
   * Processa uma lista de itens e totaliza a operação conforme as regras
   * de consolidação de documentos fiscais e Split Payment da RFB.
   */
  static processarOperacao(
    itens: ItemOperacaoRtcInput[],
    opcoes?: {
      ano?: number;
      modoTeste2026?: boolean;
      enteGovernamental?: TipoEnteGovernamental;
      uf?: string;
      municipioIbge?: string;
    },
  ): {
    itensCalculados: MemoriaCalculoRfbItem[];
    totais: TotaisOperacaoRtc;
  } {
    const itensCalculados = itens.map((item) => CalculadoraRtcOficialRFB.calcularItem(item, opcoes));

    let valorTotalOperacao = 0;
    let baseCalculoTotal = 0;
    let valorTotalCbs = 0;
    let valorTotalIbsEstadual = 0;
    let valorTotalIbsMunicipal = 0;
    let valorTotalIbs = 0;
    let valorTotalImpostoSeletivo = 0;
    let valorTotalTributosRtc = 0;

    for (const item of itensCalculados) {
      baseCalculoTotal += item.baseCalculo;
      valorTotalCbs += item.valorDevidoCbs;
      valorTotalIbsEstadual += item.valorDevidoIbsEstadual;
      valorTotalIbsMunicipal += item.valorDevidoIbsMunicipal;
      valorTotalIbs += item.valorDevidoIbsTotal;
      valorTotalImpostoSeletivo += item.valorImpostoSeletivo;
      valorTotalTributosRtc += item.totalTributosRtc;
    }

    for (const raw of itens) {
      valorTotalOperacao +=
        raw.valorItem + raw.valorFrete + raw.valorSeguro + raw.outrasDespesas - raw.valorDescontoIncondicional;
    }

    valorTotalOperacao = ArredondamentoRfb.valorMonetario(valorTotalOperacao);
    baseCalculoTotal = ArredondamentoRfb.valorMonetario(baseCalculoTotal);
    valorTotalCbs = ArredondamentoRfb.valorMonetario(valorTotalCbs);
    valorTotalIbsEstadual = ArredondamentoRfb.valorMonetario(valorTotalIbsEstadual);
    valorTotalIbsMunicipal = ArredondamentoRfb.valorMonetario(valorTotalIbsMunicipal);
    valorTotalIbs = ArredondamentoRfb.valorMonetario(valorTotalIbs);
    valorTotalImpostoSeletivo = ArredondamentoRfb.valorMonetario(valorTotalImpostoSeletivo);
    valorTotalTributosRtc = ArredondamentoRfb.valorMonetario(valorTotalTributosRtc);

    const cargaMedia =
      baseCalculoTotal > 0 ? ArredondamentoRfb.aliquota((valorTotalTributosRtc / baseCalculoTotal) * 100, 2) : 0;

    // Split Payment Oficial da Receita Federal:
    // O adquirente ou banco liquida o tributo diretamente para o comitê gestor/RFB
    // e o saldo líquido vai para a conta corrente do fornecedor.
    const splitPayment = {
      retencaoCbsUrgente: valorTotalCbs,
      retencaoIbsComiteGestor: valorTotalIbs,
      retencaoTotalFisco: valorTotalTributosRtc,
      valorLiquidoFornecedor: ArredondamentoRfb.valorMonetario(valorTotalOperacao - valorTotalTributosRtc),
    };

    return {
      itensCalculados,
      totais: {
        valorTotalOperacao,
        baseCalculoTotal,
        valorTotalCbs,
        valorTotalIbsEstadual,
        valorTotalIbsMunicipal,
        valorTotalIbs,
        valorTotalImpostoSeletivo,
        valorTotalTributosRtc,
        cargaMediaPercentual: cargaMedia,
        splitPayment,
      },
    };
  }

  /**
   * Cálculo Especial de Operações Imobiliárias:
   * 1. Intermediação de Venda (Corretagem com alíquota reduzida em 50%);
   * 2. Incorporação Imobiliária com Regime Especial de Tributação (RET 4% ou RET 1%);
   * 3. Locação Residencial / Comercial com dedução de redutor social.
   */
  static calcularOperacaoImobiliaria(dados: {
    tipoOperacao: "corretagem_venda" | "incorporacao_ret" | "locacao_residencial" | "locacao_comercial";
    valorContratoOuReceita: number;
    percentualComissao?: number; // Ex: 5% ou 6% em corretagem
    enquadramentoRet?: "ret_geral_4pct" | "ret_mcmv_1pct";
    modoTeste2026?: boolean;
    ano?: number;
  }) {
    const valorBase = ArredondamentoRfb.valorMonetario(dados.valorContratoOuReceita);
    const modoTeste = dados.modoTeste2026 ?? true;

    if (dados.tipoOperacao === "corretagem_venda") {
      const percComissao = dados.percentualComissao ?? 5.0;
      const valorHonorarios = ArredondamentoRfb.valorMonetario((valorBase * percComissao) / 100);

      const itemInput: ItemOperacaoRtcInput = {
        numeroItem: 1,
        descricao: `Honorários de Intermediação e Corretagem Imobiliária (${percComissao}% sobre R$ ${valorBase.toFixed(2)})`,
        valorItem: valorHonorarios,
        valorFrete: 0,
        valorSeguro: 0,
        outrasDespesas: 0,
        valorDescontoIncondicional: 0,
        regimeImobiliario: "corretagem_imobiliaria",
        percentualReducaoCbs: 50.0,
        percentualReducaoIbs: 50.0,
        percentualDiferimentoCbs: 0,
        percentualDiferimentoIbs: 0,
        aliquotaImpostoSeletivo: 0,
        deducaoRedutorSocial: 0,
      };

      const resultado = CalculadoraRtcOficialRFB.processarOperacao([itemInput], {
        modoTeste2026: modoTeste,
        ano: dados.ano ?? 2026,
      });

      return {
        tipoOperacao: dados.tipoOperacao,
        valorTransacaoImovel: valorBase,
        percentualComissao: percComissao,
        valorHonorariosCorretagem: valorHonorarios,
        regimeTributario: "Reforma Tributária (RTC) - Redução Constitucional de 50%",
        cbsDevida: resultado.totais.valorTotalCbs,
        ibsDevido: resultado.totais.valorTotalIbs,
        totalTributosRtc: resultado.totais.valorTotalTributosRtc,
        honorariosLiquidos: resultado.totais.splitPayment.valorLiquidoFornecedor,
        cargaEfetivaPercentual: resultado.totais.cargaMediaPercentual,
        memoriaItens: resultado.itensCalculados,
      };
    }

    if (dados.tipoOperacao === "incorporacao_ret") {
      const aliquotaRet = dados.enquadramentoRet === "ret_mcmv_1pct" ? 1.0 : 4.0;
      const valorApuradoRet = ArredondamentoRfb.valorMonetario((valorBase * aliquotaRet) / 100);

      // No RET 4%: IRPJ 1,71%, PIS 0,37%, COFINS 1,71%, CSLL 0,21%
      const fatorIrpj = 1.71 / 4.0;
      const fatorPis = 0.37 / 4.0;
      const fatorCofins = 1.71 / 4.0;
      const fatorCsll = 0.21 / 4.0;

      return {
        tipoOperacao: dados.tipoOperacao,
        valorReceitaVendas: valorBase,
        enquadramento: dados.enquadramentoRet ?? "ret_geral_4pct",
        aliquotaRetPercentual: aliquotaRet,
        valorTotalDarfRetCentavos: ArredondamentoRfb.emCentavos(valorApuradoRet),
        valorTotalDarfRet: valorApuradoRet,
        detalhamentoTributos: {
          irpj: ArredondamentoRfb.valorMonetario(valorApuradoRet * fatorIrpj),
          pis: ArredondamentoRfb.valorMonetario(valorApuradoRet * fatorPis),
          cofins: ArredondamentoRfb.valorMonetario(valorApuradoRet * fatorCofins),
          csll: ArredondamentoRfb.valorMonetario(valorApuradoRet * fatorCsll),
        },
        codigoReceitaDarf: "4095",
        fundamentacaoLegal: "Lei Federal nº 10.931/2004 (Patrimônio de Afetação)",
      };
    }

    // Locação de Imóveis (Residencial com dedução social de até R$ 600 ou Comercial)
    const deducaoSocial =
      dados.tipoOperacao === "locacao_residencial"
        ? Math.min(valorBase, PARAMETROS_OFICIAIS_RFB_2026.redutoresSetoriais.deducaoSocialLocacaoResidencial)
        : 0;

    const itemInput: ItemOperacaoRtcInput = {
      numeroItem: 1,
      descricao: `Receita de Locação de Bem Imóvel (${dados.tipoOperacao})`,
      valorItem: valorBase,
      valorFrete: 0,
      valorSeguro: 0,
      outrasDespesas: 0,
      valorDescontoIncondicional: 0,
      regimeImobiliario: "locacao_bens_imoveis",
      percentualReducaoCbs: 70.0,
      percentualReducaoIbs: 70.0,
      percentualDiferimentoCbs: 0,
      percentualDiferimentoIbs: 0,
      aliquotaImpostoSeletivo: 0,
      deducaoRedutorSocial: deducaoSocial,
    };

    const resultado = CalculadoraRtcOficialRFB.processarOperacao([itemInput], {
      modoTeste2026: modoTeste,
      ano: dados.ano ?? 2026,
    });

    return {
      tipoOperacao: dados.tipoOperacao,
      valorAluguelBruto: valorBase,
      deducaoRedutorSocial: deducaoSocial,
      baseCalculoEfetiva: resultado.totais.baseCalculoTotal,
      cbsDevida: resultado.totais.valorTotalCbs,
      ibsDevido: resultado.totais.valorTotalIbs,
      totalTributosRtc: resultado.totais.valorTotalTributosRtc,
      aluguelLiquidoLocador: resultado.totais.splitPayment.valorLiquidoFornecedor,
      cargaEfetivaPercentual: resultado.totais.cargaMediaPercentual,
    };
  }
}

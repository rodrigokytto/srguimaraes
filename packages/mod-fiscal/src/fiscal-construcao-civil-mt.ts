import { z } from "zod";

/**
 * Módulo de Gestão Fiscal e Tributária da Construção Civil & Incorporação Imobiliária
 * Região: Mato Grosso / Tangará da Serra
 *
 * Legislações atendidas:
 * - Lei nº 10.931/2004: Regime Especial de Tributação (RET) para Incorporações Imobiliárias
 *   - Alíquota 4% (art. 4º e art. 8º): 1,26% IRPJ + 0,66% CSLL + 0,37% PIS + 1,71% COFINS sobre a receita mensal recebida;
 *   - Alíquota 1% (art. 4º, § 6º, e art. 8º, parágrafo único): 0,31% IRPJ + 0,16% CSLL + 0,09% PIS + 0,44% COFINS.
 * - ISSQN Tangará da Serra/MT (Código Tributário Municipal):
 *   - Alíquota de 2% a 5% sobre serviços de construção civil (subitem 7.02 / 7.05 da LC 116/2003);
 *   - Dedução permitida da base de cálculo dos materiais incorporados fornecidos pelo prestador e subempreitadas já tributadas.
 * - Retenções Federais na Fonte (Subempreiteiras e Mão de Obra):
 *   - INSS 11% sobre a cessão de mão de obra (ou 3,5% com desoneração CPRB);
 *   - Retenção unificada CSRF 4,65% (PIS 0,65% + COFINS 3% + CSLL 1%) em notas de serviços > R$ 215,05;
 *   - IRRF 1,5% sobre serviços profissionais e de engenharia.
 * - CPC 47 / IFRS 15: Apuração de Receita por Percentual de Evolução da Obra (POC - Percentage of Completion).
 */

export const ApuracaoRetSchema = z.object({
  obraId: z.string(),
  nomeEmpreendimento: z.string(),
  cnpjPatrimonioAfetacao: z.string(),
  mesAnoCompetencia: z.string(), // AAAA-MM
  receitaBrutaVendasCentavos: z.number().nonnegative(),
  receitaBrutaJurosMultasCentavos: z.number().nonnegative().default(0),
  enquadramento: z.enum(["ret_geral_4pct", "ret_mcmv_1pct"]),
  valorApuradoRetCentavos: z.number(),
  detalhamentoTributos: z.object({
    irpjCentavos: z.number(),
    csllCentavos: z.number(),
    pisCentavos: z.number(),
    cofinsCentavos: z.number(),
  }),
  dataVencimentoDarf: z.string(),
  codigoReceitaDarf: z.string(), // "4095" (RET Incorporação)
});
export type ApuracaoRet = z.infer<typeof ApuracaoRetSchema>;

export const ApuracaoIssqnConstrucaoSchema = z.object({
  obraId: z.string(),
  mesAnoCompetencia: z.string(),
  municipio: z.string().default("Tangará da Serra - MT"),
  codigoIbgeMunicipio: z.string().default("5107958"),
  aliquotaIssqnPercentual: z.number(), // Ex: 3% a 5%
  valorTotalNotasServicoCentavos: z.number().nonnegative(),
  deducoesLegaisMateriaisCentavos: z.number().nonnegative(),
  deducoesSubempreitadasCentavos: z.number().nonnegative(),
  baseCalculoEfetivaCentavos: z.number().nonnegative(),
  valorIssqnDevidoCentavos: z.number(),
  valorIssqnRetidoTomadorCentavos: z.number(),
  valorIssqnAPagarCentavos: z.number(),
});
export type ApuracaoIssqnConstrucao = z.infer<typeof ApuracaoIssqnConstrucaoSchema>;

export const RetencoesNotaServicoSubempreiteiraSchema = z.object({
  numeroNotaFiscal: stringOrNumber(),
  prestadorCnpj: z.string(),
  prestadorRazaoSocial: z.string(),
  valorBrutoNotaCentavos: z.number().positive(),
  baseCalculoInssCentavos: z.number(),
  aliquotaInssPercentual: z.number(), // 11% padrão
  valorInssRetidoCentavos: z.number(),
  valorIrrfRetidoCentavos: z.number(), // 1.5%
  valorCsrfRetidoCentavos: z.number(), // 4.65%
  totalRetencoesCentavos: z.number(),
  valorLiquidoAPagarSubempreiteiraCentavos: z.number(),
});

function stringOrNumber() {
  return z.union([z.string(), z.number()]);
}

export type RetencoesNotaServicoSubempreiteira = z.infer<typeof RetencoesNotaServicoSubempreiteiraSchema>;

export interface ReconhecimentoReceitaPoc {
  obraId: string;
  valorTotalContratosVendidosCentavos: number;
  custoTotalOrcadoObraCentavos: number;
  custoIncorridoAcumuladoCentavos: number;
  percentualPoc: number; // Custo Incorrido / Custo Orçado (0 a 100%)
  receitaLiquidaAcumuladaReconhecidaCentavos: number;
  receitaReconhecidaPeriodosAnterioresCentavos: number;
  receitaAReconhecerMesAtualCentavos: number;
}

/**
 * Calcula a apuração mensal do RET (1% MCMV ou 4% Geral)
 */
export function calcularApuracaoRet(params: {
  obraId: string;
  nomeEmpreendimento: string;
  cnpjPatrimonioAfetacao: string;
  mesAnoCompetencia: string;
  receitaBrutaVendasCentavos: number;
  receitaBrutaJurosMultasCentavos?: number;
  enquadramento: "ret_geral_4pct" | "ret_mcmv_1pct";
}): ApuracaoRet {
  const juros = params.receitaBrutaJurosMultasCentavos ?? 0;
  const baseTotal = params.receitaBrutaVendasCentavos + juros;

  let aliquotaTotal: number;
  let pctIrpj: number;
  let pctCsll: number;
  let pctPis: number;
  let pctCofins: number;

  if (params.enquadramento === "ret_mcmv_1pct") {
    aliquotaTotal = 0.01;
    pctIrpj = 0.0031;
    pctCsll = 0.0016;
    pctPis = 0.0009;
    pctCofins = 0.0044;
  } else {
    // 4% Geral da Lei 10.931/2004
    aliquotaTotal = 0.04;
    pctIrpj = 0.0126;
    pctCsll = 0.0066;
    pctPis = 0.0037;
    pctCofins = 0.0171;
  }

  const valorApuradoRetCentavos = Math.round(baseTotal * aliquotaTotal);
  const irpjCentavos = Math.round(baseTotal * pctIrpj);
  const csllCentavos = Math.round(baseTotal * pctCsll);
  const pisCentavos = Math.round(baseTotal * pctPis);
  const cofinsCentavos = Math.round(baseTotal * pctCofins);

  // Vencimento do DARF RET: 20º dia do mês subsequente
  const partesMes = params.mesAnoCompetencia.split("-");
  const ano = parseInt(partesMes[0]!, 10);
  const mes = parseInt(partesMes[1]!, 10);
  const proximoMes = mes === 12 ? 1 : mes + 1;
  const proximoAno = mes === 12 ? ano + 1 : ano;
  const dataVencimentoDarf = `${proximoAno}-${String(proximoMes).padStart(2, "0")}-20`;

  return {
    obraId: params.obraId,
    nomeEmpreendimento: params.nomeEmpreendimento,
    cnpjPatrimonioAfetacao: params.cnpjPatrimonioAfetacao,
    mesAnoCompetencia: params.mesAnoCompetencia,
    receitaBrutaVendasCentavos: params.receitaBrutaVendasCentavos,
    receitaBrutaJurosMultasCentavos: juros,
    enquadramento: params.enquadramento,
    valorApuradoRetCentavos,
    detalhamentoTributos: {
      irpjCentavos,
      csllCentavos,
      pisCentavos,
      cofinsCentavos,
    },
    dataVencimentoDarf,
    codigoReceitaDarf: "4095",
  };
}

/**
 * Calcula ISSQN da Construção Civil para Tangará da Serra/MT com deduções legais
 */
export function calcularIssqnConstrucaoMt(params: {
  obraId: string;
  mesAnoCompetencia: string;
  valorTotalNotasServicoCentavos: number;
  deducoesLegaisMateriaisCentavos: number;
  deducoesSubempreitadasCentavos: number;
  aliquotaIssqnPercentual: number; // Ex: 3.0 ou 4.0
  valorIssqnRetidoTomadorCentavos?: number;
}): ApuracaoIssqnConstrucao {
  const deducoesTotais = params.deducoesLegaisMateriaisCentavos + params.deducoesSubempreitadasCentavos;
  const baseCalculoEfetivaCentavos = Math.max(0, params.valorTotalNotasServicoCentavos - deducoesTotais);

  const valorIssqnDevidoCentavos = Math.round(baseCalculoEfetivaCentavos * (params.aliquotaIssqnPercentual / 100));
  const retido = params.valorIssqnRetidoTomadorCentavos ?? 0;
  const valorIssqnAPagarCentavos = Math.max(0, valorIssqnDevidoCentavos - retido);

  return {
    obraId: params.obraId,
    mesAnoCompetencia: params.mesAnoCompetencia,
    municipio: "Tangará da Serra - MT",
    codigoIbgeMunicipio: "5107958",
    aliquotaIssqnPercentual: params.aliquotaIssqnPercentual,
    valorTotalNotasServicoCentavos: params.valorTotalNotasServicoCentavos,
    deducoesLegaisMateriaisCentavos: params.deducoesLegaisMateriaisCentavos,
    deducoesSubempreitadasCentavos: params.deducoesSubempreitadasCentavos,
    baseCalculoEfetivaCentavos,
    valorIssqnDevidoCentavos,
    valorIssqnRetidoTomadorCentavos: retido,
    valorIssqnAPagarCentavos,
  };
}

/**
 * Calcula as retenções na fonte de subempreiteiras (INSS 11%, IRRF 1.5%, CSRF 4.65%)
 */
export function calcularRetencoesSubempreiteira(params: {
  numeroNotaFiscal: string | number;
  prestadorCnpj: string;
  prestadorRazaoSocial: string;
  valorBrutoNotaCentavos: number;
  percentualBaseInss?: number; // 40% a 50% de cessão de mão de obra com fornecimento de material, ou 100% mão de obra pura
  desoneradoCprb?: boolean; // Se for desonerado, INSS é 3.5% em vez de 11%
}): RetencoesNotaServicoSubempreiteira {
  const pctBase = params.percentualBaseInss ?? 50; // Padrão construção civil com material
  const baseCalculoInssCentavos = Math.round(params.valorBrutoNotaCentavos * (pctBase / 100));

  const aliquotaInss = params.desoneradoCprb ? 3.5 : 11.0;
  const valorInssRetidoCentavos = Math.round(baseCalculoInssCentavos * (aliquotaInss / 100));

  // IRRF 1.5% sobre o valor bruto (se superior a R$ 10,00)
  const valorIrrfRetidoCentavos = Math.round(params.valorBrutoNotaCentavos * 0.015);

  // CSRF 4.65% (PIS 0.65% + COFINS 3% + CSLL 1%) sobre valor bruto se nota > R$ 215,05
  let valorCsrfRetidoCentavos = 0;
  if (params.valorBrutoNotaCentavos > 21505) {
    valorCsrfRetidoCentavos = Math.round(params.valorBrutoNotaCentavos * 0.0465);
  }

  const totalRetencoesCentavos = valorInssRetidoCentavos + valorIrrfRetidoCentavos + valorCsrfRetidoCentavos;
  const valorLiquidoAPagarSubempreiteiraCentavos = params.valorBrutoNotaCentavos - totalRetencoesCentavos;

  return {
    numeroNotaFiscal: params.numeroNotaFiscal,
    prestadorCnpj: params.prestadorCnpj,
    prestadorRazaoSocial: params.prestadorRazaoSocial,
    valorBrutoNotaCentavos: params.valorBrutoNotaCentavos,
    baseCalculoInssCentavos,
    aliquotaInssPercentual: aliquotaInss,
    valorInssRetidoCentavos,
    valorIrrfRetidoCentavos,
    valorCsrfRetidoCentavos,
    totalRetencoesCentavos,
    valorLiquidoAPagarSubempreiteiraCentavos,
  };
}

/**
 * Apuração de Reconhecimento de Receita pelo Método POC (Percentage of Completion - CPC 47)
 */
export function apurarReceitaPoc(params: {
  obraId: string;
  valorTotalContratosVendidosCentavos: number;
  custoTotalOrcadoObraCentavos: number;
  custoIncorridoAcumuladoCentavos: number;
  receitaReconhecidaPeriodosAnterioresCentavos: number;
}): ReconhecimentoReceitaPoc {
  const percentualPoc =
    params.custoTotalOrcadoObraCentavos > 0
      ? Math.min(
          100,
          Number(((params.custoIncorridoAcumuladoCentavos / params.custoTotalOrcadoObraCentavos) * 100).toFixed(4)),
        )
      : 0;

  const receitaLiquidaAcumuladaReconhecidaCentavos = Math.round(
    params.valorTotalContratosVendidosCentavos * (percentualPoc / 100),
  );

  const receitaAReconhecerMesAtualCentavos = Math.max(
    0,
    receitaLiquidaAcumuladaReconhecidaCentavos - params.receitaReconhecidaPeriodosAnterioresCentavos,
  );

  return {
    obraId: params.obraId,
    valorTotalContratosVendidosCentavos: params.valorTotalContratosVendidosCentavos,
    custoTotalOrcadoObraCentavos: params.custoTotalOrcadoObraCentavos,
    custoIncorridoAcumuladoCentavos: params.custoIncorridoAcumuladoCentavos,
    percentualPoc,
    receitaLiquidaAcumuladaReconhecidaCentavos,
    receitaReconhecidaPeriodosAnterioresCentavos: params.receitaReconhecidaPeriodosAnterioresCentavos,
    receitaAReconhecerMesAtualCentavos,
  };
}

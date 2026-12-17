import { z } from "zod";

/**
 * Módulo Comercial de Vendas na Planta, Simulação e Carteira de Recebíveis
 * Guimarães Engenharia & Construção
 *
 * Funcionalidades:
 * - Estruturação de Tabela de Vendas na Planta (Ato / Sinal, Mensais, Intermediárias / Balões, Saldo de Chaves);
 * - Correção monetária automática por INCC durante a fase de obra;
 * - Financiamento pós-obra pela Tabela Price ou SAC com juros compensatórios;
 * - Simulador de amortização extraordinária com redução de prazo ou parcela;
 * - Gestão da carteira de recebíveis da construtora com régua de cobrança preventiva.
 */

export const ParcelaPlantaSchema = z.object({
  numero: z.number().int().positive(),
  tipo: z.enum(["sinal_ato", "mensal_obra", "balao_semestral", "saldo_chaves_financiamento", "pos_obra_direto"]),
  dataVencimentoOriginal: z.string(), // AAAA-MM-DD
  valorBaseCentavos: z.number().positive(),
  fatorInccAplicado: z.number().default(1.0),
  valorCorrigidoCentavos: z.number().positive(),
  status: z.enum(["a_vencer", "paga", "em_atraso", "renegociada"]),
  dataPagamento: z.string().optional(),
  valorPagoCentavos: z.number().optional(),
});
export type ParcelaPlanta = z.infer<typeof ParcelaPlantaSchema>;

export const PlanoVendaPlantaSchema = z.object({
  unidadeId: z.string(),
  unidadeCodigo: z.string(), // Ex: "Casa 12 - Quadra 04"
  valorVendaTotalCentavos: z.number().positive(),
  mesAnoBaseTabela: z.string(), // Ex: "2026-11"
  dataPrevisaoChaves: z.string(), // Ex: "2027-11-30"
  condicoes: z.object({
    percentualSinalAto: z.number().min(5).max(50),
    quantidadeParcelasMensaisObra: z.number().int().positive(),
    quantidadeBaloesSemestrais: z.number().int().nonnegative(),
    percentualSaldoChaves: z.number().min(10).max(90),
  }),
  parcelas: z.array(ParcelaPlantaSchema),
});
export type PlanoVendaPlanta = z.infer<typeof PlanoVendaPlantaSchema>;

export interface SimulacaoAmortizacaoExtraordinaria {
  valorAmortizacaoCentavos: number;
  tipoModalidade: "reducao_prazo" | "reducao_valor_parcela";
  saldoDevedorAnteriorCentavos: number;
  novoSaldoDevedorCentavos: number;
  parcelasRestantesAnterior: number;
  novasParcelasRestantes: number;
  valorParcelaAnteriorCentavos: number;
  novoValorParcelaCentavos: number;
  economiaJurosProjetadaCentavos: number;
}

/**
 * Gera o fluxo de parcelas de venda na planta
 */
export function gerarPlanoVendaPlanta(params: {
  unidadeId: string;
  unidadeCodigo: string;
  valorVendaTotalCentavos: number;
  dataVenda: string; // AAAA-MM-DD
  dataPrevisaoChaves: string; // AAAA-MM-DD
  percentualSinal?: number; // Padrão 10%
  quantidadeMensais?: number; // Padrão 24 meses
  quantidadeBaloes?: number; // Padrão 4 semestrais
  percentualSaldoChaves?: number; // Padrão 70% repasse banco
}): PlanoVendaPlanta {
  const pctSinal = params.percentualSinal ?? 10;
  const pctChaves = params.percentualSaldoChaves ?? 70;
  const numMensais = params.quantidadeMensais ?? 24;
  const numBaloes = params.quantidadeBaloes ?? 4;

  const valorTotal = params.valorVendaTotalCentavos;
  const valorSinal = Math.round(valorTotal * (pctSinal / 100));
  const valorChaves = Math.round(valorTotal * (pctChaves / 100));

  // Restante para mensais e balões
  const valorRestante = valorTotal - valorSinal - valorChaves;
  // Se houver balões, aloca metade do restante para balões e metade para mensais
  const valorTotalBaloes = numBaloes > 0 ? Math.round(valorRestante * 0.4) : 0;
  const valorTotalMensais = valorRestante - valorTotalBaloes;

  const valorMensalUnitario = Math.round(valorTotalMensais / numMensais);
  const valorBalaoUnitario = numBaloes > 0 ? Math.round(valorTotalBaloes / numBaloes) : 0;

  const parcelas: ParcelaPlanta[] = [];
  const dataBase = new Date(params.dataVenda);

  // 1. Sinal
  parcelas.push({
    numero: 1,
    tipo: "sinal_ato",
    dataVencimentoOriginal: params.dataVenda,
    valorBaseCentavos: valorSinal,
    fatorInccAplicado: 1.0,
    valorCorrigidoCentavos: valorSinal,
    status: "a_vencer",
  });

  let numParcela = 2;

  // 2. Parcelas Mensais
  for (let m = 1; m <= numMensais; m++) {
    const dataVenc = new Date(dataBase);
    dataVenc.setMonth(dataVenc.getMonth() + m);

    parcelas.push({
      numero: numParcela++,
      tipo: "mensal_obra",
      dataVencimentoOriginal: dataVenc.toISOString().split("T")[0]!,
      valorBaseCentavos: valorMensalUnitario,
      fatorInccAplicado: 1.0,
      valorCorrigidoCentavos: valorMensalUnitario,
      status: "a_vencer",
    });

    // Balão semestral
    if (numBaloes > 0 && m % 6 === 0 && Math.floor(m / 6) <= numBaloes) {
      parcelas.push({
        numero: numParcela++,
        tipo: "balao_semestral",
        dataVencimentoOriginal: dataVenc.toISOString().split("T")[0]!,
        valorBaseCentavos: valorBalaoUnitario,
        fatorInccAplicado: 1.0,
        valorCorrigidoCentavos: valorBalaoUnitario,
        status: "a_vencer",
      });
    }
  }

  // 3. Saldo devedor nas chaves / repasse Caixa
  parcelas.push({
    numero: numParcela++,
    tipo: "saldo_chaves_financiamento",
    dataVencimentoOriginal: params.dataPrevisaoChaves,
    valorBaseCentavos: valorChaves,
    fatorInccAplicado: 1.0,
    valorCorrigidoCentavos: valorChaves,
    status: "a_vencer",
  });

  return {
    unidadeId: params.unidadeId,
    unidadeCodigo: params.unidadeCodigo,
    valorVendaTotalCentavos: valorTotal,
    mesAnoBaseTabela: params.dataVenda.substring(0, 7),
    dataPrevisaoChaves: params.dataPrevisaoChaves,
    condicoes: {
      percentualSinalAto: pctSinal,
      quantidadeParcelasMensaisObra: numMensais,
      quantidadeBaloesSemestrais: numBaloes,
      percentualSaldoChaves: pctChaves,
    },
    parcelas,
  };
}

/**
 * Atualiza o valor das parcelas com base na variação do INCC acumulado
 */
export function aplicarCorrecaoInccParcelas(parcelas: ParcelaPlanta[], fatorInccAcumulado: number): ParcelaPlanta[] {
  return parcelas.map((p) => {
    if (p.status === "paga") return p;
    const valorCorrigido = Math.round(p.valorBaseCentavos * fatorInccAcumulado);
    return {
      ...p,
      fatorInccAplicado: Number(fatorInccAcumulado.toFixed(6)),
      valorCorrigidoCentavos: valorCorrigido,
    };
  });
}

/**
 * Simula a amortização extraordinária de parcelas
 */
export function simularAmortizacaoExtraordinaria(params: {
  saldoDevedorAtualCentavos: number;
  valorAmortizacaoCentavos: number;
  taxaJurosMensalPercentual: number; // Ex: 1.0% a.m.
  parcelasRestantes: number;
  tipoModalidade: "reducao_prazo" | "reducao_valor_parcela";
}): SimulacaoAmortizacaoExtraordinaria {
  if (params.valorAmortizacaoCentavos >= params.saldoDevedorAtualCentavos) {
    throw new Error("Valor de amortização não pode ser maior ou igual ao saldo devedor total.");
  }

  const novoSaldo = params.saldoDevedorAtualCentavos - params.valorAmortizacaoCentavos;
  const i = params.taxaJurosMensalPercentual / 100;
  const n = params.parcelasRestantes;

  // Parcela original Price: P = Saldo * [ i / (1 - (1+i)^-n) ]
  const fatorPriceOriginal = (i * (1 + i) ** n) / ((1 + i) ** n - 1);
  const parcelaOriginal = Math.round(params.saldoDevedorAtualCentavos * fatorPriceOriginal);

  let novaParcela = parcelaOriginal;
  let novasParcelasRestantes = n;

  if (params.tipoModalidade === "reducao_valor_parcela") {
    // Mantém o prazo n e recalcula a parcela
    novaParcela = Math.round(novoSaldo * fatorPriceOriginal);
  } else {
    // Redução de prazo: mantém o valor da parcela original e recalcula o número de meses n_novo
    // n_novo = - ln(1 - (novoSaldo * i / parcelaOriginal)) / ln(1 + i)
    const termo = 1 - (novoSaldo * i) / parcelaOriginal;
    if (termo > 0) {
      novasParcelasRestantes = Math.ceil(-Math.log(termo) / Math.log(1 + i));
    } else {
      novasParcelasRestantes = Math.max(1, Math.round(n * (novoSaldo / params.saldoDevedorAtualCentavos)));
    }
  }

  const totalPagoAnterior = parcelaOriginal * n;
  const totalPagoNovo =
    params.tipoModalidade === "reducao_valor_parcela"
      ? novaParcela * n + params.valorAmortizacaoCentavos
      : parcelaOriginal * novasParcelasRestantes + params.valorAmortizacaoCentavos;

  const economiaJuros = Math.max(0, totalPagoAnterior - totalPagoNovo);

  return {
    valorAmortizacaoCentavos: params.valorAmortizacaoCentavos,
    tipoModalidade: params.tipoModalidade,
    saldoDevedorAnteriorCentavos: params.saldoDevedorAtualCentavos,
    novoSaldoDevedorCentavos: novoSaldo,
    parcelasRestantesAnterior: n,
    novasParcelasRestantes,
    valorParcelaAnteriorCentavos: parcelaOriginal,
    novoValorParcelaCentavos: novaParcela,
    economiaJurosProjetadaCentavos: economiaJuros,
  };
}

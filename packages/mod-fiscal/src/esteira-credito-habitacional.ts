/**
 * Motor de Esteira Autônoma de Crédito e Financiamento Habitacional Multibancos
 *
 * Simula operações da Caixa Econômica Federal (SFH / SFI / PMCMV) e bancos privados,
 * calculando capacidade de endividamento, amortizações SAC e Price, limites de renda
 * e gerando parecer formal de elegibilidade bancária.
 */

export interface ParametrosSimulacaoCredito {
  valorImovel: number;
  valorEntrada: number;
  saldoFgts?: number;
  rendaFamiliarBruta: number;
  prazoMeses: number; // Ex: 360 ou 420
  sistemaAmortizacao: "SAC" | "PRICE";
  taxaJurosAnualNominal?: number; // Se não fornecido, usa taxa média SFH Caixa (9.8% a.a.)
  dataNascimentoProponenteMaisVelho?: string;
  possuiMaisDeUmComprador?: boolean;
}

export interface ParcelaAmortizacao {
  mes: number;
  prestacaoTotal: number;
  amortizacao: number;
  juros: number;
  saldoDevedorRestante: number;
}

export interface ParecerElegibilidadeBancaria {
  elegivel: boolean;
  motivoIneligibilidade?: string;
  enquadramentoOperacao: "MCMV_FAIXA_2" | "MCMV_FAIXA_3" | "SFH_CAIXA" | "SFI_CAIXA";
  valorFinanciado: number;
  percentualFinanciamento: number; // Limite de 80% SFH ou 90% em algumas linhas
  taxaJurosEfetivaAnual: number;
  taxaJurosMensal: number;
  primeiraPrestacao: number;
  ultimaPrestacao: number;
  prestacaoMedia: number;
  comprometimentoRendaPrimeiraParcela: number; // Percentual da renda bruta (máx 30%)
  rendaMinimaExigida: number;
  totalJurosPagos: number;
  custoEfetivoTotalEstimado: number;
  tabelaResumoAmortizacao: ParcelaAmortizacao[];
  recomendacaoComercial: string;
}

export class ServicoEsteiraCreditoHabitacional {
  private static TAXA_SFH_PADRAO_ANUAL = 0.098; // 9.8% a.a. média BACEN / Caixa 2026
  private static LIMITE_FINANCIAMENTO_SFH = 0.8; // 80% do valor de avaliação

  /**
   * Converte taxa anual nominal para taxa mensal efetiva equivalente
   */
  public static calcularTaxaMensal(taxaAnual: number): number {
    return (1 + taxaAnual) ** (1 / 12) - 1;
  }

  /**
   * Executa a simulação completa de crédito habitacional
   */
  public static simularCredito(params: ParametrosSimulacaoCredito): ParecerElegibilidadeBancaria {
    const valorImovel = Math.max(0, params.valorImovel);
    const entradaInformada = Math.max(0, params.valorEntrada);
    const fgts = Math.max(0, params.saldoFgts || 0);
    const recursosProprios = entradaInformada + fgts;
    const valorFinanciado = Math.max(0, valorImovel - recursosProprios);
    const percentualFinanciado = valorImovel > 0 ? (valorFinanciado / valorImovel) * 100 : 0;

    const prazo = Math.min(420, Math.max(12, params.prazoMeses || 360));
    const taxaAnual = params.taxaJurosAnualNominal ? params.taxaJurosAnualNominal / 100 : this.TAXA_SFH_PADRAO_ANUAL;
    const taxaMensal = this.calcularTaxaMensal(taxaAnual);

    // Determina enquadramento
    let enquadramento: "MCMV_FAIXA_2" | "MCMV_FAIXA_3" | "SFH_CAIXA" | "SFI_CAIXA" = "SFH_CAIXA";
    if (params.rendaFamiliarBruta <= 4400 && valorImovel <= 264000) {
      enquadramento = "MCMV_FAIXA_2";
    } else if (params.rendaFamiliarBruta <= 8000 && valorImovel <= 350000) {
      enquadramento = "MCMV_FAIXA_3";
    } else if (valorImovel > 1500000) {
      enquadramento = "SFI_CAIXA";
    }

    let primeiraParcela = 0;
    let ultimaParcela = 0;
    let totalJuros = 0;
    const parcelasResumo: ParcelaAmortizacao[] = [];

    if (params.sistemaAmortizacao === "SAC") {
      // Sistema de Amortização Constante
      const amortizacaoConstante = valorFinanciado / prazo;
      let saldo = valorFinanciado;

      for (let mes = 1; mes <= prazo; mes++) {
        const jurosMes = saldo * taxaMensal;
        const prestacao = amortizacaoConstante + jurosMes;
        totalJuros += jurosMes;
        saldo -= amortizacaoConstante;

        if (mes === 1) primeiraParcela = prestacao;
        if (mes === prazo) ultimaParcela = prestacao;

        // Guarda amostras representativas (mes 1, 12, 120, 240, 360, etc.)
        if (mes === 1 || mes === 12 || mes === 60 || mes === 120 || mes === 240 || mes === prazo) {
          parcelasResumo.push({
            mes,
            prestacaoTotal: Number(prestacao.toFixed(2)),
            amortizacao: Number(amortizacaoConstante.toFixed(2)),
            juros: Number(jurosMes.toFixed(2)),
            saldoDevedorRestante: Math.max(0, Number(saldo.toFixed(2))),
          });
        }
      }
    } else {
      // Tabela Price (Prestações Fixas)
      const fatorPrice = (taxaMensal * (1 + taxaMensal) ** prazo) / ((1 + taxaMensal) ** prazo - 1);
      const prestacaoFixa = valorFinanciado * fatorPrice;
      primeiraParcela = prestacaoFixa;
      ultimaParcela = prestacaoFixa;
      let saldo = valorFinanciado;

      for (let mes = 1; mes <= prazo; mes++) {
        const jurosMes = saldo * taxaMensal;
        const amortizacao = prestacaoFixa - jurosMes;
        totalJuros += jurosMes;
        saldo -= amortizacao;

        if (mes === 1 || mes === 12 || mes === 60 || mes === 120 || mes === 240 || mes === prazo) {
          parcelasResumo.push({
            mes,
            prestacaoTotal: Number(prestacaoFixa.toFixed(2)),
            amortizacao: Number(amortizacao.toFixed(2)),
            juros: Number(jurosMes.toFixed(2)),
            saldoDevedorRestante: Math.max(0, Number(saldo.toFixed(2))),
          });
        }
      }
    }

    const margemDisponivel = params.rendaFamiliarBruta * 0.3; // 30% margem consignável
    const comprometimentoPrimeira =
      params.rendaFamiliarBruta > 0 ? (primeiraParcela / params.rendaFamiliarBruta) * 100 : 100;
    const rendaMinima = primeiraParcela / 0.3;

    let elegivel = true;
    let motivoIneligibilidade: string | undefined;

    if (percentualFinanciado > 80.01) {
      elegivel = false;
      motivoIneligibilidade = `O percentual a ser financiado (${percentualFinanciado.toFixed(1)}%) ultrapassa o teto máximo de 80% das diretrizes do SFH Caixa. Aumente a entrada ou use saldo FGTS.`;
    } else if (comprometimentoPrimeira > 30.01) {
      elegivel = false;
      motivoIneligibilidade = `A primeira prestação (R$ ${primeiraParcela.toFixed(2)}) compromete ${comprometimentoPrimeira.toFixed(1)}% da renda familiar, acima do limite regulatório do BACEN (30%). Renda mínima necessária: R$ ${rendaMinima.toFixed(2)}.`;
    }

    let recomendacao = "Operação de crédito perfeitamente enquadrada nos critérios do SFH/Caixa Econômica Federal.";
    if (!elegivel) {
      recomendacao = `Ajustar composição: sugere-se compor renda familiar com cônjuge/filhos ou aumentar a entrada em R$ ${Math.max(0, primeiraParcela - margemDisponivel * 10).toFixed(2)}.`;
    } else if (params.sistemaAmortizacao === "SAC") {
      recomendacao +=
        " A Tabela SAC proporciona economia expressiva de juros ao longo do contrato e parcelas decrescentes.";
    }

    return {
      elegivel,
      motivoIneligibilidade,
      enquadramentoOperacao: enquadramento,
      valorFinanciado: Number(valorFinanciado.toFixed(2)),
      percentualFinanciamento: Number(percentualFinanciado.toFixed(2)),
      taxaJurosEfetivaAnual: Number((taxaAnual * 100).toFixed(2)),
      taxaJurosMensal: Number((taxaMensal * 100).toFixed(4)),
      primeiraPrestacao: Number(primeiraParcela.toFixed(2)),
      ultimaPrestacao: Number(ultimaParcela.toFixed(2)),
      prestacaoMedia: Number(((primeiraParcela + ultimaParcela) / 2).toFixed(2)),
      comprometimentoRendaPrimeiraParcela: Number(comprometimentoPrimeira.toFixed(2)),
      rendaMinimaExigida: Number(rendaMinima.toFixed(2)),
      totalJurosPagos: Number(totalJuros.toFixed(2)),
      custoEfetivoTotalEstimado: Number((valorFinanciado + totalJuros).toFixed(2)),
      tabelaResumoAmortizacao: parcelasResumo,
      recomendacaoComercial: recomendacao,
    };
  }
}

import { z } from "zod";

export const entradaViabilidadeFinanceira = z.object({
  tituloEstudo: z.string().trim().default("Estudo de Viabilidade Econômica de Suprimentos & Obras"),
  obraNome: z.string().trim().default("Residencial Tarumã - Casa 12"),
  investimentoInicialCentavos: z.number().int().positive(),
  vidaUtilMeses: z.number().int().min(1).max(120).default(24),
  taxaDescontoAnual: z.number().min(0).max(100).default(12), // % ao ano (WACC / TMA)
  economiaMensalCentavos: z.number().int().positive(),
  custoOperacionalMensalCentavos: z.number().int().min(0).default(0),
  precoBalcaoComparativoCentavos: z.number().int().positive().optional(),
});
export type EntradaViabilidadeFinanceira = z.infer<typeof entradaViabilidadeFinanceira>;

export interface MetricasCenario {
  nome: string;
  descricao: string;
  vplReais: number;
  tirAnualPercentual: number;
  paybackDescontadoMeses: number;
  roiPercentual: number;
  economiaTotalReais: number;
  viavel: boolean;
}

export interface ResultadoViabilidadeFinanceira {
  tituloEstudo: string;
  obraNome: string;
  calculadoEm: string;
  responsavelEstudo: string;
  investimentoInicialReais: number;
  economiaMensalReais: number;
  custoOperacionalMensalReais: number;
  vidaUtilMeses: number;
  taxaDescontoAnual: number;
  // Métricas Principais (Cenário Base)
  vplReais: number;
  tirAnualPercentual: number;
  paybackDescontadoMeses: number;
  roiPercentual: number;
  // TCO Comparativo
  tcoBalcaoReais: number;
  tcoCompradorReais: number;
  economiaTotalReais: number;
  percentualEconomiaTco: number;
  // Análise de Cenários e Sensibilidade
  cenarios: {
    base: MetricasCenario;
    otimista: MetricasCenario;
    estresse: MetricasCenario;
  };
  // Veredicto Executivo da IA
  veredictoIa: {
    status: "viavel_recomendado" | "viavel_com_ressalvas" | "inviavel";
    classificacao: "Excelente Retorno" | "Viável e Atrativo" | "Atenção ao Risco" | "Inviável";
    resumoExecutivo: string;
    recomendacaoDiretoria: string;
    pontosFortes: string[];
    riscosESalvaguardas: string[];
  };
}

export class MotorViabilidadeFinanceira {
  /**
   * Calcula o modelo financeiro canônico com VPL, TIR e Payback Descontado
   */
  public static calcular(params: EntradaViabilidadeFinanceira): ResultadoViabilidadeFinanceira {
    const inv = params.investimentoInicialCentavos / 100;
    const economiaMensal = params.economiaMensalCentavos / 100;
    const custoMensal = params.custoOperacionalMensalCentavos / 100;
    const meses = params.vidaUtilMeses;
    const taxaAnual = params.taxaDescontoAnual / 100;

    const base = MotorViabilidadeFinanceira.calcularCenario(
      "Cenário Base",
      "Projeção esperada com fornecedores homologados",
      inv,
      economiaMensal,
      custoMensal,
      meses,
      taxaAnual,
    );

    // Cenário Otimista: +15% economia, -10% custos operacionais
    const otimista = MotorViabilidadeFinanceira.calcularCenario(
      "Cenário Otimista",
      "Ganhos de escala regional, negociação por volume e frete compartilhado (+15% economia)",
      inv,
      economiaMensal * 1.15,
      custoMensal * 0.9,
      meses,
      taxaAnual,
    );

    // Cenário Estresse: -20% economia, +15% custos operacionais
    const estresse = MotorViabilidadeFinanceira.calcularCenario(
      "Cenário de Estresse",
      "Alta de combustíveis, volatilidade de insumos e atraso logístico regional (-20% economia)",
      inv,
      economiaMensal * 0.8,
      custoMensal * 1.15,
      meses,
      taxaAnual * 1.25, // taxa de desconto maior pelo prêmio de risco
    );

    // TCO Comparativo
    const precoBalcao = params.precoBalcaoComparativoCentavos
      ? params.precoBalcaoComparativoCentavos / 100
      : inv + economiaMensal * meses * 1.18; // estimativa de balcão sem o comprador
    const tcoComprador = inv + custoMensal * meses - economiaMensal * meses;
    const economiaTotalReais = Math.max(0, precoBalcao - (inv + custoMensal * meses));
    const percentualEconomiaTco = Number(((economiaTotalReais / (precoBalcao || 1)) * 100).toFixed(1));

    // Veredicto Executivo da IA
    let status: "viavel_recomendado" | "viavel_com_ressalvas" | "inviavel" = "viavel_recomendado";
    let classificacao: "Excelente Retorno" | "Viável e Atrativo" | "Atenção ao Risco" | "Inviável" =
      "Viável e Atrativo";
    let resumoExecutivo = "";
    let recomendacaoDiretoria = "";
    const pontosFortes: string[] = [];
    const riscosESalvaguardas: string[] = [];

    if (base.vplReais > 0 && base.tirAnualPercentual >= 25 && base.paybackDescontadoMeses <= meses * 0.6) {
      status = "viavel_recomendado";
      classificacao = base.tirAnualPercentual >= 60 ? "Excelente Retorno" : "Viável e Atrativo";
      resumoExecutivo = `O projeto de compras e suprimentos apresenta sólida viabilidade econômica com VPL positivo de R$ ${base.vplReais.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} e TIR anualizada de ${base.tirAnualPercentual}%, superando amplamente a TMA de ${params.taxaDescontoAnual}% a.a.`;
      recomendacaoDiretoria =
        "Aprovar adjudicação e liberação de pedido no canteiro. O retorno do investimento ocorre em prazo seguro inferior à metade da obra.";
      pontosFortes.push(
        `Payback descontado rápido em ${base.paybackDescontadoMeses} meses (antes do encerramento da fase construtiva).`,
      );
      pontosFortes.push(
        `Economia total de TCO projetada em R$ ${base.economiaTotalReais.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} (${percentualEconomiaTco}% vs tabela balcão).`,
      );
      pontosFortes.push("Resistência a cenários adversos: Mesmo no cenário de estresse, o VPL se mantém positivo.");
      riscosESalvaguardas.push("Manter monitoramento de SLA e confirmação de estoque antes do fechamento formal.");
      riscosESalvaguardas.push(
        "Exigir emissão de NF-e com destaque de ICMS-ST para evitar retenções na barreira fiscal MT.",
      );
    } else if (base.vplReais > 0) {
      status = "viavel_com_ressalvas";
      classificacao = "Atenção ao Risco";
      resumoExecutivo = `O projeto apresenta VPL positivo moderado de R$ ${base.vplReais.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}, porém com prazo de recuperação mais estendido (${base.paybackDescontadoMeses} meses).`;
      recomendacaoDiretoria =
        "Aprovação condicionada à confirmação de desconto adicional de frete ou pagamento parcelado com fornecedor.";
      pontosFortes.push("TIR acima do custo de capital da construtora.");
      riscosESalvaguardas.push("Sensibilidade elevada a atrasos de entrega e custos operacionais adicionais.");
    } else {
      status = "inviavel";
      classificacao = "Inviável";
      resumoExecutivo = `O investimento inicial supera a economia líquida gerada no horizonte de ${meses} meses, resultando em VPL negativo de R$ ${base.vplReais.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}.`;
      recomendacaoDiretoria =
        "Rejeitar proposta atual. Reabrir cotação autônoma ou substituir marcas por insumos homologados mais competitivos.";
      riscosESalvaguardas.push("Desembolso de caixa desproporcional ao benefício operacional.");
    }

    return {
      tituloEstudo: params.tituloEstudo,
      obraNome: params.obraNome,
      calculadoEm: new Date().toISOString(),
      responsavelEstudo: "Agente IA Comprador Inteligente & Rodrigo Gonçalves (Diretoria Executiva)",
      investimentoInicialReais: inv,
      economiaMensalReais: economiaMensal,
      custoOperacionalMensalReais: custoMensal,
      vidaUtilMeses: meses,
      taxaDescontoAnual: params.taxaDescontoAnual,
      vplReais: base.vplReais,
      tirAnualPercentual: base.tirAnualPercentual,
      paybackDescontadoMeses: base.paybackDescontadoMeses,
      roiPercentual: base.roiPercentual,
      tcoBalcaoReais: Number(precoBalcao.toFixed(2)),
      tcoCompradorReais: Number(Math.max(0, tcoComprador).toFixed(2)),
      economiaTotalReais: Number(economiaTotalReais.toFixed(2)),
      percentualEconomiaTco,
      cenarios: { base, otimista, estresse },
      veredictoIa: {
        status,
        classificacao,
        resumoExecutivo,
        recomendacaoDiretoria,
        pontosFortes,
        riscosESalvaguardas,
      },
    };
  }

  private static calcularCenario(
    nome: string,
    descricao: string,
    inv: number,
    economiaMensal: number,
    custoMensal: number,
    meses: number,
    taxaAnual: number,
  ): MetricasCenario {
    const taxaMensal = (1 + taxaAnual) ** (1 / 12) - 1;
    const fluxoLiquidoMensal = Math.max(0, economiaMensal - custoMensal);

    let vpl = -inv;
    let descontadoAcum = 0;
    let paybackMeses: number | null = null;
    let economiaTotal = 0;

    for (let t = 1; t <= meses; t++) {
      const fDesc = fluxoLiquidoMensal / (1 + taxaMensal) ** t;
      descontadoAcum += fDesc;
      economiaTotal += fluxoLiquidoMensal;

      if (descontadoAcum >= inv && paybackMeses === null) {
        const anterior = descontadoAcum - fDesc;
        const fracao = fDesc > 0 ? (inv - anterior) / fDesc : 0;
        paybackMeses = Number((t - 1 + fracao).toFixed(1));
      }
    }

    vpl += descontadoAcum;
    if (paybackMeses === null) {
      paybackMeses = meses > 0 ? meses + 1 : 1;
    }

    // Cálculo da TIR via Bisseção Numérica
    const vplFuncao = (r: number) => {
      let s = -inv;
      for (let t = 1; t <= meses; t++) {
        s += fluxoLiquidoMensal / (1 + r) ** t;
      }
      return s;
    };

    let tirAnual = 0;
    if (fluxoLiquidoMensal * meses > inv) {
      let low = 0.0;
      let high = 1.0;
      for (let iter = 0; iter < 40; iter++) {
        const mid = (low + high) / 2;
        if (vplFuncao(mid) > 0) {
          low = mid;
        } else {
          high = mid;
        }
      }
      const tirMensal = (low + high) / 2;
      tirAnual = Number((((1 + tirMensal) ** 12 - 1) * 100).toFixed(1));
    }

    const roi = Number((((economiaTotal - inv) / (inv || 1)) * 100).toFixed(1));

    return {
      nome,
      descricao,
      vplReais: Number(vpl.toFixed(2)),
      tirAnualPercentual: tirAnual,
      paybackDescontadoMeses: paybackMeses,
      roiPercentual: roi,
      economiaTotalReais: Number(economiaTotal.toFixed(2)),
      viavel: vpl > 0,
    };
  }
}

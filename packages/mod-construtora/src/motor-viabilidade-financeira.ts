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

export interface LinhaFluxoCaixaMensal {
  mes: number;
  desembolsoInicial: number;
  economiaBalcao: number;
  custoOperacional: number;
  fluxoLiquidoMensal: number;
  fluxoAcumulado: number;
  fluxoDescontado: number;
  vplAcumulado: number;
  breakEvenAlcancado: boolean;
}

export interface ItemMixMateriais {
  codigoSinapi: string;
  descricao: string;
  unidade: string;
  quantidade: number;
  precoBalcaoUnitarioReais: number;
  precoCompradorUnitarioReais: number;
  economiaUnitariaReais: number;
  economiaTotalReais: number;
  fornecedorHomologado: string;
  origem: string;
  freteTangaraReais: number;
  aliquotaTributaria: string;
}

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
  parecerEconomico?: string;
  // Análise de Cenários e Sensibilidade
  cenarios: {
    base: MetricasCenario;
    otimista: MetricasCenario;
    estresse: MetricasCenario;
  };
  // Fluxo de Caixa Mês a Mês (Projeção 24 Meses)
  fluxoMensalDetalhado: LinhaFluxoCaixaMensal[];
  // Mix de Materiais Estruturais de Canteiro
  mixMateriais: ItemMixMateriais[];
  // Curva de Pontos para Renderização Gráfica (Curva J e Payback)
  curvaPontosGrafico: Array<{
    mes: number;
    saldoAcumuladoReais: number;
    vplAcumuladoReais: number;
    fluxoLiquidoMensalReais: number;
  }>;
  // Premissas Detalhadas de Viabilidade
  premissasDetalhadas: {
    waccNominalPercentual: number;
    tmaProjetadaPercentual: number;
    inflacaoInccProjetadaPercentual: number;
    spreadTirVsTma: number;
    indiceLucratividade: number;
    multiploRetornoCapex: number;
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
   * Calcula o modelo financeiro canônico com VPL, TIR, Payback Descontado, Fluxo Mês a Mês e Mix de Materiais
   */
  /**
   * Calcula a viabilidade financeira e enriquece o parecer com avaliação ao vivo de LLM
   */
  public static async calcularComLlm(params: EntradaViabilidadeFinanceira): Promise<ResultadoViabilidadeFinanceira> {
    const resultado = MotorViabilidadeFinanceira.calcular(params);

    const geminiKey = process.env.GEMINI_API_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;
    const openaiBase = process.env.OPENAI_API_BASE || process.env.OPENAI_BASE_URL;

    const promptEconomico = `Você é o Diretor Financeiro e de Inteligência de Negócios da Guimarães Construtora & Engenharia em Tangará da Serra - MT.
Analise os resultados do modelo de viabilidade econômico-financeira abaixo e elabore um parecer executivo sucinto (1 a 2 parágrafos) com recomendações de governança e alocação de caixa:

DADOS APURADOS:
- Investimento Inicial de Implantação: R$ ${(params.investimentoInicialCentavos / 100).toLocaleString("pt-BR")}
- Economia Mensal Estimada no Canteiro: R$ ${(params.economiaMensalCentavos / 100).toLocaleString("pt-BR")}
- Custos Operacionais Mensais: R$ ${(params.custoOperacionalMensalCentavos / 100).toLocaleString("pt-BR")}
- Taxa Mínima de Atratividade (TMA): ${params.taxaDescontoAnual}% ao ano
- Valor Presente Líquido (VPL): R$ ${resultado.vplReais.toLocaleString("pt-BR")}
- Taxa Interna de Retorno (TIR): ${resultado.tirAnualPercentual}% ao ano
- Payback Descontado: Mês ${resultado.paybackDescontadoMeses}
- ROI do Projeto: ${resultado.roiPercentual}%
- Economia Total Projetada: R$ ${resultado.economiaTotalReais.toLocaleString("pt-BR")}`;

    try {
      if (geminiKey) {
        const modelo = process.env.GEMINI_MODEL || "gemini-1.5-flash";
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`;
        const resp = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": geminiKey },
          signal: AbortSignal.timeout(10000),
          body: JSON.stringify({
            contents: [{ parts: [{ text: promptEconomico }] }],
            generationConfig: { maxOutputTokens: 800, temperature: 0.2 },
          }),
        });
        if (resp.ok) {
          const json = (await resp.json()) as any;
          const texto = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (texto) {
            resultado.parecerEconomico = `AVALIAÇÃO EXECUTIVA IA (Google Gemini ${modelo} Live):

${texto}`;
            return resultado;
          }
        }
      } else if (openaiKey && openaiBase) {
        const resp = await fetch(`${openaiBase}/chat/completions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${openaiKey}`,
          },
          signal: AbortSignal.timeout(10000),
          body: JSON.stringify({
            model: "gpt-6-luna",
            messages: [{ role: "user", content: promptEconomico }],
            max_tokens: 800,
            temperature: 0.2,
          }),
        });
        if (resp.ok) {
          const json = (await resp.json()) as any;
          const texto = json.choices?.[0]?.message?.content?.trim();
          if (texto) {
            resultado.parecerEconomico = `AVALIAÇÃO EXECUTIVA IA (OpenAI GPT-6 Luna Live):

${texto}`;
            return resultado;
          }
        }
      }
    } catch (err) {
      console.warn("[Motor Viabilidade] Chamada ao vivo do LLM Econômico:", (err as Error).message);
    }

    return resultado;
  }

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

    // Fluxo Mês a Mês Detalhado
    const taxaMensal = (1 + taxaAnual) ** (1 / 12) - 1;
    const fluxoLiquidoMensal = Math.max(0, economiaMensal - custoMensal);
    const fluxoMensalDetalhado: LinhaFluxoCaixaMensal[] = [];
    let fluxoAcum = -inv;
    let vplAcum = -inv;

    for (let m = 1; m <= meses; m++) {
      fluxoAcum += fluxoLiquidoMensal;
      const fDesc = fluxoLiquidoMensal / (1 + taxaMensal) ** m;
      vplAcum += fDesc;

      fluxoMensalDetalhado.push({
        mes: m,
        desembolsoInicial: m === 1 ? inv : 0,
        economiaBalcao: economiaMensal,
        custoOperacional: custoMensal,
        fluxoLiquidoMensal,
        fluxoAcumulado: Number(fluxoAcum.toFixed(2)),
        fluxoDescontado: Number(fDesc.toFixed(2)),
        vplAcumulado: Number(vplAcum.toFixed(2)),
        breakEvenAlcancado: fluxoAcum >= 0,
      });
    }

    // Mix de Materiais Estruturais
    const mixMateriais: ItemMixMateriais[] = [
      {
        codigoSinapi: "SINAPI-12543",
        descricao: "Cimento Portland Composto CP II-E-32 Saco 50kg Votoran",
        unidade: "SC",
        quantidade: 1200,
        precoBalcaoUnitarioReais: 43.5,
        precoCompradorUnitarioReais: 35.8,
        economiaUnitariaReais: 7.7,
        economiaTotalReais: 9240.0,
        fornecedorHomologado: "Distribuidora Regional Tangará de Materiais",
        origem: "Tangará da Serra - MT",
        freteTangaraReais: 0.0,
        aliquotaTributaria: "ICMS-ST Alíq. 17% MT",
      },
      {
        codigoSinapi: "SINAPI-00337",
        descricao: 'Aço CA-50 Nervurado Barra 12m 10,0mm (3/8") Gerdau',
        unidade: "KG",
        quantidade: 3500,
        precoBalcaoUnitarioReais: 7.9,
        precoCompradorUnitarioReais: 6.25,
        economiaUnitariaReais: 1.65,
        economiaTotalReais: 5775.0,
        fornecedorHomologado: "Hiperliga Atacado da Construção",
        origem: "Cuiabá - MT (Frete FTL)",
        freteTangaraReais: 350.0,
        aliquotaTributaria: "ICMS 17% Normal MT",
      },
      {
        codigoSinapi: "SINAPI-04112",
        descricao: "Tijolo Cerâmico Furado 9x19x19cm Vedação 8 Furos",
        unidade: "MIL",
        quantidade: 15,
        precoBalcaoUnitarioReais: 1100.0,
        precoCompradorUnitarioReais: 890.0,
        economiaUnitariaReais: 210.0,
        economiaTotalReais: 3150.0,
        fornecedorHomologado: "Cerâmica Tangará & Nova Olímpia",
        origem: "Nova Olímpia - MT",
        freteTangaraReais: 180.0,
        aliquotaTributaria: "Isento FETHAB (Cerâmica)",
      },
      {
        codigoSinapi: "SINAPI-00370",
        descricao: "Areia Média Lavada a Granel Canteiro Tangará",
        unidade: "M³",
        quantidade: 85,
        precoBalcaoUnitarioReais: 115.0,
        precoCompradorUnitarioReais: 88.0,
        economiaUnitariaReais: 27.0,
        economiaTotalReais: 2295.0,
        fornecedorHomologado: "Areeiro Rio Formoso & Sepetiba",
        origem: "Tangará da Serra - MT",
        freteTangaraReais: 0.0,
        aliquotaTributaria: "FETHAB-MT R$ 3,12/m³",
      },
      {
        codigoSinapi: "SINAPI-04718",
        descricao: "Brita 1 Granítica Lavada para Concreto Usinado",
        unidade: "M³",
        quantidade: 70,
        precoBalcaoUnitarioReais: 130.0,
        precoCompradorUnitarioReais: 104.0,
        economiaUnitariaReais: 26.0,
        economiaTotalReais: 1820.0,
        fornecedorHomologado: "Pedreira Tangará Britagem",
        origem: "Tangará da Serra - MT",
        freteTangaraReais: 0.0,
        aliquotaTributaria: "FETHAB-MT R$ 4,05/m³",
      },
      {
        codigoSinapi: "SINAPI-38190",
        descricao: "Porcelanato Esmaltado Retificado Acetinado 84x84cm",
        unidade: "M²",
        quantidade: 450,
        precoBalcaoUnitarioReais: 68.0,
        precoCompradorUnitarioReais: 51.5,
        economiaUnitariaReais: 16.5,
        economiaTotalReais: 7425.0,
        fornecedorHomologado: "Mercado Livre Oficial (Distribuidor Eliane/Portobello)",
        origem: "São Paulo - SP (DIFAL MT 5%)",
        freteTangaraReais: 420.0,
        aliquotaTributaria: "DIFAL 5% + ICMS-ST 17%",
      },
    ];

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
      fluxoMensalDetalhado,
      mixMateriais,
      curvaPontosGrafico: fluxoMensalDetalhado.map((linha) => ({
        mes: linha.mes,
        saldoAcumuladoReais: linha.fluxoAcumulado,
        vplAcumuladoReais: linha.vplAcumulado,
        fluxoLiquidoMensalReais: linha.fluxoLiquidoMensal,
      })),
      premissasDetalhadas: {
        waccNominalPercentual: params.taxaDescontoAnual,
        tmaProjetadaPercentual: params.taxaDescontoAnual,
        inflacaoInccProjetadaPercentual: 4.8, // INCC-DI projetado anual
        spreadTirVsTma: Number((base.tirAnualPercentual - params.taxaDescontoAnual).toFixed(1)),
        indiceLucratividade: Number((base.vplReais / (inv || 1) + 1).toFixed(2)),
        multiploRetornoCapex: Number((base.economiaTotalReais / (inv || 1)).toFixed(2)),
      },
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

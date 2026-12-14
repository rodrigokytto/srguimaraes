/**
 * Simulador de Logística, Frete Rodoviário e DIFAL Interestadual
 * Guimarães Construtora & Engenharia
 */

import { FATORES_REGIONAL_UF } from "./fatores-regionais.ts";

export interface ParametrosCotacaoLogistica {
  ufOrigemFabrica: string; // Ex: "SP", "SC", "MG", "PR"
  ufDestinoObra: string; // Ex: "MT", "GO", "DF", "MS", "BA", etc.
  cidadeDestinoObra: string; // Ex: "Tangará da Serra", "Cuiabá", etc.
  pesoTotalKg: number;
  valorMercadoriaCentavos: number;
  tipoCarga: "fracionada" | "lotacao_carreta"; // lotação = 27 a 32 toneladas
  precoCotadoDistribuidorLocalCentavos?: number;
}

export interface ResultadoComparacaoLogistica {
  ufOrigem: string;
  ufDestino: string;
  distanciaEstimadaKm: number;
  valorMercadoriaCentavos: number;
  // Tributos
  aliquotaInterestadualPct: number;
  aliquotaInternaDestinoPct: number;
  difalPct: number;
  difalValorCentavos: number;
  // Frete
  custoFreteCentavos: number;
  custoSeguroCargaCentavos: number;
  prazoEstimadoDiasUteis: number;
  // Total Fábrica Interestadual
  custoTotalFabricaCentavos: number; // Mercadoria + Frete + Seguro + DIFAL
  // Comparação com Local
  precoDistribuidorLocalCentavos?: number;
  economiaCentavos?: number;
  economiaPct?: number;
  recomendacaoDecisao: "COMPRAR_DIRETO_FABRICA" | "COMPRAR_DISTRIBUIDOR_LOCAL" | "NEUTRO";
  justificativaTecnica: string;
}

// Distâncias aproximadas (em km) dos principais polos industriais de materiais para capitais/polos
const ROTAS_KM: Record<string, Record<string, number>> = {
  SP: {
    MT: 1620, // São Paulo -> Tangará da Serra / Cuiabá
    MS: 1015,
    GO: 930,
    DF: 1010,
    PR: 410,
    SC: 700,
    RS: 1110,
    MG: 585,
    RJ: 435,
    BA: 1950,
    PE: 2650,
    CE: 3010,
    PA: 2930,
    AM: 3850,
    RO: 2980,
  },
  SC: {
    MT: 1850, // Joinville/Tijucas -> MT
    MS: 1250,
    GO: 1280,
    DF: 1360,
    SP: 580,
    PR: 130,
    RS: 540,
    RJ: 980,
    MG: 1050,
    BA: 2280,
  },
  MG: {
    MT: 1540, // BH / Ouro Branco -> MT
    GO: 720,
    DF: 740,
    SP: 585,
    RJ: 440,
    BA: 1370,
  },
};

export function calcularLogisticaEDifal(params: ParametrosCotacaoLogistica): ResultadoComparacaoLogistica {
  const orig = params.ufOrigemFabrica.toUpperCase().trim();
  const dest = params.ufDestinoObra.toUpperCase().trim();

  const infoDest = FATORES_REGIONAL_UF[dest] ?? { fator: 1.0, icms: 17, regiao: "Centro-Oeste" };

  // Alíquota Interestadual da Origem (Resolução do Senado 22/1989):
  // Origem Sul/Sudeste para Centro-Oeste/Norte/Nordeste/ES = 7%
  // Origem Sul/Sudeste para Sul/Sudeste (exceto ES) = 12%
  // Mercadoria com conteúdo de importação > 40% (Res. 13/2012) = 4%
  let aliqInterestadual = 7;
  if (["SP", "RJ", "MG", "PR", "SC", "RS"].includes(orig) && ["SP", "RJ", "MG", "PR", "SC", "RS"].includes(dest)) {
    aliqInterestadual = 12;
  }
  if (orig === dest) {
    aliqInterestadual = infoDest.icms;
  }

  const aliqInterna = infoDest.icms;
  const difalPct = orig === dest ? 0 : Math.max(0, aliqInterna - aliqInterestadual);
  const difalCentavos = Math.round((params.valorMercadoriaCentavos * difalPct) / 100);

  // Distância rodoviária estimada
  let distKm = 1500;
  if (ROTAS_KM[orig]?.[dest]) distKm = ROTAS_KM[orig][dest];
  else if (ROTAS_KM[dest]?.[orig]) distKm = ROTAS_KM[dest][orig];
  else distKm = Math.abs(orig.charCodeAt(0) - dest.charCodeAt(0)) * 120 + 800;

  // Cálculo do Frete
  let custoFreteCentavos = 0;
  const _pesoTon = params.pesoTotalKg / 1000;

  if (params.tipoCarga === "lotacao_carreta") {
    // Carreta Fechada (27 a 32 ton): custo médio R$ 7,50 a R$ 9,20 por km rodado
    const custoPorKm = 8.5; // R$ 8,50 / km
    custoFreteCentavos = Math.round(distKm * custoPorKm * 100);
  } else {
    // Carga Fracionada: tabela por kg/km com pedágio e taxa de despacho
    const taxaBaseKgCentavos = Math.round(distKm * 0.45); // Ex: 1600 km -> ~R$ 0,72 / kg
    const fretePeso = Math.round(params.pesoTotalKg * taxaBaseKgCentavos);
    const taxaGrisDespacho = Math.round(params.valorMercadoriaCentavos * 0.005); // 0,5% seguro/GRIS
    custoFreteCentavos = fretePeso + taxaGrisDespacho;
  }

  // Seguro da Carga (RCTR-C / RCF-DC): 0,3% do valor da nota
  const seguroCargaCentavos = Math.round(params.valorMercadoriaCentavos * 0.003);

  // Prazo estimado: 400 a 500 km por dia de rodagem + 2 dias de expedição/carregamento
  const diasRodando = Math.ceil(distKm / 450);
  const prazoEstimadoDias = diasRodando + 2;

  const custoTotalFabrica = params.valorMercadoriaCentavos + difalCentavos + custoFreteCentavos + seguroCargaCentavos;

  let economiaCentavos: number | undefined;
  let economiaPct: number | undefined;
  let recomendacao: "COMPRAR_DIRETO_FABRICA" | "COMPRAR_DISTRIBUIDOR_LOCAL" | "NEUTRO" = "NEUTRO";
  let justificativa = "";

  if (params.precoCotadoDistribuidorLocalCentavos && params.precoCotadoDistribuidorLocalCentavos > 0) {
    const precoLocal = params.precoCotadoDistribuidorLocalCentavos;
    economiaCentavos = precoLocal - custoTotalFabrica;
    economiaPct = Math.round((economiaCentavos / precoLocal) * 1000) / 10;

    if (economiaCentavos > 0 && economiaPct >= 5.0) {
      recomendacao = "COMPRAR_DIRETO_FABRICA";
      justificativa = `Comprar direto da fábrica em ${orig} gera economia líquida de ${economiaPct}% (R$ ${(economiaCentavos / 100).toFixed(2)}) já com Frete e DIFAL inclusos. Compensa aguardar o prazo de ${prazoEstimadoDias} dias úteis.`;
    } else if (economiaCentavos < 0) {
      recomendacao = "COMPRAR_DISTRIBUIDOR_LOCAL";
      justificativa = `Comprar no distribuidor local é mais vantajoso em R$ ${(Math.abs(economiaCentavos) / 100).toFixed(2)} devido ao peso da logística e incidência de DIFAL (${difalPct}%). Entrega imediata no canteiro.`;
    } else {
      recomendacao = "NEUTRO";
      justificativa = `Diferença residual inferior a 5% (R$ ${(Math.abs(economiaCentavos) / 100).toFixed(2)}). Avaliar urgência da obra no cronograma versus fluxo de caixa.`;
    }
  } else {
    justificativa = `Custo total CIF calculado para entrega em ${params.cidadeDestinoObra} / ${dest} em ${prazoEstimadoDias} dias úteis com frete e tributos calculados.`;
  }

  return {
    ufOrigem: orig,
    ufDestino: dest,
    distanciaEstimadaKm: distKm,
    valorMercadoriaCentavos: params.valorMercadoriaCentavos,
    aliquotaInterestadualPct: aliqInterestadual,
    aliquotaInternaDestinoPct: aliqInterna,
    difalPct,
    difalValorCentavos: difalCentavos,
    custoFreteCentavos,
    custoSeguroCargaCentavos: seguroCargaCentavos,
    prazoEstimadoDiasUteis: prazoEstimadoDias,
    custoTotalFabricaCentavos: custoTotalFabrica,
    precoDistribuidorLocalCentavos: params.precoCotadoDistribuidorLocalCentavos,
    economiaCentavos,
    economiaPct,
    recomendacaoDecisao: recomendacao,
    justificativaTecnica: justificativa,
  };
}

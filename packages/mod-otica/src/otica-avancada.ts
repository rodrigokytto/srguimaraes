/**
 * Funções de apoio da ótica, puras e determinísticas:
 * 1. Simulação comparativa de espessura e peso de lentes por índice de refração e tratamentos;
 * 6. Etapas da OS de laboratório com SLA e atraso;
 * 8. Previsão de demanda intermitente (Croston/SBA).
 *
 * O que antes ficava aqui com dado fixo saiu: crediário com score do chamador (crediario.ts), receita e trilha
 * (receitas.ts, schema otica), arquivo OMA (laboratorio.ts), NFC-e (emitida pelo módulo fiscal; aqui não se
 * monta chave, protocolo nem XML), caixa (caixa.ts), Weibull fixo (inteligencia.ts) e as quatro lojas fictícias
 * (as lojas vêm do cadastro).
 */

// ============================================================================
// 1. SIMULAÇÃO E DEMONSTRAÇÃO COMPARATIVA DE LENTES
// ============================================================================

export interface MaterialLenteInfo {
  indice: number;
  nomeComercial: string;
  material: "resina_organica" | "policarbonato" | "resina_alto_indice" | "trivex";
  numeroAbbe: number; // Dispersão cromática (quanto maior, menor aberração)
  densidadeGcm3: number; // Peso específico
  reducaoEspessuraPctVs150: number;
  protecaoUvNaturalNm: number;
}

export const MATERIAIS_LENTES_CATALOGO: Record<string, MaterialLenteInfo> = {
  "1.50": {
    indice: 1.5,
    nomeComercial: "Resina CR-39 Convencional 1.50",
    material: "resina_organica",
    numeroAbbe: 58,
    densidadeGcm3: 1.32,
    reducaoEspessuraPctVs150: 0,
    protecaoUvNaturalNm: 350,
  },
  "1.56": {
    indice: 1.56,
    nomeComercial: "Resina Intermediária Slim 1.56",
    material: "resina_organica",
    numeroAbbe: 42,
    densidadeGcm3: 1.28,
    reducaoEspessuraPctVs150: 18,
    protecaoUvNaturalNm: 380,
  },
  "1.59": {
    indice: 1.59,
    nomeComercial: "Policarbonato Airwear Antichoque 1.59",
    material: "policarbonato",
    numeroAbbe: 30,
    densidadeGcm3: 1.2,
    reducaoEspessuraPctVs150: 25,
    protecaoUvNaturalNm: 400,
  },
  "1.67": {
    indice: 1.67,
    nomeComercial: "Alto Índice Extra Slim 1.67",
    material: "resina_alto_indice",
    numeroAbbe: 32,
    densidadeGcm3: 1.35,
    reducaoEspessuraPctVs150: 38,
    protecaoUvNaturalNm: 400,
  },
  "1.74": {
    indice: 1.74,
    nomeComercial: "Ultra Alto Índice Ultra Slim 1.74",
    material: "resina_alto_indice",
    numeroAbbe: 33,
    densidadeGcm3: 1.47,
    reducaoEspessuraPctVs150: 50,
    protecaoUvNaturalNm: 400,
  },
};

export interface TratamentoLenteInfo {
  id: "antirreflexo_crizal" | "transitions_gen8" | "blue_protect" | "solar_polarizado";
  nome: string;
  beneficios: string[];
  adicionalPrecoCentavos: number;
}

export const TRATAMENTOS_LENTES: Record<string, TratamentoLenteInfo> = {
  antirreflexo_crizal: {
    id: "antirreflexo_crizal",
    nome: "Antirreflexo Premium Crizal / Hi-Vision",
    beneficios: [
      "Elimina 99% dos reflexos parasitas",
      "Resistência a riscos 3x maior",
      "Camada oleofóbica e hidrofóbica",
    ],
    adicionalPrecoCentavos: 18000, // R$ 180,00
  },
  transitions_gen8: {
    id: "transitions_gen8",
    nome: "Fotossensível Transitions Signature Gen8",
    beneficios: [
      "Escurece em 30 segundos ao sol",
      "Proteção UV400 integral",
      "Clareamento rápido em ambientes fechados",
    ],
    adicionalPrecoCentavos: 35000, // R$ 350,00
  },
  blue_protect: {
    id: "blue_protect",
    nome: "Filtro de Luz Azul BlueProtect / BlueUV",
    beneficios: [
      "Bloqueia luz azul-violeta prejudicial de telas",
      "Reduz fadiga ocular e dor de cabeça",
      "Melhora qualidade do sono",
    ],
    adicionalPrecoCentavos: 14000, // R$ 140,00
  },
  solar_polarizado: {
    id: "solar_polarizado",
    nome: "Lente Solar com Filtro Polarizado",
    beneficios: [
      "Bloqueia o ofuscamento de superfícies reflexivas como asfalto e água",
      "Contraste térmico aprimorado",
    ],
    adicionalPrecoCentavos: 22000, // R$ 220,00
  },
};

export function simularEspessuraEPesoLente(params: {
  grauEsferico: number; // dioptrias (ex: -4.50 ou +3.00)
  grauCilindrico?: number; // dioptrias (ex: -1.25)
  diametroLenteMm?: number; // ex: 65mm ou 70mm
  tamanhoAroMm?: number; // ex: 52mm
}): Array<{
  indice: string;
  nomeComercial: string;
  espessuraCentroMm: number;
  espessuraBordaMm: number;
  pesoEstimadoGramas: number;
  reducaoBordaPct: number;
  recomendadaParaGrau: boolean;
}> {
  const esf = params.grauEsferico;
  const cil = params.grauCilindrico ?? 0;
  const potenciaMaxima = Math.abs(esf) + Math.abs(cil);
  const diametro = params.tamanhoAroMm ?? 52;

  const resultados = [];
  const _base150 = MATERIAIS_LENTES_CATALOGO["1.50"];

  // Fórmula clássica da sagita de lente oftálmica: s = r - sqrt(r^2 - y^2), aproximada por s = (y^2 * F) / (2000 * (n - 1))
  const y = diametro / 2; // semi-diâmetro

  for (const [key, mat] of Object.entries(MATERIAIS_LENTES_CATALOGO)) {
    const n = mat.indice;
    const sagitaMm = (y * y * potenciaMaxima) / (2000 * (n - 1));

    let centro = 0;
    let borda = 0;

    if (esf <= 0) {
      // Miopia: borda grossa, centro fino
      centro = 1.2; // Espessura mínima de centro recomendada
      borda = Number((centro + sagitaMm).toFixed(2));
    } else {
      // Hipermetropia: centro grosso, borda fina
      borda = 1.0;
      centro = Number((borda + sagitaMm).toFixed(2));
    }

    // Volume aproximado em cm³ e peso
    const volumeAproxCm3 = (Math.PI * (diametro / 20) ** 2 * ((centro + borda) / 20)) / 1.5;
    const pesoGramas = Number((volumeAproxCm3 * mat.densidadeGcm3).toFixed(1));

    // Recomendação clínica baseada na potência
    let recomendada = false;
    if (potenciaMaxima <= 2.0 && (key === "1.50" || key === "1.56")) recomendada = true;
    else if (potenciaMaxima > 2.0 && potenciaMaxima <= 4.0 && (key === "1.56" || key === "1.59")) recomendada = true;
    else if (potenciaMaxima > 4.0 && potenciaMaxima < 6.0 && key === "1.67") recomendada = true;
    else if (potenciaMaxima >= 6.0 && key === "1.74") recomendada = true;

    resultados.push({
      indice: key,
      nomeComercial: mat.nomeComercial,
      espessuraCentroMm: centro,
      espessuraBordaMm: borda,
      pesoEstimadoGramas: pesoGramas,
      reducaoBordaPct: mat.reducaoEspessuraPctVs150,
      recomendadaParaGrau: recomendada,
    });
  }

  return resultados;
}

// ============================================================================
// 6. ESTEIRA INDUSTRIAL DE OS DE LABORATÓRIO COM SLA E ATRASO
// ============================================================================

export type EtapaOsLaboratorio =
  | "1_venda_realizada"
  | "2_pedido_lentes_enviado"
  | "3_surfacagem_tratamento"
  | "4_conferencia_lensometro"
  | "5_pronta_retirada"
  | "6_entregue_ao_cliente";

export interface OsLaboratorioOtica {
  numeroOs: string;
  clienteNome: string;
  lojaOrigemId: string;
  laboratorioDestino: string;
  dataAbertura: string;
  prazoSlaPrometidoHoras: number;
  dataLimiteEntrega: string;
  etapaAtual: EtapaOsLaboratorio;
  horasDecorridas: number;
  atrasada: boolean;
  horasAtraso: number;
  historicoEtapas: Array<{
    etapa: EtapaOsLaboratorio;
    dataHora: string;
    operador: string;
    observacao?: string;
  }>;
}

export function gerenciarOsLaboratorio(params: {
  numeroOs: string;
  clienteNome: string;
  lojaOrigemId: string;
  dataAbertura: Date;
  prazoSlaHoras: number;
  etapaAtual: EtapaOsLaboratorio;
}): OsLaboratorioOtica {
  const agora = new Date();
  const limite = new Date(params.dataAbertura.getTime() + params.prazoSlaHoras * 60 * 60 * 1000);
  const horasDecorridas = Number(((agora.getTime() - params.dataAbertura.getTime()) / (1000 * 60 * 60)).toFixed(1));

  const atrasada =
    agora.getTime() > limite.getTime() &&
    params.etapaAtual !== "5_pronta_retirada" &&
    params.etapaAtual !== "6_entregue_ao_cliente";
  const horasAtraso = atrasada ? Number(((agora.getTime() - limite.getTime()) / (1000 * 60 * 60)).toFixed(1)) : 0;

  return {
    numeroOs: params.numeroOs,
    clienteNome: params.clienteNome,
    lojaOrigemId: params.lojaOrigemId,
    laboratorioDestino: "Casa Nova Vision Lab Tangará",
    dataAbertura: params.dataAbertura.toISOString(),
    prazoSlaPrometidoHoras: params.prazoSlaHoras,
    dataLimiteEntrega: limite.toISOString(),
    etapaAtual: params.etapaAtual,
    horasDecorridas,
    atrasada,
    horasAtraso,
    historicoEtapas: [
      {
        etapa: params.etapaAtual,
        dataHora: agora.toISOString(),
        operador: "Técnico Óptico",
        observacao: "Avanço de etapa no laboratório com conferência técnica",
      },
    ],
  };
}

// ============================================================================
// 8. PREVISÃO DE DEMANDA CROSTON / SBA E TRANSFERÊNCIAS MULTI-LOJA
// ============================================================================

export interface SugestaoTransferenciaInterloja {
  produtoCodigo: string;
  produtoDescricao: string;
  lojaOrigemId: string;
  lojaDestinoId: string;
  quantidadeTransferir: number;
  motivoEconomico: string;
}

export function preverDemandaCrostonSba(historicoVendasPeriodos: number[]): {
  demandaPrevistaProximoPeriodo: number;
  tamanhoMedioDemandaZ: number;
  intervaloMedioP: number;
} {
  // Algoritmo Croston com aproximação de Syntetos-Boylan (SBA) para demanda intermitente
  // alpha = 0.15 (taxa de suavização de demanda)
  const alpha = 0.15;
  let z = historicoVendasPeriodos.find((v) => v > 0) ?? 1; // tamanho da demanda
  let p = 1; // intervalo entre períodos com demanda
  let q = 1;

  for (const v of historicoVendasPeriodos) {
    if (v > 0) {
      z = alpha * v + (1 - alpha) * z;
      p = alpha * q + (1 - alpha) * p;
      q = 1;
    } else {
      q++;
    }
  }

  // Fator de correção SBA: (1 - alpha / 2)
  const fatorSba = 1 - alpha / 2;
  const previsao = Number(((z / p) * fatorSba).toFixed(2));

  return {
    demandaPrevistaProximoPeriodo: Math.max(0.1, previsao),
    tamanhoMedioDemandaZ: Number(z.toFixed(2)),
    intervaloMedioP: Number(p.toFixed(2)),
  };
}

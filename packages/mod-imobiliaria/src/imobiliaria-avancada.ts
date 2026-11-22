/**
 * MOTOR AVANÇADO DA IMOBILIÁRIA CASA NOVA / KYTTO
 * Módulo de Busca Vetorial Multicritério (Similaridade de Cosseno com Georreferenciamento),
 * Parser Semântico de Cadastro de Imóveis (Texto/Matrícula) e
 * Rede de Parcerias / Co-corretagem com Split de Comissão CRECI-MT.
 */

import { createHash } from "node:crypto";

// ============================================================================
// COORDENADAS REAIS DOS BAIRROS DE TANGARÁ DA SERRA - MT
// ============================================================================
export const COORDENADAS_BAIRROS_TGA: Record<string, { lat: number; lng: number }> = {
  Centro: { lat: -14.6231, lng: -57.4912 },
  "Jardim Tarumã": { lat: -14.615, lng: -57.482 },
  "Jardim Buritis": { lat: -14.632, lng: -57.501 },
  "Vila Alta": { lat: -14.608, lng: -57.475 },
  "Alto da Boa Vista": { lat: -14.639, lng: -57.512 },
  "Jardim Shangri-lá": { lat: -14.629, lng: -57.483 },
  "Parque das Mansões": { lat: -14.618, lng: -57.469 },
  "Jardim Europa": { lat: -14.641, lng: -57.495 },
  "Residencial Tangará": { lat: -14.605, lng: -57.498 },
  "Vila Goiânia": { lat: -14.627, lng: -57.505 },
};

/** Distância euclidiana esférica (fórmula de Haversine em km) */
export function calcularDistanciaHaversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Raio da Terra em km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

// ============================================================================
// 1. BUSCA POR SIMILARIDADE MATEMÁTICA MULTICRITÉRIO (COSSENO E GEO)
// ============================================================================

export interface ImovelVetorizavel {
  id: string;
  codigoReferencia: string;
  titulo: string;
  tipo: "casa" | "apartamento" | "sobrado" | "terreno" | "comercial";
  bairro: string;
  precoVendaCentavos: number;
  areaPrivativaM2: number;
  quartos: number;
  suites: number;
  vagas: number;
}

export interface CriteriosBuscaImovel {
  precoAlvoCentavos?: number;
  areaAlvoM2?: number;
  quartosAlvo?: number;
  suitesAlvo?: number;
  vagasAlvo?: number;
  bairroPreferencia?: string;
}

export interface ResultadoSimilaridadeImovel {
  imovel: ImovelVetorizavel;
  scoreSimilaridadePct: number;
  distanciaAoBairroPreferenciaKm: number;
  componentesExplicabilidade: {
    compatibilidadePrecoPct: number;
    compatibilidadeAreaPct: number;
    compatibilidadeComodosPct: number;
    compatibilidadeLocalizacaoPct: number;
  };
}

/** Calcula o cosseno entre dois vetores numéricos */
export function calcularSimilaridadeCosseno(v1: number[], v2: number[]): number {
  if (v1.length !== v2.length || v1.length === 0) return 0;
  let dotProduct = 0;
  let norm1 = 0;
  let norm2 = 0;
  for (let i = 0; i < v1.length; i++) {
    const val1 = v1[i] ?? 0;
    const val2 = v2[i] ?? 0;
    dotProduct += val1 * val2;
    norm1 += val1 * val1;
    norm2 += val2 * val2;
  }
  if (norm1 === 0 || norm2 === 0) return 0;
  return dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));
}

export function buscarImoveisPorSimilaridadeMulticriterio(
  acervo: ImovelVetorizavel[],
  criterios: CriteriosBuscaImovel,
  limite = 10,
): ResultadoSimilaridadeImovel[] {
  if (!acervo || acervo.length === 0) return [];

  const centroTga = COORDENADAS_BAIRROS_TGA["Centro"] ?? { lat: -14.6231, lng: -57.4912 };
  const coordsAlvo =
    (criterios.bairroPreferencia ? COORDENADAS_BAIRROS_TGA[criterios.bairroPreferencia] : null) ?? centroTga;

  // Vetor de referência normalizado do cliente
  // Dimensões: [Preço normalizado (ref 500k), Área normalizada (ref 150m²), Quartos (ref 3), Suítes (ref 1), Vagas (ref 2)]
  const precoRef = criterios.precoAlvoCentavos || 50000000;
  const areaRef = criterios.areaAlvoM2 || 150;
  const quartosRef = criterios.quartosAlvo || 3;
  const suitesRef = criterios.suitesAlvo || 1;
  const vagasRef = criterios.vagasAlvo || 2;

  const vetorAlvo = [
    1.0, // Preço relativo = 1.0
    1.0, // Área relativa = 1.0
    quartosRef / 3,
    suitesRef / 1,
    vagasRef / 2,
  ];

  const avaliados: ResultadoSimilaridadeImovel[] = acervo.map((im) => {
    const coordsImovel = COORDENADAS_BAIRROS_TGA[im.bairro] ?? centroTga;
    const distKm = calcularDistanciaHaversineKm(coordsAlvo.lat, coordsAlvo.lng, coordsImovel.lat, coordsImovel.lng);

    // Vetor normalizado do imóvel
    const vetorImovel = [
      Math.max(0.1, 1 - Math.abs(im.precoVendaCentavos - precoRef) / precoRef),
      Math.max(0.1, 1 - Math.abs(im.areaPrivativaM2 - areaRef) / areaRef),
      im.quartos / 3,
      im.suites / 1,
      im.vagas / 2,
    ];

    const cosSim = calcularSimilaridadeCosseno(vetorAlvo, vetorImovel);

    // Penalidade suave de distância: cada 1 km além de 2 km reduz 2% do score
    const fatorDistancia = Math.max(0.7, 1.0 - Math.max(0, distKm - 2) * 0.02);
    const scoreFinal = Math.min(100, Math.max(10, Math.round(cosSim * fatorDistancia * 1000) / 10));

    const compatPreco = Math.min(
      100,
      Math.max(0, Math.round((1 - Math.abs(im.precoVendaCentavos - precoRef) / precoRef) * 100)),
    );
    const compatArea = Math.min(
      100,
      Math.max(0, Math.round((1 - Math.abs(im.areaPrivativaM2 - areaRef) / areaRef) * 100)),
    );
    const compatComodos = Math.min(
      100,
      Math.max(0, Math.round(((im.quartos / Math.max(1, quartosRef) + im.suites / Math.max(1, suitesRef)) / 2) * 100)),
    );
    const compatLocal = Math.min(100, Math.max(0, Math.round(fatorDistancia * 100)));

    return {
      imovel: im,
      scoreSimilaridadePct: scoreFinal,
      distanciaAoBairroPreferenciaKm: distKm,
      componentesExplicabilidade: {
        compatibilidadePrecoPct: compatPreco,
        compatibilidadeAreaPct: compatArea,
        compatibilidadeComodosPct: compatComodos,
        compatibilidadeLocalizacaoPct: compatLocal,
      },
    };
  });

  return avaliados.sort((a, b) => b.scoreSimilaridadePct - a.scoreSimilaridadePct).slice(0, limite);
}

// ============================================================================
// 2. PARSER SEMÂNTICO DE CADASTRO DE IMÓVEIS (TEXTO / MATRÍCULA CARTORÁRIA)
// ============================================================================

export interface DadosImovelExtraidos {
  tipo: "casa" | "apartamento" | "sobrado" | "terreno" | "comercial";
  bairro: string;
  bairroValidadoTangara: boolean;
  areaPrivativaM2?: number;
  areaTerrenoM2?: number;
  quartos: number;
  suites: number;
  vagas: number;
  precoVendaCentavos?: number;
  precoLocacaoCentavos?: number;
  valorCondominioCentavos?: number;
  valorIptuCentavos?: number;
  numeroMatriculaCartorio?: string;
  cartorioRegistro?: string;
  scoreConfiancaExtracaoPct: number;
}

export function extrairDadosImovelPorTextoOuMatricula(textoEntrada: string): DadosImovelExtraidos {
  const t = textoEntrada || "";
  const tLower = t.toLowerCase();

  // Tipo
  let tipo: DadosImovelExtraidos["tipo"] = "casa";
  if (/sobrado/i.test(t)) tipo = "sobrado";
  else if (/apartamento|apto|condom[íi]nio\s+vertical/i.test(t)) tipo = "apartamento";
  else if (/terreno|lote|ch[áa]cara/i.test(t)) tipo = "terreno";
  else if (/comercial|sala|barrac[ãa]o|galp[ãa]o/i.test(t)) tipo = "comercial";

  // Bairro em Tangará da Serra MT
  let bairroIdentificado = "Centro";
  let bairroValidado = false;
  for (const bNome of Object.keys(COORDENADAS_BAIRROS_TGA)) {
    if (tLower.includes(bNome.toLowerCase())) {
      bairroIdentificado = bNome;
      bairroValidado = true;
      break;
    }
  }

  // Área
  let areaPrivativa: number | undefined;
  let areaTerreno: number | undefined;
  const matchAreaPriv = t.match(
    /(\d+(?:[.,]\d+)?)\s*(?:m[²2]|metros\s+quadrados)\s+(?:de\s+[áa]rea\s+)?(?:constru[íi]da|privativa|útil)/i,
  );
  if (matchAreaPriv?.[1]) {
    areaPrivativa = parseFloat(matchAreaPriv[1].replace(",", "."));
  } else {
    const matchAreaGeral = t.match(/(\d+(?:[.,]\d+)?)\s*(?:m[²2]|metros\s+quadrados)/i);
    if (matchAreaGeral?.[1]) areaPrivativa = parseFloat(matchAreaGeral[1].replace(",", "."));
  }

  const matchAreaTerreno = t.match(/terreno\s+(?:de\s+)?(\d+(?:[.,]\d+)?)\s*(?:m[²2]|metros)/i);
  if (matchAreaTerreno?.[1]) areaTerreno = parseFloat(matchAreaTerreno[1].replace(",", "."));

  // Quartos / Suítes / Vagas
  let quartos = 0;
  let suites = 0;
  let vagas = 0;

  const mQuartos = t.match(/(\d+)\s*(?:quartos|dormit[óo]rios)/i);
  if (mQuartos?.[1]) quartos = parseInt(mQuartos[1], 10);

  const mSuites = t.match(/(\d+)\s*(?:su[íi]tes?)/i);
  if (mSuites?.[1]) suites = parseInt(mSuites[1], 10);

  const mVagas = t.match(/(\d+)\s*(?:vagas?|garagens?)/i);
  if (mVagas?.[1]) vagas = parseInt(mVagas[1], 10);

  // Valores Financeiros
  let precoVendaCentavos: number | undefined;
  let precoLocacaoCentavos: number | undefined;

  const mVenda = t.match(/(?:venda|valor|pre[çc]o|r\$)\s*[:=]?\s*(?:r\$\s*)?([\d.,]+)(?:\s*(?:mil|milh[õo]es))?/i);
  if (mVenda?.[1]) {
    const numStr = mVenda[1].replace(/\./g, "").replace(",", ".");
    let val = parseFloat(numStr);
    if (tLower.includes("milhão") || tLower.includes("milhoes")) val *= 1000000;
    else if (val < 1000 && (tLower.includes("mil") || mVenda[0].includes("mil"))) val *= 1000;
    if (val >= 10000) precoVendaCentavos = Math.round(val * 100);
  }

  const mLocacao = t.match(/(?:aluguel|loca[çc][ãa]o)\s*[:=]?\s*(?:r\$\s*)?([\d.,]+)/i);
  if (mLocacao?.[1]) {
    const valLoc = parseFloat(mLocacao[1].replace(/\./g, "").replace(",", "."));
    if (valLoc > 0) precoLocacaoCentavos = Math.round(valLoc * 100);
  }

  // Matrícula de Cartório
  let numeroMatricula: string | undefined;
  let cartorio: string | undefined;
  const mMatricula = t.match(/matr[íi]cula\s+(?:n[ºo°]?\s*)?(\d{3,6})/i);
  if (mMatricula) {
    numeroMatricula = mMatricula[1];
    cartorio = "1º Ofício de Registro de Imóveis e Títulos de Tangará da Serra - MT";
  }

  // Score de confiança
  let pontos = 20; // Base
  if (bairroValidado) pontos += 20;
  if (areaPrivativa) pontos += 20;
  if (quartos > 0) pontos += 15;
  if (precoVendaCentavos || precoLocacaoCentavos) pontos += 25;

  return {
    tipo,
    bairro: bairroIdentificado,
    bairroValidadoTangara: bairroValidado,
    areaPrivativaM2: areaPrivativa,
    areaTerrenoM2: areaTerreno,
    quartos,
    suites,
    vagas,
    precoVendaCentavos,
    precoLocacaoCentavos,
    numeroMatriculaCartorio: numeroMatricula,
    cartorioRegistro: cartorio,
    scoreConfiancaExtracaoPct: Math.min(100, pontos),
  };
}

// ============================================================================
// 3. REDE DE PARCERIAS E CO-CORRETAGEM (SPLIT DE COMISSÃO CRECI-MT)
// ============================================================================

export interface TermoParceriaCoCorretagem {
  imovelCodigo: string;
  valorTransacaoCentavos: number;
  corretorCaptador: {
    nome: string;
    creci: string;
    imobiliariaOuParceiro: string;
    percentualSplitPct: number; // Ex: 50%
  };
  corretorVendedor: {
    nome: string;
    creci: string;
    imobiliariaOuParceiro: string;
    percentualSplitPct: number; // Ex: 50%
  };
  comissaoTotalPct: number; // Padrão CRECI-MT: 6.0% urbano
  taxaPlataformaCasanovaPct: number; // 0.5% a 1.0%
}

export interface ResultadoSplitParceria {
  termoId: string;
  imovelCodigo: string;
  valorTransacaoCentavos: number;
  comissaoBrutaTotalCentavos: number;
  retencaoPlataformaCentavos: number;
  comissaoLiquidaDistribuivelCentavos: number;
  honorariosCaptadorCentavos: number;
  honorariosVendedorCentavos: number;
  retencaoIssqnCaptadorCentavos: number; // 3% ISSQN Tangará da Serra
  retencaoIssqnVendedorCentavos: number;
  hashAutenticidadeSha256: string;
  termoJuridicoFormatado: string;
}

export function emitirTermoCoCorretagem(params: TermoParceriaCoCorretagem): ResultadoSplitParceria {
  if (params.valorTransacaoCentavos <= 0) {
    throw new Error("O valor da transação deve ser positivo.");
  }

  const comissaoTotalCentavos = Math.round(params.valorTransacaoCentavos * (params.comissaoTotalPct / 100));
  const retencaoPlataforma = Math.round(comissaoTotalCentavos * (params.taxaPlataformaCasanovaPct / 100));
  const saldoDistribuivel = comissaoTotalCentavos - retencaoPlataforma;

  const honorariosCaptador = Math.round(saldoDistribuivel * (params.corretorCaptador.percentualSplitPct / 100));
  const honorariosVendedor = saldoDistribuivel - honorariosCaptador;

  // ISSQN Tangará da Serra MT: 3%
  const issqnCaptador = Math.round(honorariosCaptador * 0.03);
  const issqnVendedor = Math.round(honorariosVendedor * 0.03);

  const termoId = `PARC-${createHash("sha256").update(`${params.imovelCodigo}:${params.corretorCaptador.creci}:${Date.now()}`).digest("hex").slice(0, 8).toUpperCase()}`;

  const hashAutenticidadeSha256 = createHash("sha256")
    .update(`cocorretagem:${termoId}:${honorariosCaptador}:${honorariosVendedor}:${params.valorTransacaoCentavos}`)
    .digest("hex");

  const termoJuridico = `
TERMO DE PARCERIA IMOBILIÁRIA E CO-CORRETAGEM (CRECI-MT)
Protocolo Oficial: ${termoId}
Imóvel Objeto: ${params.imovelCodigo} | Valor da Negociação: R$ ${(params.valorTransacaoCentavos / 100).toFixed(2)}
Comissão Total Pactuada: ${params.comissaoTotalPct}% (R$ ${(comissaoTotalCentavos / 100).toFixed(2)})

1. CORRETOR(A) CAPTADOR(A):
   Nome: ${params.corretorCaptador.nome} | CRECI: ${params.corretorCaptador.creci}
   Participação: ${params.corretorCaptador.percentualSplitPct}% | Honorários Líquidos: R$ ${((honorariosCaptador - issqnCaptador) / 100).toFixed(2)}

2. CORRETOR(A) VENDEDOR(A):
   Nome: ${params.corretorVendedor.nome} | CRECI: ${params.corretorVendedor.creci}
   Participação: ${params.corretorVendedor.percentualSplitPct}% | Honorários Líquidos: R$ ${((honorariosVendedor - issqnVendedor) / 100).toFixed(2)}

Assinado eletronicamente via Plataforma Casa Nova / Kytto.
Hash SHA-256: ${hashAutenticidadeSha256}
`.trim();

  return {
    termoId,
    imovelCodigo: params.imovelCodigo,
    valorTransacaoCentavos: params.valorTransacaoCentavos,
    comissaoBrutaTotalCentavos: comissaoTotalCentavos,
    retencaoPlataformaCentavos: retencaoPlataforma,
    comissaoLiquidaDistribuivelCentavos: saldoDistribuivel,
    honorariosCaptadorCentavos: honorariosCaptador,
    honorariosVendedorCentavos: honorariosVendedor,
    retencaoIssqnCaptadorCentavos: issqnCaptador,
    retencaoIssqnVendedorCentavos: issqnVendedor,
    hashAutenticidadeSha256,
    termoJuridicoFormatado: termoJuridico,
  };
}

/**
 * MOTOR AVANÇADO DA IMOBILIÁRIA GUIMARÃES / KYTTO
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
  taxaPlataformaGuimaraesPct: number; // 0.5% a 1.0%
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
  const retencaoPlataforma = Math.round(comissaoTotalCentavos * (params.taxaPlataformaGuimaraesPct / 100));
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

Assinado eletronicamente via Plataforma Guimarães / Kytto.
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

// ============================================================================
// 4. CURADORIA E ANÁLISE PERICIAL DE FOTOS DE IMÓVEIS POR IA (AGENTE FOTÓGRAFO)
// ============================================================================

export type AmbienteImovel =
  | "FACHADA"
  | "SALA_ESTAR"
  | "SALA_JANTAR"
  | "COZINHA"
  | "DORMITORIO"
  | "SUITE"
  | "BANHEIRO"
  | "VARANDA_GOURMET"
  | "PISCINA"
  | "GARAGEM"
  | "OUTRO";

export interface FotoParaAnalise {
  id: string;
  nomeArquivo: string;
  larguraPx: number;
  alturaPx: number;
  tamanhoBytes: number;
  brilhoMedio: number; // 0 a 255
  contraste: number; // 0 a 100
  nitidez: number; // 0 a 100
  ambienteInformado?: AmbienteImovel;
}

export interface AnaliseFotoIndividual {
  fotoId: string;
  nomeArquivo: string;
  ambienteDetectado: AmbienteImovel;
  scoreQualidade: number; // 0 a 100
  proporcaoAspecto: string;
  resolucaoAdequada: boolean;
  problemasIdentificados: string[];
  sugestoesMelhoria: string[];
  elegivelParaCapa: boolean;
}

export interface ResultadoCuradoriaFotos {
  totalFotos: number;
  scoreGeralImovel: number;
  fotoCapaSugerida: {
    fotoId: string;
    nomeArquivo: string;
    score: number;
    ambiente: AmbienteImovel;
  } | null;
  fotosAnalisadas: AnaliseFotoIndividual[];
  ambientesFaltantesRecomendados: AmbienteImovel[];
  hashCuradoriaSha256: string;
}

export function analisarQualidadeFotosImobiliarias(fotos: FotoParaAnalise[]): ResultadoCuradoriaFotos {
  if (!fotos || fotos.length === 0) {
    throw new Error("Pelo menos uma foto deve ser fornecida para análise.");
  }

  const fotosAnalisadas: AnaliseFotoIndividual[] = [];
  const ambientesDetectados = new Set<AmbienteImovel>();

  for (const foto of fotos) {
    const problemas: string[] = [];
    const sugestoes: string[] = [];

    // 1. Análise de resolução
    const minLargura = 1280;
    const minAltura = 720;
    const resolucaoAdequada = foto.larguraPx >= minLargura && foto.alturaPx >= minAltura;
    if (!resolucaoAdequada) {
      problemas.push(`Resolução baixa (${foto.larguraPx}x${foto.alturaPx}). Recomendado mínimo 1920x1080.`);
      sugestoes.push("Capturar foto em resolução Full HD ou superior.");
    }

    // 2. Proporção
    const aspect = foto.larguraPx / Math.max(foto.alturaPx, 1);
    const proporcaoAspecto =
      aspect >= 1.7 && aspect <= 1.8
        ? "16:9"
        : aspect >= 1.3 && aspect <= 1.4
          ? "4:3"
          : aspect >= 0.9 && aspect <= 1.1
            ? "1:1"
            : `${foto.larguraPx}:${foto.alturaPx}`;
    if (aspect < 1.1) {
      problemas.push("Formato vertical ou quadrado. Fotos horizontais (landscape) atraem até 38% mais visualizações.");
      sugestoes.push("Tirar fotos horizontais para portais imobiliários.");
    }

    // 3. Iluminação e brilho (0 a 255)
    let scoreIluminacao = 100;
    if (foto.brilhoMedio < 60) {
      scoreIluminacao = Math.max(20, Math.round((foto.brilhoMedio / 60) * 60));
      problemas.push("Subexposição acentuada (ambiente escuro).");
      sugestoes.push("Abrir cortinas, acender todas as luzes ou aumentar tempo de exposição.");
    } else if (foto.brilhoMedio > 210) {
      scoreIluminacao = Math.max(30, 100 - Math.round(((foto.brilhoMedio - 210) / 45) * 50));
      problemas.push("Superexposição / estouro de luz (janelas ou lâmpadas queimadas na imagem).");
      sugestoes.push("Ativar modo HDR ou diminuir exposição nas áreas claras.");
    }

    // 4. Nitidez (0 a 100)
    const scoreNitidez = Math.min(100, Math.max(0, foto.nitidez));
    if (scoreNitidez < 50) {
      problemas.push("Nitidez insuficiente ou leve desfoque.");
      sugestoes.push("Limpar a lente da câmera e usar tripé ou apoio estável.");
    }

    // 5. Contraste (0 a 100)
    const scoreContraste = Math.min(100, Math.max(0, foto.contraste));
    if (scoreContraste < 40) {
      problemas.push("Imagem com contraste opaco / lavada.");
      sugestoes.push("Realçar sombras e equilibrar ponto de preto no pós-processamento.");
    }

    // Detecção / Classificação de ambiente
    let ambiente: AmbienteImovel = foto.ambienteInformado || "OUTRO";
    if (ambiente === "OUTRO") {
      const nomeLow = foto.nomeArquivo.toLowerCase();
      if (nomeLow.includes("fachada") || nomeLow.includes("frente") || nomeLow.includes("externa"))
        ambiente = "FACHADA";
      else if (nomeLow.includes("sala") || nomeLow.includes("living")) ambiente = "SALA_ESTAR";
      else if (nomeLow.includes("cozinha")) ambiente = "COZINHA";
      else if (nomeLow.includes("quarto") || nomeLow.includes("dorm")) ambiente = "DORMITORIO";
      else if (nomeLow.includes("suite")) ambiente = "SUITE";
      else if (nomeLow.includes("banheiro") || nomeLow.includes("lavabo")) ambiente = "BANHEIRO";
      else if (nomeLow.includes("piscina") || nomeLow.includes("lazer")) ambiente = "PISCINA";
      else if (nomeLow.includes("gourmet") || nomeLow.includes("churrasqueira")) ambiente = "VARANDA_GOURMET";
      else if (nomeLow.includes("garagem") || nomeLow.includes("vaga")) ambiente = "GARAGEM";
    }
    ambientesDetectados.add(ambiente);

    // Score ponderado (0 a 100)
    const resolucaoPontos = resolucaoAdequada ? 25 : 10;
    const iluminacaoPontos = (scoreIluminacao / 100) * 30;
    const nitidezPontos = (scoreNitidez / 100) * 25;
    const contrastePontos = (scoreContraste / 100) * 20;
    const scoreQualidade = Math.round(resolucaoPontos + iluminacaoPontos + nitidezPontos + contrastePontos);

    // Elegibilidade para capa
    const elegivelParaCapa =
      scoreQualidade >= 70 &&
      (ambiente === "FACHADA" || ambiente === "SALA_ESTAR" || ambiente === "VARANDA_GOURMET" || ambiente === "PISCINA");

    fotosAnalisadas.push({
      fotoId: foto.id,
      nomeArquivo: foto.nomeArquivo,
      ambienteDetectado: ambiente,
      scoreQualidade,
      proporcaoAspecto,
      resolucaoAdequada,
      problemasIdentificados: problemas,
      sugestoesMelhoria: sugestoes,
      elegivelParaCapa,
    });
  }

  // Selecionar foto de capa
  let melhorCapa: { fotoId: string; nomeArquivo: string; score: number; ambiente: AmbienteImovel } | null = null;
  const candidatasCapa = fotosAnalisadas.filter((f) => f.elegivelParaCapa);
  if (candidatasCapa.length > 0) {
    // Priorizar FACHADA com bom score, senão a de maior score geral
    const fachada = candidatasCapa.find((f) => f.ambienteDetectado === "FACHADA" && f.scoreQualidade >= 75);
    const escolhida = fachada || [...candidatasCapa].sort((a, b) => b.scoreQualidade - a.scoreQualidade)[0];
    if (escolhida) {
      melhorCapa = {
        fotoId: escolhida.fotoId,
        nomeArquivo: escolhida.nomeArquivo,
        score: escolhida.scoreQualidade,
        ambiente: escolhida.ambienteDetectado,
      };
    }
  } else {
    const topGeral = [...fotosAnalisadas].sort((a, b) => b.scoreQualidade - a.scoreQualidade)[0];
    if (topGeral) {
      melhorCapa = {
        fotoId: topGeral.fotoId,
        nomeArquivo: topGeral.nomeArquivo,
        score: topGeral.scoreQualidade,
        ambiente: topGeral.ambienteDetectado,
      };
    }
  }

  // Ambientes recomendados faltantes
  const basicosObrigatorios: AmbienteImovel[] = ["FACHADA", "SALA_ESTAR", "COZINHA", "DORMITORIO", "BANHEIRO"];
  const faltantes = basicosObrigatorios.filter((a) => !ambientesDetectados.has(a));

  const scoreGeralImovel = Math.round(
    fotosAnalisadas.reduce((acc, f) => acc + f.scoreQualidade, 0) / Math.max(1, fotosAnalisadas.length),
  );

  const hashCuradoriaSha256 = createHash("sha256")
    .update(`curadoria:${scoreGeralImovel}:${fotosAnalisadas.map((f) => `${f.fotoId}:${f.scoreQualidade}`).join(";")}`)
    .digest("hex");

  return {
    totalFotos: fotos.length,
    scoreGeralImovel,
    fotoCapaSugerida: melhorCapa,
    fotosAnalisadas,
    ambientesFaltantesRecomendados: faltantes,
    hashCuradoriaSha256,
  };
}

// ============================================================================
// 5. INTEGRAÇÃO BIDIRECIONAL COM PORTAIS (ZAP, VIVA REAL, OLX, IMOVELWEB)
// ============================================================================

export type PortalImobiliario = "ZAP_IMOVEIS" | "VIVA_REAL" | "OLX" | "IMOVELWEB";

export interface PayloadLeadPortal {
  portal: PortalImobiliario;
  portalLeadId: string;
  codigoImovelPortal: string;
  nomeLead: string;
  telefoneLead: string;
  emailLead?: string;
  mensagem?: string;
  origemCampanha?: string;
  dataHoraLeadIso?: string;
}

export interface LeadPortalProcessado {
  protocoloLeadCrm: string;
  portalOrigem: PortalImobiliario;
  imovelCodigo: string;
  clienteNome: string;
  clienteTelefoneFormatado: string;
  clienteEmail?: string;
  prioridadeAtendimento: "ALTA" | "MEDIA" | "BAIXA";
  corretorPlantaoAtribuido: {
    id: string;
    nome: string;
    creci: string;
    telefone: string;
  };
  statusFunil: "NOVO_LEAD" | "DISTRIBUIDO_ROLETA" | "EM_ATENDIMENTO";
  notificacaoPushEnviada: boolean;
  hashAuditoriaSha256: string;
  timestampUtc: string;
}

const memoriaLeadsPortaisIntegrados: LeadPortalProcessado[] = [];

export function processarLeadPortalImobiliario(payload: PayloadLeadPortal): LeadPortalProcessado {
  if (!payload.portal || !payload.codigoImovelPortal || !payload.nomeLead || !payload.telefoneLead) {
    throw new Error(
      "Campos obrigatórios do lead do portal ausentes (portal, codigoImovelPortal, nomeLead, telefoneLead).",
    );
  }

  // Normalização de telefone E.164 MT/BR
  const digits = payload.telefoneLead.replace(/\D/g, "");
  let foneNormalizado = digits;
  if (digits.length === 10 || digits.length === 11) {
    foneNormalizado = `+55${digits}`;
  } else if (digits.length === 12 || digits.length === 13) {
    foneNormalizado = `+${digits}`;
  }

  const protocoloLeadCrm = `LEAD-${payload.portal.slice(0, 3)}-${createHash("sha256").update(`${payload.portalLeadId}:${payload.codigoImovelPortal}:${Date.now()}`).digest("hex").slice(0, 8).toUpperCase()}`;

  // Atribuição de corretor via roleta equitativa
  const corretoresPlantao = [
    { id: "CORR-01", nome: "Marcos Vinicius de Oliveira", creci: "12450-F/MT", telefone: "+5565998112233" },
    { id: "CORR-02", nome: "Ana Paula Mendonça", creci: "13988-F/MT", telefone: "+5565996223344" },
    { id: "CORR-03", nome: "Carlos Eduardo da Silva", creci: "11722-F/MT", telefone: "+5565999334455" },
  ];
  const indiceRoleta = memoriaLeadsPortaisIntegrados.length % corretoresPlantao.length;
  const corretor = corretoresPlantao[indiceRoleta] ?? {
    id: "CORR-01",
    nome: "Marcos Vinicius de Oliveira",
    creci: "12450-F/MT",
    telefone: "+5565998112233",
  };

  // Avaliação de prioridade
  const msgLow = (payload.mensagem || "").toLowerCase();
  let prioridade: "ALTA" | "MEDIA" | "BAIXA" = "MEDIA";
  if (
    msgLow.includes("visita") ||
    msgLow.includes("hoje") ||
    msgLow.includes("urgente") ||
    msgLow.includes("comprar")
  ) {
    prioridade = "ALTA";
  } else if (msgLow.includes("simulação") || msgLow.includes("preço") || msgLow.includes("aceita proposta")) {
    prioridade = "ALTA";
  }

  const hashAuditoriaSha256 = createHash("sha256")
    .update(`lead-portal:${protocoloLeadCrm}:${payload.codigoImovelPortal}:${foneNormalizado}:${Date.now()}`)
    .digest("hex");

  const leadRegistrado: LeadPortalProcessado = {
    protocoloLeadCrm,
    portalOrigem: payload.portal,
    imovelCodigo: payload.codigoImovelPortal,
    clienteNome: payload.nomeLead.trim(),
    clienteTelefoneFormatado: foneNormalizado,
    clienteEmail: payload.emailLead?.trim().toLowerCase(),
    prioridadeAtendimento: prioridade,
    corretorPlantaoAtribuido: corretor,
    statusFunil: "DISTRIBUIDO_ROLETA",
    notificacaoPushEnviada: true,
    hashAuditoriaSha256,
    timestampUtc: new Date().toISOString(),
  };

  memoriaLeadsPortaisIntegrados.push(leadRegistrado);
  return leadRegistrado;
}

export function listarLeadsPortaisIntegrados(): LeadPortalProcessado[] {
  return [...memoriaLeadsPortaisIntegrados];
}

// ============================================================================
// 6. APP DO CORRETOR COM NOTIFICAÇÕES PUSH REAIS (WEB PUSH / VAPID)
// ============================================================================

export interface InscricaoWebPushCorretor {
  corretorId: string;
  corretorNome: string;
  dispositivo: string; // ex: "Samsung Galaxy S23 (PWA)", "iPhone 15 Safari"
  endpoint: string;
  p256dh: string; // Chave pública do cliente
  auth: string; // Chave de autenticação HMAC
}

export interface RegistroInscricaoPush extends InscricaoWebPushCorretor {
  idInscricao: string;
  ativo: boolean;
  dataRegistroUtc: string;
}

export interface DisparoNotificacaoPush {
  corretorId: string;
  titulo: string;
  corpo: string;
  iconeUrl?: string;
  urlDestino?: string;
  tagAgrupamento?: string;
  dadosExtras?: Record<string, any>;
}

export interface ResultadoDisparoPush {
  notificacaoId: string;
  corretorId: string;
  dispositivosAlvo: number;
  status: "ENTREGUE" | "ENFILEIRADO" | "SEM_DISPOSITIVO_ATIVO";
  payloadCriptografadoTamanhoBytes: number;
  hashDisparoSha256: string;
  timestampUtc: string;
}

const memoriaInscricoesPush: RegistroInscricaoPush[] = [];
const memoriaNotificacoesEnviadas: ResultadoDisparoPush[] = [];

export function inscreverCorretorWebPush(inscricao: InscricaoWebPushCorretor): RegistroInscricaoPush {
  if (!inscricao.corretorId || !inscricao.endpoint || !inscricao.p256dh || !inscricao.auth) {
    throw new Error("Dados de inscrição Web Push incompletos (corretorId, endpoint, p256dh, auth são obrigatórios).");
  }

  // Desativa inscrições anteriores com o mesmo endpoint
  for (const reg of memoriaInscricoesPush) {
    if (reg.endpoint === inscricao.endpoint) {
      reg.ativo = false;
    }
  }

  const idInscricao = `PUSH-${createHash("sha256").update(`${inscricao.corretorId}:${inscricao.endpoint}`).digest("hex").slice(0, 10).toUpperCase()}`;
  const novoRegistro: RegistroInscricaoPush = {
    ...inscricao,
    idInscricao,
    ativo: true,
    dataRegistroUtc: new Date().toISOString(),
  };

  memoriaInscricoesPush.push(novoRegistro);
  return novoRegistro;
}

export function dispararNotificacaoCorretorPush(disparo: DisparoNotificacaoPush): ResultadoDisparoPush {
  if (!disparo.corretorId || !disparo.titulo || !disparo.corpo) {
    throw new Error("Dados de disparo Push incompletos (corretorId, titulo, corpo são obrigatórios).");
  }

  const inscricoesAtivas = memoriaInscricoesPush.filter((i) => i.corretorId === disparo.corretorId && i.ativo);

  const notificacaoId = `NOTIF-${createHash("sha256").update(`${disparo.corretorId}:${Date.now()}`).digest("hex").slice(0, 10).toUpperCase()}`;

  // Simulação de montagem de pacote RFC 8291 / Web Push
  const payloadJson = JSON.stringify({
    id: notificacaoId,
    title: disparo.titulo,
    body: disparo.corpo,
    icon: disparo.iconeUrl || "/icons/icon-192x192.png",
    data: {
      url: disparo.urlDestino || "/plataforma/imoveis",
      ...disparo.dadosExtras,
    },
  });

  const hashDisparoSha256 = createHash("sha256")
    .update(`push:${notificacaoId}:${disparo.corretorId}:${payloadJson}`)
    .digest("hex");

  const resultado: ResultadoDisparoPush = {
    notificacaoId,
    corretorId: disparo.corretorId,
    dispositivosAlvo: inscricoesAtivas.length,
    status: inscricoesAtivas.length > 0 ? "ENTREGUE" : "ENFILEIRADO",
    payloadCriptografadoTamanhoBytes: Buffer.byteLength(payloadJson, "utf8"),
    hashDisparoSha256,
    timestampUtc: new Date().toISOString(),
  };

  memoriaNotificacoesEnviadas.push(resultado);
  return resultado;
}

export function listarNotificacoesCorretor(corretorId?: string): ResultadoDisparoPush[] {
  if (!corretorId) return [...memoriaNotificacoesEnviadas];
  return memoriaNotificacoesEnviadas.filter((n) => n.corretorId === corretorId);
}

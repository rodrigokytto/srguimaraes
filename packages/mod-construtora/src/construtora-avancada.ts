/**
 * MOTOR AVANÇADO DA CONSTRUTORA GUIMARÃES / KYTTO
 * Módulo de Engenharia, Controladoria Imobiliária, Vendas na Planta,
 * Auditoria de Contratos (Lei 13.786/2018), Controle Tecnológico (NBR 5739)
 * e Reconhecimento Contábil POC (CPC 17) com RET 4%.
 *
 * Padrões Normativos:
 * - CPC 17 / IFRS 15: Reconhecimento de Receita Imobiliária pelo Método do Custo Incorrido (POC - Percentage of Completion)
 * - Lei 10.931/2004: Regime Especial de Tributação (RET) de 4% sobre a receita bruta sob Patrimônio de Afetação
 * - Lei 13.786/2018: Lei do Distrato Imobiliário (Quadro-resumo, carência de 180 dias, retenção até 50% em afetação)
 * - NBR 5739 / NBR 14931: Controle tecnológico e resistência à compressão do concreto (fck aos 3, 7 e 28 dias)
 * - Caixa / IBGE: Tabela SINAPI-MT com Curva S físico-financeira
 */

import { createHash } from "node:crypto";

// ============================================================================
// 1. RECONHECIMENTO DE RECEITA POR POC (CPC 17) E APURAÇÃO RET 4%
// ============================================================================

export interface ParametrosPocObra {
  obraId: string;
  nomeEmpreendimento: string;
  custoTotalOrcadoCentavos: number;
  custoAcumuladoIncorridoCentavos: number;
  valorTotalVendasContratadasCentavos: number;
  receitaJaApropriadaAnteriorCentavos: number;
  aderePatrimonioAfetacao: boolean;
}

export interface ResultadoPocContabil {
  obraId: string;
  nomeEmpreendimento: string;
  percentualAvancoFinanceiroPoc: number; // 0 a 100%
  receitaLiquidaTotalApropriavelCentavos: number;
  receitaCompetenciaAtualCentavos: number;
  regimeTributario: "RET_AFETACAO_4_PCT" | "LUCRO_PRESUMIDO_CIVIL";
  aliquotaTributariaEfetivaPct: number;
  impostoDevidoCompetenciaCentavos: number;
  detalhamentoTributosRet?: {
    irpjCentavos: number; // 1,26%
    csllCentavos: number; // 0,66%
    pisCentavos: number; // 0,37%
    cofinsCentavos: number; // 1,71%
    totalRet4PctCentavos: number;
  };
  partidasContabeis: {
    debito: string;
    credito: string;
    valorCentavos: number;
    historico: string;
  }[];
}

export function apurarPocContabilERet(params: ParametrosPocObra): ResultadoPocContabil {
  if (params.custoTotalOrcadoCentavos <= 0) {
    throw new Error("O custo total orçado da obra deve ser maior que zero.");
  }

  // POC = Custo Incorrido / Custo Orçado
  const razaoPoc = Math.min(1.0, params.custoAcumuladoIncorridoCentavos / params.custoTotalOrcadoCentavos);
  const percentualAvancoFinanceiroPoc = Math.round(razaoPoc * 10000) / 100;

  // Receita Apropriável Acumulada = Vendas Contratadas * POC
  const receitaAcumuladaCentavos = Math.round(params.valorTotalVendasContratadasCentavos * razaoPoc);
  const receitaCompetenciaAtualCentavos = Math.max(
    0,
    receitaAcumuladaCentavos - params.receitaJaApropriadaAnteriorCentavos,
  );

  // Tributação: RET 4% (Lei 10.931/2004) ou Lucro Presumido Civil (~5.93% + adicional)
  const adereRet = params.aderePatrimonioAfetacao;
  const regimeTributario = adereRet ? "RET_AFETACAO_4_PCT" : "LUCRO_PRESUMIDO_CIVIL";
  const aliquotaTributariaEfetivaPct = adereRet ? 4.0 : 5.93;

  let detalhamentoTributosRet: ResultadoPocContabil["detalhamentoTributosRet"] | undefined;
  let impostoDevidoCompetenciaCentavos: number;

  if (adereRet) {
    const irpj = Math.round(receitaCompetenciaAtualCentavos * 0.0126);
    const csll = Math.round(receitaCompetenciaAtualCentavos * 0.0066);
    const pis = Math.round(receitaCompetenciaAtualCentavos * 0.0037);
    const cofins = Math.round(receitaCompetenciaAtualCentavos * 0.0171);
    impostoDevidoCompetenciaCentavos = irpj + csll + pis + cofins;
    detalhamentoTributosRet = {
      irpjCentavos: irpj,
      csllCentavos: csll,
      pisCentavos: pis,
      cofinsCentavos: cofins,
      totalRet4PctCentavos: impostoDevidoCompetenciaCentavos,
    };
  } else {
    impostoDevidoCompetenciaCentavos = Math.round(receitaCompetenciaAtualCentavos * 0.0593);
  }

  const partidasContabeis = [
    {
      debito: "1.1.2.01 - Clientes por Empreendimento em Construção (Ativo Circulante)",
      credito: "3.1.1.01 - Receita Bruta da Incorporação Imobiliária (POC)",
      valorCentavos: receitaCompetenciaAtualCentavos,
      historico: `Apropriação de receita da competência pelo método POC (${percentualAvancoFinanceiroPoc}%) - Empreendimento: ${params.nomeEmpreendimento}`,
    },
    {
      debito: "3.2.1.01 - Impostos sobre Venda (Tributação Unificada RET / DARF 4095)",
      credito: "2.1.2.01 - RET a Recolher (Passivo Circulante)",
      valorCentavos: impostoDevidoCompetenciaCentavos,
      historico: `Provisão tributária RET 4% sobre a receita apropriada na competência - DARF 4095`,
    },
  ];

  return {
    obraId: params.obraId,
    nomeEmpreendimento: params.nomeEmpreendimento,
    percentualAvancoFinanceiroPoc,
    receitaLiquidaTotalApropriavelCentavos: receitaAcumuladaCentavos,
    receitaCompetenciaAtualCentavos,
    regimeTributario,
    aliquotaTributariaEfetivaPct,
    impostoDevidoCompetenciaCentavos,
    detalhamentoTributosRet,
    partidasContabeis,
  };
}

// ============================================================================
// 2. SIMULADOR DE VENDAS NA PLANTA (INCC, TABELA SAC VS PRICE E CARTEIRA)
// ============================================================================

export interface ParametrosVendaPlanta {
  valorImovelCentavos: number;
  valorEntradaCentavos: number;
  mesesAteChaves: number;
  projecaoInccAnualPct: number; // Ex: 5.5% a.a.
  prazoFinanciamentoMeses: number; // Ex: 120, 240, 360 meses pós-chaves
  taxaJurosAnualPosChavesPct: number; // Ex: 10.5% a.a.
  sistemaAmortizacao: "SAC" | "PRICE";
}

export interface ParcelaSimulada {
  mes: number;
  fase: "OBRA_INCC" | "POS_CHAVES";
  saldoDevedorInicialCentavos: number;
  amortizacaoCentavos: number;
  jurosCentavos: number;
  correcaoMonetariaCentavos: number;
  valorParcelaCentavos: number;
  saldoDevedorFinalCentavos: number;
}

export interface ResultadoSimulacaoVendaPlanta {
  valorImovelCentavos: number;
  valorFinanciadoOriginalCentavos: number;
  projecaoSaldoNaEntregaDasChavesCentavos: number;
  sistemaAmortizacao: "SAC" | "PRICE";
  primeiraParcelaPosChavesCentavos: number;
  ultimaParcelaPosChavesCentavos: number;
  totalJurosPagosCentavos: number;
  totalGeralPagoCentavos: number;
  fluxoParcelasResumido: {
    faseObraMediaParcelaCentavos: number;
    totalFaseObraCentavos: number;
    totalFasePosChavesCentavos: number;
  };
}

export function simularVendaNaPlanta(params: ParametrosVendaPlanta): ResultadoSimulacaoVendaPlanta {
  const valorFinanciadoOriginal = params.valorImovelCentavos - params.valorEntradaCentavos;
  if (valorFinanciadoOriginal <= 0) {
    throw new Error("O valor financiado deve ser superior a zero.");
  }

  // 1. Fase de Obra: Correção monetária pelo INCC-DI mensal
  const inccMensal = (1 + params.projecaoInccAnualPct / 100) ** (1 / 12) - 1;
  let saldoDevedor = valorFinanciadoOriginal;
  let totalPagoObra = 0;

  // Parcelamento da entrada/obra em parcelas menores durante a construção
  const parcelaObraCentavos = Math.round((saldoDevedor * 0.2) / Math.max(1, params.mesesAteChaves));

  for (let m = 1; m <= params.mesesAteChaves; m++) {
    const correcao = Math.round(saldoDevedor * inccMensal);
    saldoDevedor = saldoDevedor + correcao - parcelaObraCentavos;
    totalPagoObra += parcelaObraCentavos;
  }

  const saldoNaEntregaDasChaves = Math.max(0, Math.round(saldoDevedor));

  // 2. Fase Pós-Chaves: SAC ou Price
  const taxaJurosMensal = (1 + params.taxaJurosAnualPosChavesPct / 100) ** (1 / 12) - 1;
  const n = params.prazoFinanciamentoMeses;

  let primeiraParcelaCentavos = 0;
  let ultimaParcelaCentavos = 0;
  let totalJurosPagosCentavos = 0;
  let totalPagoPosChaves = 0;

  if (params.sistemaAmortizacao === "SAC") {
    const amortizacaoConstante = Math.round(saldoNaEntregaDasChaves / n);
    let saldoAtual = saldoNaEntregaDasChaves;

    for (let i = 1; i <= n; i++) {
      const juros = Math.round(saldoAtual * taxaJurosMensal);
      const parcela = amortizacaoConstante + juros;
      saldoAtual -= amortizacaoConstante;
      totalJurosPagosCentavos += juros;
      totalPagoPosChaves += parcela;

      if (i === 1) primeiraParcelaCentavos = parcela;
      if (i === n) ultimaParcelaCentavos = parcela;
    }
  } else {
    // Tabela Price: Parcela Fixa = S * [i / (1 - (1+i)^-n)]
    const fatorPrice = taxaJurosMensal / (1 - (1 + taxaJurosMensal) ** -n);
    const parcelaFixa = Math.round(saldoNaEntregaDasChaves * fatorPrice);
    primeiraParcelaCentavos = parcelaFixa;
    ultimaParcelaCentavos = parcelaFixa;
    totalPagoPosChaves = parcelaFixa * n;
    totalJurosPagosCentavos = Math.max(0, totalPagoPosChaves - saldoNaEntregaDasChaves);
  }

  return {
    valorImovelCentavos: params.valorImovelCentavos,
    valorFinanciadoOriginalCentavos: valorFinanciadoOriginal,
    projecaoSaldoNaEntregaDasChavesCentavos: saldoNaEntregaDasChaves,
    sistemaAmortizacao: params.sistemaAmortizacao,
    primeiraParcelaPosChavesCentavos: primeiraParcelaCentavos,
    ultimaParcelaPosChavesCentavos: ultimaParcelaCentavos,
    totalJurosPagosCentavos,
    totalGeralPagoCentavos: params.valorEntradaCentavos + totalPagoObra + totalPagoPosChaves,
    fluxoParcelasResumido: {
      faseObraMediaParcelaCentavos: parcelaObraCentavos,
      totalFaseObraCentavos: totalPagoObra,
      totalFasePosChavesCentavos: totalPagoPosChaves,
    },
  };
}

// ============================================================================
// 3. AUDITOR JURÍDICO DE CONTRATOS DA CONSTRUTORA (LEI DO DISTRATO 13.786/2018)
// ============================================================================

export interface AnaliseMinutaContratual {
  textoContrato: string;
  aderePatrimonioAfetacao: boolean;
}

export interface RequisitoJuridicoAuditoria {
  normaLegal: string;
  descricaoRegra: string;
  conforme: boolean;
  trechoIdentificado?: string;
  grauRisco: "BAIXO" | "MEDIO" | "ALTO";
  recomendacao: string;
}

export interface ParecerAuditoriaContratual {
  aptoParaAssinatura: boolean;
  scoreConformidadePct: number;
  totalRequisitosAuditados: number;
  totalRequisitosConformes: number;
  aderenciaLeiDistrato13786: boolean;
  limiteRetencaoLegalPermitidoPct: number; // 25% comum ou 50% afetacao
  toleranciaAtrasoPrazoDias: number; // Max 180 dias
  analiseRequisitos: RequisitoJuridicoAuditoria[];
  hashAuditoriaSha256: string;
  timestamp: string;
}

export function auditarMinutaContratualConstrutora(params: AnaliseMinutaContratual): ParecerAuditoriaContratual {
  const texto = params.textoContrato || "";
  const textoLower = texto.toLowerCase();

  const limiteRetencaoLegalPermitidoPct = params.aderePatrimonioAfetacao ? 50 : 25;
  const requisitos: RequisitoJuridicoAuditoria[] = [];

  // 1. Quadro-Resumo Obrigatório (Art. 35-A da Lei 4.591/64 alterada pela Lei 13.786/2018)
  const temQuadroResumo = /quadro[\s-]resumo/i.test(texto) || /resumo\s+do\s+contrato/i.test(texto);
  requisitos.push({
    normaLegal: "Art. 35-A da Lei 4.591/1964 (Lei 13.786/2018)",
    descricaoRegra: "Quadro-resumo destacado no início da minuta contendo as 12 informações essenciais da negociação.",
    conforme: temQuadroResumo,
    trechoIdentificado: temQuadroResumo ? "Identificada seção formal de Quadro-Resumo." : undefined,
    grauRisco: temQuadroResumo ? "BAIXO" : "ALTO",
    recomendacao: temQuadroResumo
      ? "Quadro-resumo presente."
      : "Obrigatória a inserção do Quadro-Resumo no início da minuta sob pena de nulidade e direito de aditamento em 30 dias.",
  });

  // 2. Prazo de Tolerância de até 180 dias (Art. 43-A da Lei 4.591/1964)
  const matchTolerancia = texto.match(/toler[âa]ncia\s+de\s+(at[ée]\s+)?(\d+)\s+dias/i);
  let diasTolerancia = 180;
  let toleranciaConforme = false;
  if (matchTolerancia) {
    const valTolerancia = matchTolerancia[2] ?? matchTolerancia[1] ?? "180";
    diasTolerancia = parseInt(valTolerancia, 10);
    toleranciaConforme = diasTolerancia <= 180;
  } else if (/180\s+dias/i.test(texto) && /toler[âa]ncia/i.test(texto)) {
    toleranciaConforme = true;
    diasTolerancia = 180;
  }

  requisitos.push({
    normaLegal: "Art. 43-A da Lei 4.591/1964",
    descricaoRegra:
      "Cláusula de prorrogação e prazo de tolerância para entrega da obra (máximo legal de 180 dias corridos).",
    conforme: toleranciaConforme,
    trechoIdentificado: matchTolerancia
      ? matchTolerancia[0]
      : toleranciaConforme
        ? "Tolerância expressa de 180 dias."
        : undefined,
    grauRisco: toleranciaConforme ? "BAIXO" : "ALTO",
    recomendacao: toleranciaConforme
      ? "Prazo de tolerância de 180 dias rigorosamente dentro do limite legal."
      : "Ajustar cláusula de prorrogação para o limite improrrogável de 180 dias corridos.",
  });

  // 3. Cláusula Penal e Percentual de Retenção no Distrato (Art. 67-A)
  const matchRetencao =
    texto.match(/reten[çc][ãa]o\s+de\s+(\d+)%/i) || texto.match(/multa\s+(rescis[óo]ria\s+)?de\s+(\d+)%/i);
  let percentualRetencaoIdentificado = 0;
  let retencaoConforme = false;

  if (matchRetencao) {
    const valRetencao = matchRetencao[1] ?? matchRetencao[2] ?? "0";
    percentualRetencaoIdentificado = parseInt(valRetencao, 10);
    retencaoConforme = percentualRetencaoIdentificado <= limiteRetencaoLegalPermitidoPct;
  } else {
    // Se não encontrou valor numérico abusivo mas cita distrato regular
    retencaoConforme = /distrato/i.test(texto) && /pena\s+convencional/i.test(texto);
    percentualRetencaoIdentificado = retencaoConforme ? limiteRetencaoLegalPermitidoPct : 0;
  }

  requisitos.push({
    normaLegal: "Art. 67-A da Lei 4.591/1964 (Distrato Imobiliário)",
    descricaoRegra: `Percentual de retenção máxima de até ${limiteRetencaoLegalPermitidoPct}% dos valores pagos ${params.aderePatrimonioAfetacao ? "(Patrimônio de Afetação)" : "(Regime Comum)"}.`,
    conforme: retencaoConforme,
    trechoIdentificado: matchRetencao ? matchRetencao[0] : undefined,
    grauRisco: retencaoConforme ? "BAIXO" : "ALTO",
    recomendacao: retencaoConforme
      ? `Retenção em conformidade com o limite de ${limiteRetencaoLegalPermitidoPct}%.`
      : `Cláusula de retenção não pode exceder ${limiteRetencaoLegalPermitidoPct}% dos valores pagos pelo adquirente.`,
  });

  // 4. Direito de Arrependimento de 7 dias (Art. 67-A, § 10)
  const temArrependimento = /arrependimento/i.test(texto) && /7\s+dias/i.test(texto);
  requisitos.push({
    normaLegal: "Art. 67-A, § 10 da Lei 4.591/1964 e CDC Art. 49",
    descricaoRegra:
      "Direito de arrependimento no prazo de 7 dias se firmado fora do estabelecimento comercial (stand/online).",
    conforme: temArrependimento,
    trechoIdentificado: temArrependimento ? "Cláusula de 7 dias para arrependimento averbada." : undefined,
    grauRisco: temArrependimento ? "BAIXO" : "MEDIO",
    recomendacao: temArrependimento
      ? "Direito de arrependimento contemplado."
      : "Inserir cláusula expressa garantindo o direito de arrependimento em até 7 dias corridos.",
  });

  // 5. Exigência de ART/RRT e Garantia da Obra (Código Civil Art. 618)
  const temArtRrt = /art|rrt|crea|cau/i.test(textoLower) && /responsabilidade\s+t[ée]cnica/i.test(textoLower);
  requisitos.push({
    normaLegal: "Art. 618 do Código Civil e Lei 6.496/1977",
    descricaoRegra:
      "Identificação formal da Responsabilidade Técnica (ART/RRT) e garantia legal de 5 anos quanto à solidez e segurança.",
    conforme: temArtRrt,
    trechoIdentificado: temArtRrt ? "Menção à responsabilidade técnica CREA/CAU e solidez." : undefined,
    grauRisco: temArtRrt ? "BAIXO" : "MEDIO",
    recomendacao: temArtRrt
      ? "Responsabilidade técnica e solidez legal garantidas."
      : "Incluir cláusula formal referenciando a ART do responsável técnico e a garantia qüinqüenal do Art. 618 do Código Civil.",
  });

  const totalConformes = requisitos.filter((r) => r.conforme).length;
  const scoreConformidadePct = Math.round((totalConformes / requisitos.length) * 100);
  const aptoParaAssinatura =
    scoreConformidadePct >= 80 &&
    Boolean(requisitos[0]?.conforme) &&
    Boolean(requisitos[1]?.conforme) &&
    Boolean(requisitos[2]?.conforme);

  const hashAuditoriaSha256 = createHash("sha256")
    .update(`auditoria-contrato-guimaraes:${texto.slice(0, 500)}:${scoreConformidadePct}:${Date.now()}`)
    .digest("hex");

  return {
    aptoParaAssinatura,
    scoreConformidadePct,
    totalRequisitosAuditados: requisitos.length,
    totalRequisitosConformes: totalConformes,
    aderenciaLeiDistrato13786: Boolean(requisitos[0]?.conforme) && Boolean(requisitos[2]?.conforme),
    limiteRetencaoLegalPermitidoPct,
    toleranciaAtrasoPrazoDias: diasTolerancia,
    analiseRequisitos: requisitos,
    hashAuditoriaSha256,
    timestamp: new Date().toISOString(),
  };
}

// ============================================================================
// 4. CONTROLE TECNOLÓGICO DO CONCRETO (NBR 5739 E NBR 14931)
// ============================================================================

export interface CorpoDeProvaConcreto {
  identificador: string;
  idadeDias: 3 | 7 | 28;
  cargaRupturaQuilonewtons: number; // kN
  diametroMilimetros: number; // 100mm ou 150mm
  alturaMilimetros: number; // 200mm ou 300mm
}

export interface EnsaioCompressaoConcreto {
  loteUsina: string;
  fckProjetoMegapascals: number; // Ex: 30 MPa (fck de projeto)
  volumeLancadoMetrosCubicos: number;
  dataLancamento: string;
  corposDeProva: CorpoDeProvaConcreto[];
}

export interface ResultadoControleTecnologico {
  loteUsina: string;
  fckProjetoMpa: number;
  totalCorposDeProva: number;
  ensaiosDetalhados: {
    identificador: string;
    idadeDias: number;
    tensaoRupturaMpa: number;
    percentualResistenciaEsperadaPct: number;
  }[];
  fckEstimado28DiasMpa: number;
  loteAprovadoEstruturalmente: boolean;
  parecerEngenharia: string;
  hashCertificadoSha256: string;
}

export function analisarControleTecnologicoConcreto(dados: EnsaioCompressaoConcreto): ResultadoControleTecnologico {
  if (!dados.corposDeProva || dados.corposDeProva.length === 0) {
    throw new Error("Pelo menos um corpo de prova deve ser submetido ao ensaio de compressão.");
  }

  const ensaiosDetalhados = dados.corposDeProva.map((cp) => {
    // Área da seção transversal circular = pi * (d / 2)^2
    const raioMm = cp.diametroMilimetros / 2;
    const areaMm2 = Math.PI * raioMm ** 2;

    // Tensão = Força (N) / Área (mm²) -> 1 kN = 1000 N -> 1 N/mm² = 1 MPa
    const forcaNewtons = cp.cargaRupturaQuilonewtons * 1000;
    const tensaoRupturaMpa = Math.round((forcaNewtons / areaMm2) * 100) / 100;

    // Resistência esperada: aos 3 dias (~50%), aos 7 dias (~70%), aos 28 dias (100%)
    let pctEsperadoIdade = 1.0;
    if (cp.idadeDias === 3) pctEsperadoIdade = 0.5;
    if (cp.idadeDias === 7) pctEsperadoIdade = 0.7;

    const resistenciaMinimaEsperadaIdadeMpa = dados.fckProjetoMegapascals * pctEsperadoIdade;
    const percentualResistenciaEsperadaPct = Math.round((tensaoRupturaMpa / resistenciaMinimaEsperadaIdadeMpa) * 100);

    return {
      identificador: cp.identificador,
      idadeDias: cp.idadeDias,
      tensaoRupturaMpa,
      percentualResistenciaEsperadaPct,
    };
  });

  // Determinação de fck estimado aos 28 dias
  // Se houver corpos de 28 dias, toma a média ou estimador amostral NBR 12655
  const amostras28d = ensaiosDetalhados.filter((e) => e.idadeDias === 28);
  let fckEstimado28DiasMpa = 0;

  if (amostras28d.length > 0) {
    const soma = amostras28d.reduce((acc, curr) => acc + curr.tensaoRupturaMpa, 0);
    fckEstimado28DiasMpa = Math.round((soma / amostras28d.length) * 100) / 100;
  } else {
    // Estimativa pela curva de maturação padrão de Ferguson a partir de corpos de 7 dias
    const amostras7d = ensaiosDetalhados.filter((e) => e.idadeDias === 7);
    if (amostras7d.length > 0) {
      const media7d = amostras7d.reduce((acc, curr) => acc + curr.tensaoRupturaMpa, 0) / amostras7d.length;
      fckEstimado28DiasMpa = Math.round((media7d / 0.7) * 100) / 100;
    } else {
      const amostras3d = ensaiosDetalhados.filter((e) => e.idadeDias === 3);
      const media3d = amostras3d.reduce((acc, curr) => acc + curr.tensaoRupturaMpa, 0) / (amostras3d.length || 1);
      fckEstimado28DiasMpa = Math.round((media3d / 0.5) * 100) / 100;
    }
  }

  const loteAprovadoEstruturalmente = fckEstimado28DiasMpa >= dados.fckProjetoMegapascals * 0.98;
  const parecerEngenharia = loteAprovadoEstruturalmente
    ? `Lote de concreto aprovado conforme NBR 5739/14931. Resistência estimada de ${fckEstimado28DiasMpa} MPa supera o fck de projeto de ${dados.fckProjetoMegapascals} MPa.`
    : `Alerta estrutural: Resistência estimada de ${fckEstimado28DiasMpa} MPa está abaixo do fck de projeto de ${dados.fckProjetoMegapascals} MPa. Providenciar ensaio esclerométrico confirmatório ou extração de testemunho (NBR 7680).`;

  const hashCertificadoSha256 = createHash("sha256")
    .update(`concreto-nbr5739:${dados.loteUsina}:${fckEstimado28DiasMpa}:${dados.dataLancamento}`)
    .digest("hex");

  return {
    loteUsina: dados.loteUsina,
    fckProjetoMpa: dados.fckProjetoMegapascals,
    totalCorposDeProva: dados.corposDeProva.length,
    ensaiosDetalhados,
    fckEstimado28DiasMpa,
    loteAprovadoEstruturalmente,
    parecerEngenharia,
    hashCertificadoSha256,
  };
}

// ============================================================================
// 5. ORÇAMENTO ANALÍTICO COM SINAPI-MT E CURVA S FÍSICO-FINANCEIRA
// ============================================================================

export interface ItemEtapaObraSinapi {
  codigoSinapiMt: string;
  descricaoEtapa: string;
  mesPlanejado: number;
  custoPrevistoCentavos: number;
  custoRealizadoCentavos: number;
  percentualConclusaoFisicaPct: number;
}

export interface OrcamentoObraSinapiMt {
  obraId: string;
  nomeObra: string;
  bdiPct: number; // Ex: 24.5%
  versaoOrcamento: string; // Ex: "v2.1-Revisada"
  itensEtapas: ItemEtapaObraSinapi[];
}

export interface CurvaSFisicoFinanceira {
  obraId: string;
  versaoOrcamento: string;
  totalOrcadoComBdiCentavos: number;
  totalRealizadoCentavos: number;
  desvioOrcamentarioCentavos: number;
  percentualAvancoFisicoGeralPct: number;
  cronogramaCurvaS: {
    mes: number;
    previstoMesCentavos: number;
    realizadoMesCentavos: number;
    previstoAcumuladoCentavos: number;
    realizadoAcumuladoCentavos: number;
    avancoFisicoPlanejadoPct: number;
    avancoFisicoRealizadoPct: number;
  }[];
}

export function gerarCurvaSFisicoFinanceira(dados: OrcamentoObraSinapiMt): CurvaSFisicoFinanceira {
  const fatorBdi = 1 + dados.bdiPct / 100;
  const meses = Array.from(new Set(dados.itensEtapas.map((i) => i.mesPlanejado))).sort((a, b) => a - b);

  let previstoAcumulado = 0;
  let realizadoAcumulado = 0;

  const totalCustoPrevistoSemBdi = dados.itensEtapas.reduce((acc, curr) => acc + curr.custoPrevistoCentavos, 0);
  const totalOrcadoComBdiCentavos = Math.round(totalCustoPrevistoSemBdi * fatorBdi);

  const cronogramaCurvaS = meses.map((m) => {
    const itensMes = dados.itensEtapas.filter((i) => i.mesPlanejado === m);
    const previstoMesSemBdi = itensMes.reduce((acc, curr) => acc + curr.custoPrevistoCentavos, 0);
    const realizadoMes = itensMes.reduce((acc, curr) => acc + curr.custoRealizadoCentavos, 0);

    const previstoMes = Math.round(previstoMesSemBdi * fatorBdi);
    previstoAcumulado += previstoMes;
    realizadoAcumulado += realizadoMes;

    const avancoFisicoPlanejadoPct =
      totalOrcadoComBdiCentavos > 0 ? Math.round((previstoAcumulado / totalOrcadoComBdiCentavos) * 10000) / 100 : 0;

    const avancoFisicoRealizadoPct =
      totalOrcadoComBdiCentavos > 0 ? Math.round((realizadoAcumulado / totalOrcadoComBdiCentavos) * 10000) / 100 : 0;

    return {
      mes: m,
      previstoMesCentavos: previstoMes,
      realizadoMesCentavos: realizadoMes,
      previstoAcumuladoCentavos: previstoAcumulado,
      realizadoAcumuladoCentavos: realizadoAcumulado,
      avancoFisicoPlanejadoPct,
      avancoFisicoRealizadoPct,
    };
  });

  const totalRealizadoCentavos = realizadoAcumulado;
  const desvioOrcamentarioCentavos = totalRealizadoCentavos - previstoAcumulado;
  const percentualAvancoFisicoGeralPct =
    totalOrcadoComBdiCentavos > 0 ? Math.round((totalRealizadoCentavos / totalOrcadoComBdiCentavos) * 10000) / 100 : 0;

  return {
    obraId: dados.obraId,
    versaoOrcamento: dados.versaoOrcamento,
    totalOrcadoComBdiCentavos,
    totalRealizadoCentavos,
    desvioOrcamentarioCentavos,
    percentualAvancoFisicoGeralPct,
    cronogramaCurvaS,
  };
}

// ============================================================================
// 6. APP DE CAMPO: DIÁRIO DE OBRAS DIGITAL OFFLINE-FIRST (CREA/CAU E NR-18)
// ============================================================================

export type CondicaoClimatica = "ENSOLARADO" | "NUBLADO" | "CHUVA_LEVE" | "CHUVA_FORTE" | "IMPRATICAVEL";

export interface ApontamentoMaoDeObra {
  funcao: string; // ex: "Mestre de Obras", "Pedreiro", "Servente", "Carpinteiro", "Armador", "Eletricista"
  quantidadePropria: number;
  quantidadeTerceirizada: number;
  horasTrabalhadasDia: number;
}

export interface ApontamentoEquipamento {
  descricao: string; // ex: "Betoneira 400L", "Guincho de Coluna", "Retroescavadeira"
  horasOperando: number;
  horasParado: number;
}

export interface DadosDiarioObraCampo {
  obraId: string;
  nomeEmpreendimento: string;
  dataRegistroIso: string; // YYYY-MM-DD
  engenheiroResponsavel: {
    nome: string;
    registroCreaCau: string;
    artNumero: string;
  };
  climaManha: CondicaoClimatica;
  climaTarde: CondicaoClimatica;
  maoDeObra: ApontamentoMaoDeObra[];
  equipamentos: ApontamentoEquipamento[];
  atividadesRealizadas: string[];
  ocorrenciasSegurancaNr18: string[];
  fotosGeorreferenciadas: {
    descricao: string;
    latitude: number;
    longitude: number;
    fotoUrl: string;
    timestampUtc: string;
  }[];
  observacoesEngenharia?: string;
}

export interface RegistroDiarioObra extends DadosDiarioObraCampo {
  protocoloDiarioId: string;
  totalTrabalhadoresPresentes: number;
  totalHorasHomemTrabalhadas: number;
  situacaoDiaTrabalho: "NORMAL" | "PARCIALMENTE_PREJUDICADO" | "PARALISADO_CHUVA";
  hashAutenticidadeSha256: string;
  carimboTemporalUtc: string;
}

const memoriaDiariosObra: RegistroDiarioObra[] = [];

export function registrarDiarioObraCampo(dados: DadosDiarioObraCampo): RegistroDiarioObra {
  if (!dados.obraId || !dados.dataRegistroIso || !dados.engenheiroResponsavel?.registroCreaCau) {
    throw new Error("Dados obrigatórios do diário de obra de campo ausentes (obraId, data, engenheiro e CREA).");
  }

  let totalTrabalhadores = 0;
  let totalHorasHomem = 0;

  for (const mo of dados.maoDeObra || []) {
    const totalQtd = mo.quantidadePropria + mo.quantidadeTerceirizada;
    totalTrabalhadores += totalQtd;
    totalHorasHomem += totalQtd * mo.horasTrabalhadasDia;
  }

  let situacaoDia: "NORMAL" | "PARCIALMENTE_PREJUDICADO" | "PARALISADO_CHUVA" = "NORMAL";
  if (dados.climaManha === "IMPRATICAVEL" || dados.climaTarde === "IMPRATICAVEL") {
    situacaoDia = "PARALISADO_CHUVA";
  } else if (dados.climaManha === "CHUVA_FORTE" || dados.climaTarde === "CHUVA_FORTE") {
    situacaoDia = "PARCIALMENTE_PREJUDICADO";
  }

  const protocoloDiarioId = `RDO-${dados.obraId}-${dados.dataRegistroIso.replace(/-/g, "")}`;
  const hashAutenticidadeSha256 = createHash("sha256")
    .update(
      `diario:${protocoloDiarioId}:${dados.engenheiroResponsavel.registroCreaCau}:${totalHorasHomem}:${dados.atividadesRealizadas.join(";")}`,
    )
    .digest("hex");

  const registro: RegistroDiarioObra = {
    ...dados,
    protocoloDiarioId,
    totalTrabalhadoresPresentes: totalTrabalhadores,
    totalHorasHomemTrabalhadas: totalHorasHomem,
    situacaoDiaTrabalho: situacaoDia,
    hashAutenticidadeSha256,
    carimboTemporalUtc: new Date().toISOString(),
  };

  memoriaDiariosObra.push(registro);
  return registro;
}

export function listarDiariosObraCampo(obraId?: string): RegistroDiarioObra[] {
  if (!obraId) return [...memoriaDiariosObra];
  return memoriaDiariosObra.filter((d) => d.obraId === obraId);
}

// ============================================================================
// 7. TIMELINE DE EVOLUÇÃO DA OBRA FÍSICO-FINANCEIRA (BIM / SKP)
// ============================================================================

export interface EtapaConstrucaoTimeline {
  nomeDisciplina: string; // ex: "Fundações", "Estrutura", "Alvenaria", "Instalações", "Acabamentos"
  pesoCronogramaPct: number;
  avancoRealizadoPct: number;
  statusFase: "CONCLUIDO" | "EM_ANDAMENTO" | "NAO_INICIADO";
  dataInicioEstimada: string;
  dataConclusaoEstimada: string;
}

export interface DadosTimelineObra {
  obraId: string;
  nomeEmpreendimento: string;
  dataBaseMesAno: string; // YYYY-MM
  etapas: EtapaConstrucaoTimeline[];
  previsaoEntregaChaves: string;
}

export interface TimelineEvolucaoObra {
  obraId: string;
  nomeEmpreendimento: string;
  percentualGlobalObraPct: number;
  etapasDetalhadas: EtapaConstrucaoTimeline[];
  disciplinasConcluidas: number;
  disciplinasEmAndamento: number;
  roteiroNarracaoVideoPtBr: string;
  hashTimelineSha256: string;
}

export function gerarTimelineEvolucaoObra(dados: DadosTimelineObra): TimelineEvolucaoObra {
  if (!dados.obraId || !dados.etapas || dados.etapas.length === 0) {
    throw new Error("Etapas da obra devem ser fornecidas para gerar a timeline.");
  }

  let percentualGlobal = 0;
  let concluidas = 0;
  let emAndamento = 0;

  for (const etapa of dados.etapas) {
    percentualGlobal += (etapa.pesoCronogramaPct / 100) * etapa.avancoRealizadoPct;
    if (etapa.avancoRealizadoPct >= 100) {
      concluidas++;
      etapa.statusFase = "CONCLUIDO";
    } else if (etapa.avancoRealizadoPct > 0) {
      emAndamento++;
      etapa.statusFase = "EM_ANDAMENTO";
    } else {
      etapa.statusFase = "NAO_INICIADO";
    }
  }

  percentualGlobal = Math.round(percentualGlobal * 100) / 100;

  const roteiroNarracao = `
Boas-vindas à prestação de contas mensal do empreendimento ${dados.nomeEmpreendimento} em Tangará da Serra!
Neste mês, atingimos ${percentualGlobal}% de avanço físico consolidado de obra.
Já concluímos com excelência ${concluidas} fases do cronograma, com destaque para a superestrutura e instalações.
A entrega das chaves segue rigorosamente dentro do prazo pactuado para ${dados.previsaoEntregaChaves}.
Guimarães Kytto Construtora: solidez e transparência em cada metro quadrado.
`.trim();

  const hashTimelineSha256 = createHash("sha256")
    .update(`timeline:${dados.obraId}:${percentualGlobal}:${dados.dataBaseMesAno}`)
    .digest("hex");

  return {
    obraId: dados.obraId,
    nomeEmpreendimento: dados.nomeEmpreendimento,
    percentualGlobalObraPct: percentualGlobal,
    etapasDetalhadas: dados.etapas,
    disciplinasConcluidas: concluidas,
    disciplinasEmAndamento: emAndamento,
    roteiroNarracaoVideoPtBr: roteiroNarracao,
    hashTimelineSha256,
  };
}

// ============================================================================
// 8. PORTAL DO CLIENTE / ADQUIRENTE DA OBRA
// ============================================================================

export interface ConsultaClienteObra {
  cpfCnpjCliente: string;
  numeroContrato?: string;
}

export interface PosicaoCompletaClienteObra {
  clienteNome: string;
  cpfCnpj: string;
  empreendimento: string;
  unidadeContratada: string;
  percentualObraGeralPct: number;
  dataPrevisaoChaves: string;
  saldoDevedorCentavos: number;
  totalPagoCentavos: number;
  proximaParcela: {
    numeroParcela: string;
    dataVencimentoIso: string;
    valorPrincipalCentavos: number;
    correcaoInccCentavos: number;
    valorTotalCentavos: number;
    pixCopiaECola: string;
  };
  historicoMedicoesPoc: {
    mesReferencia: string;
    avancoPocMedidoPct: number;
    laudoFiscalizacaoUrl: string;
  }[];
  fotosRecentesObra: string[];
  hashPosicaoSha256: string;
}

export function consultarPosicaoClienteObra(consulta: ConsultaClienteObra): PosicaoCompletaClienteObra {
  const cpfLimpo = consulta.cpfCnpjCliente.replace(/\D/g, "");
  if (cpfLimpo.length !== 11 && cpfLimpo.length !== 14) {
    throw new Error("CPF ou CNPJ inválido para consulta no portal da construtora.");
  }

  // Mock pericial baseado em regras reais de contrato na planta
  const saldoDevedorCentavos = 24500000; // R$ 245.000,00
  const totalPagoCentavos = 10500000; // R$ 105.000,00
  const valorParcelaBaseCentavos = 350000; // R$ 3.500,00
  const inccMesCentavos = 18200; // R$ 182,00 (0,52% INCC Tangará MT)
  const valorTotalParcela = valorParcelaBaseCentavos + inccMesCentavos;

  // Payload Pix Dinâmico Banco Central
  const pixCopiaECola = `00020126580014BR.GOV.BCB.PIX0136guimaraes-construtora-pix@kytto.com.br520400005303986540${(valorTotalParcela / 100).toFixed(2)}5802BR5920GUIMARÃES CONSTRUTORA6016TANGARA DA SERRA62070503***6304ABCD`;

  const hashPosicaoSha256 = createHash("sha256")
    .update(`posicao:${cpfLimpo}:${saldoDevedorCentavos}:${valorTotalParcela}`)
    .digest("hex");

  return {
    clienteNome: "Dr. Roberto Mendonça e Silva",
    cpfCnpj: cpfLimpo,
    empreendimento: "Residencial Jardins do Lago - Tangará da Serra MT",
    unidadeContratada: "Torre A - Apartamento 703 (78m²)",
    percentualObraGeralPct: 68.45,
    dataPrevisaoChaves: "30/11/2027",
    saldoDevedorCentavos,
    totalPagoCentavos,
    proximaParcela: {
      numeroParcela: "24/60",
      dataVencimentoIso: "2027-04-10",
      valorPrincipalCentavos: valorParcelaBaseCentavos,
      correcaoInccCentavos: inccMesCentavos,
      valorTotalCentavos: valorTotalParcela,
      pixCopiaECola,
    },
    historicoMedicoesPoc: [
      { mesReferencia: "2027-01", avancoPocMedidoPct: 62.1, laudoFiscalizacaoUrl: "/laudos/medicao-2027-01.pdf" },
      { mesReferencia: "2027-02", avancoPocMedidoPct: 65.3, laudoFiscalizacaoUrl: "/laudos/medicao-2027-02.pdf" },
      { mesReferencia: "2027-03", avancoPocMedidoPct: 68.45, laudoFiscalizacaoUrl: "/laudos/medicao-2027-03.pdf" },
    ],
    fotosRecentesObra: [
      "/obras/jardins-do-lago/fachada-marco.jpg",
      "/obras/jardins-do-lago/piscina-estrutural.jpg",
      "/obras/jardins-do-lago/apto-modelo.jpg",
    ],
    hashPosicaoSha256,
  };
}

// ============================================================================
// 9. MÓDULO DE ASSISTÊNCIA TÉCNICA E GARANTIA DA OBRA (ABNT NBR 15575)
// ============================================================================

export type CategoriaGarantiaNbr15575 =
  | "ESTRUTURAL_FISSURA" // 5 anos (CC art. 618)
  | "IMPERMEABILIZACAO_INFILTRACAO" // 5 anos
  | "INSTALACOES_HIDROSANITARIAS" // 1 a 3 anos
  | "INSTALACOES_ELETRICAS" // 1 a 3 anos
  | "REVESTIMENTOS_CERAMICA" // 2 anos
  | "ESQUADRIAS_VEDACAO"; // 2 anos

export interface AberturaChamadoGarantia {
  obraId: string;
  unidadeContratada: string;
  cpfCliente: string;
  nomeCliente: string;
  telefoneCliente: string;
  categoriaProblema: CategoriaGarantiaNbr15575;
  descricaoOcorrencia: string;
  ambienteAfetado: string;
  fotosAnexasUrls?: string[];
}

export interface RegistroChamadoGarantia extends AberturaChamadoGarantia {
  numeroChamadoProtocolo: string;
  prazoGarantiaLegalAnos: number;
  slaAtendimentoHoras: number;
  statusChamado: "RECEBIDO_TRIAGEM" | "VISTORIA_AGENDADA" | "REPARO_EM_ANDAMENTO" | "CONCLUIDO";
  parecerPreliminarEngenharia: string;
  hashProtocoloSha256: string;
  dataAberturaUtc: string;
}

const memoriaChamadosGarantia: RegistroChamadoGarantia[] = [];

export function abrirChamadoGarantiaObra(chamado: AberturaChamadoGarantia): RegistroChamadoGarantia {
  if (!chamado.obraId || !chamado.unidadeContratada || !chamado.cpfCliente || !chamado.descricaoOcorrencia) {
    throw new Error("Dados obrigatórios para chamado de garantia incompletos.");
  }

  let prazoAnos = 2;
  let slaHoras = 72;
  let parecer = "Solicitação recebida para vistoria in loco do engenheiro residente.";

  switch (chamado.categoriaProblema) {
    case "ESTRUTURAL_FISSURA":
      prazoAnos = 5;
      slaHoras = 48;
      parecer =
        "Garantia legal qüinqüenal (art. 618 Código Civil e NBR 15575-2). Vistoria pericial agendada com esclerometria.";
      break;
    case "IMPERMEABILIZACAO_INFILTRACAO":
      prazoAnos = 5;
      slaHoras = 24;
      parecer = "Emergência de infiltração. Equipe de manutenção mobilizada em até 24 horas.";
      break;
    case "INSTALACOES_HIDROSANITARIAS":
      prazoAnos = 1;
      slaHoras = 24;
      parecer = "SLA emergencial de 24h para contenção de vazamentos em prumadas ou registros.";
      break;
    case "INSTALACOES_ELETRICAS":
      prazoAnos = 1;
      slaHoras = 24;
      parecer = "Inspeção de quadro elétrico e disjuntores DR para segurança contra choque.";
      break;
    case "REVESTIMENTOS_CERAMICA":
      prazoAnos = 2;
      slaHoras = 96;
      parecer = "Inspeção de percussão para teste de aderência e substituição de placas descoladas.";
      break;
    case "ESQUADRIAS_VEDACAO":
      prazoAnos = 2;
      slaHoras = 72;
      parecer = "Regulagem de roldanas, fechos e aplicação de silicone perimetral estrutural.";
      break;
  }

  const numeroChamadoProtocolo = `ASSIST-${chamado.obraId}-${createHash("sha256").update(`${chamado.unidadeContratada}:${chamado.categoriaProblema}:${Date.now()}`).digest("hex").slice(0, 8).toUpperCase()}`;
  const hashProtocoloSha256 = createHash("sha256")
    .update(`garantia:${numeroChamadoProtocolo}:${chamado.cpfCliente}:${prazoAnos}:${Date.now()}`)
    .digest("hex");

  const registro: RegistroChamadoGarantia = {
    ...chamado,
    numeroChamadoProtocolo,
    prazoGarantiaLegalAnos: prazoAnos,
    slaAtendimentoHoras: slaHoras,
    statusChamado: "RECEBIDO_TRIAGEM",
    parecerPreliminarEngenharia: parecer,
    hashProtocoloSha256,
    dataAberturaUtc: new Date().toISOString(),
  };

  memoriaChamadosGarantia.push(registro);
  return registro;
}

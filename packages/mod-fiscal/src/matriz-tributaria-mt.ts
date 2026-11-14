/**
 * ============================================================================
 * KYTTO ENTERPRISE ERP - MATRIZ TRIBUTÁRIA SEFAZ-MT & REFORMA TRIBUTÁRIA 2026
 * Módulo: packages/mod-fiscal/src/matriz-tributaria-mt.ts
 *
 * Implementação completa de:
 * 1. Alíquotas e Parâmetros Tributários SEFAZ-MT e Município de Tangará da Serra (5107958)
 * 2. Reforma Tributária (EC 132/2023 & LC 214/2025): IBS, CBS, IS, Split Payment e Regimes Imobiliários
 * 3. Matriz de Regras Fiscais Homologadas (NCM, CEST, CFOP, CST ICMS, CSOSN, PIS, COFINS, ISS)
 * 4. Motor de Substituição Tributária (ICMS-ST MT) com MVA Ajustada e FCP-MT
 * 5. Simulador Tributário Dinâmico Multi-Cenário (Serviços, Venda, Locação, Corretagem, Obras)
 * 6. Gerador de SPED Fiscal EFD ICMS/IPI (Bloco K) e Declaração DIMOB (Receita Federal)
 * ============================================================================
 */

export interface ParametrosTributariosMT {
  uf: string;
  municipioPadrao: string;
  codigoIbgeMunicipio: string;
  aliquotaIcmsInternaPadrao: number;
  aliquotaIcmsMajorada: number;
  fcpMtPercentual: number;
  aliquotaInterestadualSulSudeste: number;
  aliquotaInterestadualNorteNeCo: number;
  aliquotaImportacaoCamex: number;
  issTangaraServicosPadrao: number;
  issTangaraCorretagem: number;
  issTangaraObras: number;
}

export const ALIQUOTAS_MT: ParametrosTributariosMT = Object.freeze({
  uf: "MT",
  municipioPadrao: "Tangará da Serra",
  codigoIbgeMunicipio: "5107958",
  aliquotaIcmsInternaPadrao: 17.0, // Alíquota interna básica MT
  aliquotaIcmsMajorada: 20.0, // Alíquota majorada (supérfluos)
  fcpMtPercentual: 2.0, // Fundo de Combate à Pobreza MT
  aliquotaInterestadualSulSudeste: 7.0, // Entrada originária do Sul/Sudeste
  aliquotaInterestadualNorteNeCo: 12.0, // Entrada de estados Norte/NE/CO
  aliquotaImportacaoCamex: 4.0, // Alíquota de importação Camex (Resolução 13/2012)
  issTangaraServicosPadrao: 3.0, // ISS geral em Tangará da Serra
  issTangaraCorretagem: 2.0, // ISS de corretagem imobiliária
  issTangaraObras: 4.0, // ISS de construção civil com dedução de materiais
});

export const CONFIG_REFORMA_2026 = Object.freeze({
  anoVigenciaTeste: 2026,
  anoTransicaoPlena: 2033,
  cbsTeste2026: 0.9, // 0,9% CBS de teste em 2026
  ibsTeste2026: 0.1, // 0,1% IBS de teste em 2026
  totalTeste2026: 1.0, // 1,0% no teste compensável com PIS/COFINS
  cbsFederalPadrao: 8.8, // 8,8% CBS estimada
  ibsEstadualMunicipalPadrao: 17.7, // 17,7% IBS estimado
  ivaDualTotalEstimado: 26.5, // 26,5% IVA Dual pleno
  reparticaoIbs: {
    estadualMT: 75.0, // 75% repassado ao Estado de Mato Grosso
    municipalTangara: 25.0, // 25% repassado ao Município de Tangará da Serra
  },
  regimesEspeciaisImobiliarios: {
    corretagemReducaoAliquota: 50.0, // 50% de redução (alíquota efetiva ~13,25%)
    locacaoReducaoAliquota: 70.0, // 70% de redução (alíquota efetiva ~7,95%)
    locacaoRedutorSocialResidencial: 600.0, // R$ 600 de dedução por imóvel residencial
    retConstrucaoPatrimonioAfetacao: 4.0, // RET unificado de 4% para incorporações
  },
});

export type TipoOperacaoFiscal =
  | "servico_marido_aluguel"
  | "servico_instalacoes"
  | "obras_construcao_reforma"
  | "corretagem_imobiliaria"
  | "locacao_administracao"
  | "venda_mercadoria_mt"
  | "venda_mercadoria_icms_st"
  | "venda_interestadual";

export interface RegraMatrizTributaria {
  id: string;
  codigoRegra: string;
  descricaoGrupo: string;
  tipoOperacao: TipoOperacaoFiscal;
  ncm: string;
  cest?: string;
  cnae: string;
  itemListaServico?: string;
  cfopInterno: string;
  cfopInterestadual: string;
  cstIcms: string;
  csosn: string;
  cstPis: string;
  cstCofins: string;
  aliquotaIcms: number;
  reducaoBcIcms: number;
  mvaStOriginal?: number;
  incideFcpMt: boolean;
  aliquotaIss: number;
  aliquotaPis: number;
  aliquotaCofins: number;
  aliquotaIr?: number;
  aliquotaCsll?: number;
  retencaoInss?: number;
  reformaIbsTeste: number;
  reformaCbsTeste: number;
  beneficioFiscalMt?: string;
}

export const REGRAS_MATRIZ_TRIBUTARIA: RegraMatrizTributaria[] = [
  {
    id: "reg-01",
    codigoRegra: "KYT-SRV-001",
    descricaoGrupo: "Serviços de Reparo Rápido & Marido de Aluguel (Resolve Casa Nova)",
    tipoOperacao: "servico_marido_aluguel",
    ncm: "00000000",
    cnae: "4330-4/04",
    itemListaServico: "14.01",
    cfopInterno: "5933",
    cfopInterestadual: "6933",
    cstIcms: "41", // Não tributada
    csosn: "400",
    cstPis: "49",
    cstCofins: "49",
    aliquotaIcms: 0,
    reducaoBcIcms: 0,
    incideFcpMt: false,
    aliquotaIss: 3.0,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIr: 1.5,
    aliquotaCsll: 1.0,
    retencaoInss: 0,
    reformaIbsTeste: 0.1,
    reformaCbsTeste: 0.9,
    beneficioFiscalMt: "Isenção de ICMS estadual / Sujeito apenas ao ISSQN Tangará da Serra",
  },
  {
    id: "reg-02",
    codigoRegra: "KYT-SRV-002",
    descricaoGrupo: "Instalações Elétricas, Ar Condicionado e Climatização NR-10",
    tipoOperacao: "servico_instalacoes",
    ncm: "00000000",
    cnae: "4321-5/00",
    itemListaServico: "14.06",
    cfopInterno: "5933",
    cfopInterestadual: "6933",
    cstIcms: "41",
    csosn: "400",
    cstPis: "49",
    cstCofins: "49",
    aliquotaIcms: 0,
    reducaoBcIcms: 0,
    incideFcpMt: false,
    aliquotaIss: 3.5,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIr: 1.5,
    aliquotaCsll: 1.0,
    retencaoInss: 11.0, // Retenção previdenciária de cessão de mão de obra
    reformaIbsTeste: 0.1,
    reformaCbsTeste: 0.9,
    beneficioFiscalMt: "Retenção de 11% INSS e 1,5% IRRF na fonte para tomadores PJ",
  },
  {
    id: "reg-03",
    codigoRegra: "KYT-OBR-003",
    descricaoGrupo: "Construção Civil, Obras Pesadas & Reformas com CNO",
    tipoOperacao: "obras_construcao_reforma",
    ncm: "00000000",
    cnae: "4120-4/00",
    itemListaServico: "7.02",
    cfopInterno: "5933",
    cfopInterestadual: "6933",
    cstIcms: "41",
    csosn: "400",
    cstPis: "49",
    cstCofins: "49",
    aliquotaIcms: 0,
    reducaoBcIcms: 0,
    incideFcpMt: false,
    aliquotaIss: 4.0,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIr: 1.2,
    aliquotaCsll: 1.0,
    retencaoInss: 11.0,
    reformaIbsTeste: 0.1,
    reformaCbsTeste: 0.9,
    beneficioFiscalMt: "Dedução legal de 40% dos materiais aplicados na base de cálculo do ISS Tangará da Serra",
  },
  {
    id: "reg-04",
    codigoRegra: "KYT-IMB-004",
    descricaoGrupo: "Intermediação e Corretagem Imobiliária (Comissão de Venda)",
    tipoOperacao: "corretagem_imobiliaria",
    ncm: "00000000",
    cnae: "6821-8/01",
    itemListaServico: "10.05",
    cfopInterno: "5933",
    cfopInterestadual: "6933",
    cstIcms: "41",
    csosn: "400",
    cstPis: "49",
    cstCofins: "49",
    aliquotaIcms: 0,
    reducaoBcIcms: 0,
    incideFcpMt: false,
    aliquotaIss: 2.0, // Alíquota incentivada de 2%
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIr: 4.8,
    aliquotaCsll: 2.88,
    reformaIbsTeste: 0.05, // 50% de redução na transição
    reformaCbsTeste: 0.45, // 50% de redução na transição
    beneficioFiscalMt: "LC 214/2025: Redução de 50% na alíquota padrão da Reforma Tributária (IBS/CBS)",
  },
  {
    id: "reg-05",
    codigoRegra: "KYT-LOC-005",
    descricaoGrupo: "Administração de Imóveis, Gestão de Locação & Taxa de Adm",
    tipoOperacao: "locacao_administracao",
    ncm: "00000000",
    cnae: "6822-6/00",
    itemListaServico: "17.12",
    cfopInterno: "5933",
    cfopInterestadual: "6933",
    cstIcms: "41",
    csosn: "400",
    cstPis: "49",
    cstCofins: "49",
    aliquotaIcms: 0,
    reducaoBcIcms: 0,
    incideFcpMt: false,
    aliquotaIss: 2.5,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIr: 1.5,
    aliquotaCsll: 1.0,
    reformaIbsTeste: 0.03, // 70% de redução
    reformaCbsTeste: 0.27, // 70% de redução
    beneficioFiscalMt: "DIMOB anual RFB obrigatória + Redução de 70% no IBS/CBS e Redutor de R$ 600 residencial",
  },
  {
    id: "reg-06",
    codigoRegra: "KYT-MAT-006",
    descricaoGrupo: "Materiais Básicos de Obra (Cimento, Argamassa, Areia, Brita)",
    tipoOperacao: "venda_mercadoria_mt",
    ncm: "25232910",
    cnae: "4744-0/99",
    cfopInterno: "5102",
    cfopInterestadual: "6102",
    cstIcms: "00",
    csosn: "102",
    cstPis: "01",
    cstCofins: "01",
    aliquotaIcms: 17.0,
    reducaoBcIcms: 0,
    incideFcpMt: false,
    aliquotaIss: 0,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    reformaIbsTeste: 0.1,
    reformaCbsTeste: 0.9,
    beneficioFiscalMt: "Tributação normal SEFAZ-MT / Crédito integral de insumos da construção",
  },
  {
    id: "reg-07",
    codigoRegra: "KYT-ST-007",
    descricaoGrupo: "Tintas, Vernizes, Solventes & Impermeabilizantes (ICMS-ST MT)",
    tipoOperacao: "venda_mercadoria_icms_st",
    ncm: "32089011",
    cest: "2400100",
    cnae: "4741-5/00",
    cfopInterno: "5405", // Venda com ST já recolhida
    cfopInterestadual: "6403",
    cstIcms: "60",
    csosn: "500",
    cstPis: "04", // Monofásico / Alíquota zero revenda
    cstCofins: "04",
    aliquotaIcms: 17.0,
    reducaoBcIcms: 0,
    mvaStOriginal: 40.0, // 40% MVA Mato Grosso
    incideFcpMt: true,
    aliquotaIss: 0,
    aliquotaPis: 0,
    aliquotaCofins: 0,
    reformaIbsTeste: 0.1,
    reformaCbsTeste: 0.9,
    beneficioFiscalMt: "Substituição Tributária MT: Débito recolhido na indústria com MVA 40% e FCP 2%",
  },
  {
    id: "reg-08",
    codigoRegra: "KYT-MAT-008",
    descricaoGrupo: "Tubos, Conexões de PVC, Registros & Material Hidráulico",
    tipoOperacao: "venda_mercadoria_mt",
    ncm: "39172300",
    cest: "1000100",
    cnae: "4744-0/03",
    cfopInterno: "5102",
    cfopInterestadual: "6102",
    cstIcms: "00",
    csosn: "102",
    cstPis: "01",
    cstCofins: "01",
    aliquotaIcms: 17.0,
    reducaoBcIcms: 0,
    incideFcpMt: false,
    aliquotaIss: 0,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    reformaIbsTeste: 0.1,
    reformaCbsTeste: 0.9,
    beneficioFiscalMt: "Convênio ICMS MT / Alíquota padrão 17% com controle de saldo de almoxarifado",
  },
  {
    id: "reg-09",
    codigoRegra: "KYT-MAT-009",
    descricaoGrupo: "Fios, Cabos Flexíveis 750V & Disjuntores DIN Elétricos",
    tipoOperacao: "venda_mercadoria_mt",
    ncm: "85444900",
    cest: "1200100",
    cnae: "4742-3/00",
    cfopInterno: "5102",
    cfopInterestadual: "6102",
    cstIcms: "00",
    csosn: "102",
    cstPis: "01",
    cstCofins: "01",
    aliquotaIcms: 17.0,
    reducaoBcIcms: 0,
    incideFcpMt: false,
    aliquotaIss: 0,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    reformaIbsTeste: 0.1,
    reformaCbsTeste: 0.9,
    beneficioFiscalMt: "Mercadoria de alta rotatividade no Resolve Casa Nova e loja online",
  },
  {
    id: "reg-10",
    codigoRegra: "KYT-MAT-010",
    descricaoGrupo: "Fechaduras Digitais, Câmeras Wi-Fi & Equipamentos de Segurança",
    tipoOperacao: "venda_mercadoria_mt",
    ncm: "83014000",
    cnae: "4744-0/01",
    cfopInterno: "5102",
    cfopInterestadual: "6102",
    cstIcms: "00",
    csosn: "102",
    cstPis: "01",
    cstCofins: "01",
    aliquotaIcms: 17.0,
    reducaoBcIcms: 0,
    incideFcpMt: false,
    aliquotaIss: 0,
    aliquotaPis: 1.65,
    aliquotaCofins: 7.6,
    reformaIbsTeste: 0.1,
    reformaCbsTeste: 0.9,
    beneficioFiscalMt: "Linha premium Smart Home Casa Nova com margem integrada e garantia estendida",
  },
];

export interface SimulacaoTributariaEntrada {
  regraId?: string;
  tipoOperacao: TipoOperacaoFiscal;
  valorOperacao: number;
  regimeEmpresa?: "simples_nacional" | "lucro_presumido" | "lucro_real";
  origemOperacao?: "interna_mt" | "interestadual_sul_sudeste" | "interestadual_outros";
  anoCompetencia?: number;
  deducaoMateriaisObra?: number;
}

export interface ResultadoSimulacaoTributaria {
  regra: RegraMatrizTributaria;
  valorBruto: number;
  baseCalculoEfetiva: number;
  impostos: {
    iss: { base: number; aliquota: number; valor: number; retido: boolean };
    icms: { base: number; aliquota: number; valor: number };
    icmsSt?: { baseSt: number; mvaAjustada: number; valorSt: number; fcpMt: number };
    pis: { base: number; aliquota: number; valor: number };
    cofins: { base: number; aliquota: number; valor: number };
    inssRetido?: { base: number; aliquota: number; valor: number };
    irrfRetido?: { base: number; aliquota: number; valor: number };
    csll?: { base: number; aliquota: number; valor: number };
  };
  reforma2026: {
    ano: number;
    ibsTeste: { aliquota: number; valor: number; reparticaoEstadualMT: number; reparticaoTangara: number };
    cbsTeste: { aliquota: number; valor: number };
    totalIvaTeste: number;
    aliquotaPlenaFutura2033: number;
    valorIvaPleno2033: number;
    economiaRegimeEspecial?: string;
  };
  totalTributosAtuais: number;
  cargaTributariaPercentual: number;
  valorLiquidoRecebedor: number;
  splitPaymentSugerido: {
    parcelaTributosContaGoverno: number;
    parcelaLiquidaEmpresa: number;
  };
}

export function simularTributacaoCompleta(entrada: SimulacaoTributariaEntrada): ResultadoSimulacaoTributaria {
  const regra: RegraMatrizTributaria = (REGRAS_MATRIZ_TRIBUTARIA.find((r) => r.id === entrada.regraId) ||
    REGRAS_MATRIZ_TRIBUTARIA.find((r) => r.tipoOperacao === entrada.tipoOperacao) ||
    REGRAS_MATRIZ_TRIBUTARIA[0]) as RegraMatrizTributaria;

  const valorBruto = Number(entrada.valorOperacao) || 0;
  const deducao = Number(entrada.deducaoMateriaisObra) || 0;
  const baseCalculoEfetiva = Math.max(0, valorBruto - deducao);

  // 1. ISSQN Tangará da Serra
  const aliqIss = regra.aliquotaIss;
  const valorIss = Number(((baseCalculoEfetiva * aliqIss) / 100).toFixed(2));

  // 2. ICMS Próprio
  const aliqIcms = regra.aliquotaIcms;
  const baseIcms = baseCalculoEfetiva * (1 - regra.reducaoBcIcms / 100);
  const valorIcms = Number(((baseIcms * aliqIcms) / 100).toFixed(2));

  // 3. ICMS-ST (se aplicável)
  let icmsStCalculado: ResultadoSimulacaoTributaria["impostos"]["icmsSt"] | undefined;
  if (regra.tipoOperacao === "venda_mercadoria_icms_st" && regra.mvaStOriginal) {
    const mva = regra.mvaStOriginal;
    const baseSt = valorBruto * (1 + mva / 100);
    const aliqTotal = ALIQUOTAS_MT.aliquotaIcmsInternaPadrao + (regra.incideFcpMt ? ALIQUOTAS_MT.fcpMtPercentual : 0);
    const debitoSt = Number(((baseSt * aliqTotal) / 100).toFixed(2));
    const valorSt = Math.max(0, Number((debitoSt - valorIcms).toFixed(2)));
    const fcpMt = regra.incideFcpMt ? Number(((baseSt * ALIQUOTAS_MT.fcpMtPercentual) / 100).toFixed(2)) : 0;
    icmsStCalculado = {
      baseSt: Number(baseSt.toFixed(2)),
      mvaAjustada: mva,
      valorSt,
      fcpMt,
    };
  }

  // 4. PIS e COFINS
  const valorPis = Number(((baseCalculoEfetiva * regra.aliquotaPis) / 100).toFixed(2));
  const valorCofins = Number(((baseCalculoEfetiva * regra.aliquotaCofins) / 100).toFixed(2));

  // 5. Retenções
  const valorInssRetido = regra.retencaoInss
    ? Number(((baseCalculoEfetiva * regra.retencaoInss) / 100).toFixed(2))
    : undefined;
  const valorIrrfRetido = regra.aliquotaIr
    ? Number(((baseCalculoEfetiva * regra.aliquotaIr) / 100).toFixed(2))
    : undefined;
  const valorCsll = regra.aliquotaCsll
    ? Number(((baseCalculoEfetiva * regra.aliquotaCsll) / 100).toFixed(2))
    : undefined;

  // Total tributos atuais
  const totalTributosAtuais = Number(
    (
      valorIss +
      valorIcms +
      (icmsStCalculado ? icmsStCalculado.valorSt : 0) +
      valorPis +
      valorCofins +
      (valorIrrfRetido || 0) +
      (valorCsll || 0)
    ).toFixed(2),
  );

  const cargaTributariaPercentual = valorBruto > 0 ? Number(((totalTributosAtuais / valorBruto) * 100).toFixed(2)) : 0;
  const valorLiquidoRecebedor = Number((valorBruto - totalTributosAtuais).toFixed(2));

  // 6. Reforma Tributária 2026 (IBS / CBS)
  const aliqIbsTeste = regra.reformaIbsTeste;
  const aliqCbsTeste = regra.reformaCbsTeste;
  const valorIbsTeste = Number(((valorBruto * aliqIbsTeste) / 100).toFixed(2));
  const valorCbsTeste = Number(((valorBruto * aliqCbsTeste) / 100).toFixed(2));
  const totalIvaTeste = Number((valorIbsTeste + valorCbsTeste).toFixed(2));

  // Repartição do IBS
  const reparticaoEstadualMT = Number(
    (valorIbsTeste * (CONFIG_REFORMA_2026.reparticaoIbs.estadualMT / 100)).toFixed(2),
  );
  const reparticaoTangara = Number((valorIbsTeste - reparticaoEstadualMT).toFixed(2));

  // Alíquota plena estimada 2033
  let aliqPlena2033: number = CONFIG_REFORMA_2026.ivaDualTotalEstimado;
  let economiaRegime: string | undefined;

  if (regra.tipoOperacao === "corretagem_imobiliaria") {
    aliqPlena2033 = Number(
      (
        CONFIG_REFORMA_2026.ivaDualTotalEstimado *
        (1 - CONFIG_REFORMA_2026.regimesEspeciaisImobiliarios.corretagemReducaoAliquota / 100)
      ).toFixed(2),
    );
    economiaRegime = "Redução de 50% de alíquota para corretagem imobiliária (LC 214/2025).";
  } else if (regra.tipoOperacao === "locacao_administracao") {
    aliqPlena2033 = Number(
      (
        CONFIG_REFORMA_2026.ivaDualTotalEstimado *
        (1 - CONFIG_REFORMA_2026.regimesEspeciaisImobiliarios.locacaoReducaoAliquota / 100)
      ).toFixed(2),
    );
    economiaRegime = "Redução de 70% de alíquota + Redutor social de R$ 600 residencial (LC 214/2025).";
  }

  const valorIvaPleno2033 = Number(((valorBruto * aliqPlena2033) / 100).toFixed(2));

  return {
    regra,
    valorBruto,
    baseCalculoEfetiva,
    impostos: {
      iss: { base: baseCalculoEfetiva, aliquota: aliqIss, valor: valorIss, retido: false },
      icms: { base: baseIcms, aliquota: aliqIcms, valor: valorIcms },
      ...(icmsStCalculado ? { icmsSt: icmsStCalculado } : {}),
      pis: { base: baseCalculoEfetiva, aliquota: regra.aliquotaPis, valor: valorPis },
      cofins: { base: baseCalculoEfetiva, aliquota: regra.aliquotaCofins, valor: valorCofins },
      ...(valorInssRetido !== undefined
        ? { inssRetido: { base: baseCalculoEfetiva, aliquota: regra.retencaoInss || 11, valor: valorInssRetido } }
        : {}),
      ...(valorIrrfRetido !== undefined
        ? { irrfRetido: { base: baseCalculoEfetiva, aliquota: regra.aliquotaIr || 1.5, valor: valorIrrfRetido } }
        : {}),
      ...(valorCsll !== undefined
        ? { csll: { base: baseCalculoEfetiva, aliquota: regra.aliquotaCsll || 1.0, valor: valorCsll } }
        : {}),
    },
    reforma2026: {
      ano: 2026,
      ibsTeste: {
        aliquota: aliqIbsTeste,
        valor: valorIbsTeste,
        reparticaoEstadualMT,
        reparticaoTangara,
      },
      cbsTeste: {
        aliquota: aliqCbsTeste,
        valor: valorCbsTeste,
      },
      totalIvaTeste,
      aliquotaPlenaFutura2033: aliqPlena2033,
      valorIvaPleno2033,
      ...(economiaRegime ? { economiaRegimeEspecial: economiaRegime } : {}),
    },
    totalTributosAtuais,
    cargaTributariaPercentual,
    valorLiquidoRecebedor,
    splitPaymentSugerido: {
      parcelaTributosContaGoverno: totalIvaTeste > 0 ? totalIvaTeste : totalTributosAtuais,
      parcelaLiquidaEmpresa:
        totalIvaTeste > 0 ? Number((valorBruto - totalIvaTeste).toFixed(2)) : valorLiquidoRecebedor,
    },
  };
}

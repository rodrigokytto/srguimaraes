/**
 * Motor de Cálculo, Dimensionamento Paramétrico e Orçamentação de Edifícios Verticais
 * Guimarães Construtora & Engenharia
 *
 * Normas Técnicas ABNT Aplicadas:
 * - ABNT NBR 12.721: Critérios para avaliação de custos unitários, cálculo de áreas equivalentes e orçamentos de edifícios
 * - ABNT NBR 6118: Projeto de estruturas de concreto - Procedimento
 * - ABNT NBR 6122: Projeto e execução de fundações
 * - ABNT NBR 9077 / NBR 14880: Saídas de emergência em edifícios e pressurização de escadas de segurança
 * - ABNT NBR 5665 / NBR 16858: Cálculo de tráfego e elevadores de passageiros
 * - ABNT NBR 15575: Edificações habitacionais - Desempenho térmico, acústico e lumínico
 * - ABNT NBR 13714 / NBR 10897: Sistemas de hidrantes e chuveiros automáticos (sprinklers)
 */

import { simularCustoObraCub } from "./cub-nacional.ts";

export type TipoEdificioVertical =
  | "TORRE_RESIDENCIAL_PADRAO"
  | "TORRE_RESIDENCIAL_LUXO"
  | "EDIFICIO_CORPORATIVO_OFFICES"
  | "EDIFICIO_MISTO_STUDIOS";

export interface TipologiaInfo {
  codigo: TipoEdificioVertical;
  nome: string;
  descricao: string;
  faixaPavimentosRecomendada: [number, number];
  padraoCubAssociado: "r8Normal" | "r8Alto" | "r16Normal" | "r16Alto" | "csl8Normal" | "csl16Normal";
  alturaPeDireitoLivre: number; // metros
  areaMediaAptoM2?: number;
  aptosPorAndarPadrao?: number;
  taxaGaragemPorUnidade: number; // vagas por unidade
  tipoEstruturaRecomendada: string;
  velocidadeElevadorRecomendadaMs: number;
}

export const TIPOLOGIAS_EDIFICIOS: Record<TipoEdificioVertical, TipologiaInfo> = {
  TORRE_RESIDENCIAL_PADRAO: {
    codigo: "TORRE_RESIDENCIAL_PADRAO",
    nome: "Torre Residencial Multifamiliar Padrão (8 a 18 pavimentos)",
    descricao:
      "Edifício residencial com 4 apartamentos por andar de 65m² a 95m², 1 a 2 subsolos, 2 elevadores, escada enclausurada e lazer completo no pilotis.",
    faixaPavimentosRecomendada: [8, 18],
    padraoCubAssociado: "r16Normal",
    alturaPeDireitoLivre: 2.8,
    areaMediaAptoM2: 78,
    aptosPorAndarPadrao: 4,
    taxaGaragemPorUnidade: 1.5,
    tipoEstruturaRecomendada: "Concreto armado moldado in loco com lajes maciças ou nervuradas protendidas",
    velocidadeElevadorRecomendadaMs: 1.75,
  },
  TORRE_RESIDENCIAL_LUXO: {
    codigo: "TORRE_RESIDENCIAL_LUXO",
    nome: "Torre Residencial High Luxury (16 a 36 pavimentos)",
    descricao:
      "Edifício de alto padrão com 1 ou 2 apartamentos por andar de 180m² a 360m², hall privativo, 3 a 4 subsolos, elevadores de alta velocidade inteligentes, escada pressurizada NBR 9077, gerador 100% e pele de vidro/fachada ventilada.",
    faixaPavimentosRecomendada: [16, 36],
    padraoCubAssociado: "r16Alto",
    alturaPeDireitoLivre: 3.24,
    areaMediaAptoM2: 240,
    aptosPorAndarPadrao: 2,
    taxaGaragemPorUnidade: 3.5,
    tipoEstruturaRecomendada: "Núcleo rígido em concreto fck 45/50 MPa com lajes planas protendidas não aderentes",
    velocidadeElevadorRecomendadaMs: 2.5,
  },
  EDIFICIO_CORPORATIVO_OFFICES: {
    codigo: "EDIFICIO_CORPORATIVO_OFFICES",
    nome: "Edifício Corporativo Triple A / Offices (12 a 28 pavimentos)",
    descricao:
      "Lajes corporativas em vão livre (open space 450m² a 900m²), piso elevado, fachada unitizada em pele de vidro structural glazing, 4 a 6 elevadores com antecipação de chamada e barramento blindado busway.",
    faixaPavimentosRecomendada: [12, 28],
    padraoCubAssociado: "csl16Normal",
    alturaPeDireitoLivre: 3.6,
    taxaGaragemPorUnidade: 2.0,
    tipoEstruturaRecomendada:
      "Estrutura mista de concreto armado fck 50 MPa e vigas protendidas para grandes vãos livres",
    velocidadeElevadorRecomendadaMs: 3.0,
  },
  EDIFICIO_MISTO_STUDIOS: {
    codigo: "EDIFICIO_MISTO_STUDIOS",
    nome: "Edifício Misto & Studios Urbanos (12 a 24 pavimentos)",
    descricao:
      "Térreo com mall comercial e lojas de conveniência, pavimentos tipo com studios compactos inteligentes de 28m² a 45m², lavanderia coletiva, coworking e rooftop lounge.",
    faixaPavimentosRecomendada: [12, 24],
    padraoCubAssociado: "r16Normal",
    alturaPeDireitoLivre: 2.9,
    areaMediaAptoM2: 36,
    aptosPorAndarPadrao: 8,
    taxaGaragemPorUnidade: 0.6,
    tipoEstruturaRecomendada: "Concreto armado com alvenaria de vedação em blocos acústicos e drywall interno",
    velocidadeElevadorRecomendadaMs: 2.0,
  },
};

export interface ParametrosEdificioVertical {
  nomeEdificio: string;
  tipologia: TipoEdificioVertical;
  uf: string;
  numeroPavimentosTipo: number;
  numeroSubsolos: number;
  unidadesPorAndar?: number;
  areaPrivativaPorUnidadeM2?: number;
  areaLajeTipoM2?: number;
  areaSubsoloPorNivelM2?: number;
  areaTerreoLazerM2?: number;
  bdiPercentual?: number;
  prazoMesesDesejado?: number;
  acabamentoFachada?: "VENTILADA_PORCELANATO" | "PELE_DE_VIDRO" | "ARGAMASSA_PINTURA" | "MISTA_ACM_VIDRO";
  incluirPressurizacaoEscada?: boolean;
  incluirGeradorTotal?: boolean;
}

export interface QuadroAreasNbr12721 {
  areaPrivativaTotalM2: number;
  areaSubsolosM2: number;
  areaTerreoLazerM2: number;
  areaCirculacaoCobertaM2: number;
  areaAticoBarrileteM2: number;
  areaConstruidaRealTotalM2: number;
  areaEquivalenteConstrucaoM2: number;
  coeficienteEquivalenciaGeral: number;
}

export interface DimensionamentoEstruturalParametrico {
  alturaTotalEdificioMetros: number;
  cargaTotalEstimadaPilaresKn: number;
  volumeConcretoFundacoesM3: number;
  volumeConcretoSuperestruturaM3: number;
  volumeConcretoTotalM3: number;
  pesoAcoCa50Toneladas: number;
  pesoCordoalhasProtensaoToneladas: number;
  areaFormasM2: number;
  tipoFundacaoIndicada: string;
  tipoContencaoSubsoloIndicada: string;
  fckConcretoRecomendado: string;
  taxaConsumoAcoPorM3ConcretoKg: number;
}

export interface DimensionamentoInstalacoesVertical {
  numeroElevadores: number;
  tipoElevadores: string;
  capacidadePassageirosPorCabine: number;
  velocidadeElevadoresMs: number;
  alturaPercursoElevadorM: number;
  pressurizacaoEscadaExigida: boolean;
  vazaoVeraoPressurizacaoM3h?: number;
  potenciaGeradorEmergenciakVa: number;
  tipoBarramentoEletrico: "BUSWAY_BARRAMENTO_BLINDADO" | "CABOS_COBRE_LEITO";
  capacidadeReservatorioTotalLitros: number; // Consumo + RTI
  reservaTecnicaIncendioRtiLitros: number;
  numeroBicosSprinklers: number;
}

export interface ItemEapVertical {
  macroEtapa: string;
  codigoEap: string;
  descricao: string;
  percentualObra: number;
  custoDiretoCentavos: number;
  prazoInicioMes: number;
  prazoFimMes: number;
  insumosCriticos: string[];
}

export interface CurvaAbcItemVertical {
  ranking: number;
  codigoSinapiOuMercado: string;
  descricao: string;
  unidade: string;
  quantidade: number;
  valorUnitarioCentavos: number;
  valorTotalCentavos: number;
  percentualDoTotal: number;
  percentualAcumulado: number;
  classe: "A" | "B" | "C";
  fabricanteHomologadoRecomendado: string;
}

export interface MesCronogramaFisicoFinanceiro {
  mes: number;
  atividadesPrincipais: string[];
  percentualFisicoPrevistoMes: number;
  percentualFisicoAcumulado: number;
  desembolsoFinanceiroCentavosMes: number;
  desembolsoFinanceiroAcumuladoCentavos: number;
}

export interface RelatorioOrcamentoEdificioVertical {
  id: string;
  timestamp: string;
  edificio: {
    nome: string;
    tipologia: TipoEdificioVertical;
    uf: string;
    pavimentosTipo: number;
    subsolos: number;
    totalPavimentos: number;
    unidadesTotais: number;
    areaPrivativaMediaUnidadeM2: number;
  };
  areas: QuadroAreasNbr12721;
  engenharia: {
    estrutural: DimensionamentoEstruturalParametrico;
    instalacoes: DimensionamentoInstalacoesVertical;
  };
  financeiro: {
    cubUfBaseM2Centavos: number;
    cubPadraoNome: string;
    custoDiretoTotalCentavos: number;
    bdiPercentual: number;
    bdiValorCentavos: number;
    precoVendaGlobalCentavos: number;
    custoDiretoPorM2RealCentavos: number;
    custoDiretoPorM2EquivalenteCentavos: number;
    precoVendaPorM2EquivalenteCentavos: number;
    vgvEstimadoCentavos: number;
    lucroBrutoIncorporacaoCentavos: number;
    margemLucroBrutoPercentual: number;
  };
  eap: ItemEapVertical[];
  curvaAbcInsumos: CurvaAbcItemVertical[];
  cronograma: MesCronogramaFisicoFinanceiro[];
  cicloLajes: {
    diasPorLajeCiclo: number;
    totalMesesEstrutura: number;
    metodoEscoramento: string;
  };
}

/**
 * Motor Principal de Cálculo Paramétrico de Edifícios Verticais
 */
export function calcularOrcamentoEdificioVertical(
  params: ParametrosEdificioVertical,
): RelatorioOrcamentoEdificioVertical {
  const tipologia = TIPOLOGIAS_EDIFICIOS[params.tipologia] || TIPOLOGIAS_EDIFICIOS.TORRE_RESIDENCIAL_PADRAO;
  const uf = params.uf.toUpperCase();
  const numTipo = Math.max(4, Math.min(45, params.numeroPavimentosTipo));
  const numSubsolos = Math.max(0, Math.min(5, params.numeroSubsolos));
  const bdiPct = params.bdiPercentual ?? 23.5;

  // Unidades e Áreas da Torre
  const unidadesPorAndar = params.unidadesPorAndar ?? (tipologia.aptosPorAndarPadrao || 4);
  const areaPrivPorUnidade = params.areaPrivativaPorUnidadeM2 ?? (tipologia.areaMediaAptoM2 || 80);
  const areaPrivativaTipoM2 = unidadesPorAndar * areaPrivPorUnidade;
  const areaLajeTipoM2 = params.areaLajeTipoM2 ?? Math.round(areaPrivativaTipoM2 * 1.25); // +25% para hall, caixas de escada e shafts
  const areaSubsoloNivelM2 = params.areaSubsoloPorNivelM2 ?? Math.round(areaLajeTipoM2 * 1.35);
  const areaTerreoLazerM2 = params.areaTerreoLazerM2 ?? Math.round(areaLajeTipoM2 * 1.15);

  const totalUnidades = params.tipologia === "EDIFICIO_CORPORATIVO_OFFICES" ? numTipo : numTipo * unidadesPorAndar;
  const totalPavimentos = numSubsolos + 1 + numTipo + 1; // Subsolos + Térreo + Pavimentos Tipo + Ático

  // Quadro de Áreas NBR 12.721
  const areaPrivativaTotalM2 = areaPrivativaTipoM2 * numTipo;
  const areaSubsolosTotalM2 = areaSubsoloNivelM2 * numSubsolos;
  const areaCirculacaoTipoTotalM2 = (areaLajeTipoM2 - areaPrivativaTipoM2) * numTipo;
  const areaAticoBarrileteM2 = Math.round(areaLajeTipoM2 * 0.45);
  const areaConstruidaRealTotalM2 =
    areaSubsolosTotalM2 + areaTerreoLazerM2 + areaLajeTipoM2 * numTipo + areaAticoBarrileteM2;

  // Ponderação NBR 12.721 para área equivalente:
  // - Área Privativa Principal: 1.00
  // - Subsolo Coberto / Garagens: 0.55
  // - Térreo / Lazer Coberto / Hall Social: 0.75
  // - Circulações de pavimentos tipo: 0.75
  // - Ático / Reservatórios: 0.60
  const areaEquivalenteM2 = Math.round(
    areaPrivativaTotalM2 * 1.0 +
      areaSubsolosTotalM2 * 0.55 +
      areaTerreoLazerM2 * 0.75 +
      areaCirculacaoTipoTotalM2 * 0.75 +
      areaAticoBarrileteM2 * 0.6,
  );

  const coefEquivGeral = Number((areaEquivalenteM2 / areaConstruidaRealTotalM2).toFixed(3));

  // Dimensionamento Estrutural Paramétrico
  const peDireito = tipologia.alturaPeDireitoLivre;
  const alturaTotalEdificioMetros = Number((totalPavimentos * peDireito + 2.5).toFixed(1));

  // Volume de concreto estimado:
  // Superestrutura: ~0.16 a 0.22 m³ de concreto por m² construído
  // Fundações: ~0.08 a 0.12 m³ de concreto por m² construído
  const taxaConcretoSuper = params.tipologia === "TORRE_RESIDENCIAL_LUXO" ? 0.21 : 0.18;
  const taxaConcretoFund = numSubsolos > 2 ? 0.12 : 0.09;
  const volSuperM3 = Math.round(areaConstruidaRealTotalM2 * taxaConcretoSuper);
  const volFundM3 = Math.round(areaConstruidaRealTotalM2 * taxaConcretoFund);
  const volTotalConcretoM3 = volSuperM3 + volFundM3;

  // Taxa de Aço CA-50: ~95 a 115 kg por m³ de concreto
  const taxaAcoPorM3 =
    params.tipologia === "TORRE_RESIDENCIAL_LUXO" || params.tipologia === "EDIFICIO_CORPORATIVO_OFFICES" ? 112 : 98;
  const pesoAcoKg = volTotalConcretoM3 * taxaAcoPorM3;
  const pesoAcoTon = Number((pesoAcoKg / 1000).toFixed(1));

  // Cordoalhas protendidas para lajes maciças (4 a 6 kg por m² de laje protendida)
  const pesoCordoalhasTon = Number(((areaLajeTipoM2 * numTipo * 4.8) / 1000).toFixed(1));

  // Formas de madeira/metálicas: ~11 a 13 m² de forma por m³ de concreto
  const areaFormasM2 = Math.round(volSuperM3 * 12.2);

  const tipoFundacao =
    totalPavimentos > 20
      ? "Hélice Contínua Monitorada Ø700/800mm (profundidade 22m a 28m) com blocos de coroamento maciços"
      : totalPavimentos > 10
        ? "Hélice Contínua Ø500/600mm com ensaios PIT e bloco estaqueado"
        : "Estacas escavadas com trado mecânico ou brocas tubulões";

  const tipoContencao =
    numSubsolos >= 2
      ? "Parede Diafragma com tirantes protendidos definitivos e dreno geocomposto macdreno"
      : numSubsolos === 1
        ? "Cortina de Estacas Secantes/Pranchadas com viga de coroamento travada"
        : "Contenção simples em alvenaria estrutural armada e talude protegido";

  const fckConcreto =
    totalPavimentos >= 20 ? "fck 45/50 MPa (Pilares inferiores e lajes protendidas)" : "fck 35/40 MPa";

  // Dimensionamento de Instalações & Circulação Vertical
  const elevadoresQtd =
    params.tipologia === "EDIFICIO_CORPORATIVO_OFFICES"
      ? Math.max(3, Math.ceil(totalPavimentos / 4))
      : params.tipologia === "TORRE_RESIDENCIAL_LUXO"
        ? Math.max(3, Math.ceil(totalPavimentos / 7))
        : Math.max(2, Math.ceil(totalPavimentos / 9));

  const velocidadeElevadorMs = totalPavimentos > 25 ? 3.0 : totalPavimentos > 16 ? 2.5 : 1.75;
  const exigenciaPressurizacao = totalPavimentos >= 12 || params.incluirPressurizacaoEscada === true;
  const vazaoPressurizacao = exigenciaPressurizacao ? Math.round(totalPavimentos * 1650) : undefined; // m³/h

  // Reservatórios: Consumo diário (200L/pessoa) + Reserva Técnica de Incêndio (RTI NBR 13714)
  const populacaoEstimada = totalUnidades * 3.5;
  const consumoDiarioLitros = populacaoEstimada * 200;
  const rtiLitros = totalPavimentos > 16 ? 40000 : 25000;
  const capacidadeReservatorioLitros = Math.round(consumoDiarioLitros * 2 + rtiLitros);
  const numeroBicosSprinklers = Math.round(areaConstruidaRealTotalM2 / 12);

  // Potência Gerador (kVA)
  const potenciaGeradorkVa =
    params.incluirGeradorTotal ||
    params.tipologia === "TORRE_RESIDENCIAL_LUXO" ||
    params.tipologia === "EDIFICIO_CORPORATIVO_OFFICES"
      ? Math.round(totalPavimentos * 22 + 100)
      : Math.round(totalPavimentos * 10 + 45);

  // Orçamentação Baseada no CUB Oficial da UF e Multiplicadores de Edifício
  const padraoCub = tipologia.padraoCubAssociado;
  const cubSim = simularCustoObraCub(uf, padraoCub, areaEquivalenteM2, bdiPct);
  const cubValorM2 = cubSim.cubUnitarioM2;

  // Ajustes de especificidades verticais não capturadas 100% pelo CUB básico:
  // Elevadores de alta tecnologia, contenções complexas de subsolo, gerador, fachada especial
  let fatorAjusteVertical = 1.0;
  if (params.acabamentoFachada === "PELE_DE_VIDRO") fatorAjusteVertical += 0.08;
  if (params.acabamentoFachada === "VENTILADA_PORCELANATO") fatorAjusteVertical += 0.06;
  if (numSubsolos >= 2) fatorAjusteVertical += 0.04 * (numSubsolos - 1);
  if (params.tipologia === "TORRE_RESIDENCIAL_LUXO") fatorAjusteVertical += 0.07;

  const custoDiretoTotalReal = Math.round(cubSim.custoDiretoTotal * fatorAjusteVertical);
  const bdiValorReal = Math.round(custoDiretoTotalReal * (bdiPct / 100));
  const precoVendaGlobalReal = custoDiretoTotalReal + bdiValorReal;

  const custoDiretoM2Real = Math.round(custoDiretoTotalReal / areaConstruidaRealTotalM2);
  const custoDiretoM2Equiv = Math.round(custoDiretoTotalReal / areaEquivalenteM2);
  const precoVendaM2Equiv = Math.round(precoVendaGlobalReal / areaEquivalenteM2);

  // Estimativa de VGV de Mercado (Margem de Incorporação Imobiliária sobre área privativa)
  // No Brasil, VGV residencial varia entre 1.45 e 1.95 do custo de construção
  const fatorVgvSobreCusto = params.tipologia === "TORRE_RESIDENCIAL_LUXO" ? 1.85 : 1.55;
  const vgvEstimadoCentavos = Math.round(precoVendaGlobalReal * 100 * fatorVgvSobreCusto);
  const precoVendaGlobalCentavos = Math.round(precoVendaGlobalReal * 100);
  const custoDiretoTotalCentavos = Math.round(custoDiretoTotalReal * 100);
  const bdiValorCentavos = Math.round(bdiValorReal * 100);
  const lucroBrutoIncorporacaoCentavos = vgvEstimadoCentavos - precoVendaGlobalCentavos;
  const margemBrutaPct = Number(((lucroBrutoIncorporacaoCentavos / vgvEstimadoCentavos) * 100).toFixed(1));

  // Prazo e Ciclo de Lajes
  const diasPorLaje = totalPavimentos > 20 ? 9 : 11;
  const totalMesesEstrutura = Math.round((numTipo * diasPorLaje) / 22) + numSubsolos * 2 + 2;
  const prazoTotalMeses = params.prazoMesesDesejado ?? Math.max(18, Math.min(38, Math.round(totalMesesEstrutura + 14)));

  // EAP Estruturada do Edifício Vertical
  const eap: ItemEapVertical[] = [
    {
      macroEtapa: "1. SERVIÇOS PRELIMINARES E CANTEIRO VERTICAL",
      codigoEap: "01",
      descricao:
        "Sondagens SPT adicionais, canteiro vertical, grua ascensional Liebherr/Potain, elevador cremalheira cremona, tapume e redes de proteção NR-18",
      percentualObra: 3.5,
      custoDiretoCentavos: Math.round(custoDiretoTotalCentavos * 0.035),
      prazoInicioMes: 1,
      prazoFimMes: 4,
      insumosCriticos: [
        "Locação de Grua de Torre 50m",
        "Elevador de Obra Cremalheira",
        "Bandejas de Proteção e Redes de Segurança",
      ],
    },
    {
      macroEtapa: "2. MOVIMENTAÇÃO DE TERRA E CONTENÇÕES DE SUBSOLO",
      codigoEap: "02",
      descricao:
        "Escavação profunda de subsolos, bota-fora de bota-espera, execução de parede diafragma / cortina atirantada e rebaixamento de lençol freático",
      percentualObra: numSubsolos > 0 ? 5.8 : 1.8,
      custoDiretoCentavos: Math.round(custoDiretoTotalCentavos * (numSubsolos > 0 ? 0.058 : 0.018)),
      prazoInicioMes: 2,
      prazoFimMes: Math.max(3, numSubsolos * 2 + 2),
      insumosCriticos: [
        "Tirantes Monobarra Dywidag / Protendidos",
        "Concreto Projetado com Fibras",
        "Dreno Geocomposto MacDrain",
      ],
    },
    {
      macroEtapa: "3. FUNDAÇÕES PROFUNDAS E BLOCOS DE COROAMENTO",
      codigoEap: "03",
      descricao: tipoFundacao + ", armaduras pesadas e blocos de coroamento com controle térmico do concreto",
      percentualObra: 6.2,
      custoDiretoCentavos: Math.round(custoDiretoTotalCentavos * 0.062),
      prazoInicioMes: 3,
      prazoFimMes: Math.max(5, numSubsolos * 2 + 3),
      insumosCriticos: [
        "Aço Gerdau CA-50 Ø25mm a Ø32mm",
        "Concreto Usinado fck 40 MPa Votoran",
        "Ensaio de Integridade PIT e Prova de Carga",
      ],
    },
    {
      macroEtapa: "4. SUPERESTRUTURA DE CONCRETO E LAJES PROTENDIDAS",
      codigoEap: "04",
      descricao:
        "Pilares, vigas, lajes maciças protendidas pós-tracionadas com monocordoalhas engraxadas, fôrmas industrializadas e reescoramento contínuo",
      percentualObra: 22.0,
      custoDiretoCentavos: Math.round(custoDiretoTotalCentavos * 0.22),
      prazoInicioMes: Math.max(4, numSubsolos * 2 + 3),
      prazoFimMes: totalMesesEstrutura + 3,
      insumosCriticos: [
        "Aço CA-50 Gerdau / ArcelorMittal",
        "Cordoalhas CP-190 RB 12,7mm Engraxadas",
        "Concreto fck 45/50 MPa",
        "Fôrmas Metálicas Doka / Mills",
      ],
    },
    {
      macroEtapa: "5. ALVENARIAS E VEDAÇÕES INTERNAS / DRYWALL",
      codigoEap: "05",
      descricao:
        "Alvenarias de vedação em blocos cerâmicos acústicos, shafts hidrossanitários visitáveis e divisórias em drywall acústico com lã de rocha",
      percentualObra: 7.0,
      custoDiretoCentavos: Math.round(custoDiretoTotalCentavos * 0.07),
      prazoInicioMes: 8,
      prazoFimMes: totalMesesEstrutura + 7,
      insumosCriticos: [
        "Bloco Cerâmico Estrutural/Vedação Conforme NBR 15270",
        "Placas Drywall Placo / Knauf ST e RU",
        "Lã de Rocha Acústica Isover 50mm",
      ],
    },
    {
      macroEtapa: "6. FACHADAS E ENVOLTÓRIA TÉRMICA / ACÚSTICA",
      codigoEap: "06",
      descricao:
        "Tratamento de envoltória (NBR 15575), fachada ventilada porcelanato técnico ou pele de vidro structural glazing com ancoragens em aço inox",
      percentualObra: 10.5,
      custoDiretoCentavos: Math.round(custoDiretoTotalCentavos * 0.105),
      prazoInicioMes: 12,
      prazoFimMes: totalMesesEstrutura + 10,
      insumosCriticos: [
        "Porcelanato Técnico Portobello 120x120cm",
        "Perfis Estruturais Alumínio Anodizado",
        "Vidros Laminados Duplos Insulados Saint-Gobain",
      ],
    },
    {
      macroEtapa: "7. ESQUADRIAS DE ALUMÍNIO E VIDROS DE SEGURANÇA",
      codigoEap: "07",
      descricao:
        "Esquadrias de alumínio Linha Euroshow/Gold, contra-marcos de precisão, vidros acústicos laminados e guarda-corpos certificados NBR 14718",
      percentualObra: 6.5,
      custoDiretoCentavos: Math.round(custoDiretoTotalCentavos * 0.065),
      prazoInicioMes: 14,
      prazoFimMes: totalMesesEstrutura + 11,
      insumosCriticos: [
        "Esquadrias Linha Gold CBA Alumínio",
        "Vidros Refletivos Low-e Cebrace",
        "Guarda-corpos Inox 316 e Vidro Laminado 16mm",
      ],
    },
    {
      macroEtapa: "8. CIRCULAÇÃO VERTICAL (ELEVADORES INTELIGENTES)",
      codigoEap: "08",
      descricao: `${elevadoresQtd} elevadores com tração VVVF gearless de alta velocidade (${velocidadeElevadorMs} m/s), comando inteligente de despacho, cabines em aço inox escovado e resgate automático`,
      percentualObra: 8.5,
      custoDiretoCentavos: Math.round(custoDiretoTotalCentavos * 0.085),
      prazoInicioMes: 14,
      prazoFimMes: prazoTotalMeses - 2,
      insumosCriticos: [
        "Elevadores Atlas Schindler / Otis Gen2",
        "Guias T89/T127 de Alta Precisão",
        "Cabos de Tração de Alta Resistência",
      ],
    },
    {
      macroEtapa: "9. INSTALAÇÕES HIDRÁULICAS, GÁS E RESERVATÓRIOS",
      codigoEap: "09",
      descricao:
        "Prumadas de água fria/quente em CPVC/PPR Tigre, tubulações de esgoto acústico silentium, barrilete superior pressurizado, medição individualizada IoT",
      percentualObra: 8.0,
      custoDiretoCentavos: Math.round(custoDiretoTotalCentavos * 0.08),
      prazoInicioMes: 9,
      prazoFimMes: totalMesesEstrutura + 9,
      insumosCriticos: [
        "Tubos e Conexões Tigre Super CPVC / Silentium",
        "Bombas Centrífugas Schneider / Grundfos",
        "Válvulas Redutoras de Pressão Bermad",
      ],
    },
    {
      macroEtapa: "10. INSTALAÇÕES ELÉTRICAS, BARRAMENTO BLINDADO E GERADOR",
      codigoEap: "10",
      descricao:
        "Barramento blindado (Busway de cobre 800A a 1600A), subestação abrigada em alvenaria com transformador a seco WEG, grupo gerador diesel cabinado com QTA",
      percentualObra: 9.5,
      custoDiretoCentavos: Math.round(custoDiretoTotalCentavos * 0.095),
      prazoInicioMes: 10,
      prazoFimMes: prazoTotalMeses - 2,
      insumosCriticos: [
        "Barramento Blindado Busway Megabarre / Schneider",
        "Gerador Diesel WEG / Stemac Silenciado",
        "Transformador a Seco 1000 kVA WEG",
      ],
    },
    {
      macroEtapa: "11. PPCI, PRESSURIZAÇÃO DE ESCADAS E COMBATE A INCÊNDIO",
      codigoEap: "11",
      descricao:
        "Sistema de pressurização de escadas NBR 14880 com motoventiladores duplos, rede de sprinklers ampolas 68°C, hidrantes com mangueiras tipo 2, portas corta-fogo P-90",
      percentualObra: 5.5,
      custoDiretoCentavos: Math.round(custoDiretoTotalCentavos * 0.055),
      prazoInicioMes: 12,
      prazoFimMes: prazoTotalMeses - 2,
      insumosCriticos: [
        "Motoventilador Centrífugo de Pressurização",
        "Portas Corta-Fogo P-90 com Barra Antipânico",
        "Chuveiros Sprinklers Viking / Tyco",
      ],
    },
    {
      macroEtapa: "12. ACABAMENTOS, ÁREAS COMUNS E ENTREGA DAS CHAVES",
      codigoEap: "12",
      descricao:
        "Revestimentos de porcelanato retificado, bancadas em granito/mármore, pintura acrílica emborrachada, decoração de áreas comuns, vistoria comissionada e habite-se",
      percentualObra: 7.0,
      custoDiretoCentavos: Math.round(custoDiretoTotalCentavos * 0.07),
      prazoInicioMes: 18,
      prazoFimMes: prazoTotalMeses,
      insumosCriticos: [
        "Porcelanatos Retificados Biancogres / Portinari",
        "Metais e Louças Sanitárias Deca / Docol",
        "Tintas Acrílicas Suvinil Rende Muito",
      ],
    },
  ];

  // Curva ABC Paramétrica de Insumos da Torre
  const curvaAbcInsumos: CurvaAbcItemVertical[] = [
    {
      ranking: 1,
      codigoSinapiOuMercado: "SINAPI-40331",
      descricao: "Aço CA-50 em barras nervuradas usinadas e cortadas/dobradas para superestrutura",
      unidade: "KG",
      quantidade: Math.round(pesoAcoKg * 0.85),
      valorUnitarioCentavos: 880,
      valorTotalCentavos: Math.round(pesoAcoKg * 0.85 * 880),
      percentualDoTotal: 0,
      percentualAcumulado: 0,
      classe: "A",
      fabricanteHomologadoRecomendado: "Gerdau / ArcelorMittal Brasil",
    },
    {
      ranking: 2,
      codigoSinapiOuMercado: "SINAPI-11145",
      descricao: "Concreto Usinado fck 45 MPa bombeável com aditivo plastificante retardador",
      unidade: "M3",
      quantidade: volSuperM3,
      valorUnitarioCentavos: 52000,
      valorTotalCentavos: volSuperM3 * 52000,
      percentualDoTotal: 0,
      percentualAcumulado: 0,
      classe: "A",
      fabricanteHomologadoRecomendado: "Votorantim Cimentos / Polimix",
    },
    {
      ranking: 3,
      codigoSinapiOuMercado: "ESP-ELEV-INTEL",
      descricao: `Bateria de Elevadores de Alta Velocidade (${velocidadeElevadorMs} m/s) com comando em grupo inteligente`,
      unidade: "CJ",
      quantidade: elevadoresQtd,
      valorUnitarioCentavos: 34000000,
      valorTotalCentavos: elevadoresQtd * 34000000,
      percentualDoTotal: 0,
      percentualAcumulado: 0,
      classe: "A",
      fabricanteHomologadoRecomendado: "Atlas Schindler / Otis Elevator",
    },
    {
      ranking: 4,
      codigoSinapiOuMercado: "SINAPI-39028",
      descricao: "Esquadrias de alumínio sob medida com vidros laminados acústicos Linha Gold",
      unidade: "M2",
      quantidade: Math.round(areaConstruidaRealTotalM2 * 0.18),
      valorUnitarioCentavos: 95000,
      valorTotalCentavos: Math.round(areaConstruidaRealTotalM2 * 0.18 * 95000),
      percentualDoTotal: 0,
      percentualAcumulado: 0,
      classe: "A",
      fabricanteHomologadoRecomendado: "CBA / Alcoa / Hydro Brasil",
    },
    {
      ranking: 5,
      codigoSinapiOuMercado: "ESP-FACH-VENT",
      descricao: "Sistema de Fachada Ventilada com inserts metálicos em aço inox e porcelanato técnico extrudado",
      unidade: "M2",
      quantidade: Math.round(areaConstruidaRealTotalM2 * 0.22),
      valorUnitarioCentavos: 58000,
      valorTotalCentavos: Math.round(areaConstruidaRealTotalM2 * 0.22 * 58000),
      percentualDoTotal: 0,
      percentualAcumulado: 0,
      classe: "A",
      fabricanteHomologadoRecomendado: "Portobello / Eliane Tec",
    },
    {
      ranking: 6,
      codigoSinapiOuMercado: "ESP-ELET-BUSWAY",
      descricao: "Barramento blindado elétrico (Busway) de baixa tensão em cobre eletrolítico 1200A",
      unidade: "M",
      quantidade: Math.round(alturaTotalEdificioMetros * 1.2),
      valorUnitarioCentavos: 280000,
      valorTotalCentavos: Math.round(alturaTotalEdificioMetros * 1.2 * 280000),
      percentualDoTotal: 0,
      percentualAcumulado: 0,
      classe: "B",
      fabricanteHomologadoRecomendado: "Megabarre / Schneider Electric",
    },
    {
      ranking: 7,
      codigoSinapiOuMercado: "ESP-GERAD-CAB",
      descricao: `Grupo Gerador Diesel cabinado atenuado 75dB com QTA automático (${potenciaGeradorkVa} kVA)`,
      unidade: "UN",
      quantidade: 1,
      valorUnitarioCentavos: potenciaGeradorkVa * 115000,
      valorTotalCentavos: potenciaGeradorkVa * 115000,
      percentualDoTotal: 0,
      percentualAcumulado: 0,
      classe: "B",
      fabricanteHomologadoRecomendado: "WEG Motores / Stemac Geradores",
    },
    {
      ranking: 8,
      codigoSinapiOuMercado: "SINAPI-40810",
      descricao: "Cordoalhas engraxadas de protensão CP-190 RB 12,7mm com ancoragens ativas e passivas",
      unidade: "KG",
      quantidade: Math.round(pesoCordoalhasTon * 1000),
      valorUnitarioCentavos: 1650,
      valorTotalCentavos: Math.round(pesoCordoalhasTon * 1000 * 1650),
      percentualDoTotal: 0,
      percentualAcumulado: 0,
      classe: "B",
      fabricanteHomologadoRecomendado: "ArcelorMittal Protensão / Gerdau",
    },
    {
      ranking: 9,
      codigoSinapiOuMercado: "SINAPI-38414",
      descricao: "Tubulação e conexões de CPVC e PPR termofusão para água quente e shafts visitáveis",
      unidade: "CJ",
      quantidade: totalPavimentos,
      valorUnitarioCentavos: 1850000,
      valorTotalCentavos: totalPavimentos * 1850000,
      percentualDoTotal: 0,
      percentualAcumulado: 0,
      classe: "B",
      fabricanteHomologadoRecomendado: "Tigre Tubos / Amanco Wavin",
    },
    {
      ranking: 10,
      codigoSinapiOuMercado: "ESP-PPCI-SPRK",
      descricao: "Rede de Sprinklers com tubulação ranhurada grooved e bicos ampolas 68°C com válvulas de governo",
      unidade: "PTO",
      quantidade: numeroBicosSprinklers,
      valorUnitarioCentavos: 14500,
      valorTotalCentavos: numeroBicosSprinklers * 14500,
      percentualDoTotal: 0,
      percentualAcumulado: 0,
      classe: "C",
      fabricanteHomologadoRecomendado: "Viking Group / Tyco Fire",
    },
  ];

  // Normalização e Acumulado da Curva ABC
  const somaAbc = curvaAbcInsumos.reduce((acc, it) => acc + it.valorTotalCentavos, 0);
  let acum = 0;
  for (const it of curvaAbcInsumos) {
    it.percentualDoTotal = Number(((it.valorTotalCentavos / somaAbc) * 100).toFixed(1));
    acum += it.percentualDoTotal;
    it.percentualAcumulado = Number(acum.toFixed(1));
    if (it.percentualAcumulado <= 65) it.classe = "A";
    else if (it.percentualAcumulado <= 88) it.classe = "B";
    else it.classe = "C";
  }

  // Cronograma Físico-Financeiro
  const cronograma: MesCronogramaFisicoFinanceiro[] = [];
  const totalMeses = prazoTotalMeses;
  let percFisicoAcum = 0;
  let desembolsoAcum = 0;

  for (let m = 1; m <= totalMeses; m++) {
    // Curva S típica de edifício vertical: lenta no início (fundações), acelera na estrutura e instalações, estabiliza nos acabamentos
    let pesoMes = 0;
    const fasePct = m / totalMeses;
    if (fasePct <= 0.15) {
      pesoMes = 0.025; // Fundações e escavação
    } else if (fasePct <= 0.55) {
      pesoMes = 0.048; // Pico da superestrutura (laje a laje)
    } else if (fasePct <= 0.85) {
      pesoMes = 0.038; // Alvenarias, fachadas e instalações
    } else {
      pesoMes = 0.02; // Acabamentos finais, testes e entrega
    }

    const percMes = Number((pesoMes * 100).toFixed(2));
    percFisicoAcum = Math.min(100, Number((percFisicoAcum + percMes).toFixed(2)));
    if (m === totalMeses) percFisicoAcum = 100;

    const desembolsoMes = Math.round(precoVendaGlobalCentavos * (pesoMes / 1.0)); // Proporcional
    desembolsoAcum += desembolsoMes;

    const atividades: string[] = [];
    if (m <= 3) atividades.push("Canteiro, instalação de grua e escavação de subsolos");
    if (m >= 3 && m <= 6) atividades.push("Fundações profundas e contenções definitivas");
    if (m >= 5 && m <= totalMesesEstrutura + 2)
      atividades.push(
        `Concretagem e protensão de lajes (Pavimento ${Math.min(totalPavimentos, Math.max(1, Math.round((m - 4) * 1.4)))})`,
      );
    if (m >= 9 && m <= totalMesesEstrutura + 6) atividades.push("Alvenarias de vedação e prumadas de shafts");
    if (m >= 13 && m <= totalMeses - 4) atividades.push("Fachada, esquadrias e montagem de elevadores");
    if (m >= totalMeses - 4) atividades.push("Comissionamento PPCI, habite-se e vistorias de entrega");

    cronograma.push({
      mes: m,
      atividadesPrincipais: atividades,
      percentualFisicoPrevistoMes: percMes,
      percentualFisicoAcumulado: percFisicoAcum,
      desembolsoFinanceiroCentavosMes: desembolsoMes,
      desembolsoFinanceiroAcumuladoCentavos: desembolsoAcum,
    });
  }

  return {
    id: `EDIF-${uf}-${Date.now().toString(36).toUpperCase()}`,
    timestamp: new Date().toISOString(),
    edificio: {
      nome: params.nomeEdificio || `Edifício Residencial Guimarães ${uf}`,
      tipologia: params.tipologia,
      uf,
      pavimentosTipo: numTipo,
      subsolos: numSubsolos,
      totalPavimentos,
      unidadesTotais: totalUnidades,
      areaPrivativaMediaUnidadeM2: areaPrivPorUnidade,
    },
    areas: {
      areaPrivativaTotalM2,
      areaSubsolosM2: areaSubsolosTotalM2,
      areaTerreoLazerM2,
      areaCirculacaoCobertaM2: areaCirculacaoTipoTotalM2,
      areaAticoBarrileteM2,
      areaConstruidaRealTotalM2,
      areaEquivalenteConstrucaoM2: areaEquivalenteM2,
      coeficienteEquivalenciaGeral: coefEquivGeral,
    },
    engenharia: {
      estrutural: {
        alturaTotalEdificioMetros,
        cargaTotalEstimadaPilaresKn: Math.round(totalPavimentos * areaLajeTipoM2 * 13.5),
        volumeConcretoFundacoesM3: volFundM3,
        volumeConcretoSuperestruturaM3: volSuperM3,
        volumeConcretoTotalM3: volTotalConcretoM3,
        pesoAcoCa50Toneladas: pesoAcoTon,
        pesoCordoalhasProtensaoToneladas: pesoCordoalhasTon,
        areaFormasM2,
        tipoFundacaoIndicada: tipoFundacao,
        tipoContencaoSubsoloIndicada: tipoContencao,
        fckConcretoRecomendado: fckConcreto,
        taxaConsumoAcoPorM3ConcretoKg: taxaAcoPorM3,
      },
      instalacoes: {
        numeroElevadores: elevadoresQtd,
        tipoElevadores: `Elevadores de Passageiros sem engrenagem (Gearless) com acionamento regenerativo VVVF`,
        capacidadePassageirosPorCabine: params.tipologia === "TORRE_RESIDENCIAL_LUXO" ? 10 : 8,
        velocidadeElevadoresMs: velocidadeElevadorMs,
        alturaPercursoElevadorM: Number((alturaTotalEdificioMetros - 3.5).toFixed(1)),
        pressurizacaoEscadaExigida: exigenciaPressurizacao,
        vazaoVeraoPressurizacaoM3h: vazaoPressurizacao,
        potenciaGeradorEmergenciakVa: potenciaGeradorkVa,
        tipoBarramentoEletrico: totalPavimentos > 14 ? "BUSWAY_BARRAMENTO_BLINDADO" : "CABOS_COBRE_LEITO",
        capacidadeReservatorioTotalLitros: capacidadeReservatorioLitros,
        reservaTecnicaIncendioRtiLitros: rtiLitros,
        numeroBicosSprinklers,
      },
    },
    financeiro: {
      cubUfBaseM2Centavos: Math.round(cubValorM2 * 100),
      cubPadraoNome: cubSim.nomePadrao,
      custoDiretoTotalCentavos,
      bdiPercentual: bdiPct,
      bdiValorCentavos,
      precoVendaGlobalCentavos,
      custoDiretoPorM2RealCentavos: Math.round(custoDiretoM2Real * 100),
      custoDiretoPorM2EquivalenteCentavos: Math.round(custoDiretoM2Equiv * 100),
      precoVendaPorM2EquivalenteCentavos: Math.round(precoVendaM2Equiv * 100),
      vgvEstimadoCentavos,
      lucroBrutoIncorporacaoCentavos,
      margemLucroBrutoPercentual: margemBrutaPct,
    },
    eap,
    curvaAbcInsumos,
    cronograma,
    cicloLajes: {
      diasPorLajeCiclo: diasPorLaje,
      totalMesesEstrutura,
      metodoEscoramento: "Escoramento Metálico Modulado com Garfos de Re-escoramento Contínuo em 3 Pavimentos",
    },
  };
}

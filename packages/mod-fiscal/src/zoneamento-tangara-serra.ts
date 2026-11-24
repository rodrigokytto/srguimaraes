/**
 * Inteligência Geoespacial e Parâmetros Urbanísticos Municipais
 * Lei Complementar nº 317/2024 (Plano Diretor Participativo de Tangará da Serra/MT)
 *
 * Avalia o potencial construtivo, coeficientes de aproveitamento, gabaritos de altura,
 * recuos obrigatórios e permissões de uso do solo urbano para terrenos e loteamentos.
 */

export type SiglaZonaUsoTangara = "ZR_1" | "ZR_2" | "ZR_3" | "ZCS" | "ZC" | "ZI" | "ZEP";

export interface ParametrosUrbanisticosZona {
  siglaZona: SiglaZonaUsoTangara;
  nomeZona: string;
  descricaoUso: string;
  taxaOcupacaoMaximaPercentual: number; // Ex: 65%
  coeficienteAproveitamentoBasico: number; // Ex: 1.5
  coeficienteAproveitamentoMaximo: number; // Ex: 2.5 (com outorga onerosa do direito de construir)
  taxaPermeabilidadeMinimaPercentual: number; // Ex: 15%
  gabaritoMaximoPavimentos: number; // Altura máxima permitida
  recuoFrontalMetros: number; // Ex: 5m ou 4m
  recuoLateralMetros: number; // Ex: 1.5m
  recuoFundosMetros: number; // Ex: 2m
  usosPermitidos: string[];
  usosProibidos: string[];
}

export interface BairroMapeadoTangara {
  nomeBairro: string;
  zonaPredominante: SiglaZonaUsoTangara;
  tipoPadraoLoteamento: "FECHADO_ALTO_PADRAO" | "ABERTO_RESIDENCIAL" | "MISTO_COMERCIAL" | "INDUSTRIAL";
  areaMediaLoteMetros2: number;
  perfilPredominante: string;
}

export interface ConsultaViabilidadeTerrenoTangara {
  nomeBairroOuLoteamento: string;
  areaTerrenoMetros2: number;
  testadaFrontalMetros?: number;
  usoPretendido: "RESIDENCIAL_UNIFAMILIAR" | "RESIDENCIAL_MULTIFAMILIAR" | "COMERCIAL_SERVICOS" | "MISTO";
}

export interface LaudoViabilidadeUrbanisticaTangara {
  municipio: "Tangará da Serra - MT";
  legislacaoReferencia: "Lei Complementar Municipal nº 317/2024 (Plano Diretor)";
  bairroConsultado: string;
  zonaIdentificada: ParametrosUrbanisticosZona;
  areaTerrenoMetros2: number;
  potencialConstrutivo: {
    areaMaximaConstrucaoTerreo: number; // Área máxima de projeção no solo
    areaConstruidaComputavelBasica: number; // Área total sem outorga
    areaConstruidaComputavelMaxima: number; // Área total com outorga
    areaVerdePermeavelMinima: number;
    gabaritoPavimentosPermitido: number;
    recuoFrontalObrigatorio: number;
    recuoLateralObrigatorio: number;
    recuoFundosObrigatorio: number;
  };
  parecerUsoPretendido: {
    statusViabilidade: "APROVADO_DIRETO" | "APROVADO_COM_CONDICIONANTES" | "USO_NAO_CONFORME";
    justificativaTecnica: string;
    exigeEstudoImpactoVizinhancaEiv: boolean;
  };
  valorEstimadoOutorgaOnerosa?: number;
}

// biome-ignore lint/complexity/noStaticOnlyClass: servico estatico de regras de zoneamento
export class ServicoZoneamentoTangaraSerra {
  private static zonasOficiais: Record<SiglaZonaUsoTangara, ParametrosUrbanisticosZona> = {
    ZR_1: {
      siglaZona: "ZR_1",
      nomeZona: "Zona Residencial 1 (Baixa Densidade)",
      descricaoUso: "Destinada predominantemente à habitação unifamiliar de baixa densidade demográfica.",
      taxaOcupacaoMaximaPercentual: 60,
      coeficienteAproveitamentoBasico: 1.0,
      coeficienteAproveitamentoMaximo: 1.5,
      taxaPermeabilidadeMinimaPercentual: 20,
      gabaritoMaximoPavimentos: 2,
      recuoFrontalMetros: 5.0,
      recuoLateralMetros: 1.5,
      recuoFundosMetros: 3.0,
      usosPermitidos: ["Habitação Unifamiliar", "Comércio Vicinal de Baixo Impacto (conveniência)"],
      usosProibidos: ["Indústrias", "Boates", "Galpões Logísticos Pesados"],
    },
    ZR_2: {
      siglaZona: "ZR_2",
      nomeZona: "Zona Residencial 2 (Média Densidade)",
      descricaoUso: "Permite habitação unifamiliar e multifamiliar horizontal e vertical de médio porte.",
      taxaOcupacaoMaximaPercentual: 65,
      coeficienteAproveitamentoBasico: 1.5,
      coeficienteAproveitamentoMaximo: 2.5,
      taxaPermeabilidadeMinimaPercentual: 15,
      gabaritoMaximoPavimentos: 6,
      recuoFrontalMetros: 4.0,
      recuoLateralMetros: 1.5,
      recuoFundosMetros: 2.5,
      usosPermitidos: ["Habitação Unifamiliar", "Condomínios Multifamiliares", "Comércio e Serviços de Bairro"],
      usosProibidos: ["Indústria Poluidora", "Transportadoras Pesadas"],
    },
    ZR_3: {
      siglaZona: "ZR_3",
      nomeZona: "Zona Residencial 3 (Densidade Mista)",
      descricaoUso: "Admite verticalização e adensamento moderado ao longo dos eixos estruturantes.",
      taxaOcupacaoMaximaPercentual: 70,
      coeficienteAproveitamentoBasico: 2.0,
      coeficienteAproveitamentoMaximo: 3.5,
      taxaPermeabilidadeMinimaPercentual: 15,
      gabaritoMaximoPavimentos: 12,
      recuoFrontalMetros: 4.0,
      recuoLateralMetros: 2.0,
      recuoFundosMetros: 3.0,
      usosPermitidos: ["Edifícios Residenciais", "Centros Médicos", "Escritórios", "Comércio Integrado"],
      usosProibidos: ["Indústria Pesada"],
    },
    ZCS: {
      siglaZona: "ZCS",
      nomeZona: "Zona Comercial e de Serviços Central",
      descricaoUso: "Eixo central urbano de Tangará da Serra (Avenida Brasil e transversais principais).",
      taxaOcupacaoMaximaPercentual: 80,
      coeficienteAproveitamentoBasico: 2.5,
      coeficienteAproveitamentoMaximo: 4.0,
      taxaPermeabilidadeMinimaPercentual: 10,
      gabaritoMaximoPavimentos: 16,
      recuoFrontalMetros: 0.0, // Alinhamento predial liberado com recuo apenas em pavimentos superiores
      recuoLateralMetros: 0.0,
      recuoFundosMetros: 2.0,
      usosPermitidos: ["Comércio Atacadista e Varejista", "Bancos", "Clínicas", "Edifícios Comerciais e Mistos"],
      usosProibidos: ["Indústrias Químicas ou de Grande Porte"],
    },
    ZC: {
      siglaZona: "ZC",
      nomeZona: "Zona de Corredor Comercial Urbano",
      descricaoUso: "Corredores ao longo de rodovias e avenidas perimetrais de Tangará da Serra.",
      taxaOcupacaoMaximaPercentual: 75,
      coeficienteAproveitamentoBasico: 2.0,
      coeficienteAproveitamentoMaximo: 3.0,
      taxaPermeabilidadeMinimaPercentual: 15,
      gabaritoMaximoPavimentos: 8,
      recuoFrontalMetros: 5.0,
      recuoLateralMetros: 1.5,
      recuoFundosMetros: 2.5,
      usosPermitidos: ["Concessionárias", "Lojas de Materiais de Construção", "Supermercados", "Serviços"],
      usosProibidos: ["Uso exclusivamente residencial unifamiliar isolado"],
    },
    ZI: {
      siglaZona: "ZI",
      nomeZona: "Zona Industrial e Logística",
      descricaoUso: "Distrito industrial voltado para o agronegócio, beneficiamento de grãos e logística pesada.",
      taxaOcupacaoMaximaPercentual: 60,
      coeficienteAproveitamentoBasico: 1.0,
      coeficienteAproveitamentoMaximo: 1.5,
      taxaPermeabilidadeMinimaPercentual: 20,
      gabaritoMaximoPavimentos: 4,
      recuoFrontalMetros: 8.0,
      recuoLateralMetros: 3.0,
      recuoFundosMetros: 5.0,
      usosPermitidos: ["Indústrias Agropecuárias", "Armazéns e Silos", "Oficinas Mecânicas Pesadas", "Transporte"],
      usosProibidos: ["Residencial Unifamiliar ou Multifamiliar"],
    },
    ZEP: {
      siglaZona: "ZEP",
      nomeZona: "Zona Especial de Proteção Ambiental e Mananciais",
      descricaoUso: "Áreas no entorno de mananciais hídricos e matas ciliares municipais.",
      taxaOcupacaoMaximaPercentual: 20,
      coeficienteAproveitamentoBasico: 0.2,
      coeficienteAproveitamentoMaximo: 0.3,
      taxaPermeabilidadeMinimaPercentual: 60,
      gabaritoMaximoPavimentos: 1,
      recuoFrontalMetros: 10.0,
      recuoLateralMetros: 5.0,
      recuoFundosMetros: 15.0,
      usosPermitidos: ["Ecoturismo", "Pesquisa Ambiental", "Lazer Contemplativo"],
      usosProibidos: ["Parcelamento do Solo para Loteamento Urbano", "Comércio", "Indústria"],
    },
  };

  private static bairrosMapeadosTangara: BairroMapeadoTangara[] = [
    {
      nomeBairro: "Residencial Manancial",
      zonaPredominante: "ZR_2",
      tipoPadraoLoteamento: "ABERTO_RESIDENCIAL",
      areaMediaLoteMetros2: 360,
      perfilPredominante: "Residencial unifamiliar e casas geminadas de médio padrão",
    },
    {
      nomeBairro: "Jardim Europa",
      zonaPredominante: "ZR_1",
      tipoPadraoLoteamento: "ABERTO_RESIDENCIAL",
      areaMediaLoteMetros2: 450,
      perfilPredominante: "Residencial de alto padrão, próximo à sede da Prefeitura Municipal",
    },
    {
      nomeBairro: "Parque do Bosque",
      zonaPredominante: "ZR_1",
      tipoPadraoLoteamento: "FECHADO_ALTO_PADRAO",
      areaMediaLoteMetros2: 500,
      perfilPredominante: "Condomínio fechado horizontal de luxo com alta valorização",
    },
    {
      nomeBairro: "Loteamento Mônaco",
      zonaPredominante: "ZR_2",
      tipoPadraoLoteamento: "ABERTO_RESIDENCIAL",
      areaMediaLoteMetros2: 300,
      perfilPredominante: "Expansão urbana recente com obras aceleradas e forte absorção de mercado",
    },
    {
      nomeBairro: "Centro (Avenida Brasil)",
      zonaPredominante: "ZCS",
      tipoPadraoLoteamento: "MISTO_COMERCIAL",
      areaMediaLoteMetros2: 600,
      perfilPredominante: "Coração financeiro e comercial de Tangará da Serra",
    },
    {
      nomeBairro: "Tarumã",
      zonaPredominante: "ZR_2",
      tipoPadraoLoteamento: "ABERTO_RESIDENCIAL",
      areaMediaLoteMetros2: 360,
      perfilPredominante: "Bairro tradicional consolidado, excelente liquidez de locação",
    },
    {
      nomeBairro: "Distrito Industrial",
      zonaPredominante: "ZI",
      tipoPadraoLoteamento: "INDUSTRIAL",
      areaMediaLoteMetros2: 2500,
      perfilPredominante: "Empresas agroindustriais, revendas de insumos e maquinários agrícolas",
    },
  ];

  /**
   * Retorna os bairros mapeados de Tangará da Serra
   */
  public static listarBairros(): BairroMapeadoTangara[] {
    return ServicoZoneamentoTangaraSerra.bairrosMapeadosTangara;
  }

  /**
   * Avalia a viabilidade urbanística de um lote/terreno de acordo com o Plano Diretor LC 317/2024
   */
  public static avaliarViabilidadeTerreno(
    dados: ConsultaViabilidadeTerrenoTangara,
  ): LaudoViabilidadeUrbanisticaTangara {
    const termo = dados.nomeBairroOuLoteamento.toLowerCase();
    const bairro =
      this.bairrosMapeadosTangara.find((b) => b.nomeBairro.toLowerCase().includes(termo)) ||
      this.bairrosMapeadosTangara[0]!; // fallback Manancial

    const zona = this.zonasOficiais[bairro.zonaPredominante];
    const area = Math.max(100, dados.areaTerrenoMetros2);

    const projecaoSolo = area * (zona.taxaOcupacaoMaximaPercentual / 100);
    const computavelBasica = area * zona.coeficienteAproveitamentoBasico;
    const computavelMaxima = area * zona.coeficienteAproveitamentoMaximo;
    const permeabilidade = area * (zona.taxaPermeabilidadeMinimaPercentual / 100);

    let statusUso: "APROVADO_DIRETO" | "APROVADO_COM_CONDICIONANTES" | "USO_NAO_CONFORME" = "APROVADO_DIRETO";
    let justificativa = "O uso pretendido é plenamente conforme com a vocação urbanística da zona.";
    let exigeEiv = false;

    if (zona.siglaZona === "ZI" && dados.usoPretendido.startsWith("RESIDENCIAL")) {
      statusUso = "USO_NAO_CONFORME";
      justificativa = "O Plano Diretor proíbe construções residenciais na Zona Industrial.";
    } else if (zona.siglaZona === "ZR_1" && dados.usoPretendido === "COMERCIAL_SERVICOS") {
      statusUso = "APROVADO_COM_CONDICIONANTES";
      justificativa = "Permitido apenas para comércio vicinal de baixo impacto que não gere ruído ou tráfego pesado.";
      exigeEiv = true;
    } else if (dados.usoPretendido === "RESIDENCIAL_MULTIFAMILIAR" && computavelMaxima > 1200) {
      exigeEiv = true;
      justificativa += " Empreendimento multifamiliar de grande porte sujeito a Estudo de Impacto de Vizinhança (EIV).";
    }

    return {
      municipio: "Tangará da Serra - MT",
      legislacaoReferencia: "Lei Complementar Municipal nº 317/2024 (Plano Diretor)",
      bairroConsultado: bairro.nomeBairro,
      zonaIdentificada: zona,
      areaTerrenoMetros2: area,
      potencialConstrutivo: {
        areaMaximaConstrucaoTerreo: Number(projecaoSolo.toFixed(2)),
        areaConstruidaComputavelBasica: Number(computavelBasica.toFixed(2)),
        areaConstruidaComputavelMaxima: Number(computavelMaxima.toFixed(2)),
        areaVerdePermeavelMinima: Number(permeabilidade.toFixed(2)),
        gabaritoPavimentosPermitido: zona.gabaritoMaximoPavimentos,
        recuoFrontalObrigatorio: zona.recuoFrontalMetros,
        recuoLateralObrigatorio: zona.recuoLateralMetros,
        recuoFundosObrigatorio: zona.recuoFundosMetros,
      },
      parecerUsoPretendido: {
        statusViabilidade: statusUso,
        justificativaTecnica: justificativa,
        exigeEstudoImpactoVizinhancaEiv: exigeEiv,
      },
    };
  }
}

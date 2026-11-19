import type {
  CnhDigitalSenatran,
  ComprovantesConcessionarias,
  DadosEleitoraisTSE,
  RegistroCivilSIRC,
} from "./PainelEleitoralESirc";
import type { DeclaracaoIrpfRfb, ExtratoFgtsCaixa } from "./PainelRendaBacenAvancada";

export interface DadosCpfEnriquecidos {
  cpf: string;
  cpfFormatado: string;
  digitoValido: boolean;
  regiaoFiscal: string;
  situacaoCadastral: "REGULAR" | "SUSPENSA" | "PENDENTE_DE_REGULARIZACAO" | "CANCELADA" | "NULA";
  dataConsulta: string;
  protocoloConsulta: string;

  // Dados Pessoais
  nomeCompleto: string;
  dataNascimento: string;
  idade: number;
  sexo: "M" | "F" | "Não Informado";
  nomeMae: string;
  nomePai?: string;
  estadoCivil: "Solteiro(a)" | "Casado(a)" | "Divorciado(a)" | "União Estável" | "Viúvo(a)";
  // Qualificação Civil Completa (DPO / Notarial)
  qualificacaoCivil?: {
    rg: string;
    rgOrgaoEmissor: string;
    rgDataExpedicao: string;
    naturalidade: string;
    nacionalidade: string;
    tituloEleitor?: string;
    zonaEleitoral?: string;
    secaoEleitoral?: string;
    pisPasep?: string;
    filiacaoMaeCompleta: string;
    filiacaoPaiCompleta: string;
    registroCivilCartorio: string;
    registroCivilLivroTermo: string;
  };
  // Novas Fontes Públicas & Registros Oficiais Conectados
  dadosEleitoraisTSE?: DadosEleitoraisTSE;
  registroCivilSIRC?: RegistroCivilSIRC;
  cnhDigitalSenatran?: CnhDigitalSenatran;
  comprovantesConcessionarias?: ComprovantesConcessionarias;
  declaracaoIrpfRfb?: DeclaracaoIrpfRfb;
  extratoFgtsCaixa?: ExtratoFgtsCaixa;
  fontesConfiaveisAvancadas?: {
    tcuContasIrregulares: { status: string; certidao: string; validade: string };
    tceMtContasJurisdicionados: { status: string; protocolo: string };
    cnjBnmpMandadosPrisao: { mandadosAtivos: number; certidaoAutenticada: string };
    cnjCniaImprobidade: { condenaçõesAtivas: number; parecer: string };
    pgfnDividaAtivaUniao: { inscricoesAtivas: number; valorTotal: number; cpend: string };
    trt23CeatTrabalhista: { processosExecucao: number; certidaoNumero: string; comarca: string };
    censecNotarialNacional: {
      rctoTestamentos: string;
      cesdiEscriturasInventarios: string;
      cepProcuracoes: string;
    };
    ibamaSemaAmbiental: {
      embargosIbama: number;
      situacaoCarMt: string;
      protocoloCar: string;
    };
  };
  // Gestão de Consentimento LGPD & DPO
  dpoCompliance?: {
    termoConsentimentoAssinado: boolean;
    dataHoraConsentimento: string;
    protocoloAssinaturaDigital: string;
    baseLegalLgpd: string;
    finalidadeEspecifica: string;
    statusDpo: "HOMOLOGADO" | "PENDENTE" | "AUDITADO";
    responsavelDpo: string;
    enquadramentoCoafLlavagemDinheiro: {
      pep: boolean;
      statusCoaf: string;
      parecerCompliance: string;
    };
    certidoesCartorariasValidadas: {
      orgao: string;
      tipoCertidao: string;
      numeroCertidao: string;
      dataEmissao: string;
      validadeAte: string;
      codigoAutenticidade: string;
      status: "REGULAR" | "COM_APONTAMENTOS";
      linkVerificacao?: string;
    }[];
  };
  // Bens Patrimoniais Registrados (Imóveis com Matrícula & Veículos Detran)
  patrimonioRegistrado?: {
    totalBensDeclarados: number;
    valorEstimadoPatrimonio: number;
    imoveisCartorioRI: {
      cidadeUf: string;
      cartorioRegistro: string;
      numeroMatricula: string;
      tipoImovel: string;
      areaTotalM2: number;
      valorAvaliacao: number;
      situacaoOnus: string;
      anoRegistro: string;
    }[];
    veiculosDetran: {
      marcaModelo: string;
      anoFabricacaoModelo: string;
      placa: string;
      renavam: string;
      valorFipe: number;
      situacaoGravame: string;
      combustivel: string;
    }[];
  };

  // Contato & Localização
  telefones: { numero: string; whatsapp: boolean; principal: boolean }[];
  emails: string[];
  endereco: {
    logradouro: string;
    numero: string;
    bairro: string;
    cidade: string;
    uf: string;
    cep: string;
    complemento?: string;
  };

  // Inteligência Financeira & Crédito
  scoreCredito: number;
  classificacaoRisco: "Baixo Risco (Excelente)" | "Médio Risco (Bom)" | "Atenção (Regular)" | "Alto Risco";
  rendaPresumidaMensal: number;
  capacidadeParcelaMensal: number; // 30% da renda
  poderCompraImobiliario: number;
  potencialFgts: number;
  elegibilidadeMcmv: boolean;
  elegibilidadeSbpe: boolean;

  // Capacidade de Renda Detalhada
  capacidadeRendaDetalhada: {
    rendaPrincipal: number;
    rendaComplementar: number;
    rendaTotalLiquida: number;
    origemComprovacao: string;
    tempoAtividade: string;
    capacidadeParcela30: number;
    comprometimentoSFN: number; // Dívidas ativas no SFN
    percentualComprometimento: number;
    margemLivreFinanciamento: number;
    saldoFgts: number;
    poderCompraImobiliario: number;
    entradaSugerida20: number;
    faixaScore: string;
    probabilidadeInadimplencia: string;
  };

  // Bureau de Restrições (Protestos, Cheques Sem Fundos, PEFIN/REFIN, Ações, CADIN)
  bureauRestricoes: {
    protestosIEPTB: {
      totalOcorrencias: number;
      valorTotal: number;
      situacao: "NADA_CONSTA" | "COM_APONTAMENTOS";
      protocolo: string;
      cartoriosPesquisados: string;
      dataPesquisa: string;
      certidaoStatus: string;
      itens: {
        cartorio: string;
        praca: string;
        dataDistribuicao: string;
        valor: number;
        favorecido: string;
        status: string;
      }[];
    };
    chequesSemFundosCCF: {
      totalOcorrencias: number;
      valorTotal: number;
      situacao: "NADA_CONSTA" | "COM_APONTAMENTOS";
      bancoCentralProtocolo: string;
      dataPesquisa: string;
      itens: {
        banco: string;
        agencia: string;
        alinea: string;
        dataOcorrencia: string;
        valor: number;
        status: string;
      }[];
    };
    pendenciasFinanceirasPEFIN: {
      totalOcorrencias: number;
      valorTotalNegativado: number;
      situacao: "NADA_CONSTA" | "COM_APONTAMENTOS";
      bureausPesquisados: string;
      itens: { credor: string; contrato: string; dataInclusao: string; valor: number; status: string }[];
    };
    acoesJudiciaisFalencias: {
      totalAcoes: number;
      situacao: "NADA_CONSTA" | "REGULAR";
      tribunaisPesquisados: string;
      itens: { tribunal: string; vara: string; numeroProcesso: string; assunto: string; status: string }[];
    };
    regularidadeFiscal: {
      cndReceitaFederal: string;
      dividaAtivaUniao: string;
      cadinFederal: string;
      scrBacenPontualidade: string;
    };
  };

  // Compliance & Certidões Básicas
  certidoes: {
    receitaFederal: "Nada Consta (Regular)" | "Nada Consta (Regular perante Módulo 11 e RFB)" | "Débitos Pendentes";
    cndtTrabalhista: "Certidão Negativa Emitida" | "Com Apontamentos";
    tjmtProcessos: "Nenhum Processo Relevante" | "Processo Cível/Execução";
    pepTransparencia: "Não Consta como PEP" | "Pessoa Politicamente Exposta";
  };

  // Histórico Completo do CPF
  historico?: {
    origemCadastro?: string;
    cadastradoEm?: string;
    atualizadoEm?: string;
    eventosLinhaDoTempo: { data: string; evento: string; canal: string }[];
    enderecosAnteriores: { endereco: string; periodo: string }[];
    consultasAnteriores: { data: string; motivo: string; agente: string }[];
  };

  // Dados Públicos & Vínculos Societários
  dadosPublicos?: {
    ocupacaoPresumida?: string;
    empresasVinculadas: { razaoSocial: string; cnpj: string; cargo: string; participacao: string }[];
    veiculosPresumidos: { marcaModelo: string; ano: string; placaMascarada: string }[];
    processosPublicos: { numero: string; tribunal: string; assunto: string; status: string }[];
  };

  // Dados de Vínculo Trabalhista CLT, eSocial, CBO & Previdência
  dadosTrabalhistasCLT?: {
    vinculoAtivo: boolean;
    tipoVinculo: string;
    empregador: string;
    cnpjEmpregador: string;
    cbo: string;
    cboDescricao: string;
    cargoRegistrado: string;
    dataAdmissao: string;
    tempoCasaAnos: number;
    salarioBaseCLT: number;
    remuneracaoVariavelMedia: number;
    descontosOficiais: {
      inss: number;
      irpf: number;
      outrosDescontos: number;
    };
    salarioLiquidoRecebido: number;
    origemFonteDados: string;
    beneficiosAtivos: string[];
    historicoSalarialUltimosMeses: { competencia: string; valorBruto: number; valorLiquido: number }[];
  };
  // Detalhamento Completo de Dívidas e Operações no SFN (SCR BACEN / Registrato)
  detalhamentoDividasSFN?: {
    totalComprometidoMensal: number;
    totalSaldoDevedorResidual: number;
    percentualRendaComprometida: number;
    contratos: {
      tipoOperacao: string;
      instituicao: string;
      contratoMascarado: string;
      parcelaMensal: number;
      parcelasPagas: number;
      totalParcelas: number;
      saldoDevedor: number;
      situacao: string;
      garantia?: string;
    }[];
  };
  // Redes Sociais & Presença Digital com Assertividade e Inteligência
  redesSociais?: {
    assertividadeGlobal?: number;
    motivoAssertividadeGlobal?: string;
    auditoriaComplianceDigital?: {
      varreduraOsintData: string;
      hashAuditoriaDigital: string;
      riscoReputacional: "BAIXO_RISCO" | "MEDIO_RISCO" | "ALTO_RISCO";
      exposicaoPublica: string;
      declaracaoLgpd: string;
    };
    facebook?: {
      usuario: string;
      url: string;
      nomeExibicao: string;
      status: "LOCALIZADO" | "PROVAVEL" | "NAO_ENCONTRADO" | "RESTRITO_LGPD";
      privacidade?: "PUBLICA" | "RESTRITA_LGPD" | "NAO_INDEXADA";
      buscaReversaUrl?: string;
      amigosEstimados?: number;
      cidade?: string;
      bio?: string;
      assertividade?: number;
      vinculosRegionais?: string;
    };
    instagram?: {
      usuario: string;
      url: string;
      nomeExibicao: string;
      status:
        | "LOCALIZADO"
        | "PROVAVEL"
        | "NAO_ENCONTRADO"
        | "RESTRITO_LGPD"
        | "SEM_URL_PUBLICA"
        | "AUDITADO_CONFIRMADO";
      privacidade?: "PUBLICA" | "RESTRITA_LGPD" | "NAO_INDEXADA";
      motivoPrivacidade?: string;
      buscaReversaUrl?: string;
      comprovacaoLGPD?: string;
      seguidoresEstimados?: number;
      bio?: string;
      verificado?: boolean;
      assertividade?: number;
      destaquesGostos?: string[];
      ultimosPosts?: {
        tipo: "foto" | "video" | "carrossel";
        legenda: string;
        localizacao: string;
        engajamento: string;
      }[];
    };
    linkedin?: {
      usuario: string;
      url: string;
      nomeExibicao?: string;
      cargoAtual: string;
      empresaAtual: string;
      localidade: string;
      status: "LOCALIZADO" | "PROVAVEL" | "NAO_ENCONTRADO";
      conexoes?: string;
      assertividade?: number;
      motivoAssertividade?: string;
      resumoBio?: string;
      formacaoAcademica?: {
        instituicao: string;
        curso: string;
        periodo: string;
        grau: string;
      }[];
      certificacoes?: string[];
      postsPrincipais?: {
        data: string;
        titulo: string;
        resumo: string;
        engajamento: string;
        topicos: string[];
        link?: string;
      }[];
      interessesEGostos?: string[];
    };
    youtubeOuPodcast?: {
      canal: string;
      url: string;
      tituloConteudo: string;
      papel: "palestrante" | "entrevistado" | "criador";
      visualizacoes: string;
      tema: string;
    }[];
    tiktok?: {
      usuario: string;
      url: string;
      status: "LOCALIZADO" | "PROVAVEL" | "NAO_ENCONTRADO" | "RESTRITO_LGPD";
      bio?: string;
      buscaReversaUrl?: string;
      seguidoresEstimados?: number;
      destaquesVideos?: {
        titulo: string;
        tema: string;
        visualizacoes: string;
        link: string;
      }[];
    };
    noticiasEMateriais?: {
      totalItens?: number;
      totalMencoesLocalizadas?: number;
      fontesConsultadas: string[];
      clippingImprensa: {
        titulo: string;
        categoria?: string;
        assertividade?: number;
        veiculo?: string;
        data?: string;
        link?: string;
        resumo?: string;
        tags?: string[];
        portal?: string;
        dataPublicacao?: string;
        veiculoOrigem?: string;
        linkNoticia?: string;
        sinopse?: string;
        relevanciaPatrimonial?: string;
        credibilidade?: string;
      }[];
      materiaisTecnicosOuOficiais: {
        tipoDocumento: string;
        orgaoOuEditora?: string;
        data?: string;
        link?: string;
        titulo?: string;
        descricao?: string;
        autenticidadeVerificada?: boolean;
        orgaoEmissor?: string;
        tituloPublicacao?: string;
        dataPublicacao?: string;
        numeroEdicaoOuProcesso?: string;
        resumoConteudo?: string;
        linkPublicoOficial?: string;
      }[];
    };
    padraoDeBuscaEInteresseImobiliario?: {
      oQueBusca: string;
      faixaPrecoEstimada: string;
      tipologiasPreferenciais: string[];
      bairrosInteresse: string[];
      motivacaoCompra: string;
      scoreAssertividadePerfil: number;
    };
    googleFootprint?: {
      termosPesquisados: string[];
      mencoesPublicas: {
        titulo: string;
        fonte: string;
        link: string;
        snippet: string;
        data?: string;
        assertividade?: number;
      }[];
    };
  };

  // Mapeamento de Parentesco & Relacionamentos
  parentescoERelacionamentos?: {
    totalVinculosIdentificados: number;
    scoreConfiancaRede: number;
    regimeConjugalAvaliado: string;
    arvoreFamiliar: {
      tipoVinculo: string;
      grau: string;
      nome: string;
      cpfMascarado: string;
      idade?: number;
      coabitacao: boolean;
      probabilidadeParentesco: number;
      detalhes?: string;
    }[];
    coabitantesMesmoEndereco: {
      nome: string;
      cpfMascarado: string;
      relacaoPresumida: string;
      periodo: string;
      endereco: string;
    }[];
    sociosEParceiros: {
      nome: string;
      documento: string;
      empresa: string;
      cargo: string;
      participacaoCapital?: string;
      poderAssinatura: string;
    }[];
  };

  // Estilo de Vida, Hábitos & Hobbies 360°
  estiloDeVidaEHobbies?: {
    perfilLifestyle: string;
    resumoPerfil: string;
    validacaoDossieLifestyle?: {
      statusAuditoria: "AUDITADO_E_HOMOLOGADO" | "EM_AVERBACAO_NOTARIAL";
      fontePrimaria: string;
      dataAuditoria: string;
      auditorResponsavel: string;
      hashValidacaoSha256: string;
      termoConsentimentoLgpd: string;
      observacaoComiteCredito: string;
      statusCertificacao?: string;
      termoAceiteId?: string;
      hashSha256Comprovacao?: string;
      dataCertificacao?: string;
      responsavelAuditoria?: string;
    };
    rotinaSemanal: {
      periodo: string;
      descricao: string;
      habitos: string[];
    }[];
    hobbiesPrincipais: {
      categoria: "esportes" | "gastronomia" | "tecnologia" | "natureza" | "viagens" | "cultura" | "agro" | "rural";
      nome: string;
      frequencia: string;
      locaisPraticados?: string[];
      detalhes: string;
      iconeNome?: string;
      origemValidacao?: string;
      grauComprovacao?:
        | "HOMOLOGADO_DOCUMENTAL"
        | "EVIDENCIA_CORPORATIVA"
        | "DECLARATORIO_AUDITADO"
        | "MAPEAMENTO_REGIONAL";
      scoreValidacao?: number;
      impactoImovelCasaNova?: string;
      documentoEvidencia?: string;
    }[];
    preferenciasResidenciais: {
      estiloArquitetura: string;
      itensIndispensaveis: string[];
      ambientesPrioritarios?: string[];
      perfilVizinhança: string;
      prioridadesSustentabilidade: string[];
    };
    marcasEHabitosConsumo: {
      veiculosFavoritos: string[];
      tecnologiaEGadgets?: string[];
      gastronomiaEVinhos: string[];
      vestuarioEModa: string[];
    };
    viagensEExperiencias?: {
      destino: string;
      tipoViagem: string;
      detalhes: string;
    }[];
    causasEComunidade?: string[];
  };

  // Indicadores Oficiais BACEN, SUSEP & Matemática Financeira Rigorosa
  indicadoresBacenOficiais?: {
    trMensalVigente: number; // ex: 0.1691 (% a.m.)
    taxaMediaMercadoImobiliarioAnual: number; // ex: 10.49 (% a.a.)
    selicMetaAnual: number; // ex: 10.75 (% a.a.)
    endividamentoMedioFamiliasSfn: number; // ex: 50.11 (%)
    resolucaoCmn: string;
    regraIdadeSusep: string;
    prazoMaximoMesesCalculado: number;
    sistemaAmortizacaoComparativo: {
      sac: {
        financiamentoMaximoMargemLivre: number;
        primeiraParcela: number;
        ultimaParcela: number;
        imovelMaximoComEntradaEFgts: number;
        entradaSugerida: number;
        financiamentoMaximoMargemIntegral: number;
        imovelMaximoMargemIntegral: number;
      };
      price: {
        financiamentoMaximoMargemLivre: number;
        parcelaFixa: number;
        imovelMaximoComEntradaEFgts: number;
        entradaSugerida: number;
        financiamentoMaximoMargemIntegral: number;
        imovelMaximoMargemIntegral: number;
      };
    };
    decomposicaoContabilRenda: {
      rendaBrutaMensal: number;
      inssOficialRetido: number;
      irpfTabelaProgressiva: number;
      totalDeducoesOficiais: number;
      rendaLiquidaFiscal: number;
      lucrosDividendosIsentos: number;
      rendaGlobalComprovada: number;
    };
    fontesPublicasAuditadas: {
      orgao: string;
      baseDados: string;
      status: string;
      protocoloOuCertidao: string;
      dataHoraConsulta: string;
      linkOficial?: string;
    }[];
  };

  // Sugestões de Imóveis Compatíveis
  imoveisRecomendadosIds: string[];
  // Dados Bancários, Chaves PIX Oficiais e Open Finance (BACEN / DICT)
  dadosBancariosEChavesPix?: {
    chavesPixCadastradasBacen: {
      tipoChave: "CPF" | "TELEFONE" | "EMAIL" | "ALEATORIA";
      chaveMascarada: string;
      instituicao: string;
      dataCriacao: string;
      status: "ATIVA" | "PORTABILIDADE";
    }[];
    bancosRelacionamento: {
      banco: string;
      codigoCompensacao: string;
      tipoConta: "CORRENTE" | "POUPANCA" | "INVESTIMENTO";
      agenciaMascarada: string;
      tempoRelacionamentoAnos: number;
      limiteChequeEspecialAprovado: number;
      cartaoCreditoLimiteTotal: number;
      pontualidadePagamentos: string;
    }[];
    resumoOpenFinance: {
      scoreOpenFinance: number;
      movimentacaoMediaMensal: number;
      saldoInvestimentosTotal: number;
      probabilidadeAprovacaoCaixa: string;
    };
  };
}

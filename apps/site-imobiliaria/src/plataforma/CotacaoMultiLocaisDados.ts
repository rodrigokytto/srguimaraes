// =========================================================================
// MÓDULO DE COTAÇÃO MULTI-LOCAIS - GUIMARÃES CONSTRUTORA & ENGENHARIA
// Matriz de 34 Redes, Logística de Mato Grosso & Inteligência Fiscal RTC
// =========================================================================

export type CategoriaLocal = "todas" | "marketplace" | "fabricante_direto" | "regional_mt" | "governamental_oficial";

export interface LocalCotacaoVisual {
  id: string;
  codigo: string;
  nome: string;
  categoria: "marketplace" | "fabricante_direto" | "regional_mt" | "governamental_oficial";
  categoriaRotulo: string;
  ufOrigem: string;
  cidadeOrigem: string;
  abrangencia: string;
  slaDiasPadraoTangara: number;
  tipoFretePadrao: "CIF" | "FOB" | "RETIRA_LOJA";
  condicaoPagamentoPadrao: string;
  descontoVolumePctMax: number;
  fatorPrecoRelativo: number;
  ativo: boolean;
  statusConexao: "online_api" | "catalogo_sincronizado" | "portal_b2b" | "base_oficial";
  descricaoServico: string;
}

export interface PropostaVisual {
  localId: string;
  localCodigo: string;
  localNome: string;
  localCategoria: string;
  ufOrigem: string;
  cidadeOrigem?: string;
  abrangencia: string;
  distanciaKmAteCanteiro?: number;
  tipoVeiculoSugerido?: string;
  conformidadePbqph?: string;
  modeloSolicitado?: string;
  precoUnitarioLiquidoCentavos: number;
  precoTotalCentavos: number;
  freteTotalCentavos: number;
  custoTotalEntregueCentavos: number;
  difalAliquotaPct: number;
  difalValorCentavos: number;
  slaDiasEntrega: number;
  tipoFrete: "CIF" | "FOB" | "RETIRA_LOJA";
  condicaoPagamento: string;
  statusDisponibilidade: string;
  marcaCotada: string;
  scoreGuimaraes: number;
  diferencaSinapiPct: number;
  observacoes: string;
  // Reforma Tributária RTC (Art. 295 LC 214/2025)
  creditoCbsCentavos?: number;
  creditoIbsCentavos?: number;
  creditoTotalRtcCentavos?: number;
  custoLiquidoAposCreditosCentavos?: number;
}

export interface ItemCotacaoVisual {
  itemId: string;
  codigo: string;
  descricao: string;
  categoria: string;
  unidade: string;
  quantidade: number;
  precoReferenciaSinapiCentavos: number;
  totalReferenciaSinapiCentavos: number;
  marcaSolicitada?: string;
  modeloSolicitado?: string;
  normaTecnica?: string;
  locaisCotadosTotal: number;
  propostas: PropostaVisual[];
  melhorPrecoUnitario?: PropostaVisual;
  melhorPrazoEntrega?: PropostaVisual;
  melhorScoreGeral?: PropostaVisual;
  fabricanteDireto?: PropostaVisual;
  redeRegionalMt?: PropostaVisual;
  economiaMaximaCentavos: number;
  economiaMaximaPct: number;
  creditoTotalRtcCentavos?: number;
  custoLiquidoAposCreditosCentavos?: number;
}

export interface ItemCotacaoBase {
  itemId: string;
  codigo: string;
  descricao: string;
  categoria: string;
  unidade: string;
  quantidade: number;
  precoReferenciaSinapiCentavos: number;
  pesoKgPorUnidade: number;
  ncm?: string;
  marcaSolicitada?: string;
  modeloSolicitado?: string;
  normaTecnica?: string;
}

export interface PedidoCompraCotacaoFront {
  id: string;
  numeroOc: string;
  dataEmissao: string;
  dataPrevisaoEntrega: string;
  status: "rascunho" | "emitido" | "confirmado_fornecedor" | "em_transito" | "entregue_canteiro" | "cancelado";
  comprador: {
    nome: string;
    cargo: string;
    empresa: string;
    cnpj: string;
    cidade: string;
    uf: string;
    telefone: string;
    email: string;
  };
  obraDestino: {
    nome: string;
    cidade: string;
    uf: string;
    enderecoCanteiro: string;
    responsavelRecebimento: string;
    contatoCanteiro: string;
  };
  fornecedor: {
    id: string;
    codigo: string;
    nome: string;
    categoria: string;
    ufOrigem: string;
    cidadeOrigem: string;
    tipoFrete: "CIF" | "FOB";
    condicaoPagamento: string;
    slaDias: number;
  };
  itens: {
    itemId: string;
    codigo: string;
    descricao: string;
    categoria: string;
    unidade: string;
    quantidade: number;
    precoUnitarioCentavos: number;
    subtotalCentavos: number;
    ncm?: string;
    creditoCbsCentavos?: number;
    creditoIbsCentavos?: number;
  }[];
  totais: {
    totalItensCentavos: number;
    totalFreteCentavos: number;
    totalDifalCentavos: number;
    totalGeralCentavos: number;
    creditoTotalRtcCentavos: number;
    custoLiquidoAposCreditosCentavos: number;
    savingVsSinapiCentavos: number;
    savingVsSinapiPct: number;
  };
  estrategiaOrigem?: string;
  observacoes: string;
}

// =========================================================================
// CATÁLOGO DOS 34 FORNECEDORES E REDES HOMOLOGADAS
// =========================================================================

export const LISTA_LOCAIS_34: LocalCotacaoVisual[] = [
  // 1. Marketplaces Nacionais (13)
  {
    id: "loc-mkt-mercadolivre",
    codigo: "MERCADO_LIVRE_PRO",
    nome: "Mercado Livre Oficial (Envio FULL & Agro/Construção)",
    categoria: "marketplace",
    categoriaRotulo: "Marketplace Nacional",
    ufOrigem: "SP",
    cidadeOrigem: "Centros de Distribuição Brasil & MT",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 3,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento 30 dias Boleto PJ / Mercado Pago",
    descontoVolumePctMax: 8,
    fatorPrecoRelativo: 0.97,
    ativo: true,
    statusConexao: "online_api",
    descricaoServico: "Estoque com rastreamento FULL, pronta entrega e emissão de NF-e corporativa com IPI e DIFAL.",
  },
  {
    id: "loc-mkt-amazon",
    codigo: "AMAZON_BUSINESS_BR",
    nome: "Amazon Business Brasil (Contas Corporativas)",
    categoria: "marketplace",
    categoriaRotulo: "Marketplace Nacional",
    ufOrigem: "SP",
    cidadeOrigem: "Cajamar - SP",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 4,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento 30/60 dias Linha de Crédito",
    descontoVolumePctMax: 10,
    fatorPrecoRelativo: 0.98,
    ativo: true,
    statusConexao: "online_api",
    descricaoServico: "Preços corporativos escalonados por quantidade para ferramentas pesadas, EPIs e conectividade.",
  },
  {
    id: "loc-mkt-magalu",
    codigo: "MAGALU_EMPRESAS",
    nome: "Magalu Empresas & Logística Magalog",
    categoria: "marketplace",
    categoriaRotulo: "Marketplace Nacional",
    ufOrigem: "SP",
    cidadeOrigem: "Louveira - SP",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 4,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Boleto Parcelado 3x sem juros",
    descontoVolumePctMax: 7,
    fatorPrecoRelativo: 0.99,
    ativo: true,
    statusConexao: "catalogo_sincronizado",
    descricaoServico: "Malha logística com cross-docking e filiais de apoio regional no Centro-Oeste.",
  },
  {
    id: "loc-mkt-shopee",
    codigo: "SHOPEE_EMPRESAS",
    nome: "Shopee Empresas B2B Oficial",
    categoria: "marketplace",
    categoriaRotulo: "Marketplace Nacional",
    ufOrigem: "SP",
    cidadeOrigem: "Barueri - SP",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 5,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Pix com 3% de desconto imediato",
    descontoVolumePctMax: 12,
    fatorPrecoRelativo: 0.95,
    ativo: true,
    statusConexao: "catalogo_sincronizado",
    descricaoServico:
      "Itens de iluminação LED, torneiras metálicas, interruptores e miudezas em atacado com frete grátis.",
  },
  {
    id: "loc-mkt-leroy",
    codigo: "LEROY_MERLIN_MKT",
    nome: "Leroy Merlin Marketplace & B2B Pro",
    categoria: "marketplace",
    categoriaRotulo: "Marketplace Nacional",
    ufOrigem: "SP",
    cidadeOrigem: "São Paulo - SP",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 4,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Cartão Celebre Pro / Faturamento 28 dias",
    descontoVolumePctMax: 9,
    fatorPrecoRelativo: 0.98,
    ativo: true,
    statusConexao: "online_api",
    descricaoServico: "Catálogo completo com mais de 100.000 SKUs de acabamentos, pisos, louças, metais e iluminação.",
  },
  {
    id: "loc-mkt-webcontinental",
    codigo: "WEBCONTINENTAL_MKT",
    nome: "WebContinental Mercado Construção & Climatização",
    categoria: "marketplace",
    categoriaRotulo: "Marketplace Nacional",
    ufOrigem: "RS",
    cidadeOrigem: "Porto Alegre - RS",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 5,
    tipoFretePadrao: "FOB",
    condicaoPagamentoPadrao: "Faturamento B2B 30 dias",
    descontoVolumePctMax: 8,
    fatorPrecoRelativo: 0.96,
    ativo: true,
    statusConexao: "catalogo_sincronizado",
    descricaoServico: "Especialista em climatização, ar condicionado inverter VRF, aquecedores solares e motobombas.",
  },
  {
    id: "loc-mkt-telhanorte",
    codigo: "TELHANORTE_TUMELERO",
    nome: "Telhanorte Tumelero Pro (Saint-Gobain Distribuição)",
    categoria: "marketplace",
    categoriaRotulo: "Marketplace Nacional",
    ufOrigem: "SP",
    cidadeOrigem: "Guarulhos - SP",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 4,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento 30 dias com Análise de Crédito",
    descontoVolumePctMax: 10,
    fatorPrecoRelativo: 0.97,
    ativo: true,
    statusConexao: "online_api",
    descricaoServico:
      "Canal B2B da rede Saint-Gobain com foco em argamassas Quartzolit, telhas Brasilit e gesso Placo.",
  },
  {
    id: "loc-mkt-mobly",
    codigo: "MOBLY_B2B_CONSTRUTORAS",
    nome: "Mobly Empresas & Ambientes Planejados",
    categoria: "marketplace",
    categoriaRotulo: "Marketplace Nacional",
    ufOrigem: "SP",
    cidadeOrigem: "Jundiaí - SP",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 6,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento Parcelado até 4x",
    descontoVolumePctMax: 14,
    fatorPrecoRelativo: 0.94,
    ativo: true,
    statusConexao: "portal_b2b",
    descricaoServico: "Mobiliário corporativo, decoração de áreas comuns, halls e apartamentos decorados Guimarães.",
  },
  {
    id: "loc-mkt-madeiramadeira",
    codigo: "MADEIRAMADEIRA_CORP",
    nome: "MadeiraMadeira Corporativo & Marketplace",
    categoria: "marketplace",
    categoriaRotulo: "Marketplace Nacional",
    ufOrigem: "PR",
    cidadeOrigem: "Curitiba - PR",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 5,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Boleto Faturado 28 dias",
    descontoVolumePctMax: 11,
    fatorPrecoRelativo: 0.95,
    ativo: true,
    statusConexao: "online_api",
    descricaoServico: "Portas de madeira, pisos laminados e vinílicos, fechaduras digitais e rodapés de poliestireno.",
  },
  {
    id: "loc-mkt-cassol",
    codigo: "CASSOL_CENTERLAR",
    nome: "Cassol Centerlar B2B Direto",
    categoria: "marketplace",
    categoriaRotulo: "Marketplace Nacional",
    ufOrigem: "SC",
    cidadeOrigem: "Itajaí - SC",
    abrangencia: "Sul e Centro-Oeste",
    slaDiasPadraoTangara: 5,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Cartão Cassol Pro / Boleto 30 dias",
    descontoVolumePctMax: 9,
    fatorPrecoRelativo: 0.97,
    ativo: true,
    statusConexao: "catalogo_sincronizado",
    descricaoServico:
      "Rede atacadista com força em louças e porcelanatos de grandes formatos (Elizabeth, Ceusa, Portobello).",
  },
  {
    id: "loc-mkt-fastshop",
    codigo: "FAST_SHOP_EMPRESAS",
    nome: "Fast Shop Empresas B2B",
    categoria: "marketplace",
    categoriaRotulo: "Marketplace Nacional",
    ufOrigem: "SP",
    cidadeOrigem: "São Paulo - SP",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 4,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento 30 dias PJ",
    descontoVolumePctMax: 8,
    fatorPrecoRelativo: 0.98,
    ativo: true,
    statusConexao: "portal_b2b",
    descricaoServico:
      "Eletrodomésticos de embutir, coifas, cooktops e automação predial para imóveis alto padrão Guimarães.",
  },
  {
    id: "loc-mkt-lojadomecanico",
    codigo: "LOJA_DO_MECANICO",
    nome: "Loja do Mecânico (Gurgel Ferramentas B2B)",
    categoria: "marketplace",
    categoriaRotulo: "Marketplace Nacional",
    ufOrigem: "SP",
    cidadeOrigem: "Franca - SP",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 4,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Boleto Faturado 28 dias / Pix Desconto",
    descontoVolumePctMax: 10,
    fatorPrecoRelativo: 0.93,
    ativo: true,
    statusConexao: "online_api",
    descricaoServico:
      "Betoneiras, andaimes, marteletes rompedores, serras circulares e ferramentas elétricas profissionais.",
  },
  {
    id: "loc-mkt-cec",
    codigo: "CEC_CASA_CONSTRUCAO",
    nome: "C&C Casa e Construção Empresas",
    categoria: "marketplace",
    categoriaRotulo: "Marketplace Nacional",
    ufOrigem: "SP",
    cidadeOrigem: "São Paulo - SP",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 5,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento 30 dias PJ",
    descontoVolumePctMax: 8,
    fatorPrecoRelativo: 0.98,
    ativo: true,
    statusConexao: "catalogo_sincronizado",
    descricaoServico: "Materiais hidráulicos, caixas d'água de grande capacidade, louças e gabinetes para banheiros.",
  },

  // 2. Fabricantes Diretos / Indústria de Base (9)
  {
    id: "loc-fab-votorantim",
    codigo: "VOTORANTIM_TODA_OBRA",
    nome: "Votorantim Cimentos (Loja Toda Obra / Venda Direta Fábrica)",
    categoria: "fabricante_direto",
    categoriaRotulo: "Fabricante Direto Indústria",
    ufOrigem: "MT",
    cidadeOrigem: "Nobres - MT (Planta Cimenteira Nobres)",
    abrangencia: "Centro-Oeste & Nacional",
    slaDiasPadraoTangara: 2,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento Direto 28 dias Indústria",
    descontoVolumePctMax: 16,
    fatorPrecoRelativo: 0.88,
    ativo: true,
    statusConexao: "online_api",
    descricaoServico:
      "Cimento CP II-E-32, CP II-Z-32 e CP IV a granel ou sacaria direto da fábrica de Nobres/MT (apenas 180 km de Tangará).",
  },
  {
    id: "loc-fab-gerdau",
    codigo: "GERDAU_DIRETO",
    nome: "Gerdau Comercial de Aços (Venda Direta Construtora)",
    categoria: "fabricante_direto",
    categoriaRotulo: "Fabricante Direto Indústria",
    ufOrigem: "SP",
    cidadeOrigem: "São Paulo / Filial Cuiabá - MT",
    abrangencia: "Nacional & Hub MT",
    slaDiasPadraoTangara: 3,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento Gerdau 30/45 dias",
    descontoVolumePctMax: 15,
    fatorPrecoRelativo: 0.87,
    ativo: true,
    statusConexao: "online_api",
    descricaoServico:
      "Vergalhões CA-50, CA-60, telas soldadas nervuradas e corte & dobra estrutural com certificação ABNT.",
  },
  {
    id: "loc-fab-arcelormittal",
    codigo: "ARCELORMITTAL_ACO",
    nome: "ArcelorMittal Aços Brasil (Canal Construtoras)",
    categoria: "fabricante_direto",
    categoriaRotulo: "Fabricante Direto Indústria",
    ufOrigem: "MG",
    cidadeOrigem: "Belo Horizonte / CD Cuiabá - MT",
    abrangencia: "Nacional & Hub MT",
    slaDiasPadraoTangara: 3,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento 30 dias Carteira Siderúrgica",
    descontoVolumePctMax: 14,
    fatorPrecoRelativo: 0.88,
    ativo: true,
    statusConexao: "online_api",
    descricaoServico: "Perfilados de aço laminados para vigas, treliças pré-moldadas, mourões e arames recozidos.",
  },
  {
    id: "loc-fab-tigre",
    codigo: "TIGRE_TUBOS",
    nome: "Tigre Tubos e Conexões (Venda Direta Engenharia)",
    categoria: "fabricante_direto",
    categoriaRotulo: "Fabricante Direto Indústria",
    ufOrigem: "SC",
    cidadeOrigem: "Joinville / CD Rio Claro - SP",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 4,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento 30 dias PJ",
    descontoVolumePctMax: 13,
    fatorPrecoRelativo: 0.89,
    ativo: true,
    statusConexao: "online_api",
    descricaoServico:
      "Tubulações soldáveis para água fria e quente (PPR/CPVC), conexões de esgoto série reforçada e ralos sifonados.",
  },
  {
    id: "loc-fab-amanco",
    codigo: "AMANCO_WAVIN_DIRETO",
    nome: "Amanco Wavin Tubos e Conexões Direto",
    categoria: "fabricante_direto",
    categoriaRotulo: "Fabricante Direto Indústria",
    ufOrigem: "SP",
    cidadeOrigem: "Sumaré - SP",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 4,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento 28/35 dias",
    descontoVolumePctMax: 14,
    fatorPrecoRelativo: 0.86,
    ativo: true,
    statusConexao: "online_api",
    descricaoServico:
      "Sistemas prediais de água fria, esgoto silencioso Silentium, caixas sifonadas e sistemas de irrigação.",
  },
  {
    id: "loc-fab-suvinil",
    codigo: "SUVINIL_BASF_DIRETO",
    nome: "Suvinil / BASF Tintas Venda Direta Construtoras",
    categoria: "fabricante_direto",
    categoriaRotulo: "Fabricante Direto Indústria",
    ufOrigem: "SP",
    cidadeOrigem: "São Bernardo do Campo - SP",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 4,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento 30 dias Indústria",
    descontoVolumePctMax: 15,
    fatorPrecoRelativo: 0.87,
    ativo: true,
    statusConexao: "online_api",
    descricaoServico:
      "Látex acrílico fosco, semi-brilho, texturas rústicas, massas corridas em barrica e seladores acrílicos.",
  },
  {
    id: "loc-fab-coral",
    codigo: "CORAL_AKZONOBEL",
    nome: "Tintas Coral (AkzoNobel Brasil Direto)",
    categoria: "fabricante_direto",
    categoriaRotulo: "Fabricante Direto Indústria",
    ufOrigem: "SP",
    cidadeOrigem: "Mauá - SP",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 4,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento 28 dias",
    descontoVolumePctMax: 14,
    fatorPrecoRelativo: 0.88,
    ativo: true,
    statusConexao: "online_api",
    descricaoServico:
      "Linha Rende Muito, Decora Seda, esmaltes sintéticos base água e impermeabilizantes elastoméricos.",
  },
  {
    id: "loc-fab-saintgobain",
    codigo: "SAINT_GOBAIN_BRASILIT",
    nome: "Saint-Gobain (Brasilit, Quartzolit, Placo Direto)",
    categoria: "fabricante_direto",
    categoriaRotulo: "Fabricante Direto Indústria",
    ufOrigem: "SP",
    cidadeOrigem: "Jandira / CD Cuiabá - MT",
    abrangencia: "Nacional & MT",
    slaDiasPadraoTangara: 3,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento 30 dias",
    descontoVolumePctMax: 16,
    fatorPrecoRelativo: 0.86,
    ativo: true,
    statusConexao: "online_api",
    descricaoServico:
      "Argamassas colantes AC-I, AC-II e AC-III Quartzolit, telhas de fibrocimento Brasilit e drywall Placo.",
  },
  {
    id: "loc-fab-prysmian",
    codigo: "PRYSMIAN_CABOS_DIRETO",
    nome: "Prysmian Group Cabos Elétricos (Venda Fábrica)",
    categoria: "fabricante_direto",
    categoriaRotulo: "Fabricante Direto Indústria",
    ufOrigem: "SP",
    cidadeOrigem: "Sorocaba - SP",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 4,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento 30/60 dias",
    descontoVolumePctMax: 15,
    fatorPrecoRelativo: 0.87,
    ativo: true,
    statusConexao: "online_api",
    descricaoServico:
      "Cabos elétricos de cobre 750V Superastic, cabos atóxicos Afumex, cabos de média tensão e barramentos.",
  },

  // 3. Redes Regionais de Mato Grosso & Tangará da Serra (9)
  {
    id: "loc-reg-todimo",
    codigo: "TODIMO_MATERIAIS_MT",
    nome: "Todimo Materiais de Construção (Rede MT)",
    categoria: "regional_mt",
    categoriaRotulo: "Rede Regional MT",
    ufOrigem: "MT",
    cidadeOrigem: "Tangará da Serra - MT (Filial Av. Brasil)",
    abrangencia: "Mato Grosso & Tangará da Serra",
    slaDiasPadraoTangara: 1,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento 28 dias Carteira Construtora MT",
    descontoVolumePctMax: 12,
    fatorPrecoRelativo: 0.94,
    ativo: true,
    statusConexao: "online_api",
    descricaoServico:
      "Estoque local em Tangará da Serra com entrega imediata em até 24h em canteiro, faturamento faturado direto.",
  },
  {
    id: "loc-reg-castelo",
    codigo: "CASTELO_MATERIAIS_MT",
    nome: "Castelo Materiais para Construção (Cuiabá/VG)",
    categoria: "regional_mt",
    categoriaRotulo: "Rede Regional MT",
    ufOrigem: "MT",
    cidadeOrigem: "Cuiabá / Várzea Grande - MT",
    abrangencia: "Mato Grosso",
    slaDiasPadraoTangara: 2,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Boleto Faturado 21/28 dias",
    descontoVolumePctMax: 10,
    fatorPrecoRelativo: 0.93,
    ativo: true,
    statusConexao: "portal_b2b",
    descricaoServico: "Distribuidor mato-grossense com grande volume em ferro, conexões, cimentos e acabamentos.",
  },
  {
    id: "loc-reg-bigolin",
    codigo: "BIGOLIN_MATERIAIS_MT",
    nome: "Bigolin Materiais de Construção (Rede MT)",
    categoria: "regional_mt",
    categoriaRotulo: "Rede Regional MT",
    ufOrigem: "MT",
    cidadeOrigem: "Cuiabá - MT",
    abrangencia: "Mato Grosso",
    slaDiasPadraoTangara: 2,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento 30 dias",
    descontoVolumePctMax: 11,
    fatorPrecoRelativo: 0.94,
    ativo: true,
    statusConexao: "portal_b2b",
    descricaoServico: "Referência em louças sanitárias Deca/Incepa, torneiras Docol e revestimentos cerâmicos no MT.",
  },
  {
    id: "loc-reg-beirario",
    codigo: "BEIRA_RIO_CONSTRUCAO",
    nome: "Beira Rio Materiais para Construção (Rede MT)",
    categoria: "regional_mt",
    categoriaRotulo: "Rede Regional MT",
    ufOrigem: "MT",
    cidadeOrigem: "Cuiabá & Rondonópolis - MT",
    abrangencia: "Mato Grosso",
    slaDiasPadraoTangara: 2,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento 28 dias",
    descontoVolumePctMax: 10,
    fatorPrecoRelativo: 0.94,
    ativo: true,
    statusConexao: "portal_b2b",
    descricaoServico: "Rede atacadista do Centro-Oeste com frotas de caminhões dedicadas para o interior do estado.",
  },
  {
    id: "loc-reg-fortatacadista",
    codigo: "FORT_ATACADISTA_MT",
    nome: "Comper / Fort Atacadista MT (Utilidades & Infra)",
    categoria: "regional_mt",
    categoriaRotulo: "Rede Regional MT",
    ufOrigem: "MT",
    cidadeOrigem: "Cuiabá - MT",
    abrangencia: "Mato Grosso",
    slaDiasPadraoTangara: 2,
    tipoFretePadrao: "FOB",
    condicaoPagamentoPadrao: "Cartão Vuon Card / Pix à vista",
    descontoVolumePctMax: 8,
    fatorPrecoRelativo: 0.96,
    ativo: true,
    statusConexao: "catalogo_sincronizado",
    descricaoServico:
      "Suprimentos operacionais de canteiro, descartáveis, limpeza pesada, água mineral e logística humana.",
  },
  {
    id: "loc-reg-aco-tangara",
    codigo: "ACO_TANGARA_MT",
    nome: "Aço Tangará / Distribuidora de Ferro & Aço MT",
    categoria: "regional_mt",
    categoriaRotulo: "Rede Regional MT",
    ufOrigem: "MT",
    cidadeOrigem: "Tangará da Serra - MT (Distrito Industrial)",
    abrangencia: "Polo Tangará da Serra - MT",
    slaDiasPadraoTangara: 1,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Boleto Faturado 28 dias",
    descontoVolumePctMax: 12,
    fatorPrecoRelativo: 0.92,
    ativo: true,
    statusConexao: "online_api",
    descricaoServico:
      "Corte e dobra local de ferragens estruturais, vigas armadas, sapatas, estribos e telas eletrossoldadas.",
  },
  {
    id: "loc-reg-usina-parecis",
    codigo: "USINA_PARECIS_CONCRETO",
    nome: "Usina Regional Parecis de Concreto & Agregados",
    categoria: "regional_mt",
    categoriaRotulo: "Rede Regional MT",
    ufOrigem: "MT",
    cidadeOrigem: "Tangará da Serra - MT (MT-358 Km 7)",
    abrangencia: "Polo Tangará da Serra - MT",
    slaDiasPadraoTangara: 1,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Medição Semanal com Faturamento 10 dias",
    descontoVolumePctMax: 11,
    fatorPrecoRelativo: 0.91,
    ativo: true,
    statusConexao: "online_api",
    descricaoServico:
      "Concreto usinado bombeável (FCK 20 a 40 MPa), brita graduada, areia lavada média e fina com laudo tecnológico.",
  },
  {
    id: "loc-reg-madeireira-guapore",
    codigo: "MADEIREIRA_GUAPORE_MT",
    nome: "Madeireira & Formas Guaporé (Tangará da Serra)",
    categoria: "regional_mt",
    categoriaRotulo: "Rede Regional MT",
    ufOrigem: "MT",
    cidadeOrigem: "Tangará da Serra - MT (Av. Brasil)",
    abrangencia: "Polo Tangará da Serra - MT",
    slaDiasPadraoTangara: 1,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento 30 dias com desconto antecipado",
    descontoVolumePctMax: 10,
    fatorPrecoRelativo: 0.93,
    ativo: true,
    statusConexao: "portal_b2b",
    descricaoServico:
      "Madeiramento legalizado com DOF/Sema-MT para caixaria, pontaletes de eucalipto tratado e compensados resinados.",
  },
  {
    id: "loc-reg-tintas-tangara",
    codigo: "TINTAS_TANGARA_MT",
    nome: "Casa das Tintas & Tintometria Tangará",
    categoria: "regional_mt",
    categoriaRotulo: "Rede Regional MT",
    ufOrigem: "MT",
    cidadeOrigem: "Tangará da Serra - MT (Centro)",
    abrangencia: "Polo Tangará da Serra - MT",
    slaDiasPadraoTangara: 1,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento 28 dias",
    descontoVolumePctMax: 9,
    fatorPrecoRelativo: 0.95,
    ativo: true,
    statusConexao: "portal_b2b",
    descricaoServico:
      "Sistema tintométrico computadorizado local Suvinil e Coral com entrega imediata em até 4 horas no canteiro.",
  },

  // 4. Bases Governamentais Oficiais (3)
  {
    id: "loc-gov-sinapi",
    codigo: "SINAPI_CAIXA_IBGE",
    nome: "SINAPI - Sistema Nacional de Pesquisa de Custos da Construção (Caixa/IBGE)",
    categoria: "governamental_oficial",
    categoriaRotulo: "Base Governamental Oficial",
    ufOrigem: "BR",
    cidadeOrigem: "Brasília - DF (27 UFs do Brasil)",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 0,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Tabela Oficial de Engenharia Legal e Contratos Públicos",
    descontoVolumePctMax: 0,
    fatorPrecoRelativo: 1.0,
    ativo: true,
    statusConexao: "base_oficial",
    descricaoServico:
      "Base de custos oficial da Lei Federal 14.133/2021 e Decreto 7.983/2013 com medianas do IBGE para as 27 capitais.",
  },
  {
    id: "loc-gov-sicro",
    codigo: "SICRO_DNIT",
    nome: "SICRO - Sistema de Custos Rodoviários e Infraestrutura (DNIT)",
    categoria: "governamental_oficial",
    categoriaRotulo: "Base Governamental Oficial",
    ufOrigem: "BR",
    cidadeOrigem: "Brasília - DF",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 0,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Tabela Oficial Federal de Infraestrutura e Terraplenagem",
    descontoVolumePctMax: 0,
    fatorPrecoRelativo: 0.99,
    ativo: true,
    statusConexao: "base_oficial",
    descricaoServico:
      "Referencial de custos do DNIT para obras rodoviárias, pavimentação asfáltica, drenagem profunda e pontes.",
  },
  {
    id: "loc-gov-pncp",
    codigo: "PNCP_COMPRASNET",
    nome: "PNCP - Portal Nacional de Contratações Públicas (Banco de Preços)",
    categoria: "governamental_oficial",
    categoriaRotulo: "Base Governamental Oficial",
    ufOrigem: "BR",
    cidadeOrigem: "Brasília - DF",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 0,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Atas de Registro de Preços e Pregões Eletrônicos Homologados",
    descontoVolumePctMax: 5,
    fatorPrecoRelativo: 0.94,
    ativo: true,
    statusConexao: "base_oficial",
    descricaoServico:
      "Média ponderada de preços praticados em licitações públicas homologadas em Mato Grosso e âmbito federal.",
  },
];

// =========================================================================
// MATRIZ LOGÍSTICA DE CIDADES DE MATO GROSSO E HUB NACIONAL
// =========================================================================

export interface InfoDistanciaLocalidadeFront {
  cidade: string;
  uf: string;
  poloRegional: string;
  distanciaKmHubTangara: number;
  distanciaKmHubCuiaba: number;
  distanciaKmHubSaoPaulo: number;
  tempoTransitoHorasTangara: number;
  tempoTransitoHorasCuiaba: number;
  aliquotaInternaIcmsPct: number;
  fatorDificuldadeAcesso: number;
  veiculoRecomendadoAcesso: string;
}

export const CIDADES_MT_FRONT: Record<string, InfoDistanciaLocalidadeFront> = {
  "tangara da serra": {
    cidade: "Tangará da Serra",
    uf: "MT",
    poloRegional: "Polo Tangará da Serra (Sede Guimarães Construtora)",
    distanciaKmHubTangara: 0,
    distanciaKmHubCuiaba: 240,
    distanciaKmHubSaoPaulo: 1840,
    tempoTransitoHorasTangara: 0.5,
    tempoTransitoHorasCuiaba: 3.5,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.0,
    veiculoRecomendadoAcesso: "Todos (Carreta, Truck, Toco, VUC)",
  },
  cuiaba: {
    cidade: "Cuiabá",
    uf: "MT",
    poloRegional: "Polo Metropolitano / Capital MT",
    distanciaKmHubTangara: 240,
    distanciaKmHubCuiaba: 0,
    distanciaKmHubSaoPaulo: 1600,
    tempoTransitoHorasTangara: 3.5,
    tempoTransitoHorasCuiaba: 0.5,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.0,
    veiculoRecomendadoAcesso: "Todos (Carreta, Truck, Toco, VUC)",
  },
  "varzea grande": {
    cidade: "Várzea Grande",
    uf: "MT",
    poloRegional: "Polo Metropolitano & Hub Logístico MT",
    distanciaKmHubTangara: 235,
    distanciaKmHubCuiaba: 10,
    distanciaKmHubSaoPaulo: 1610,
    tempoTransitoHorasTangara: 3.4,
    tempoTransitoHorasCuiaba: 0.3,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.0,
    veiculoRecomendadoAcesso: "Todos (Carreta, Truck, Toco, VUC)",
  },
  rondonopolis: {
    cidade: "Rondonópolis",
    uf: "MT",
    poloRegional: "Polo Sul / Terminal Ferroviário Malha Paulista",
    distanciaKmHubTangara: 450,
    distanciaKmHubCuiaba: 210,
    distanciaKmHubSaoPaulo: 1390,
    tempoTransitoHorasTangara: 6.5,
    tempoTransitoHorasCuiaba: 3.0,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.0,
    veiculoRecomendadoAcesso: "Todos (Bitrem, Carreta, Truck, Toco)",
  },
  sinop: {
    cidade: "Sinop",
    uf: "MT",
    poloRegional: "Polo Nortão BR-163 / Capital do Norte",
    distanciaKmHubTangara: 480,
    distanciaKmHubCuiaba: 480,
    distanciaKmHubSaoPaulo: 2080,
    tempoTransitoHorasTangara: 7.0,
    tempoTransitoHorasCuiaba: 7.0,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.0,
    veiculoRecomendadoAcesso: "Todos (Bitrem, Carreta, Truck)",
  },
  sorriso: {
    cidade: "Sorriso",
    uf: "MT",
    poloRegional: "Polo Médio-Norte BR-163 / Capital do Agro",
    distanciaKmHubTangara: 420,
    distanciaKmHubCuiaba: 400,
    distanciaKmHubSaoPaulo: 2000,
    tempoTransitoHorasTangara: 6.0,
    tempoTransitoHorasCuiaba: 5.8,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.0,
    veiculoRecomendadoAcesso: "Todos (Bitrem, Carreta, Truck)",
  },
  "lucas do rio verde": {
    cidade: "Lucas do Rio Verde",
    uf: "MT",
    poloRegional: "Polo Médio-Norte BR-163",
    distanciaKmHubTangara: 360,
    distanciaKmHubCuiaba: 335,
    distanciaKmHubSaoPaulo: 1935,
    tempoTransitoHorasTangara: 5.2,
    tempoTransitoHorasCuiaba: 4.8,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.0,
    veiculoRecomendadoAcesso: "Todos (Bitrem, Carreta, Truck)",
  },
  "nova mutum": {
    cidade: "Nova Mutum",
    uf: "MT",
    poloRegional: "Polo Médio-Norte BR-163",
    distanciaKmHubTangara: 280,
    distanciaKmHubCuiaba: 250,
    distanciaKmHubSaoPaulo: 1850,
    tempoTransitoHorasTangara: 4.0,
    tempoTransitoHorasCuiaba: 3.5,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.0,
    veiculoRecomendadoAcesso: "Todos (Bitrem, Carreta, Truck)",
  },
  "campo novo do parecis": {
    cidade: "Campo Novo do Parecis",
    uf: "MT",
    poloRegional: "Polo Chapada dos Parecis (MT-358)",
    distanciaKmHubTangara: 150,
    distanciaKmHubCuiaba: 390,
    distanciaKmHubSaoPaulo: 1990,
    tempoTransitoHorasTangara: 2.2,
    tempoTransitoHorasCuiaba: 5.5,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.0,
    veiculoRecomendadoAcesso: "Todos (Carreta, Truck, Toco)",
  },
  sapezal: {
    cidade: "Sapezal",
    uf: "MT",
    poloRegional: "Polo Chapada dos Parecis (MT-235)",
    distanciaKmHubTangara: 250,
    distanciaKmHubCuiaba: 490,
    distanciaKmHubSaoPaulo: 2090,
    tempoTransitoHorasTangara: 3.8,
    tempoTransitoHorasCuiaba: 7.0,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.05,
    veiculoRecomendadoAcesso: "Carreta, Truck, Toco",
  },
  brasnorte: {
    cidade: "Brasnorte",
    uf: "MT",
    poloRegional: "Polo Parecis / Noroeste MT",
    distanciaKmHubTangara: 220,
    distanciaKmHubCuiaba: 460,
    distanciaKmHubSaoPaulo: 2060,
    tempoTransitoHorasTangara: 3.4,
    tempoTransitoHorasCuiaba: 6.5,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.05,
    veiculoRecomendadoAcesso: "Carreta, Truck, Toco",
  },
  "barra do bugres": {
    cidade: "Barra do Bugres",
    uf: "MT",
    poloRegional: "Polo Médio-Norte (MT-343)",
    distanciaKmHubTangara: 75,
    distanciaKmHubCuiaba: 165,
    distanciaKmHubSaoPaulo: 1765,
    tempoTransitoHorasTangara: 1.1,
    tempoTransitoHorasCuiaba: 2.3,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.0,
    veiculoRecomendadoAcesso: "Todos (Carreta, Truck, Toco, VUC)",
  },
  "nova olimpia": {
    cidade: "Nova Olímpia",
    uf: "MT",
    poloRegional: "Polo Tangará da Serra (MT-358)",
    distanciaKmHubTangara: 45,
    distanciaKmHubCuiaba: 205,
    distanciaKmHubSaoPaulo: 1805,
    tempoTransitoHorasTangara: 0.6,
    tempoTransitoHorasCuiaba: 2.8,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.0,
    veiculoRecomendadoAcesso: "Todos (Carreta, Truck, Toco, VUC)",
  },
  denise: {
    cidade: "Denise",
    uf: "MT",
    poloRegional: "Polo Tangará da Serra (MT-343)",
    distanciaKmHubTangara: 65,
    distanciaKmHubCuiaba: 210,
    distanciaKmHubSaoPaulo: 1810,
    tempoTransitoHorasTangara: 1.0,
    tempoTransitoHorasCuiaba: 3.0,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.0,
    veiculoRecomendadoAcesso: "Todos (Carreta, Truck, Toco, VUC)",
  },
  arenapolis: {
    cidade: "Arenápolis",
    uf: "MT",
    poloRegional: "Polo Arenápolis / Médio-Norte",
    distanciaKmHubTangara: 95,
    distanciaKmHubCuiaba: 235,
    distanciaKmHubSaoPaulo: 1835,
    tempoTransitoHorasTangara: 1.5,
    tempoTransitoHorasCuiaba: 3.4,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.0,
    veiculoRecomendadoAcesso: "Todos (Carreta, Truck, Toco, VUC)",
  },
  diamantino: {
    cidade: "Diamantino",
    uf: "MT",
    poloRegional: "Polo Diamantino / Médio-Norte",
    distanciaKmHubTangara: 130,
    distanciaKmHubCuiaba: 180,
    distanciaKmHubSaoPaulo: 1780,
    tempoTransitoHorasTangara: 2.0,
    tempoTransitoHorasCuiaba: 2.5,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.0,
    veiculoRecomendadoAcesso: "Todos (Carreta, Truck, Toco, VUC)",
  },
  nobres: {
    cidade: "Nobres",
    uf: "MT",
    poloRegional: "Polo Cimenteiro Nobres (Fábrica Votorantim)",
    distanciaKmHubTangara: 180,
    distanciaKmHubCuiaba: 120,
    distanciaKmHubSaoPaulo: 1720,
    tempoTransitoHorasTangara: 2.6,
    tempoTransitoHorasCuiaba: 1.8,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.0,
    veiculoRecomendadoAcesso: "Todos (Carreta, Truck, Toco, VUC)",
  },
  caceres: {
    cidade: "Cáceres",
    uf: "MT",
    poloRegional: "Polo Pantanal / Sudoeste MT (BR-070)",
    distanciaKmHubTangara: 215,
    distanciaKmHubCuiaba: 220,
    distanciaKmHubSaoPaulo: 1820,
    tempoTransitoHorasTangara: 3.2,
    tempoTransitoHorasCuiaba: 3.2,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.0,
    veiculoRecomendadoAcesso: "Todos (Carreta, Truck, Toco, VUC)",
  },
  "pontes e lacerda": {
    cidade: "Pontes e Lacerda",
    uf: "MT",
    poloRegional: "Polo Vale do Guaporé / Oeste MT (BR-174)",
    distanciaKmHubTangara: 310,
    distanciaKmHubCuiaba: 450,
    distanciaKmHubSaoPaulo: 2050,
    tempoTransitoHorasTangara: 4.5,
    tempoTransitoHorasCuiaba: 6.5,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.05,
    veiculoRecomendadoAcesso: "Carreta, Truck, Toco",
  },
  "primavera do leste": {
    cidade: "Primavera do Leste",
    uf: "MT",
    poloRegional: "Polo Sudeste MT / BR-070",
    distanciaKmHubTangara: 470,
    distanciaKmHubCuiaba: 230,
    distanciaKmHubSaoPaulo: 1370,
    tempoTransitoHorasTangara: 6.8,
    tempoTransitoHorasCuiaba: 3.2,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.0,
    veiculoRecomendadoAcesso: "Todos (Carreta, Truck, Toco)",
  },
  "campo verde": {
    cidade: "Campo Verde",
    uf: "MT",
    poloRegional: "Polo Sul MT / BR-070",
    distanciaKmHubTangara: 380,
    distanciaKmHubCuiaba: 140,
    distanciaKmHubSaoPaulo: 1460,
    tempoTransitoHorasTangara: 5.5,
    tempoTransitoHorasCuiaba: 2.0,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.0,
    veiculoRecomendadoAcesso: "Todos (Carreta, Truck, Toco)",
  },
  juina: {
    cidade: "Juína",
    uf: "MT",
    poloRegional: "Polo Noroeste MT (MT-170)",
    distanciaKmHubTangara: 480,
    distanciaKmHubCuiaba: 720,
    distanciaKmHubSaoPaulo: 2320,
    tempoTransitoHorasTangara: 7.2,
    tempoTransitoHorasCuiaba: 10.5,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.1,
    veiculoRecomendadoAcesso: "Carreta, Truck reforçado",
  },
  "alta floresta": {
    cidade: "Alta Floresta",
    uf: "MT",
    poloRegional: "Polo Extremo Norte MT (MT-208 / BR-163)",
    distanciaKmHubTangara: 750,
    distanciaKmHubCuiaba: 790,
    distanciaKmHubSaoPaulo: 2390,
    tempoTransitoHorasTangara: 11.0,
    tempoTransitoHorasCuiaba: 11.5,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.1,
    veiculoRecomendadoAcesso: "Carreta, Truck reforçado",
  },
  "barra do garcas": {
    cidade: "Barra do Garças",
    uf: "MT",
    poloRegional: "Polo Vale do Araguaia / Leste MT (BR-070)",
    distanciaKmHubTangara: 720,
    distanciaKmHubCuiaba: 510,
    distanciaKmHubSaoPaulo: 1250,
    tempoTransitoHorasTangara: 10.0,
    tempoTransitoHorasCuiaba: 7.0,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.0,
    veiculoRecomendadoAcesso: "Todos (Carreta, Truck, Toco)",
  },
};

function normalizarChaveCidadeFront(cidade: string): string {
  return cidade
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

export function obterInfoDistanciaLocalidadeFront(cidade: string, uf = "MT"): InfoDistanciaLocalidadeFront {
  const chave = normalizarChaveCidadeFront(cidade);
  const encontrada = CIDADES_MT_FRONT[chave];
  if (encontrada && (!uf || uf.toUpperCase() === "MT")) {
    return encontrada;
  }

  const ufUpper = (uf || "MT").toUpperCase();
  if (ufUpper === "MT") {
    return {
      cidade,
      uf: "MT",
      poloRegional: `Mato Grosso Regional (${cidade})`,
      distanciaKmHubTangara: 320,
      distanciaKmHubCuiaba: 320,
      distanciaKmHubSaoPaulo: 1920,
      tempoTransitoHorasTangara: 4.8,
      tempoTransitoHorasCuiaba: 4.8,
      aliquotaInternaIcmsPct: 17,
      fatorDificuldadeAcesso: 1.05,
      veiculoRecomendadoAcesso: "Carreta, Truck, Toco",
    };
  }

  // Cidades de outros estados do Brasil
  let distSp = 100;
  let distCgb = 1600;
  let distTga = 1840;
  let icms = 18;

  if (ufUpper === "SP") {
    distSp = 50;
    distCgb = 1600;
    distTga = 1840;
    icms = 18;
  } else if (ufUpper === "GO" || ufUpper === "DF") {
    distSp = 900;
    distCgb = 930;
    distTga = 1170;
    icms = 17;
  } else if (ufUpper === "PR" || ufUpper === "SC" || ufUpper === "RS") {
    distSp = 450;
    distCgb = 1750;
    distTga = 1990;
    icms = 18;
  } else if (ufUpper === "MG" || ufUpper === "RJ") {
    distSp = 500;
    distCgb = 1550;
    distTga = 1790;
    icms = 18;
  } else if (ufUpper === "MS") {
    distSp = 1000;
    distCgb = 700;
    distTga = 940;
    icms = 17;
  } else {
    distSp = 2200;
    distCgb = 2000;
    distTga = 2240;
    icms = 18;
  }

  return {
    cidade,
    uf: ufUpper,
    poloRegional: `Polo Nacional (${cidade} - ${ufUpper})`,
    distanciaKmHubTangara: distTga,
    distanciaKmHubCuiaba: distCgb,
    distanciaKmHubSaoPaulo: distSp,
    tempoTransitoHorasTangara: Math.round((distTga / 70) * 10) / 10,
    tempoTransitoHorasCuiaba: Math.round((distCgb / 70) * 10) / 10,
    aliquotaInternaIcmsPct: icms,
    fatorDificuldadeAcesso: 1.0,
    veiculoRecomendadoAcesso: "Carreta Rodoviária, Truck",
  };
}

// Cesta Padrão de Amostra de Obras
export const CESTA_BASE_ITENS: ItemCotacaoBase[] = [
  {
    itemId: "item-1",
    codigo: "SINAPI-1111",
    descricao: "Cimento Portland CP II-Z-32 saco 50kg (Votoran / Itaú)",
    categoria: "Cimento e Cal",
    unidade: "sc 50kg",
    quantidade: 150,
    precoReferenciaSinapiCentavos: 3890,
    pesoKgPorUnidade: 50,
    ncm: "2523.29.00",
    marcaSolicitada: "Votoran / Itaú / Ciplan",
    modeloSolicitado: "CP II-Z-32 (Saco 50kg)",
    normaTecnica: "ABNT NBR 16697 · PBQP-H A",
  },
  {
    itemId: "item-2",
    codigo: "SINAPI-0032",
    descricao: "Aço CA-50 nervurado 10.0mm (3/8 pol) barra 12m (Gerdau / ArcelorMittal)",
    categoria: "Aço e Ferragens",
    unidade: "barra 12m",
    quantidade: 120,
    precoReferenciaSinapiCentavos: 5240,
    pesoKgPorUnidade: 7.4,
    ncm: "7214.20.00",
    marcaSolicitada: "Gerdau / ArcelorMittal",
    modeloSolicitado: "CA-50 Nervurado 10.0mm Barra 12m",
    normaTecnica: "ABNT NBR 7480 · PBQP-H A",
  },
  {
    itemId: "item-3",
    codigo: "SINAPI-9850",
    descricao: "Tubo PVC Soldável 25mm barra 6m para água fria (Tigre / Amanco)",
    categoria: "Hidráulica",
    unidade: "barra 6m",
    quantidade: 45,
    precoReferenciaSinapiCentavos: 2190,
    pesoKgPorUnidade: 1.8,
    ncm: "3917.23.00",
    marcaSolicitada: "Tigre / Amanco Wavin",
    modeloSolicitado: "PVC Soldável 25mm Classe 15 (Barra 6m)",
    normaTecnica: "ABNT NBR 5648",
  },
  {
    itemId: "item-4",
    codigo: "SINAPI-0912",
    descricao: "Cabo de cobre flexível 2,5mm² 750V antichama rolo 100m (Prysmian / Sil / Cobrecom)",
    categoria: "Elétrica",
    unidade: "rolo 100m",
    quantidade: 8,
    precoReferenciaSinapiCentavos: 21500,
    pesoKgPorUnidade: 3.2,
    ncm: "8544.49.00",
    marcaSolicitada: "Prysmian Superastic / Sil / Cobrecom",
    modeloSolicitado: "Cabo Flexível 2,5mm² 750V (Rolo 100m)",
    normaTecnica: "ABNT NBR NM 247-3",
  },
  {
    itemId: "item-5",
    codigo: "SINAPI-8820",
    descricao: "Tinta Acrílica Fosca Lavável Premium 18L Branco Neve (Suvinil / Coral)",
    categoria: "Pintura e Tintometria",
    unidade: "lata 18L",
    quantidade: 12,
    precoReferenciaSinapiCentavos: 41900,
    pesoKgPorUnidade: 25.0,
    ncm: "3209.10.10",
    marcaSolicitada: "Suvinil / Coral / Sherwin-Williams",
    modeloSolicitado: "Acrílica Fosca Lavável Premium 18L Branco Neve",
    normaTecnica: "ABNT NBR 15079 · PBQP-H A",
  },
];

// =========================================================================
// ESTRUTURA DAS 6 SUGESTÕES ESTRATÉGICAS INTELIGENTES GUIMARÃES
// =========================================================================

export interface SugestaoInteligenteFront {
  id: string;
  tipo:
    | "menor_tco"
    | "menor_prazo"
    | "pacote_consolidado"
    | "fabricante_direto"
    | "otimizacao_tributaria"
    | "substituicao_tecnica";
  titulo: string;
  categoriaRotulo: string;
  destaqueBadge: string;
  corDestaque: string;
  descricao: string;
  valorEstimadoCentavos: number;
  economiaEstimadaCentavos: number;
  economiaEstimadaPct: number;
  prazoSlaMedioDias: number;
  fornecedoresIndicados: string[];
  justificativaTecnica: string;
  vantagemCompetitiva: string;
  acaoRecomendada: string;
}

/**
 * Recalcula dinamicamente os itens, propostas, fretes, DIFAL e créditos RTC
 * Sempre busca em 3 a 5 locais homologados para cada item, respeitando
 * a cidade da obra (distâncias, prazos e impostos SEFAZ-MT) e marcas/modelos solicitados.
 */
export function recalcularCestaParaLocalidade(
  cidade: string,
  uf = "MT",
  politica: "melhor_score" | "menor_preco" | "menor_prazo" | "fabricante_direto" | "regional_mt" = "melhor_score",
  itensBaseCustomizados: ItemCotacaoBase[] = CESTA_BASE_ITENS,
  filtroMarca = "todas",
): ItemCotacaoVisual[] {
  const info = obterInfoDistanciaLocalidadeFront(cidade, uf);
  const distTangara = info.distanciaKmHubTangara;
  const distCuiaba = info.distanciaKmHubCuiaba;
  const distSp = info.distanciaKmHubSaoPaulo;
  const eMatoGrosso = info.uf === "MT";

  return itensBaseCustomizados.map((base) => {
    const totalRefSinapi = base.precoReferenciaSinapiCentavos * base.quantidade;
    const pesoTotalItem = (base.pesoKgPorUnidade || 10) * base.quantidade;
    const descLower = base.descricao.toLowerCase();
    const catLower = base.categoria.toLowerCase();

    const propostas: PropostaVisual[] = [];

    // Helper para gerar proposta consistente
    const criarProposta = (p: {
      localId: string;
      localCodigo: string;
      localNome: string;
      localCategoria: string;
      ufOrigem: string;
      cidadeOrigem: string;
      abrangencia: string;
      marcaCotada: string;
      modeloSolicitado: string;
      fatorPreco: number;
      distanciaKm: number;
      freteCustomizadoCentavos?: number;
      difalIsento?: boolean;
      slaDias: number;
      tipoFrete: "CIF" | "FOB";
      condicaoPagamento: string;
      observacoes: string;
      veiculo?: string;
    }): PropostaVisual => {
      const precoUnit = Math.round(base.precoReferenciaSinapiCentavos * p.fatorPreco);
      const precoTot = precoUnit * base.quantidade;

      // Regra Tributária DIFAL SEFAZ-MT:
      // Se a obra for em MT e a origem NÃO for MT => Incide DIFAL de 10% (17% interno MT - 7% interestadual)
      const eInterestadual = eMatoGrosso && p.ufOrigem !== "MT" && !p.difalIsento;
      const difalAliquota = eInterestadual ? 10 : 0;
      const difalValor = eInterestadual ? Math.round(precoTot * 0.1) : 0;

      // Frete Rodoviário ANTT proporcional a km e peso
      let frete = 0;
      if (p.freteCustomizadoCentavos !== undefined) {
        frete = p.freteCustomizadoCentavos;
      } else if (p.tipoFrete === "FOB") {
        if (p.ufOrigem === "MT") {
          frete = p.distanciaKm <= 40 ? 0 : Math.round(p.distanciaKm * 0.12 * Math.max(15, pesoTotalItem / 25));
        } else {
          frete = Math.round(p.distanciaKm * 0.16 * Math.max(25, pesoTotalItem / 15));
        }
      } else {
        // CIF: frete embutido se na mesma cidade/polo, ou taxa logística se distante
        if (p.ufOrigem === "MT") {
          frete = p.distanciaKm <= 80 ? 0 : Math.round(p.distanciaKm * 0.08 * Math.max(10, pesoTotalItem / 30));
        } else {
          // CIF Interestadual para insumos pesados tem rateio logístico
          frete = pesoTotalItem > 1000 ? Math.round(p.distanciaKm * 0.1 * (pesoTotalItem / 100)) : 0;
        }
      }

      const custoTotal = precoTot + frete + difalValor;
      const difSinapi = Math.round(((custoTotal - totalRefSinapi) / (totalRefSinapi || 1)) * 1000) / 10;

      // Créditos Reforma Tributária RTC (Art. 295 LC 214/2025: CBS 0,9% + IBS 0,1% = 1%)
      const credCbs = Math.round(precoTot * 0.009);
      const credIbs = Math.round(precoTot * 0.001);
      const credTot = credCbs + credIbs;

      // Score Guimarães Construtora (0 a 100)
      const penalidadeDifal = difalValor > 0 ? 4 : 0;
      const score = Math.min(100, Math.max(60, Math.round(96 - difSinapi * 0.5 - p.slaDias * 2 - penalidadeDifal)));

      return {
        localId: p.localId,
        localCodigo: p.localCodigo,
        localNome: p.localNome,
        localCategoria: p.localCategoria,
        ufOrigem: p.ufOrigem,
        cidadeOrigem: p.cidadeOrigem,
        abrangencia: p.abrangencia,
        distanciaKmAteCanteiro: p.distanciaKm,
        tipoVeiculoSugerido: p.veiculo || info.veiculoRecomendadoAcesso,
        conformidadePbqph: "PBQP-H Nível A · Homologado ABNT",
        modeloSolicitado: p.modeloSolicitado,
        precoUnitarioLiquidoCentavos: precoUnit,
        precoTotalCentavos: precoTot,
        freteTotalCentavos: frete,
        custoTotalEntregueCentavos: custoTotal,
        difalAliquotaPct: difalAliquota,
        difalValorCentavos: difalValor,
        slaDiasEntrega: p.slaDias,
        tipoFrete: p.tipoFrete,
        condicaoPagamento: p.condicaoPagamento,
        statusDisponibilidade: "em_estoque",
        marcaCotada: p.marcaCotada,
        scoreGuimaraes: score,
        diferencaSinapiPct: difSinapi,
        observacoes: p.observacoes,
        creditoCbsCentavos: credCbs,
        creditoIbsCentavos: credIbs,
        creditoTotalRtcCentavos: credTot,
        custoLiquidoAposCreditosCentavos: custoTotal - credTot,
      };
    };

    // Distância da fábrica de cimento Votorantim em Nobres-MT
    const distNobres = eMatoGrosso ? Math.max(20, Math.abs(distCuiaba - 120)) : distSp;

    // ─────────────────────────────────────────────────────────────────────────────
    // RAMIFICAÇÃO POR FAMÍLIA DE MATERIAL: BUSCA EM 5 LOCAIS HOMOLOGADOS
    // ─────────────────────────────────────────────────────────────────────────────

    if (base.codigo === "SINAPI-1111" || catLower.includes("cimento") || descLower.includes("cimento")) {
      // 1. Votorantim Nobres-MT (Fabricante Direto Indústria)
      propostas.push(
        criarProposta({
          localId: "fab-votorantim-nobres",
          localCodigo: "VOTORANTIM_TODA_OBRA",
          localNome: "Votorantim Cimentos (Loja Toda Obra / Fábrica Nobres-MT)",
          localCategoria: "fabricante_direto",
          ufOrigem: "MT",
          cidadeOrigem: "Nobres - MT",
          abrangencia: "Centro-Oeste / MT",
          marcaCotada: "Votoran Todas as Obras",
          modeloSolicitado: "CP II-Z-32 (Saco 50kg) - NBR 16697",
          fatorPreco: 0.88,
          distanciaKm: distNobres,
          slaDias: distNobres <= 180 ? 1 : 2,
          tipoFrete: "CIF",
          condicaoPagamento: "Faturamento Direto Indústria 28 dias",
          observacoes: `Faturamento direto da fábrica de Nobres/MT para ${info.cidade}/${info.uf}. Sem barreira fiscal SEFAZ-MT (DIFAL = 0%).`,
          veiculo: "Carreta Graneleira / Truck Bitrem",
        }),
      );

      // 2. Ciplan / Itaú Cimentos (Canal Indústria Centro-Oeste)
      propostas.push(
        criarProposta({
          localId: "fab-ciplan-itau",
          localCodigo: "CIPLAN_ITAU_DIRETO",
          localNome: "Ciplan Cimentos (Venda Direta Indústria)",
          localCategoria: "fabricante_direto",
          ufOrigem: "GO",
          cidadeOrigem: "Sobradinho / Polo Centro-Oeste",
          abrangencia: "Centro-Oeste / MT",
          marcaCotada: "Ciplan Itaú",
          modeloSolicitado: "CP II-E-32 (Saco 50kg)",
          fatorPreco: 0.89,
          distanciaKm: Math.max(600, distCuiaba + 700),
          slaDias: 2,
          tipoFrete: "CIF",
          condicaoPagamento: "Faturamento 30 dias Carteira Construtora",
          observacoes: "Cimento com escória de alto forno e certificação PBQP-H A.",
        }),
      );

      // 3. Todimo Materiais de Construção (Rede Regional MT)
      propostas.push(
        criarProposta({
          localId: "reg-todimo-mt",
          localCodigo: "TODIMO_MATERIAIS_MT",
          localNome: "Todimo Materiais de Construção (Rede MT)",
          localCategoria: "regional_mt",
          ufOrigem: "MT",
          cidadeOrigem: "Tangará da Serra / Cuiabá / Polo MT",
          abrangencia: "Polo MT & Regional",
          marcaCotada: "Votoran / Itaú",
          modeloSolicitado: "CP II-F-32 (Saco 50kg)",
          fatorPreco: 0.94,
          distanciaKm: distTangara <= 30 ? 5 : distTangara,
          slaDias: 1,
          tipoFrete: "CIF",
          condicaoPagamento: "Faturamento 28 dias Carteira Construtora MT",
          observacoes: `Estoque regional em MT com entrega rápida imediata no canteiro de ${info.cidade}.`,
        }),
      );

      // 4. Castelo Materiais Tangará / Polo MT (Distribuidor Local MT)
      propostas.push(
        criarProposta({
          localId: "reg-castelo-tangara",
          localCodigo: "CASTELO_MATERIAIS_TANGARA",
          localNome: "Castelo Materiais & Distribuidora Tangará (Polo MT)",
          localCategoria: "regional_mt",
          ufOrigem: "MT",
          cidadeOrigem: "Tangará da Serra - MT",
          abrangencia: "Polo Tangará da Serra & Parecis",
          marcaCotada: "Ciplan / Votoran",
          modeloSolicitado: "CP II-Z-32 (Saco 50kg)",
          fatorPreco: 0.92,
          distanciaKm: distTangara,
          slaDias: distTangara <= 40 ? 1 : 2,
          tipoFrete: "CIF",
          condicaoPagamento: "Boleto Faturado PJ 21 dias",
          observacoes: "Distribuidor com frota própria para descarregamento no canteiro.",
        }),
      );

      // 5. Mercado Livre Oficial (Envio FULL Construção)
      propostas.push(
        criarProposta({
          localId: "mkt-mercadolivre-full",
          localCodigo: "MERCADO_LIVRE_PRO",
          localNome: "Mercado Livre Oficial (Envio FULL Agro/Construção)",
          localCategoria: "marketplace",
          ufOrigem: "SP",
          cidadeOrigem: "Cajamar - SP",
          abrangencia: "Nacional",
          marcaCotada: "Votoran Todas as Obras",
          modeloSolicitado: "CP II-Z-32 (Saco 50kg)",
          fatorPreco: 0.97,
          distanciaKm: distSp,
          freteCustomizadoCentavos: 18000,
          slaDias: 3,
          tipoFrete: "CIF",
          condicaoPagamento: "Mercado Pago PJ / Faturado 30 dias",
          observacoes: "Envio FULL com rastreio rodoviário e retenção SEFAZ-MT calculada.",
        }),
      );
    } else if (
      base.codigo === "SINAPI-0032" ||
      catLower.includes("aço") ||
      descLower.includes("aço") ||
      descLower.includes("ferro")
    ) {
      // 1. Gerdau Comercial de Aços (Venda Direta Construtora)
      propostas.push(
        criarProposta({
          localId: "fab-gerdau-direto",
          localCodigo: "GERDAU_DIRETO",
          localNome: "Gerdau Comercial de Aços (Venda Direta Construtora)",
          localCategoria: "fabricante_direto",
          ufOrigem: "MT",
          cidadeOrigem: "Filial Cuiabá - MT (Matriz SP)",
          abrangencia: "Nacional / Centro-Oeste",
          marcaCotada: "Gerdau CA-50",
          modeloSolicitado: "Nervurado 10.0mm Barra 12m (NBR 7480)",
          fatorPreco: 0.87,
          distanciaKm: distCuiaba <= 30 ? 10 : distCuiaba,
          slaDias: 2,
          tipoFrete: "CIF",
          condicaoPagamento: "Faturamento Indústria 30 dias",
          observacoes: `Fornecimento siderúrgico certificado faturado pela filial MT para entrega em ${info.cidade}.`,
        }),
      );

      // 2. ArcelorMittal Aços Brasil (Canal Construtoras)
      propostas.push(
        criarProposta({
          localId: "fab-arcelormittal-direto",
          localCodigo: "ARCELORMITTAL_DIRETO",
          localNome: "ArcelorMittal Aços Brasil (Canal Construtoras)",
          localCategoria: "fabricante_direto",
          ufOrigem: "MT",
          cidadeOrigem: "CD Cuiabá - MT (Matriz MG)",
          abrangencia: "Nacional / Centro-Oeste",
          marcaCotada: "ArcelorMittal CA-50",
          modeloSolicitado: "Nervurado 10.0mm Barra 12m (NBR 7480)",
          fatorPreco: 0.88,
          distanciaKm: distCuiaba <= 30 ? 10 : distCuiaba,
          slaDias: 3,
          tipoFrete: "CIF",
          condicaoPagamento: "Faturamento Corporativo 28 dias",
          observacoes: "Aço certificado ABNT PBQP-H com laudo de ensaio mecânico incluso.",
        }),
      );

      // 3. Aço Tangará / Distribuidora de Ferro & Aço MT
      propostas.push(
        criarProposta({
          localId: "reg-aco-tangara",
          localCodigo: "ACO_TANGARA_MT",
          localNome: "Aço Tangará / Distribuidora de Ferro & Aço MT",
          localCategoria: "regional_mt",
          ufOrigem: "MT",
          cidadeOrigem: "Tangará da Serra - MT",
          abrangencia: "Polo Tangará da Serra & MT",
          marcaCotada: "Gerdau CA-50",
          modeloSolicitado: "Nervurado 10.0mm Barra 12m",
          fatorPreco: 0.9,
          distanciaKm: distTangara,
          slaDias: distTangara <= 40 ? 1 : 2,
          tipoFrete: "CIF",
          condicaoPagamento: "Faturamento 28 dias Carteira MT",
          observacoes: `Estoque local em Tangará da Serra com corte e dobra e entrega imediata no canteiro.`,
        }),
      );

      // 4. AgroFerragens Parecis MT
      propostas.push(
        criarProposta({
          localId: "reg-agroferragens-parecis",
          localCodigo: "AGROFERRAGENS_PARECIS_MT",
          localNome: "AgroFerragens Parecis MT (Distribuidora de Ferro)",
          localCategoria: "regional_mt",
          ufOrigem: "MT",
          cidadeOrigem: "Campo Novo do Parecis - MT",
          abrangencia: "Chapada dos Parecis & Norte MT",
          marcaCotada: "Sinobras / Simec CA-50",
          modeloSolicitado: "Nervurado 10.0mm Barra 12m",
          fatorPreco: 0.91,
          distanciaKm: Math.max(30, Math.abs(distTangara - 150)),
          slaDias: 1,
          tipoFrete: "CIF",
          condicaoPagamento: "Faturamento 21 dias Safra/Obra",
          observacoes: "Vergalhões nervurados certificados com entrega rápida regional.",
        }),
      );

      // 5. Mercado Livre Pro Agro & Construção
      propostas.push(
        criarProposta({
          localId: "mkt-mercadolivre-aco",
          localCodigo: "MERCADO_LIVRE_PRO",
          localNome: "Mercado Livre Pro Agro & Construção",
          localCategoria: "marketplace",
          ufOrigem: "SP",
          cidadeOrigem: "Barueri / CD Cajamar - SP",
          abrangencia: "Nacional",
          marcaCotada: "Gerdau CA-50",
          modeloSolicitado: "Nervurado 10.0mm Barra 12m",
          fatorPreco: 0.96,
          distanciaKm: distSp,
          tipoFrete: "CIF",
          slaDias: 3,
          condicaoPagamento: "Mercado Pago PJ / Faturado 30 dias",
          observacoes: "Envio rodoviário pesado com Nota Fiscal e recolhimento de DIFAL SEFAZ-MT.",
        }),
      );
    } else if (
      base.codigo === "SINAPI-9850" ||
      catLower.includes("hidráulica") ||
      descLower.includes("pvc") ||
      descLower.includes("tubo")
    ) {
      // 1. Tigre Tubos e Conexões (Venda Direta Engenharia)
      propostas.push(
        criarProposta({
          localId: "fab-tigre-direto",
          localCodigo: "TIGRE_TUBOS_DIRETO",
          localNome: "Tigre Tubos e Conexões (Venda Direta Engenharia)",
          localCategoria: "fabricante_direto",
          ufOrigem: "SP",
          cidadeOrigem: "CD Rio Claro - SP (Matriz SC)",
          abrangencia: "Nacional",
          marcaCotada: "Tigre Predial",
          modeloSolicitado: "PVC Soldável Água Fria 25mm Barra 6m (NBR 5648)",
          fatorPreco: 0.86,
          distanciaKm: distSp,
          slaDias: 3,
          tipoFrete: "CIF",
          condicaoPagamento: "Faturamento Direto Indústria 28 dias",
          observacoes: "Tubo PVC soldável classe 15 normatizado com garantia de fábrica.",
        }),
      );

      // 2. Amanco Wavin Tubos e Conexões Direto
      propostas.push(
        criarProposta({
          localId: "fab-amanco-direto",
          localCodigo: "AMANCO_WAVIN_DIRETO",
          localNome: "Amanco Wavin Tubos e Conexões Direto",
          localCategoria: "fabricante_direto",
          ufOrigem: "SP",
          cidadeOrigem: "Sumaré - SP",
          abrangencia: "Nacional",
          marcaCotada: "Amanco Wavin",
          modeloSolicitado: "PVC Soldável Água Fria 25mm Barra 6m (NBR 5648)",
          fatorPreco: 0.86,
          distanciaKm: distSp,
          slaDias: 3,
          tipoFrete: "CIF",
          condicaoPagamento: "Faturamento Direto Indústria 28 dias",
          observacoes: "Linha predial reforçada com certificação PBQP-H A.",
        }),
      );

      // 3. Todimo Materiais de Construção (Rede MT)
      propostas.push(
        criarProposta({
          localId: "reg-todimo-hidro",
          localCodigo: "TODIMO_MATERIAIS_MT",
          localNome: "Todimo Materiais de Construção (Rede MT)",
          localCategoria: "regional_mt",
          ufOrigem: "MT",
          cidadeOrigem: "Tangará da Serra / Polo MT",
          abrangencia: "Polo MT & Regional",
          marcaCotada: "Tigre / Amanco",
          modeloSolicitado: "PVC Soldável 25mm Barra 6m",
          fatorPreco: 0.94,
          distanciaKm: distTangara <= 30 ? 5 : distTangara,
          slaDias: 1,
          tipoFrete: "CIF",
          condicaoPagamento: "Faturamento 28 dias Carteira Construtora MT",
          observacoes: `Estoque imediato em MT sem barreira tributária e sem risco de desabastecimento em ${info.cidade}.`,
        }),
      );

      // 4. Beira Rio Materiais MT
      propostas.push(
        criarProposta({
          localId: "reg-beira-rio-mt",
          localCodigo: "BEIRA_RIO_MATERIAIS_MT",
          localNome: "Beira Rio Materiais MT (Distribuição Estadual)",
          localCategoria: "regional_mt",
          ufOrigem: "MT",
          cidadeOrigem: "Cuiabá & Várzea Grande - MT",
          abrangencia: "Rede Mato Grosso",
          marcaCotada: "Krona Tubos e Conexões",
          modeloSolicitado: "PVC Soldável 25mm Barra 6m",
          fatorPreco: 0.89,
          distanciaKm: distCuiaba <= 30 ? 10 : distCuiaba,
          slaDias: distCuiaba <= 40 ? 1 : 2,
          tipoFrete: "CIF",
          condicaoPagamento: "Faturamento 28 dias",
          observacoes: "Distribuidor com atacado hidráulico homologado ABNT.",
        }),
      );

      // 5. C&C Casa e Construção Empresas / Mercado Livre
      propostas.push(
        criarProposta({
          localId: "mkt-cc-tubos",
          localCodigo: "CC_EMPRESAS_B2B",
          localNome: "C&C Casa e Construção Empresas / B2B",
          localCategoria: "marketplace",
          ufOrigem: "SP",
          cidadeOrigem: "São Paulo - SP",
          abrangencia: "Nacional",
          marcaCotada: "Tigre PVC",
          modeloSolicitado: "PVC Soldável 25mm Barra 6m",
          fatorPreco: 0.96,
          distanciaKm: distSp,
          tipoFrete: "CIF",
          slaDias: 4,
          condicaoPagamento: "Faturamento PJ 30 dias",
          observacoes: "Envio fracionado para canteiro com retenção DIFAL inclusa.",
        }),
      );
    } else if (
      base.codigo === "SINAPI-0912" ||
      catLower.includes("elétrica") ||
      descLower.includes("cabo") ||
      descLower.includes("fio")
    ) {
      // 1. Prysmian Group Brasil (Superastic Flex)
      propostas.push(
        criarProposta({
          localId: "fab-prysmian-direto",
          localCodigo: "PRYSMIAN_GROUP_DIRETO",
          localNome: "Prysmian Group Brasil (Superastic Flex Direto)",
          localCategoria: "fabricante_direto",
          ufOrigem: "SP",
          cidadeOrigem: "Sorocaba / Santo André - SP",
          abrangencia: "Nacional",
          marcaCotada: "Prysmian Superastic",
          modeloSolicitado: "Flexível 2,5mm² 750V Antichama (Rolo 100m) - NBR NM 247-3",
          fatorPreco: 0.85,
          distanciaKm: distSp,
          slaDias: 3,
          tipoFrete: "CIF",
          condicaoPagamento: "Faturamento Indústria 30 dias",
          observacoes: "Cobre 100% puro com selo Qualifio e certificação Inmetro.",
        }),
      );

      // 2. Sil Fios e Cabos (Venda Direta Fábrica)
      propostas.push(
        criarProposta({
          localId: "fab-sil-direto",
          localCodigo: "SIL_CABOS_DIRETO",
          localNome: "Sil Fios e Cabos (Venda Direta Fábrica)",
          localCategoria: "fabricante_direto",
          ufOrigem: "SP",
          cidadeOrigem: "Guarulhos - SP",
          abrangencia: "Nacional",
          marcaCotada: "Sil Fios e Cabos",
          modeloSolicitado: "Flexível Antichama 750V 2,5mm² (Rolo 100m)",
          fatorPreco: 0.86,
          distanciaKm: distSp,
          slaDias: 3,
          tipoFrete: "CIF",
          condicaoPagamento: "Faturamento Direto Indústria 28 dias",
          observacoes: "Líder em condutores elétricos residenciais e comerciais com selo Qualifio.",
        }),
      );

      // 3. Eletro Oeste Tangará / Distribuidora Elétrica MT
      propostas.push(
        criarProposta({
          localId: "reg-eletro-oeste-tangara",
          localCodigo: "ELETRO_OESTE_TANGARA_MT",
          localNome: "Eletro Oeste Tangará / Distribuidora Elétrica MT",
          localCategoria: "regional_mt",
          ufOrigem: "MT",
          cidadeOrigem: "Tangará da Serra - MT",
          abrangencia: "Polo Tangará da Serra & MT",
          marcaCotada: "Cobrecom",
          modeloSolicitado: "Flexível Antichama 750V 2,5mm² (Rolo 100m)",
          fatorPreco: 0.92,
          distanciaKm: distTangara,
          slaDias: distTangara <= 40 ? 1 : 2,
          tipoFrete: "CIF",
          condicaoPagamento: "Faturamento 28 dias Carteira MT",
          observacoes: `Estoque pronta entrega em Tangará da Serra sem barreira fiscal em MT.`,
        }),
      );

      // 4. Todimo Materiais MT
      propostas.push(
        criarProposta({
          localId: "reg-todimo-eletrica",
          localCodigo: "TODIMO_MATERIAIS_MT",
          localNome: "Todimo Materiais de Construção (Rede MT)",
          localCategoria: "regional_mt",
          ufOrigem: "MT",
          cidadeOrigem: "Polo Regional MT",
          abrangencia: "Rede MT",
          marcaCotada: "Sil / Prysmian / Corfio",
          modeloSolicitado: "Flexível 2,5mm² 750V (Rolo 100m)",
          fatorPreco: 0.94,
          distanciaKm: distTangara <= 30 ? 5 : distTangara,
          slaDias: 1,
          tipoFrete: "CIF",
          condicaoPagamento: "Faturamento 28 dias",
          observacoes: "Estoque regional em MT para entrega expressa em canteiro.",
        }),
      );

      // 5. Amazon Business Brasil (PJ Corporativo)
      propostas.push(
        criarProposta({
          localId: "mkt-amazon-eletrica",
          localCodigo: "AMAZON_BUSINESS_BR",
          localNome: "Amazon Business Brasil (PJ Corporativo)",
          localCategoria: "marketplace",
          ufOrigem: "SP",
          cidadeOrigem: "Cajamar - SP",
          abrangencia: "Nacional",
          marcaCotada: "Cobrecom / Sil",
          modeloSolicitado: "Antichama 750V 2,5mm² (Rolo 100m)",
          fatorPreco: 0.95,
          distanciaKm: distSp,
          tipoFrete: "CIF",
          slaDias: 3,
          condicaoPagamento: "Faturamento Corporativo 30 dias",
          observacoes: "Emissão de NF-e corporativa PJ com frete expresso.",
        }),
      );
    } else if (
      base.codigo === "SINAPI-8820" ||
      catLower.includes("tinta") ||
      descLower.includes("tinta") ||
      descLower.includes("pintura")
    ) {
      // 1. Suvinil / BASF Tintas Venda Direta Construtoras
      propostas.push(
        criarProposta({
          localId: "fab-suvinil-direto",
          localCodigo: "SUVINIL_BASF_DIRETO",
          localNome: "Suvinil / BASF Tintas Venda Direta Construtoras",
          localCategoria: "fabricante_direto",
          ufOrigem: "SP",
          cidadeOrigem: "São Bernardo do Campo - SP",
          abrangencia: "Nacional",
          marcaCotada: "Suvinil Fosco Completo",
          modeloSolicitado: "Acrílica Premium 18L Branco Neve (NBR 15079)",
          fatorPreco: 0.85,
          distanciaKm: distSp,
          slaDias: 3,
          tipoFrete: "CIF",
          condicaoPagamento: "Faturamento Direto Indústria 28 dias",
          observacoes: "Tinta acrílica lavável premium direto da fábrica com selo Abrafati e PBQP-H A.",
        }),
      );

      // 2. Tintas Coral (AkzoNobel Brasil Direto)
      propostas.push(
        criarProposta({
          localId: "fab-coral-direto",
          localCodigo: "CORAL_AKZONOBEL_DIRETO",
          localNome: "Tintas Coral (AkzoNobel Brasil Direto)",
          localCategoria: "fabricante_direto",
          ufOrigem: "SP",
          cidadeOrigem: "Mauá - SP",
          abrangencia: "Nacional",
          marcaCotada: "Coral Rende Muito",
          modeloSolicitado: "Acrílica Fosca Lavável 18L Branco Neve (NBR 15079)",
          fatorPreco: 0.86,
          distanciaKm: distSp,
          slaDias: 3,
          tipoFrete: "CIF",
          condicaoPagamento: "Faturamento Direto Indústria 28 dias",
          observacoes: "Máximo rendimento e cobertura com garantia estendida para fachadas e interiores.",
        }),
      );

      // 3. Casa das Tintas & Tintometria Tangará MT
      propostas.push(
        criarProposta({
          localId: "reg-tintas-tangara",
          localCodigo: "TINTAS_TANGARA_MT",
          localNome: "Casa das Tintas & Tintometria Tangará MT",
          localCategoria: "regional_mt",
          ufOrigem: "MT",
          cidadeOrigem: "Tangará da Serra - MT",
          abrangencia: "Polo Tangará da Serra & MT",
          marcaCotada: "Suvinil / Coral Tintometria",
          modeloSolicitado: "Acrílica Fosca Lavável 18L",
          fatorPreco: 0.92,
          distanciaKm: distTangara,
          slaDias: distTangara <= 40 ? 1 : 2,
          tipoFrete: "CIF",
          condicaoPagamento: "Faturamento 28 dias Carteira Tangará",
          observacoes: `Tintometria computadorizada local em Tangará da Serra com pronta entrega no canteiro.`,
        }),
      );

      // 4. Todimo Tintas MT
      propostas.push(
        criarProposta({
          localId: "reg-todimo-tintas",
          localCodigo: "TODIMO_MATERIAIS_MT",
          localNome: "Todimo Tintas & Acabamentos (Rede MT)",
          localCategoria: "regional_mt",
          ufOrigem: "MT",
          cidadeOrigem: "Polo Regional MT",
          abrangencia: "Rede MT",
          marcaCotada: "Sherwin-Williams Metalatex / Suvinil",
          modeloSolicitado: "Acrílica Premium 18L",
          fatorPreco: 0.94,
          distanciaKm: distTangara <= 30 ? 5 : distTangara,
          slaDias: 1,
          tipoFrete: "CIF",
          condicaoPagamento: "Faturamento 28 dias",
          observacoes: "Linha completa de tintas e complementos acrílicos em MT.",
        }),
      );

      // 5. Leroy Merlin Marketplace & B2B Pro
      propostas.push(
        criarProposta({
          localId: "mkt-leroy-tintas",
          localCodigo: "LEROY_MERLIN_PRO",
          localNome: "Leroy Merlin Marketplace & B2B Pro",
          localCategoria: "marketplace",
          ufOrigem: "SP",
          cidadeOrigem: "São Paulo - SP",
          abrangencia: "Nacional",
          marcaCotada: "Suvinil Clássica Fosca",
          modeloSolicitado: "Acrílica Premium 18L Branco Neve",
          fatorPreco: 0.96,
          distanciaKm: distSp,
          tipoFrete: "CIF",
          slaDias: 4,
          condicaoPagamento: "Faturado B2B 28 dias",
          observacoes: "Canal corporativo Saint-Gobain/Leroy com retenção fiscal calculada.",
        }),
      );
    } else {
      // ─────────────────────────────────────────────────────────────────────────
      // GERADOR UNIVERSAL PARA QUALQUER OUTRO INSUMO AVULSO OU DO CATÁLOGO:
      // GERA EXATAMENTE 4 A 5 LOCAIS HOMOLOGADOS (FABRICANTE, REDES MT E MKT)
      // ─────────────────────────────────────────────────────────────────────────
      const nomeMarcaBase =
        base.marcaSolicitada || base.descricao.split("(")[1]?.replace(")", "") || "1ª Linha Homologada";
      const modeloBase = base.modeloSolicitado || `${base.descricao.slice(0, 35)} (${base.unidade})`;

      // 1. Fabricante Direto do segmento
      propostas.push(
        criarProposta({
          localId: `fab-direto-${base.itemId}`,
          localCodigo: "FABRICANTE_DIRETO_SEGMENTO",
          localNome: `Fabricante Direto Homologado (${base.categoria})`,
          localCategoria: "fabricante_direto",
          ufOrigem: "SP",
          cidadeOrigem: "São Paulo / CDs Indústria",
          abrangencia: "Nacional",
          marcaCotada: nomeMarcaBase,
          modeloSolicitado: modeloBase,
          fatorPreco: 0.86,
          distanciaKm: distSp,
          slaDias: 3,
          tipoFrete: "CIF",
          condicaoPagamento: "Faturamento Direto Indústria 28 dias",
          observacoes: `Faturamento corporativo direto da indústria homologada PBQP-H para entrega em ${info.cidade}/${info.uf}.`,
        }),
      );

      // 2. Fabricante Alternativo PBQP-H
      propostas.push(
        criarProposta({
          localId: `fab-alt-${base.itemId}`,
          localCodigo: "FABRICANTE_ALTERNATIVO_PBQPH",
          localNome: `Indústria Especializada Equivalente PBQP-H`,
          localCategoria: "fabricante_direto",
          ufOrigem: "SP",
          cidadeOrigem: "Polo Industrial Sudeste",
          abrangencia: "Nacional",
          marcaCotada: `${nomeMarcaBase} (Equivalente Técnico)`,
          modeloSolicitado: modeloBase,
          fatorPreco: 0.88,
          distanciaKm: distSp,
          slaDias: 3,
          tipoFrete: "CIF",
          condicaoPagamento: "Faturamento 30 dias",
          observacoes: "Especificação técnica equivalente aprovada pela Engenharia Guimarães.",
        }),
      );

      // 3. Todimo Materiais MT (Rede Estadual MT)
      propostas.push(
        criarProposta({
          localId: `reg-todimo-${base.itemId}`,
          localCodigo: "TODIMO_MATERIAIS_MT",
          localNome: "Todimo Materiais de Construção (Rede MT)",
          localCategoria: "regional_mt",
          ufOrigem: "MT",
          cidadeOrigem: "Polo Regional MT",
          abrangencia: "Rede Mato Grosso",
          marcaCotada: nomeMarcaBase,
          modeloSolicitado: modeloBase,
          fatorPreco: 0.93,
          distanciaKm: distTangara <= 30 ? 5 : distTangara,
          slaDias: 1,
          tipoFrete: "CIF",
          condicaoPagamento: "Faturamento 28 dias Carteira Construtora MT",
          observacoes: `Estoque regional em MT com entrega rápida e sem barreira de posto fiscal em ${info.cidade}.`,
        }),
      );

      // 4. Distribuidor do Polo da Cidade da Obra
      propostas.push(
        criarProposta({
          localId: `reg-polo-${base.itemId}`,
          localCodigo: "DISTRIBUIDOR_POLO_OBRA_MT",
          localNome: `Distribuidora Polo ${info.cidade} / MT`,
          localCategoria: "regional_mt",
          ufOrigem: "MT",
          cidadeOrigem: `${info.cidade} - MT`,
          abrangencia: `Polo Regional ${info.cidade}`,
          marcaCotada: nomeMarcaBase,
          modeloSolicitado: modeloBase,
          fatorPreco: 0.91,
          distanciaKm: 0,
          slaDias: 1,
          tipoFrete: "CIF",
          condicaoPagamento: "Faturamento 21 dias PJ",
          observacoes: `Fornecedor local sediado no polo de ${info.cidade} com pronta entrega no canteiro.`,
        }),
      );

      // 5. Mercado Livre Oficial B2B
      propostas.push(
        criarProposta({
          localId: `mkt-meli-${base.itemId}`,
          localCodigo: "MERCADO_LIVRE_PRO",
          localNome: "Mercado Livre Oficial (Envio FULL / Agro)",
          localCategoria: "marketplace",
          ufOrigem: "SP",
          cidadeOrigem: "CD Cajamar - SP",
          abrangencia: "Nacional",
          marcaCotada: nomeMarcaBase,
          modeloSolicitado: modeloBase,
          fatorPreco: 0.96,
          distanciaKm: distSp,
          tipoFrete: "CIF",
          slaDias: 3,
          condicaoPagamento: "Mercado Pago PJ / Faturado 30 dias",
          observacoes: "Envio FULL com rastreamento eletrônico e nota fiscal corporativa.",
        }),
      );
    }

    // Ordenar propostas conforme a política selecionada
    if (politica === "menor_preco") {
      propostas.sort((a, b) => a.custoTotalEntregueCentavos - b.custoTotalEntregueCentavos);
    } else if (politica === "menor_prazo") {
      propostas.sort(
        (a, b) => a.slaDiasEntrega - b.slaDiasEntrega || a.custoTotalEntregueCentavos - b.custoTotalEntregueCentavos,
      );
    } else if (politica === "fabricante_direto") {
      propostas.sort(
        (a, b) =>
          (b.localCategoria === "fabricante_direto" ? 1 : 0) - (a.localCategoria === "fabricante_direto" ? 1 : 0) ||
          a.custoTotalEntregueCentavos - b.custoTotalEntregueCentavos,
      );
    } else if (politica === "regional_mt") {
      propostas.sort(
        (a, b) =>
          (b.localCategoria === "regional_mt" ? 1 : 0) - (a.localCategoria === "regional_mt" ? 1 : 0) ||
          a.custoTotalEntregueCentavos - b.custoTotalEntregueCentavos,
      );
    } else {
      propostas.sort((a, b) => b.scoreGuimaraes - a.scoreGuimaraes);
    }

    const vencedora = propostas[0];
    const econCentavos = Math.max(0, totalRefSinapi - (vencedora?.custoTotalEntregueCentavos || totalRefSinapi));
    const econPct = totalRefSinapi > 0 ? Math.round((econCentavos / totalRefSinapi) * 1000) / 10 : 0;
    const credRtc = vencedora?.creditoTotalRtcCentavos || 0;

    return {
      itemId: base.itemId,
      codigo: base.codigo,
      descricao: base.descricao,
      categoria: base.categoria,
      unidade: base.unidade,
      quantidade: base.quantidade,
      precoReferenciaSinapiCentavos: base.precoReferenciaSinapiCentavos,
      totalReferenciaSinapiCentavos: totalRefSinapi,
      marcaSolicitada: base.marcaSolicitada || "1ª Linha Homologada PBQP-H",
      modeloSolicitado: base.modeloSolicitado || `${base.descricao.slice(0, 40)}`,
      normaTecnica: base.normaTecnica || "Norma ABNT Vigente",
      locaisCotadosTotal: propostas.length,
      propostas,
      melhorPrecoUnitario: propostas
        .slice()
        .sort((a, b) => a.custoTotalEntregueCentavos - b.custoTotalEntregueCentavos)[0],
      melhorPrazoEntrega: propostas.find((p) => p.slaDiasEntrega === 1) || propostas[0],
      melhorScoreGeral: propostas[0],
      fabricanteDireto: propostas.find((p) => p.localCategoria === "fabricante_direto"),
      redeRegionalMt: propostas.find((p) => p.localCategoria === "regional_mt"),
      economiaMaximaCentavos: econCentavos,
      economiaMaximaPct: econPct,
      creditoTotalRtcCentavos: credRtc,
      custoLiquidoAposCreditosCentavos: (vencedora?.custoTotalEntregueCentavos || totalRefSinapi) - credRtc,
    };
  });
}

/**
 * Gera as 6 Sugestões Estratégicas Inteligentes Guimarães para qualquer localidade
 */
export function gerar6SugestoesInteligentes(
  cidade: string,
  uf: string,
  totalSinapi: number,
  totalCotado: number,
  economiaTotal: number,
  economiaPct: number,
): SugestaoInteligenteFront[] {
  const info = obterInfoDistanciaLocalidadeFront(cidade, uf);

  // 1. Menor TCO Global
  const sugTco: SugestaoInteligenteFront = {
    id: "sug-1-menor-tco",
    tipo: "menor_tco",
    titulo: "Menor Custo Total Entregue no Canteiro (TCO Global)",
    categoriaRotulo: "Otimização Financeira",
    destaqueBadge: "Maior Economia Direta",
    corDestaque: "#0F172A",
    descricao: `Aquisição item a item pelo menor desembolso financeiro entregue no canteiro em ${info.cidade}/${info.uf}, somando preços líquidos, frete dedicado e impostos.`,
    valorEstimadoCentavos: totalCotado,
    economiaEstimadaCentavos: economiaTotal,
    economiaEstimadaPct: economiaPct,
    prazoSlaMedioDias: 2,
    fornecedoresIndicados: [
      "Todimo Materiais MT",
      "Votorantim Toda Obra",
      "Gerdau Comercial de Aços",
      "Mercado Livre Pro FULL",
    ],
    justificativaTecnica: `Garante a adjudicação com economia líquida média de ${economiaPct}% sobre o orçamento base da Caixa/SINAPI, mantendo marcas com certificado de conformidade.`,
    vantagemCompetitiva: "Preserva a margem de lucro da construtora sem comprometer a qualidade estrutural.",
    acaoRecomendada: "Aprovar compras adjudicadas pelo menor TCO individual por lote.",
  };

  // 2. Rota Crítica de Canteiro (Entrega Expressa)
  const valorPrazo = Math.round(totalCotado * 1.03);
  const econPrazo = Math.max(0, totalSinapi - valorPrazo);
  const sugPrazo: SugestaoInteligenteFront = {
    id: "sug-2-menor-prazo",
    tipo: "menor_prazo",
    titulo: `Rota Crítica de Canteiro: Entrega Expressa 24h/48h em ${info.cidade}`,
    categoriaRotulo: "Cronograma de Execução",
    destaqueBadge: "SLA Imediato (1 a 2 dias)",
    corDestaque: "#16A34A",
    descricao: `Priorização de parceiros logísticos com centros de distribuição no ${info.poloRegional} para entrega prioritária no mesmo dia ou dia seguinte, impedindo paralisação de operários.`,
    valorEstimadoCentavos: valorPrazo,
    economiaEstimadaCentavos: econPrazo,
    economiaEstimadaPct: Math.round((econPrazo / (totalSinapi || 1)) * 1000) / 10,
    prazoSlaMedioDias: 1,
    fornecedoresIndicados: [
      "Todimo Materiais de Construção (Rede MT)",
      "Aço Tangará / Distribuidora MT",
      "Casa das Tintas Tangará",
      "Usina Parecis de Concreto",
    ],
    justificativaTecnica:
      "Estoques regionais mato-grossenses com disponibilidade imediata para concretagens, armaduras e instalações hidráulicas críticas.",
    vantagemCompetitiva:
      "Elimina custos ocultos de equipes paradas (pedreiros, carpinteiros e encanadores) por falta de suprimento.",
    acaoRecomendada: "Adjudicar os itens da rota crítica semanal nas redes regionais de MT.",
  };

  // 3. Pacote Consolidado por Fornecedor Único
  const valorPacote = Math.round(totalCotado * 1.018);
  const econPacote = Math.max(0, totalSinapi - valorPacote);
  const sugPacote: SugestaoInteligenteFront = {
    id: "sug-3-pacote-consolidado",
    tipo: "pacote_consolidado",
    titulo: "Pacote Consolidado por Fornecedor Único (Carga FTL + 1 NF-e)",
    categoriaRotulo: "Logística & Suprimentos",
    destaqueBadge: "Carga Única FTL & 1 NF-e",
    corDestaque: "#2563EB",
    descricao: `Concentração da cesta de materiais em um único distribuidor estratégico, simplificando o recebimento em canteiro, reduzindo fretes fracionados e unificando o contas a pagar.`,
    valorEstimadoCentavos: valorPacote,
    economiaEstimadaCentavos: econPacote,
    economiaEstimadaPct: Math.round((econPacote / (totalSinapi || 1)) * 1000) / 10,
    prazoSlaMedioDias: 2,
    fornecedoresIndicados: ["Todimo Materiais MT (Rede Matogrossense)"],
    justificativaTecnica:
      "1 única nota fiscal eletrônica, 1 única janela de descarga de caminhão e prazo especial faturado em carteira corporativa Guimarães.",
    vantagemCompetitiva:
      "Economia substancial de tempo do almoxarife e do mestre de obras na conferência de romaneios.",
    acaoRecomendada: "Emitir Pedido de Compra corporativo único e agendar descarga no canteiro.",
  };

  // 4. Compra Direta de Fábrica & Indústria de Base
  const valorFabrica = Math.round(totalCotado * 0.94);
  const econFabrica = Math.max(0, totalSinapi - valorFabrica);
  const sugFabrica: SugestaoInteligenteFront = {
    id: "sug-4-fabricante-direto",
    tipo: "fabricante_direto",
    titulo: "Compra Direta da Indústria & Fábrica (Desintermediação)",
    categoriaRotulo: "Compras Corporativas B2B",
    destaqueBadge: "Desconto Industrial 12% a 18%",
    corDestaque: "#E0531A",
    descricao:
      "Faturamento direto da indústria de base para cimento (Votorantim/Nobres-MT), vergalhões de aço (Gerdau Direto), tubos (Tigre/Amanco) e tintas (Suvinil/BASF).",
    valorEstimadoCentavos: valorFabrica,
    economiaEstimadaCentavos: econFabrica,
    economiaEstimadaPct: Math.round((econFabrica / (totalSinapi || 1)) * 1000) / 10,
    prazoSlaMedioDias: 3,
    fornecedoresIndicados: [
      "Votorantim Cimentos (Loja Toda Obra / Fábrica Nobres-MT)",
      "Gerdau Comercial de Aços Direto",
      "Amanco Wavin Tubos Direto",
      "Suvinil / BASF Venda Direta Construtoras",
    ],
    justificativaTecnica:
      "Elimina a margem do intermediário atacadista e aproveita o polo cimenteiro de Nobres/MT (apenas 180 km de Tangará) e plantas siderúrgicas.",
    vantagemCompetitiva: "Lotes com Certificado de Análise Química e Ensaios de Tração Mecânica (CP II e CA-50).",
    acaoRecomendada: "Habilitar faturamento direto no CNPJ Guimarães Construtora nos portais fabris.",
  };

  // 5. Otimização Tributária & Gestão de DIFAL MT
  const sugTributaria: SugestaoInteligenteFront = {
    id: "sug-5-otimizacao-tributaria",
    tipo: "otimizacao_tributaria",
    titulo: `Otimização Tributária & Gestão de DIFAL (${info.uf})`,
    categoriaRotulo: "Engenharia Fiscal",
    destaqueBadge: "Retenção de ICMS & Posto Fiscal",
    corDestaque: "#D97706",
    descricao: `Compras interestaduais para obras em ${info.cidade}/${info.uf} sofrem incidência de 10% de DIFAL no Posto Fiscal da SEFAZ-MT. Compras em distribuidores locais do MT possuem DIFAL = 0.`,
    valorEstimadoCentavos: totalCotado,
    economiaEstimadaCentavos: Math.round(totalCotado * 0.08),
    economiaEstimadaPct: 8.0,
    prazoSlaMedioDias: 2,
    fornecedoresIndicados: [
      "Redes Faturadas em Mato Grosso (Todimo, Beira Rio, Castelo)",
      "Fábrica Votorantim Nobres (Origem MT - Sem DIFAL)",
      "Aço Tangará / Usina Parecis (Origem MT - Sem DIFAL)",
    ],
    justificativaTecnica:
      "Fornecedores com sede ou filial no estado de MT não sofrem barreira tributária em postos fiscais de fronteira e possuem trânsito livre imediato.",
    vantagemCompetitiva: "Zero risco de apreensão ou atraso por cobrança antecipada de DAR na divisa interestadual.",
    acaoRecomendada: "Priorizar itens com impacto fiscal desfavorável nos centros de suprimento de MT.",
  };

  // 6. Substituição Técnica Equivalente (Engenharia de Valor)
  const valorEquiv = Math.round(totalCotado * 0.95);
  const econEquiv = Math.round(economiaTotal * 1.22);
  const sugEquivalente: SugestaoInteligenteFront = {
    id: "sug-6-substituicao-tecnica",
    tipo: "substituicao_tecnica",
    titulo: "Substituição Técnica Equivalente (Engenharia de Valor)",
    categoriaRotulo: "Engenharia Civil & Especificação",
    destaqueBadge: "Conformidade ABNT & PBQP-H",
    corDestaque: "#7C3AED",
    descricao:
      "Aplicação de marcas técnicas equivalentes com selo PBQP-H Nível A e conformidade com as normas ABNT NBR 16697 (Cimento), NBR 7480 (Aço) e NBR 5648 (Tubos).",
    valorEstimadoCentavos: valorEquiv,
    economiaEstimadaCentavos: econEquiv,
    economiaEstimadaPct: Math.min(22, Math.round(economiaPct * 1.25)),
    prazoSlaMedioDias: 2,
    fornecedoresIndicados: [
      "Votoran CP II-Z-32 (Equivalente Itaú / Ciplan)",
      "Amanco Wavin Tubos (Equivalente Tigre)",
      "Gerdau CA-50 (Equivalente ArcelorMittal)",
      "Sil Fios e Cabos (Equivalente Prysmian Superastic)",
    ],
    justificativaTecnica:
      "Substituições homologadas pela Engenharia da Guimarães Construtora que mantêm integralmente a garantia de 5 anos da obra.",
    vantagemCompetitiva:
      "Economia extra de até 20% em insumos de Curva A sem qualquer decréscimo de resistência mecânica.",
    acaoRecomendada: "Submeter formalmente a ficha técnica das marcas equivalentes ao Responsável Técnico.",
  };

  return [sugTco, sugPrazo, sugPacote, sugFabrica, sugTributaria, sugEquivalente];
}

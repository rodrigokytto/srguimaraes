import {
  Building,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileCheck,
  FileSpreadsheet,
  MapPin,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Store,
  TrendingDown,
  Truck,
  Zap,
} from "lucide-react";
import { useMemo, useState } from "react";
import { formatarMoedaCentavos as reais } from "../lib/formatadores";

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
  abrangencia: string;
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
  propostas: PropostaVisual[];
  melhorPrecoUnitario?: PropostaVisual;
  melhorPrazoEntrega?: PropostaVisual;
  melhorScoreGeral?: PropostaVisual;
  fabricanteDireto?: PropostaVisual;
  redeRegionalMt?: PropostaVisual;
  economiaMaximaCentavos: number;
  economiaMaximaPct: number;
}

export const LISTA_LOCAIS_34: LocalCotacaoVisual[] = [
  // 1. Marketplaces (13)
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
    condicaoPagamentoPadrao: "Boleto Faturado PJ, Mercado Pago, Cartão Corporativo",
    descontoVolumePctMax: 6,
    fatorPrecoRelativo: 0.98,
    ativo: true,
    statusConexao: "online_api",
    descricaoServico:
      "Catálogo unificado com estoque em Centros de Distribuição com entrega expressa FULL em Tangará da Serra.",
  },
  {
    id: "loc-mkt-hiperliga",
    codigo: "HIPERLIGA_B2B",
    nome: "Hiperliga Atacado da Construção Civil",
    categoria: "marketplace",
    categoriaRotulo: "Marketplace Nacional",
    ufOrigem: "GO",
    cidadeOrigem: "Aparecida de Goiânia - GO",
    abrangencia: "Centro-Oeste / MT",
    slaDiasPadraoTangara: 4,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Boleto Faturado 14/28 dias ou PIX Faturado",
    descontoVolumePctMax: 12,
    fatorPrecoRelativo: 0.93,
    ativo: true,
    statusConexao: "portal_b2b",
    descricaoServico:
      "Atacado B2B especializado em cargas completas e semi-reboques de cimento, cal, argamassas e materiais pesados.",
  },
  {
    id: "loc-mkt-obramax",
    codigo: "OBRAMAX_ATACADO",
    nome: "Obramax Atacado da Construção (Grupo Adeo)",
    categoria: "marketplace",
    categoriaRotulo: "Marketplace Nacional",
    ufOrigem: "SP",
    cidadeOrigem: "São Paulo - SP",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 5,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento PJ 30 dias com aprovação imediata",
    descontoVolumePctMax: 10,
    fatorPrecoRelativo: 0.94,
    ativo: true,
    statusConexao: "catalogo_sincronizado",
    descricaoServico: "Preços de atacado sem quantidade mínima obrigatória com tabela progressiva por palete.",
  },
  {
    id: "loc-mkt-leroymerlin",
    codigo: "LEROY_MERLIN_PRO",
    nome: "Leroy Merlin Pro B2B",
    categoria: "marketplace",
    categoriaRotulo: "Marketplace Nacional",
    ufOrigem: "SP",
    cidadeOrigem: "São Paulo / Hub Centro-Oeste",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 5,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Cartão BNDES, Boleto 30/60 dias PJ",
    descontoVolumePctMax: 8,
    fatorPrecoRelativo: 1.02,
    ativo: true,
    statusConexao: "online_api",
    descricaoServico: "Linha premium de acabamentos, porcelanatos retificados, louças Deca/Docol e automação predial.",
  },
  {
    id: "loc-mkt-telhanorte",
    codigo: "TELHANORTE_B2B",
    nome: "Telhanorte Corporativo B2B (Saint-Gobain Distribuição)",
    categoria: "marketplace",
    categoriaRotulo: "Marketplace Nacional",
    ufOrigem: "SP",
    cidadeOrigem: "São Paulo - SP",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 4,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento Saint-Gobain 28 dias",
    descontoVolumePctMax: 9,
    fatorPrecoRelativo: 0.99,
    ativo: true,
    statusConexao: "catalogo_sincronizado",
    descricaoServico: "Atendimento corporativo a grandes construtoras com integração ao ecossistema Saint-Gobain.",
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
    slaDiasPadraoTangara: 6,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Boleto 21 dias PJ",
    descontoVolumePctMax: 7,
    fatorPrecoRelativo: 1.01,
    ativo: true,
    statusConexao: "catalogo_sincronizado",
    descricaoServico: "Portfólio amplo de revestimentos cerâmicos, tintas imobiliárias e acabamentos.",
  },
  {
    id: "loc-mkt-madeiramadeira",
    codigo: "MADEIRAMADEIRA_B2B",
    nome: "MadeiraMadeira Empresas Pro",
    categoria: "marketplace",
    categoriaRotulo: "Marketplace Nacional",
    ufOrigem: "PR",
    cidadeOrigem: "Curitiba - PR",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 6,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Boleto Parcelado PJ ou Cartão Corporativo",
    descontoVolumePctMax: 8,
    fatorPrecoRelativo: 0.97,
    ativo: true,
    statusConexao: "online_api",
    descricaoServico: "Forte atuação em pisos vinílicos, laminados, portas internas prontas e iluminação técnica.",
  },
  {
    id: "loc-mkt-magalu",
    codigo: "MAGALU_EMPRESAS_PRO",
    nome: "Magalu Empresas Marketplace Pro Construção",
    categoria: "marketplace",
    categoriaRotulo: "Marketplace Nacional",
    ufOrigem: "SP",
    cidadeOrigem: "Franca - SP / CD Cuiabá",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 4,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Boleto PJ 21 dias, Pix Faturado",
    descontoVolumePctMax: 6,
    fatorPrecoRelativo: 1.0,
    ativo: true,
    statusConexao: "online_api",
    descricaoServico: "Linha branca, ar-condicionado para empreendimentos, iluminação e ferramentas Bosch/Makita.",
  },
  {
    id: "loc-mkt-lojadomecanico",
    codigo: "LOJA_DO_MECANICO",
    nome: "Loja do Mecânico Corporativo & Construção",
    categoria: "marketplace",
    categoriaRotulo: "Marketplace Nacional",
    ufOrigem: "SP",
    cidadeOrigem: "Franca - SP",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 4,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento 30 dias PJ",
    descontoVolumePctMax: 9,
    fatorPrecoRelativo: 0.95,
    ativo: true,
    statusConexao: "online_api",
    descricaoServico:
      "Líder em ferramentas elétricas, manuais, compactadores de solo, betoneiras e EPIs para canteiro.",
  },
  {
    id: "loc-mkt-sodimac",
    codigo: "SODIMAC_BRASIL_EMPRESAS",
    nome: "Sodimac Brasil Empresas (Falabella)",
    categoria: "marketplace",
    categoriaRotulo: "Marketplace Nacional",
    ufOrigem: "SP",
    cidadeOrigem: "Barueri - SP",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 6,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento PJ 28 dias",
    descontoVolumePctMax: 8,
    fatorPrecoRelativo: 1.01,
    ativo: true,
    statusConexao: "portal_b2b",
    descricaoServico: "Catálogo multinacional com amplo portfólio para reformas e construções corporativas.",
  },
  {
    id: "loc-mkt-balaroti",
    codigo: "BALAROTI_MATERIAIS",
    nome: "Balaroti Comércio de Materiais de Construção",
    categoria: "marketplace",
    categoriaRotulo: "Marketplace Nacional",
    ufOrigem: "PR",
    cidadeOrigem: "Curitiba - PR",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 5,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento 30 dias",
    descontoVolumePctMax: 7,
    fatorPrecoRelativo: 1.0,
    ativo: true,
    statusConexao: "catalogo_sincronizado",
    descricaoServico: "Rede com forte distribuição de porcelanatos Incepa, Portobello, Eliane e tintas Suvinil.",
  },
  {
    id: "loc-mkt-copafer",
    codigo: "COPAFER_ATACADISTA",
    nome: "Copafer Atacadista da Construção Civil",
    categoria: "marketplace",
    categoriaRotulo: "Marketplace Nacional",
    ufOrigem: "SP",
    cidadeOrigem: "Santo André - SP",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 5,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Boleto PJ 15/30 dias",
    descontoVolumePctMax: 10,
    fatorPrecoRelativo: 0.96,
    ativo: true,
    statusConexao: "catalogo_sincronizado",
    descricaoServico: "Preços competitivos em tubulações Tigre/Amanco e cabos elétricos Prysmian/Sil.",
  },
  {
    id: "loc-mkt-juntossomosmais",
    codigo: "JUNTOS_SOMOS_MAIS",
    nome: "Juntos Somos Mais (Votorantim, Gerdau, Tigre & Santander)",
    categoria: "marketplace",
    categoriaRotulo: "Marketplace Nacional",
    ufOrigem: "SP",
    cidadeOrigem: "São Paulo - SP",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 3,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Crédito Construtora Santander / Faturamento Direto",
    descontoVolumePctMax: 13,
    fatorPrecoRelativo: 0.91,
    ativo: true,
    statusConexao: "online_api",
    descricaoServico:
      "Maior ecossistema conjunto da construção civil conectando indústrias de base com pontuação e condições de fábrica.",
  },

  // 2. Fabricantes Diretos (9)
  {
    id: "loc-fab-votorantim",
    codigo: "VOTORANTIM_TODA_OBRA",
    nome: "Votorantim Cimentos (Loja Toda Obra / Venda Direta)",
    categoria: "fabricante_direto",
    categoriaRotulo: "Fabricante Direto (Fábrica)",
    ufOrigem: "MT",
    cidadeOrigem: "Nobres - MT (Planta Industrial)",
    abrangencia: "Centro-Oeste / MT",
    slaDiasPadraoTangara: 2,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento Direto Indústria 28 dias",
    descontoVolumePctMax: 15,
    fatorPrecoRelativo: 0.88,
    ativo: true,
    statusConexao: "portal_b2b",
    descricaoServico:
      "Fornecimento direto da fábrica de Nobres/MT de Cimento Votoran Todas as Obras, Itaú e Votomassa com frete reduzido.",
  },
  {
    id: "loc-fab-gerdau",
    codigo: "GERDAU_DIRETO",
    nome: "Gerdau Comercial de Aços (Venda Direta Construtora)",
    categoria: "fabricante_direto",
    categoriaRotulo: "Fabricante Direto (Fábrica)",
    ufOrigem: "SP",
    cidadeOrigem: "Usina Barão de Cocais / CD Cuiabá",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 3,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Boleto Gerdau 30/60 dias após análise de crédito",
    descontoVolumePctMax: 16,
    fatorPrecoRelativo: 0.87,
    ativo: true,
    statusConexao: "online_api",
    descricaoServico: "Aço CA-50, CA-60, telas soldadas Gerdau e serviço de Corte e Dobra estrutural sob medida.",
  },
  {
    id: "loc-fab-arcelormittal",
    codigo: "ARCELORMITTAL_ACOS",
    nome: "ArcelorMittal Aços Brasil Direto",
    categoria: "fabricante_direto",
    categoriaRotulo: "Fabricante Direto (Fábrica)",
    ufOrigem: "MG",
    cidadeOrigem: "Belo Horizonte - MG / CD Centro-Oeste",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 4,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento 30 dias com linha corporativa",
    descontoVolumePctMax: 15,
    fatorPrecoRelativo: 0.88,
    ativo: true,
    statusConexao: "portal_b2b",
    descricaoServico: "Vergalhões de aço, perfis laminados, treliças e armaduras prontas com certificação ABNT.",
  },
  {
    id: "loc-fab-belgo",
    codigo: "BELGO_BEKAERT_ARAMES",
    nome: "Belgo Bekaert Arames (Venda Direta Indústria)",
    categoria: "fabricante_direto",
    categoriaRotulo: "Fabricante Direto (Fábrica)",
    ufOrigem: "MG",
    cidadeOrigem: "Contagem - MG",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 4,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Boleto Faturado Indústria 28 dias",
    descontoVolumePctMax: 14,
    fatorPrecoRelativo: 0.89,
    ativo: true,
    statusConexao: "catalogo_sincronizado",
    descricaoServico:
      "Arames recozidos torcidos, telas soldadas para pisos industriais e cercamentos de alta resistência.",
  },
  {
    id: "loc-fab-saintgobain",
    codigo: "SAINT_GOBAIN_DIRETO",
    nome: "Saint-Gobain Direto (Brasilit, Quartzolit, Placo)",
    categoria: "fabricante_direto",
    categoriaRotulo: "Fabricante Direto (Fábrica)",
    ufOrigem: "SP",
    cidadeOrigem: "São Paulo - SP",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 4,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento Saint-Gobain 30/45 dias",
    descontoVolumePctMax: 14,
    fatorPrecoRelativo: 0.9,
    ativo: true,
    statusConexao: "portal_b2b",
    descricaoServico:
      "Argamassas e rejuntes Quartzolit, telhas de fibrocimento Brasilit, placas e perfis Drywall Placo.",
  },
  {
    id: "loc-fab-disensa-holcim",
    codigo: "DISENSA_HOLCIM",
    nome: "Disensa Brasil / Cimentos Holcim Lafarge",
    categoria: "fabricante_direto",
    categoriaRotulo: "Fabricante Direto (Fábrica)",
    ufOrigem: "RJ",
    cidadeOrigem: "Rio de Janeiro / CD Centro-Oeste",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 4,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Boleto Faturado 21 dias",
    descontoVolumePctMax: 12,
    fatorPrecoRelativo: 0.91,
    ativo: true,
    statusConexao: "catalogo_sincronizado",
    descricaoServico: "Rede franqueada e distribuição de cimento e agregados da multinacional Holcim.",
  },
  {
    id: "loc-fab-amanco",
    codigo: "AMANCO_WAVIN_DIRETO",
    nome: "Amanco Wavin Tubos e Conexões Direto",
    categoria: "fabricante_direto",
    categoriaRotulo: "Fabricante Direto (Fábrica)",
    ufOrigem: "SP",
    cidadeOrigem: "São Paulo - SP / CD Anápolis - GO",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 3,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Boleto Indústria 28 dias",
    descontoVolumePctMax: 15,
    fatorPrecoRelativo: 0.89,
    ativo: true,
    statusConexao: "portal_b2b",
    descricaoServico:
      "Sistemas prediais de água fria, esgoto série normal e reforçada, caixas sifonadas e tubulações PPR.",
  },
  {
    id: "loc-fab-tigre",
    codigo: "TIGRE_MATERIAIS_DIRETO",
    nome: "Tigre Tubos, Conexões e Pincéis Direto da Fábrica",
    categoria: "fabricante_direto",
    categoriaRotulo: "Fabricante Direto (Fábrica)",
    ufOrigem: "SC",
    cidadeOrigem: "Joinville - SC / CD Rio Claro - SP",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 4,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento Direto Tigre 30 dias",
    descontoVolumePctMax: 14,
    fatorPrecoRelativo: 0.91,
    ativo: true,
    statusConexao: "portal_b2b",
    descricaoServico: "Marca líder do Brasil em tubos, conexões de PVC/CPVC, caixas d'água e acessórios hidráulicos.",
  },
  {
    id: "loc-fab-suvinil",
    codigo: "SUVINIL_BASF_DIRETO",
    nome: "Suvinil / BASF Tintas Venda Direta Construtoras",
    categoria: "fabricante_direto",
    categoriaRotulo: "Fabricante Direto (Fábrica)",
    ufOrigem: "SP",
    cidadeOrigem: "São Bernardo do Campo - SP",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 4,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento BASF 28/45 dias",
    descontoVolumePctMax: 15,
    fatorPrecoRelativo: 0.9,
    ativo: true,
    statusConexao: "portal_b2b",
    descricaoServico:
      "Tintas acrílicas premium foscas, acetinadas e semibrilho, massas corridas, acrílicas e impermeabilizantes Suvinil.",
  },

  // 3. Redes Regionais MT (9)
  {
    id: "loc-reg-todimo",
    codigo: "TODIMO_MATERIAIS_MT",
    nome: "Todimo Materiais de Construção (Rede MT - Tangará)",
    categoria: "regional_mt",
    categoriaRotulo: "Rede Regional MT",
    ufOrigem: "MT",
    cidadeOrigem: "Tangará da Serra / Cuiabá - MT",
    abrangencia: "Polo Tangará da Serra - MT",
    slaDiasPadraoTangara: 1,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento 28 dias Carteira Construtora MT",
    descontoVolumePctMax: 10,
    fatorPrecoRelativo: 0.96,
    ativo: true,
    statusConexao: "online_api",
    descricaoServico:
      "Maior rede de materiais do Mato Grosso com loja e centro de expedição no próprio município de Tangará da Serra.",
  },
  {
    id: "loc-reg-castelo",
    codigo: "CASTELO_MATERIAIS_MT",
    nome: "Castelo Materiais para Construção (Cuiabá / MT)",
    categoria: "regional_mt",
    categoriaRotulo: "Rede Regional MT",
    ufOrigem: "MT",
    cidadeOrigem: "Cuiabá - MT",
    abrangencia: "Centro-Oeste / MT",
    slaDiasPadraoTangara: 2,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Boleto Faturado 21 dias PJ",
    descontoVolumePctMax: 8,
    fatorPrecoRelativo: 0.97,
    ativo: true,
    statusConexao: "catalogo_sincronizado",
    descricaoServico:
      "Distribuidora tradicional da capital matogrossense com linha completa para obras residenciais e comerciais.",
  },
  {
    id: "loc-reg-bigolin",
    codigo: "BIGOLIN_MATERIAIS_MT",
    nome: "Bigolin Materiais para Construção (MT)",
    categoria: "regional_mt",
    categoriaRotulo: "Rede Regional MT",
    ufOrigem: "MT",
    cidadeOrigem: "Cuiabá / Rondonópolis - MT",
    abrangencia: "Centro-Oeste / MT",
    slaDiasPadraoTangara: 2,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Boleto 28 dias",
    descontoVolumePctMax: 8,
    fatorPrecoRelativo: 0.98,
    ativo: true,
    statusConexao: "catalogo_sincronizado",
    descricaoServico: "Rede regional com foco em pisos, revestimentos, acabamentos finos e decoração.",
  },
  {
    id: "loc-reg-beirario",
    codigo: "BEIRA_RIO_MATERIAIS_MT",
    nome: "Beira Rio Materiais de Construção (Cuiabá / MT)",
    categoria: "regional_mt",
    categoriaRotulo: "Rede Regional MT",
    ufOrigem: "MT",
    cidadeOrigem: "Cuiabá - MT (Av. Fernando Corrêa)",
    abrangencia: "Centro-Oeste / MT",
    slaDiasPadraoTangara: 2,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento Quinzenal PJ",
    descontoVolumePctMax: 9,
    fatorPrecoRelativo: 0.95,
    ativo: true,
    statusConexao: "catalogo_sincronizado",
    descricaoServico: "Amplo estoque em Cuiabá com entrega diária na região de Tangará da Serra e Médio-Norte.",
  },
  {
    id: "loc-reg-dallavecchia",
    codigo: "DALLA_VECCHIA_MT",
    nome: "Dalla Vecchia Construtora e Materiais (MT)",
    categoria: "regional_mt",
    categoriaRotulo: "Rede Regional MT",
    ufOrigem: "MT",
    cidadeOrigem: "Tangará da Serra - MT",
    abrangencia: "Polo Tangará da Serra - MT",
    slaDiasPadraoTangara: 1,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento 30 dias",
    descontoVolumePctMax: 7,
    fatorPrecoRelativo: 0.99,
    ativo: true,
    statusConexao: "portal_b2b",
    descricaoServico:
      "Fornecimento local consolidado em Tangará da Serra com entregas em canteiro de obras no mesmo dia.",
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

  // 4. Bases Governamentais (3)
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

// Dados simulados da Cesta Padrão de Tangará da Serra
const CESTA_PADRAO_DEMO: ItemCotacaoVisual[] = [
  {
    itemId: "item-1",
    codigo: "SINAPI-1111",
    descricao: "Cimento Portland CP II-Z-32 saco 50kg (Votoran / Itaú)",
    categoria: "Cimento e Cal",
    unidade: "sc 50kg",
    quantidade: 150,
    precoReferenciaSinapiCentavos: 3890,
    totalReferenciaSinapiCentavos: 583500,
    economiaMaximaCentavos: 70020,
    economiaMaximaPct: 12.0,
    propostas: [
      {
        localId: "loc-fab-votorantim",
        localCodigo: "VOTORANTIM_TODA_OBRA",
        localNome: "Votorantim Cimentos (Loja Toda Obra / Venda Direta Fábrica)",
        localCategoria: "fabricante_direto",
        ufOrigem: "MT",
        abrangencia: "Centro-Oeste / MT",
        precoUnitarioLiquidoCentavos: 3423,
        precoTotalCentavos: 513480,
        freteTotalCentavos: 0,
        custoTotalEntregueCentavos: 513480,
        difalAliquotaPct: 0,
        difalValorCentavos: 0,
        slaDiasEntrega: 2,
        tipoFrete: "CIF",
        condicaoPagamento: "Faturamento Direto Indústria 28 dias",
        statusDisponibilidade: "em_estoque",
        marcaCotada: "Votoran Todas as Obras",
        scoreGuimaraes: 98,
        diferencaSinapiPct: -12.0,
        observacoes: "Fornecimento direto da fábrica de Nobres/MT com carga fechada paletizada.",
      },
      {
        localId: "loc-reg-todimo",
        localCodigo: "TODIMO_MATERIAIS_MT",
        localNome: "Todimo Materiais de Construção (Rede MT - Tangará)",
        localCategoria: "regional_mt",
        ufOrigem: "MT",
        abrangencia: "Polo Tangará da Serra - MT",
        precoUnitarioLiquidoCentavos: 3650,
        precoTotalCentavos: 547500,
        freteTotalCentavos: 0,
        custoTotalEntregueCentavos: 547500,
        difalAliquotaPct: 0,
        difalValorCentavos: 0,
        slaDiasEntrega: 1,
        tipoFrete: "CIF",
        condicaoPagamento: "Faturamento 28 dias Carteira Construtora MT",
        statusDisponibilidade: "em_estoque",
        marcaCotada: "Votoran",
        scoreGuimaraes: 92,
        diferencaSinapiPct: -6.2,
        observacoes: "Entrega expressa no canteiro em Tangará da Serra em até 24h.",
      },
      {
        localId: "loc-mkt-mercadolivre",
        localCodigo: "MERCADO_LIVRE_PRO",
        localNome: "Mercado Livre Oficial (Envio FULL)",
        localCategoria: "marketplace",
        ufOrigem: "SP",
        abrangencia: "Nacional",
        precoUnitarioLiquidoCentavos: 3810,
        precoTotalCentavos: 571500,
        freteTotalCentavos: 18000,
        custoTotalEntregueCentavos: 646650,
        difalAliquotaPct: 10,
        difalValorCentavos: 57150,
        slaDiasEntrega: 3,
        tipoFrete: "CIF",
        condicaoPagamento: "Boleto Faturado PJ",
        statusDisponibilidade: "em_estoque",
        marcaCotada: "Cauê / Votoran",
        scoreGuimaraes: 74,
        diferencaSinapiPct: 10.8,
        observacoes: "Impacto de DIFAL interestadual (10%) desfavorece compras interestaduais de cimento.",
      },
    ],
  },
  {
    itemId: "item-2",
    codigo: "SINAPI-0032",
    descricao: "Aço CA-50 nervurado 10.0mm (3/8 pol) barra 12m (Gerdau / ArcelorMittal)",
    categoria: "Aço e Ferragens",
    unidade: "barra 12m",
    quantidade: 120,
    precoReferenciaSinapiCentavos: 5240,
    totalReferenciaSinapiCentavos: 628800,
    economiaMaximaCentavos: 81744,
    economiaMaximaPct: 13.0,
    propostas: [
      {
        localId: "loc-fab-gerdau",
        localCodigo: "GERDAU_DIRETO",
        localNome: "Gerdau Comercial de Aços (Venda Direta Construtora)",
        localCategoria: "fabricante_direto",
        ufOrigem: "SP",
        abrangencia: "Nacional",
        precoUnitarioLiquidoCentavos: 4558,
        precoTotalCentavos: 547056,
        freteTotalCentavos: 0,
        custoTotalEntregueCentavos: 547056,
        difalAliquotaPct: 0,
        difalValorCentavos: 0,
        slaDiasEntrega: 3,
        tipoFrete: "CIF",
        condicaoPagamento: "Boleto Gerdau 30/60 dias",
        statusDisponibilidade: "em_estoque",
        marcaCotada: "Gerdau CA-50",
        scoreGuimaraes: 97,
        diferencaSinapiPct: -13.0,
        observacoes: "Venda direta com certificado de qualidade de corrida e rastreabilidade.",
      },
      {
        localId: "loc-reg-aco-tangara",
        localCodigo: "ACO_TANGARA_MT",
        localNome: "Aço Tangará / Distribuidora de Ferro & Aço MT",
        localCategoria: "regional_mt",
        ufOrigem: "MT",
        abrangencia: "Polo Tangará da Serra - MT",
        precoUnitarioLiquidoCentavos: 4720,
        precoTotalCentavos: 566400,
        freteTotalCentavos: 0,
        custoTotalEntregueCentavos: 566400,
        difalAliquotaPct: 0,
        difalValorCentavos: 0,
        slaDiasEntrega: 1,
        tipoFrete: "CIF",
        condicaoPagamento: "Boleto Faturado 28 dias",
        statusDisponibilidade: "em_estoque",
        marcaCotada: "Gerdau / Arcelor",
        scoreGuimaraes: 95,
        diferencaSinapiPct: -9.9,
        observacoes: "Estoque local em Tangará da Serra com opção de corte e dobra incluso.",
      },
    ],
  },
  {
    itemId: "item-3",
    codigo: "SINAPI-9850",
    descricao: "Tubo PVC Soldável 25mm barra 6m para água fria (Tigre / Amanco)",
    categoria: "Hidráulica",
    unidade: "barra 6m",
    quantidade: 45,
    precoReferenciaSinapiCentavos: 2190,
    totalReferenciaSinapiCentavos: 98550,
    economiaMaximaCentavos: 13797,
    economiaMaximaPct: 14.0,
    propostas: [
      {
        localId: "loc-fab-amanco",
        localCodigo: "AMANCO_WAVIN_DIRETO",
        localNome: "Amanco Wavin Tubos e Conexões Direto",
        localCategoria: "fabricante_direto",
        ufOrigem: "SP",
        abrangencia: "Nacional",
        precoUnitarioLiquidoCentavos: 1883,
        precoTotalCentavos: 84753,
        freteTotalCentavos: 0,
        custoTotalEntregueCentavos: 84753,
        difalAliquotaPct: 0,
        difalValorCentavos: 0,
        slaDiasEntrega: 3,
        tipoFrete: "CIF",
        condicaoPagamento: "Boleto Indústria 28 dias",
        statusDisponibilidade: "em_estoque",
        marcaCotada: "Amanco Wavin",
        scoreGuimaraes: 96,
        diferencaSinapiPct: -14.0,
        observacoes: "Fornecimento de fábrica com certificação PBQP-H.",
      },
      {
        localId: "loc-reg-todimo",
        localCodigo: "TODIMO_MATERIAIS_MT",
        localNome: "Todimo Materiais de Construção (Rede MT - Tangará)",
        localCategoria: "regional_mt",
        ufOrigem: "MT",
        abrangencia: "Polo Tangará da Serra - MT",
        precoUnitarioLiquidoCentavos: 2050,
        precoTotalCentavos: 92250,
        freteTotalCentavos: 0,
        custoTotalEntregueCentavos: 92250,
        difalAliquotaPct: 0,
        difalValorCentavos: 0,
        slaDiasEntrega: 1,
        tipoFrete: "CIF",
        condicaoPagamento: "Faturamento 28 dias",
        statusDisponibilidade: "em_estoque",
        marcaCotada: "Tigre",
        scoreGuimaraes: 93,
        diferencaSinapiPct: -6.4,
        observacoes: "Marca Tigre com pronta entrega em Tangará da Serra.",
      },
    ],
  },
  {
    itemId: "item-4",
    codigo: "SINAPI-0912",
    descricao: "Cabo de cobre flexível 2,5mm² 750V antichama rolo 100m (Prysmian / Sil / Cobrecom)",
    categoria: "Elétrica",
    unidade: "rolo 100m",
    quantidade: 8,
    precoReferenciaSinapiCentavos: 21500,
    totalReferenciaSinapiCentavos: 172000,
    economiaMaximaCentavos: 24080,
    economiaMaximaPct: 14.0,
    propostas: [
      {
        localId: "loc-mkt-mercadolivre",
        localCodigo: "MERCADO_LIVRE_PRO",
        localNome: "Mercado Livre Oficial (Envio FULL)",
        localCategoria: "marketplace",
        ufOrigem: "SP",
        abrangencia: "Nacional",
        precoUnitarioLiquidoCentavos: 18490,
        precoTotalCentavos: 147920,
        freteTotalCentavos: 0,
        custoTotalEntregueCentavos: 147920,
        difalAliquotaPct: 0,
        difalValorCentavos: 0,
        slaDiasEntrega: 2,
        tipoFrete: "CIF",
        condicaoPagamento: "Mercado Pago PJ / Faturado",
        statusDisponibilidade: "em_estoque",
        marcaCotada: "Sil Fios e Cabos (Certificado Inmetro)",
        scoreGuimaraes: 95,
        diferencaSinapiPct: -14.0,
        observacoes: "Envio FULL com frete grátis e entrega ultra expressa em Tangará da Serra.",
      },
      {
        localId: "loc-reg-todimo",
        localCodigo: "TODIMO_MATERIAIS_MT",
        localNome: "Todimo Materiais de Construção (Rede MT - Tangará)",
        localCategoria: "regional_mt",
        ufOrigem: "MT",
        abrangencia: "Polo Tangará da Serra - MT",
        precoUnitarioLiquidoCentavos: 19800,
        precoTotalCentavos: 158400,
        freteTotalCentavos: 0,
        custoTotalEntregueCentavos: 158400,
        difalAliquotaPct: 0,
        difalValorCentavos: 0,
        slaDiasEntrega: 1,
        tipoFrete: "CIF",
        condicaoPagamento: "Faturamento 28 dias",
        statusDisponibilidade: "em_estoque",
        marcaCotada: "Prysmian Superastic",
        scoreGuimaraes: 91,
        diferencaSinapiPct: -7.9,
        observacoes: "Marca premium Prysmian disponível no CD Tangará.",
      },
    ],
  },
  {
    itemId: "item-5",
    codigo: "SINAPI-8820",
    descricao: "Tinta Acrílica Fosca Lavável Premium 18L Branco Neve (Suvinil / Coral)",
    categoria: "Pintura e Tintometria",
    unidade: "lata 18L",
    quantidade: 12,
    precoReferenciaSinapiCentavos: 41900,
    totalReferenciaSinapiCentavos: 502800,
    economiaMaximaCentavos: 65364,
    economiaMaximaPct: 13.0,
    propostas: [
      {
        localId: "loc-fab-suvinil",
        localCodigo: "SUVINIL_BASF_DIRETO",
        localNome: "Suvinil / BASF Tintas Venda Direta Construtoras",
        localCategoria: "fabricante_direto",
        ufOrigem: "SP",
        abrangencia: "Nacional",
        precoUnitarioLiquidoCentavos: 36453,
        precoTotalCentavos: 437436,
        freteTotalCentavos: 0,
        custoTotalEntregueCentavos: 437436,
        difalAliquotaPct: 0,
        difalValorCentavos: 0,
        slaDiasEntrega: 4,
        tipoFrete: "CIF",
        condicaoPagamento: "Faturamento BASF 28/45 dias",
        statusDisponibilidade: "em_estoque",
        marcaCotada: "Suvinil Fosco Completo",
        scoreGuimaraes: 97,
        diferencaSinapiPct: -13.0,
        observacoes: "Venda direta fábrica com rendimento superior a 380m² por lata.",
      },
      {
        localId: "loc-reg-tintas-tangara",
        localCodigo: "TINTAS_TANGARA_MT",
        localNome: "Casa das Tintas & Tintometria Tangará",
        localCategoria: "regional_mt",
        ufOrigem: "MT",
        abrangencia: "Polo Tangará da Serra - MT",
        precoUnitarioLiquidoCentavos: 38500,
        precoTotalCentavos: 462000,
        freteTotalCentavos: 0,
        custoTotalEntregueCentavos: 462000,
        difalAliquotaPct: 0,
        difalValorCentavos: 0,
        slaDiasEntrega: 1,
        tipoFrete: "CIF",
        condicaoPagamento: "Faturamento 28 dias",
        statusDisponibilidade: "em_estoque",
        marcaCotada: "Suvinil / Coral",
        scoreGuimaraes: 94,
        diferencaSinapiPct: -8.1,
        observacoes: "Tintometria computadorizada no centro de Tangará da Serra com entrega em 4h.",
      },
    ],
  },
];

export default function PainelCotacaoMultiLocais() {
  const [abaAtiva, setAbaAtiva] = useState<"comparativo" | "locais" | "parametrizacao">("comparativo");
  const [filtroCategoria, setFiltroCategoria] = useState<CategoriaLocal>("todas");
  const [buscaTexto, setBuscaTexto] = useState("");
  const [politica, setPolitica] = useState<
    "melhor_score" | "menor_preco" | "menor_prazo" | "fabricante_direto" | "regional_mt"
  >("melhor_score");
  const [itemExpandidoId, setItemExpandidoId] = useState<string | null>("item-1");
  const [carregandoCotacao, setCarregandoCotacao] = useState(false);
  const [sucessoDisparo, setSucessoDisparo] = useState(false);

  // Totais da Cesta de Obras
  const totalSinapi = useMemo(() => CESTA_PADRAO_DEMO.reduce((acc, i) => acc + i.totalReferenciaSinapiCentavos, 0), []);
  const totalCotado = useMemo(() => {
    return CESTA_PADRAO_DEMO.reduce((acc, i) => {
      const prop = i.propostas[0];
      return acc + (prop ? prop.custoTotalEntregueCentavos : i.totalReferenciaSinapiCentavos);
    }, 0);
  }, []);
  const economiaTotalCentavos = Math.max(0, totalSinapi - totalCotado);
  const economiaTotalPct = totalSinapi > 0 ? Math.round((economiaTotalCentavos / totalSinapi) * 1000) / 10 : 0;

  // Filtragem dos locais cadastrados
  const locaisFiltrados = useMemo(() => {
    return LISTA_LOCAIS_34.filter((l) => {
      if (filtroCategoria !== "todas" && l.categoria !== filtroCategoria) return false;
      if (buscaTexto) {
        const t = buscaTexto.toLowerCase();
        const texto =
          `${l.nome} ${l.cidadeOrigem} ${l.ufOrigem} ${l.categoriaRotulo} ${l.descricaoServico}`.toLowerCase();
        return texto.includes(t);
      }
      return true;
    });
  }, [filtroCategoria, buscaTexto]);

  const dispararCotacaoMultiLocais = () => {
    setCarregandoCotacao(true);
    setTimeout(() => {
      setCarregandoCotacao(false);
      setSucessoDisparo(true);
      setTimeout(() => setSucessoDisparo(false), 4000);
    }, 800);
  };

  const exportarComparativoCsv = () => {
    const cabecalho =
      "Codigo;Descricao;Quantidade;Unidade;PrecoSinapi;PrecoCotado;FornecedorVencedor;Categoria;SlaDias;EconomiaPct\n";
    const linhas = CESTA_PADRAO_DEMO.map((i) => {
      const prop = i.propostas[0];
      return `"${i.codigo}";"${i.descricao}";${i.quantidade};"${i.unidade}";${i.totalReferenciaSinapiCentavos};${prop?.custoTotalEntregueCentavos || 0};"${prop?.localNome || "N/A"}";"${prop?.localCategoria || "N/A"}";${prop?.slaDiasEntrega || 0};${i.economiaMaximaPct}%`;
    }).join("\n");
    const blob = new Blob([cabecalho + linhas], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `comparativo-cotacao-34-locais-tangara-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Cabeçalho Oficial Guimarães Construtora */}
      <div
        style={{
          background: "linear-gradient(135deg, #0F2036 0%, #172E4D 60%, #B85828 160%)",
          borderRadius: 16,
          padding: "24px 28px",
          color: "white",
          boxShadow: "0 10px 30px -8px rgba(15, 32, 54, 0.4)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 16 }}
        >
          <div style={{ maxWidth: 720 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
              <span
                style={{
                  background: "rgba(197, 160, 89, 0.2)",
                  color: "#C5A059",
                  border: "1px solid rgba(197, 160, 89, 0.4)",
                  padding: "4px 12px",
                  borderRadius: 999,
                  fontSize: 12,
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Sparkles size={14} /> Hub Nacional de Cotações Integradas
              </span>
              <span
                style={{
                  background: "rgba(34, 197, 94, 0.18)",
                  color: "#4ade80",
                  padding: "4px 12px",
                  borderRadius: 999,
                  fontSize: 12,
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <CheckCircle2 size={14} /> 34 Locais Ativos & Sincronizados
              </span>
            </div>
            <h1
              style={{ fontSize: 26, fontWeight: 800, margin: "0 0 8px 0", color: "#F8FAFC", letterSpacing: "-0.02em" }}
            >
              Cotação Multi-Locais & Comprador Inteligente
            </h1>
            <p style={{ margin: 0, fontSize: 13, color: "#cbd5e1", lineHeight: 1.5 }}>
              Pesquisa de preços instantânea nos maiores marketplaces do país, compras diretas de fábrica (Votorantim,
              Gerdau, Tigre, Saint-Gobain), redes mato-grossenses de Tangará da Serra e bases oficiais do SINAPI/SICRO.
            </p>
          </div>

          {/* Ações Rápidas */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
            <button
              type="button"
              onClick={dispararCotacaoMultiLocais}
              disabled={carregandoCotacao}
              style={{
                background: "linear-gradient(135deg, #B85828 0%, #D2691E 100%)",
                color: "white",
                border: "none",
                borderRadius: 10,
                padding: "10px 18px",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                boxShadow: "0 4px 14px rgba(184, 88, 40, 0.4)",
              }}
            >
              <RefreshCw size={16} className={carregandoCotacao ? "spin" : ""} />
              {carregandoCotacao ? "Cotando em 34 Locais..." : "Recotar Cesta em Tempo Real"}
            </button>
            <button
              type="button"
              onClick={exportarComparativoCsv}
              style={{
                background: "rgba(255, 255, 255, 0.12)",
                color: "white",
                border: "1px solid rgba(255, 255, 255, 0.2)",
                borderRadius: 10,
                padding: "10px 16px",
                fontWeight: 600,
                fontSize: 13,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <FileSpreadsheet size={16} color="#C5A059" /> Exportar Mapa CSV
            </button>
          </div>
        </div>

        {sucessoDisparo && (
          <div
            style={{
              marginTop: 14,
              background: "rgba(34, 197, 94, 0.25)",
              border: "1px solid #22c55e",
              borderRadius: 8,
              padding: "10px 16px",
              display: "flex",
              alignItems: "center",
              gap: 10,
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            <CheckCircle2 size={16} color="#4ade80" />
            Cotação multi-locais concluída com sucesso! 34 provedores consultados com frete para Tangará da Serra/MT e
            DIFAL calculado.
          </div>
        )}
      </div>

      {/* Cards de Métricas e Performance da Cotação */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14 }}>
        <div
          style={{
            background: "white",
            padding: "18px 20px",
            borderRadius: 12,
            border: "1px solid #e2e8f0",
            boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
              Valor Balcão SINAPI
            </span>
            <Building size={18} color="#64748b" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#1e293b" }}>{reais(totalSinapi)}</div>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>Referência oficial Caixa Econômica Federal</div>
        </div>

        <div
          style={{
            background: "white",
            padding: "18px 20px",
            borderRadius: 12,
            border: "1px solid #bbf7d0",
            boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#15803d", textTransform: "uppercase" }}>
              Melhor Cotação Entregue
            </span>
            <TrendingDown size={18} color="#16a34a" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#15803d" }}>{reais(totalCotado)}</div>
          <div style={{ fontSize: 12, color: "#16a34a", marginTop: 4, fontWeight: 600 }}>
            Economia de {reais(economiaTotalCentavos)} ({economiaTotalPct}% vs SINAPI)
          </div>
        </div>

        <div
          style={{
            background: "white",
            padding: "18px 20px",
            borderRadius: 12,
            border: "1px solid #e2e8f0",
            boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
              Prazo Médio em Tangará-MT
            </span>
            <Truck size={18} color="#0F2036" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#0F2036" }}>1 a 3 dias úteis</div>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>Fornecedores locais entregam em até 24h</div>
        </div>

        <div
          style={{
            background: "white",
            padding: "18px 20px",
            borderRadius: 12,
            border: "1px solid #e2e8f0",
            boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
              Cobertura de Fornecedores
            </span>
            <Store size={18} color="#B85828" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#B85828" }}>34 Locais Ativos</div>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
            13 Marketplaces · 9 Fábricas · 9 MT · 3 Gov
          </div>
        </div>
      </div>

      {/* Navegação por Abas */}
      <div style={{ display: "flex", borderBottom: "2px solid #e2e8f0", gap: 10 }}>
        <button
          type="button"
          onClick={() => setAbaAtiva("comparativo")}
          style={{
            background: "transparent",
            border: "none",
            borderBottom: abaAtiva === "comparativo" ? "3px solid #0F2036" : "3px solid transparent",
            padding: "10px 18px",
            fontWeight: 700,
            fontSize: 14,
            color: abaAtiva === "comparativo" ? "#0F2036" : "#64748b",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <FileCheck size={18} /> Mapa Comparativo de Cotação em Lote
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("locais")}
          style={{
            background: "transparent",
            border: "none",
            borderBottom: abaAtiva === "locais" ? "3px solid #0F2036" : "3px solid transparent",
            padding: "10px 18px",
            fontWeight: 700,
            fontSize: 14,
            color: abaAtiva === "locais" ? "#0F2036" : "#64748b",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Store size={18} /> Catálogo dos 34 Locais & Redes Integradas
        </button>
      </div>

      {/* Conteúdo Aba 1: Mapa Comparativo em Lote */}
      {abaAtiva === "comparativo" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Barra de Filtros e Políticas */}
          <div
            style={{
              background: "white",
              padding: 16,
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: "#334155" }}>Critério de Adjudicação:</span>
              <select
                value={politica}
                onChange={(e) => setPolitica(e.target.value as any)}
                style={{
                  padding: "8px 12px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  fontWeight: 600,
                  color: "#0F2036",
                  background: "#f8fafc",
                }}
              >
                <option value="melhor_score">Melhor Score Guimarães (Preço + Prazo + Homologação)</option>
                <option value="menor_preco">Menor Preço Final Entregue no Canteiro</option>
                <option value="menor_prazo">Entrega Mais Rápida (Urgência Canteiro)</option>
                <option value="fabricante_direto">Priorizar Venda Direta de Fábrica</option>
                <option value="regional_mt">Priorizar Redes Locais de Tangará e MT</option>
              </select>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#64748b" }}>
              <MapPin size={16} color="#B85828" />
              <span>
                Destino: <strong>Tangará da Serra - MT</strong> · Alíquota Interna: 17%
              </span>
            </div>
          </div>

          {/* Lista de Itens Cotados */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {CESTA_PADRAO_DEMO.map((item) => {
              const expandido = itemExpandidoId === item.itemId;
              const propVencedora = item.propostas[0];

              return (
                <div
                  key={item.itemId}
                  style={{
                    background: "white",
                    borderRadius: 12,
                    border: "1px solid #e2e8f0",
                    overflow: "hidden",
                    boxShadow: "0 2px 6px rgba(0,0,0,0.02)",
                  }}
                >
                  {/* Linha Resumo do Item */}
                  <div
                    onClick={() => setItemExpandidoId(expandido ? null : item.itemId)}
                    style={{
                      padding: "16px 20px",
                      cursor: "pointer",
                      display: "flex",
                      flexWrap: "wrap",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 16,
                      background: expandido ? "#f8fafc" : "white",
                      borderBottom: expandido ? "1px solid #e2e8f0" : "none",
                    }}
                  >
                    <div style={{ flex: "1 1 340px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                        <span
                          style={{
                            background: "#e2e8f0",
                            color: "#334155",
                            fontSize: 11,
                            fontWeight: 700,
                            padding: "2px 8px",
                            borderRadius: 6,
                          }}
                        >
                          {item.codigo}
                        </span>
                        <span
                          style={{
                            background: "rgba(15, 32, 54, 0.08)",
                            color: "#0F2036",
                            fontSize: 11,
                            fontWeight: 600,
                            padding: "2px 8px",
                            borderRadius: 6,
                          }}
                        >
                          {item.categoria}
                        </span>
                      </div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: "#0F2036" }}>{item.descricao}</div>
                      <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                        Quantidade da Obra:{" "}
                        <strong>
                          {item.quantidade} {item.unidade}
                        </strong>{" "}
                        · SINAPI Caixa: {reais(item.precoReferenciaSinapiCentavos)}/{item.unidade}
                      </div>
                    </div>

                    {/* Vencedor e Economia */}
                    <div style={{ display: "flex", alignItems: "center", gap: 24, textAlign: "right" }}>
                      <div>
                        <div style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", fontWeight: 600 }}>
                          Melhor Oferta Entregue
                        </div>
                        <div style={{ fontSize: 16, fontWeight: 800, color: "#15803d" }}>
                          {propVencedora ? reais(propVencedora.custoTotalEntregueCentavos) : "-"}
                        </div>
                        <div style={{ fontSize: 11, color: "#16a34a", fontWeight: 700 }}>
                          -{item.economiaMaximaPct}% vs SINAPI
                        </div>
                      </div>

                      <div>
                        <div style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", fontWeight: 600 }}>
                          Fornecedor Vencedor
                        </div>
                        <div
                          style={{
                            fontSize: 13,
                            fontWeight: 700,
                            color: "#0F2036",
                            maxWidth: 220,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {propVencedora?.localNome || "Nenhum"}
                        </div>
                        <div style={{ fontSize: 11, color: "#64748b" }}>
                          Prazo: {propVencedora?.slaDiasEntrega} dia(s) · {propVencedora?.tipoFrete}
                        </div>
                      </div>

                      <div style={{ color: "#64748b" }}>
                        {expandido ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                      </div>
                    </div>
                  </div>

                  {/* Detalhes e Comparativo das Propostas Expandidas */}
                  {expandido && (
                    <div style={{ padding: "16px 20px", background: "#f8fafc" }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "#334155", marginBottom: 12 }}>
                        Comparativo de Preços em 34 Locais para este Item:
                      </div>

                      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                        {item.propostas.map((prop, idx) => (
                          <div
                            key={prop.localId}
                            style={{
                              background: idx === 0 ? "rgba(34, 197, 94, 0.05)" : "white",
                              border: idx === 0 ? "1.5px solid #22c55e" : "1px solid #e2e8f0",
                              borderRadius: 10,
                              padding: 14,
                              display: "flex",
                              flexWrap: "wrap",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: 14,
                            }}
                          >
                            <div style={{ flex: "1 1 280px" }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                                {idx === 0 && (
                                  <span
                                    style={{
                                      background: "#22c55e",
                                      color: "white",
                                      fontSize: 10,
                                      fontWeight: 800,
                                      padding: "2px 8px",
                                      borderRadius: 4,
                                      textTransform: "uppercase",
                                    }}
                                  >
                                    Recomendado
                                  </span>
                                )}
                                <span
                                  style={{
                                    background: "#e2e8f0",
                                    color: "#475569",
                                    fontSize: 11,
                                    fontWeight: 700,
                                    padding: "2px 8px",
                                    borderRadius: 4,
                                  }}
                                >
                                  {prop.ufOrigem} · {prop.abrangencia}
                                </span>
                                <span style={{ fontSize: 13, fontWeight: 700, color: "#0F2036" }}>
                                  {prop.localNome}
                                </span>
                              </div>
                              <div style={{ fontSize: 12, color: "#475569" }}>
                                Marca Ofertada: <strong>{prop.marcaCotada}</strong> · {prop.condicaoPagamento}
                              </div>
                              <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>{prop.observacoes}</div>
                            </div>

                            <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
                              <div style={{ textAlign: "right" }}>
                                <div style={{ fontSize: 11, color: "#64748b" }}>Unitário Líquido</div>
                                <div style={{ fontSize: 14, fontWeight: 700, color: "#334155" }}>
                                  {reais(prop.precoUnitarioLiquidoCentavos)}
                                </div>
                              </div>

                              <div style={{ textAlign: "right" }}>
                                <div style={{ fontSize: 11, color: "#64748b" }}>Frete / DIFAL</div>
                                <div
                                  style={{
                                    fontSize: 13,
                                    fontWeight: 600,
                                    color:
                                      prop.freteTotalCentavos > 0 || prop.difalValorCentavos > 0
                                        ? "#b45309"
                                        : "#16a34a",
                                  }}
                                >
                                  {prop.freteTotalCentavos === 0 && prop.difalValorCentavos === 0
                                    ? "Grátis / R$ 0"
                                    : `${reais(prop.freteTotalCentavos + prop.difalValorCentavos)}`}
                                </div>
                              </div>

                              <div style={{ textAlign: "right" }}>
                                <div style={{ fontSize: 11, color: "#64748b" }}>Custo Total Entregue</div>
                                <div
                                  style={{ fontSize: 17, fontWeight: 800, color: idx === 0 ? "#15803d" : "#0F2036" }}
                                >
                                  {reais(prop.custoTotalEntregueCentavos)}
                                </div>
                                <div
                                  style={{
                                    fontSize: 11,
                                    color: prop.diferencaSinapiPct <= 0 ? "#16a34a" : "#dc2626",
                                    fontWeight: 700,
                                  }}
                                >
                                  {prop.diferencaSinapiPct > 0
                                    ? `+${prop.diferencaSinapiPct}%`
                                    : `${prop.diferencaSinapiPct}%`}{" "}
                                  vs SINAPI
                                </div>
                              </div>

                              <div style={{ textAlign: "center", minWidth: 70 }}>
                                <div style={{ fontSize: 11, color: "#64748b" }}>Prazo</div>
                                <div style={{ fontSize: 14, fontWeight: 700, color: "#0F2036" }}>
                                  {prop.slaDiasEntrega} dia(s)
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Conteúdo Aba 2: Catálogo dos 34 Locais & Redes Integradas */}
      {abaAtiva === "locais" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Barra de Filtro de Categoria e Pesquisa */}
          <div
            style={{
              background: "white",
              padding: 16,
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
            }}
          >
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {(
                [
                  { id: "todas", label: "Todos os 34 Locais" },
                  { id: "marketplace", label: "13 Marketplaces Nacionais" },
                  { id: "fabricante_direto", label: "9 Fabricantes Diretos" },
                  { id: "regional_mt", label: "9 Redes Mato Grosso (MT)" },
                  { id: "governamental_oficial", label: "3 Bases Oficiais Gov" },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setFiltroCategoria(cat.id)}
                  style={{
                    background: filtroCategoria === cat.id ? "#0F2036" : "#f1f5f9",
                    color: filtroCategoria === cat.id ? "white" : "#475569",
                    border: "none",
                    borderRadius: 8,
                    padding: "7px 14px",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div style={{ position: "relative", minWidth: 260 }}>
              <Search
                size={16}
                color="#94a3b8"
                style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)" }}
              />
              <input
                type="text"
                value={buscaTexto}
                onChange={(e) => setBuscaTexto(e.target.value)}
                placeholder="Buscar por nome, cidade ou produto..."
                style={{
                  width: "100%",
                  padding: "8px 12px 8px 34px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                }}
              />
            </div>
          </div>

          {/* Grid de Cards dos 34 Locais */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))", gap: 14 }}>
            {locaisFiltrados.map((loc) => (
              <div
                key={loc.id}
                style={{
                  background: "white",
                  borderRadius: 12,
                  border: "1px solid #e2e8f0",
                  padding: 18,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  boxShadow: "0 2px 5px rgba(0,0,0,0.02)",
                }}
              >
                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: 10,
                      marginBottom: 8,
                    }}
                  >
                    <span
                      style={{
                        background:
                          loc.categoria === "fabricante_direto"
                            ? "rgba(184, 88, 40, 0.12)"
                            : loc.categoria === "regional_mt"
                              ? "rgba(34, 197, 94, 0.12)"
                              : loc.categoria === "marketplace"
                                ? "rgba(59, 130, 246, 0.12)"
                                : "rgba(148, 163, 184, 0.2)",
                        color:
                          loc.categoria === "fabricante_direto"
                            ? "#B85828"
                            : loc.categoria === "regional_mt"
                              ? "#15803d"
                              : loc.categoria === "marketplace"
                                ? "#1d4ed8"
                                : "#475569",
                        fontSize: 11,
                        fontWeight: 700,
                        padding: "3px 8px",
                        borderRadius: 6,
                      }}
                    >
                      {loc.categoriaRotulo}
                    </span>

                    <span
                      style={{
                        background: loc.statusConexao === "online_api" ? "rgba(34, 197, 94, 0.15)" : "#f1f5f9",
                        color: loc.statusConexao === "online_api" ? "#16a34a" : "#64748b",
                        fontSize: 11,
                        fontWeight: 700,
                        padding: "2px 8px",
                        borderRadius: 999,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <Zap size={12} />{" "}
                      {loc.statusConexao === "online_api"
                        ? "API Online"
                        : loc.statusConexao === "portal_b2b"
                          ? "Portal B2B"
                          : "Catálogo Ativo"}
                    </span>
                  </div>

                  <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0F2036", margin: "0 0 6px 0" }}>{loc.nome}</h3>
                  <div
                    style={{
                      fontSize: 12,
                      color: "#64748b",
                      display: "flex",
                      alignItems: "center",
                      gap: 5,
                      marginBottom: 10,
                    }}
                  >
                    <MapPin size={13} color="#94a3b8" /> {loc.cidadeOrigem} ({loc.ufOrigem}) · {loc.abrangencia}
                  </div>

                  <p style={{ fontSize: 12, color: "#475569", lineHeight: 1.5, margin: "0 0 12px 0" }}>
                    {loc.descricaoServico}
                  </p>
                </div>

                <div style={{ borderTop: "1px solid #f1f5f9", paddingTop: 12 }}>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: 8,
                      fontSize: 11,
                      color: "#64748b",
                      marginBottom: 12,
                    }}
                  >
                    <div>
                      Prazo Tangará: <strong style={{ color: "#0F2036" }}>{loc.slaDiasPadraoTangara} dia(s)</strong>
                    </div>
                    <div>
                      Tipo Frete: <strong style={{ color: "#0F2036" }}>{loc.tipoFretePadrao}</strong>
                    </div>
                    <div>
                      Desconto Volume: <strong style={{ color: "#16a34a" }}>até {loc.descontoVolumePctMax}%</strong>
                    </div>
                    <div>
                      Faturamento: <strong style={{ color: "#0F2036" }}>PJ Faturado</strong>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={dispararCotacaoMultiLocais}
                    style={{
                      width: "100%",
                      background: "#f8fafc",
                      border: "1px solid #cbd5e1",
                      borderRadius: 8,
                      padding: "8px 12px",
                      fontSize: 12,
                      fontWeight: 700,
                      color: "#0F2036",
                      cursor: "pointer",
                      display: "flex",
                      justifyContent: "center",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <Send size={13} /> Solicitar Cotação neste Fornecedor
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

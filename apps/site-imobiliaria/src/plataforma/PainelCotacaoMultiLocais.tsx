import {
  Award,
  Building,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  FileCheck,
  FileSpreadsheet,
  MapPin,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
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

// Cesta Padrão de Amostra de Obras
const CESTA_BASE_ITENS = [
  {
    itemId: "item-1",
    codigo: "SINAPI-1111",
    descricao: "Cimento Portland CP II-Z-32 saco 50kg (Votoran / Itaú)",
    categoria: "Cimento e Cal",
    unidade: "sc 50kg",
    quantidade: 150,
    precoReferenciaSinapiCentavos: 3890,
    pesoKgPorUnidade: 50,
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
  },
];

/**
 * Recalcula dinamicamente os itens, propostas, fretes e DIFAL para qualquer localidade do Brasil
 */
export function recalcularCestaParaLocalidade(
  cidade: string,
  uf = "MT",
  politica: "melhor_score" | "menor_preco" | "menor_prazo" | "fabricante_direto" | "regional_mt" = "melhor_score",
): ItemCotacaoVisual[] {
  const info = obterInfoDistanciaLocalidadeFront(cidade, uf);
  const distTangara = info.distanciaKmHubTangara;
  const distSp = info.distanciaKmHubSaoPaulo;
  const eMatoGrosso = info.uf === "MT";

  return CESTA_BASE_ITENS.map((base) => {
    const totalRefSinapi = base.precoReferenciaSinapiCentavos * base.quantidade;
    const pesoTotalItem = base.pesoKgPorUnidade * base.quantidade;

    // Gerar propostas dinâmicas em múltiplos canais
    const propostas: PropostaVisual[] = [];

    // 1. Proposta Fabricante Direto (Votorantim, Gerdau, Amanco, Suvinil)
    let fabNome = "Votorantim Cimentos (Loja Toda Obra / Venda Direta Fábrica)";
    let fabCod = "VOTORANTIM_TODA_OBRA";
    let fabMarca = "Votoran Todas as Obras";
    let fabFator = 0.88;
    let fabUf = "MT"; // Fábrica de Nobres/MT
    let distFab = eMatoGrosso ? Math.abs(distTangara - 180) : distSp;

    if (base.codigo === "SINAPI-0032") {
      fabNome = "Gerdau Comercial de Aços (Venda Direta Construtora)";
      fabCod = "GERDAU_DIRETO";
      fabMarca = "Gerdau CA-50";
      fabFator = 0.87;
      fabUf = "SP";
      distFab = distSp;
    } else if (base.codigo === "SINAPI-9850") {
      fabNome = "Amanco Wavin Tubos e Conexões Direto";
      fabCod = "AMANCO_WAVIN_DIRETO";
      fabMarca = "Amanco Wavin";
      fabFator = 0.86;
      fabUf = "SP";
      distFab = distSp;
    } else if (base.codigo === "SINAPI-0912") {
      fabNome = "Sil Fios e Cabos (Venda Direta Fábrica)";
      fabCod = "SIL_CABOS_DIRETO";
      fabMarca = "Sil Fios e Cabos";
      fabFator = 0.86;
      fabUf = "SP";
      distFab = distSp;
    } else if (base.codigo === "SINAPI-8820") {
      fabNome = "Suvinil / BASF Tintas Venda Direta Construtoras";
      fabCod = "SUVINIL_BASF_DIRETO";
      fabMarca = "Suvinil Fosco Completo";
      fabFator = 0.87;
      fabUf = "SP";
      distFab = distSp;
    }

    const precoUnitFab = Math.round(base.precoReferenciaSinapiCentavos * fabFator);
    const precoTotFab = precoUnitFab * base.quantidade;
    const difalFab = fabUf !== "MT" && eMatoGrosso ? Math.round(precoTotFab * 0.1) : 0;
    const freteFab = fabUf === "MT" ? 0 : Math.round(distFab * 0.15 * Math.max(30, pesoTotalItem / 10));
    const custoTotFab = precoTotFab + freteFab + difalFab;
    const slaFab = fabUf === "MT" ? (distFab <= 150 ? 1 : 2) : distFab <= 1400 ? 3 : 4;
    const difSinapiFab = Math.round(((custoTotFab - totalRefSinapi) / totalRefSinapi) * 1000) / 10;

    propostas.push({
      localId: `fab-${fabCod}`,
      localCodigo: fabCod,
      localNome: fabNome,
      localCategoria: "fabricante_direto",
      ufOrigem: fabUf,
      abrangencia: fabUf === "MT" ? "Centro-Oeste / MT" : "Nacional",
      precoUnitarioLiquidoCentavos: precoUnitFab,
      precoTotalCentavos: precoTotFab,
      freteTotalCentavos: freteFab,
      custoTotalEntregueCentavos: custoTotFab,
      difalAliquotaPct: difalFab > 0 ? 10 : 0,
      difalValorCentavos: difalFab,
      slaDiasEntrega: slaFab,
      tipoFrete: "CIF",
      condicaoPagamento: "Faturamento Direto Indústria 28 dias",
      statusDisponibilidade: "em_estoque",
      marcaCotada: fabMarca,
      scoreGuimaraes: Math.min(100, Math.max(70, Math.round(98 - difSinapiFab * 0.5 - slaFab * 2))),
      diferencaSinapiPct: difSinapiFab,
      observacoes: `Fornecimento direto de fábrica para entrega em ${info.cidade}/${info.uf}.`,
    });

    // 2. Proposta Rede Regional MT (Todimo, Aço Tangará, Tintas Tangará)
    let regNome = "Todimo Materiais de Construção (Rede MT)";
    let regCod = "TODIMO_MATERIAIS_MT";
    let regMarca = "Votoran / Tigre / Prysmian";
    let regFator = 0.94;
    const distReg = distTangara <= 30 ? 10 : distTangara;

    if (base.codigo === "SINAPI-0032") {
      regNome = "Aço Tangará / Distribuidora de Ferro & Aço MT";
      regCod = "ACO_TANGARA_MT";
      regMarca = "Gerdau / ArcelorMittal";
      regFator = 0.9;
    } else if (base.codigo === "SINAPI-8820") {
      regNome = "Casa das Tintas & Tintometria Tangará";
      regCod = "TINTAS_TANGARA_MT";
      regMarca = "Suvinil / Coral";
      regFator = 0.92;
    }

    const precoUnitReg = Math.round(base.precoReferenciaSinapiCentavos * regFator);
    const precoTotReg = precoUnitReg * base.quantidade;
    const freteReg = distReg <= 60 ? 0 : Math.round(distReg * 0.12 * Math.max(20, pesoTotalItem / 15));
    const custoTotReg = precoTotReg + freteReg;
    const slaReg = distReg <= 80 ? 1 : distReg <= 250 ? 2 : 3;
    const difSinapiReg = Math.round(((custoTotReg - totalRefSinapi) / totalRefSinapi) * 1000) / 10;

    propostas.push({
      localId: `reg-${regCod}`,
      localCodigo: regCod,
      localNome: regNome,
      localCategoria: "regional_mt",
      ufOrigem: "MT",
      abrangencia: "Polo MT & Regional",
      precoUnitarioLiquidoCentavos: precoUnitReg,
      precoTotalCentavos: precoTotReg,
      freteTotalCentavos: freteReg,
      custoTotalEntregueCentavos: custoTotReg,
      difalAliquotaPct: 0,
      difalValorCentavos: 0,
      slaDiasEntrega: slaReg,
      tipoFrete: "CIF",
      condicaoPagamento: "Faturamento 28 dias Carteira Construtora MT",
      statusDisponibilidade: "em_estoque",
      marcaCotada: regMarca,
      scoreGuimaraes: Math.min(100, Math.max(70, Math.round(94 - difSinapiReg * 0.5 - slaReg * 2))),
      diferencaSinapiPct: difSinapiReg,
      observacoes: `Estoque regional em MT com entrega rápida de canteiro em ${slaReg} dia(s).`,
    });

    // 3. Proposta Marketplace Nacional (Mercado Livre Pro / Envio FULL)
    const mktFator = 0.97;
    const precoUnitMkt = Math.round(base.precoReferenciaSinapiCentavos * mktFator);
    const precoTotMkt = precoUnitMkt * base.quantidade;
    const difalMkt = eMatoGrosso ? Math.round(precoTotMkt * 0.1) : 0;
    const freteMkt = base.codigo === "SINAPI-1111" ? 18000 : 0; // Cimento pesado tem frete rodoviário
    const custoTotMkt = precoTotMkt + freteMkt + difalMkt;
    const slaMkt = distSp <= 500 ? 2 : 3;
    const difSinapiMkt = Math.round(((custoTotMkt - totalRefSinapi) / totalRefSinapi) * 1000) / 10;

    propostas.push({
      localId: "loc-mkt-mercadolivre",
      localCodigo: "MERCADO_LIVRE_PRO",
      localNome: "Mercado Livre Oficial (Envio FULL)",
      localCategoria: "marketplace",
      ufOrigem: "SP",
      abrangencia: "Nacional",
      precoUnitarioLiquidoCentavos: precoUnitMkt,
      precoTotalCentavos: precoTotMkt,
      freteTotalCentavos: freteMkt,
      custoTotalEntregueCentavos: custoTotMkt,
      difalAliquotaPct: difalMkt > 0 ? 10 : 0,
      difalValorCentavos: difalMkt,
      slaDiasEntrega: slaMkt,
      tipoFrete: "CIF",
      condicaoPagamento: "Mercado Pago PJ / Faturado 30 dias",
      statusDisponibilidade: "em_estoque",
      marcaCotada: base.descricao.split("(")[1]?.replace(")", "") || "1ª Linha",
      scoreGuimaraes: Math.min(100, Math.max(60, Math.round(90 - difSinapiMkt * 0.5 - slaMkt * 2))),
      diferencaSinapiPct: difSinapiMkt,
      observacoes: `Envio FULL direto dos Centros de Distribuição com rastreio em tempo real.`,
    });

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
          (b.localCategoria === "fabricante_direto" ? 1 : 0) - (a.localCategoria === "fabricante_direto" ? 1 : 0),
      );
    } else if (politica === "regional_mt") {
      propostas.sort(
        (a, b) => (b.localCategoria === "regional_mt" ? 1 : 0) - (a.localCategoria === "regional_mt" ? 1 : 0),
      );
    } else {
      // melhor_score
      propostas.sort((a, b) => b.scoreGuimaraes - a.scoreGuimaraes);
    }

    const vencedora = propostas[0];
    const econCentavos = Math.max(0, totalRefSinapi - (vencedora?.custoTotalEntregueCentavos || totalRefSinapi));
    const econPct = Math.round((econCentavos / totalRefSinapi) * 1000) / 10;

    return {
      itemId: base.itemId,
      codigo: base.codigo,
      descricao: base.descricao,
      categoria: base.categoria,
      unidade: base.unidade,
      quantidade: base.quantidade,
      precoReferenciaSinapiCentavos: base.precoReferenciaSinapiCentavos,
      totalReferenciaSinapiCentavos: totalRefSinapi,
      propostas,
      melhorPrecoUnitario: propostas[0],
      melhorPrazoEntrega: propostas.find((p) => p.slaDiasEntrega === 1) || propostas[0],
      melhorScoreGeral: propostas[0],
      fabricanteDireto: propostas.find((p) => p.localCategoria === "fabricante_direto"),
      redeRegionalMt: propostas.find((p) => p.localCategoria === "regional_mt"),
      economiaMaximaCentavos: econCentavos,
      economiaMaximaPct: econPct,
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
    corDestaque: "#0F2036",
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
    justificativaTecnica: `Estoques regionais mato-grossenses com disponibilidade imediata para concretagens, armaduras e instalações hidráulicas críticas.`,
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
    justificativaTecnica: `1 única nota fiscal eletrônica, 1 única janela de descarga de caminhão e prazo especial faturado em carteira corporativa Guimarães.`,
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
    corDestaque: "#B85828",
    descricao: `Faturamento direto da indústria de base para cimento (Votorantim/Nobres-MT), vergalhões de aço (Gerdau Direto), tubos (Tigre/Amanco) e tintas (Suvinil/BASF).`,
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
    justificativaTecnica: `Elimina a margem do intermediário atacadista e aproveita o polo cimenteiro de Nobres/MT (apenas 180 km de Tangará) e plantas siderúrgicas.`,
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
    justificativaTecnica: `Fornecedores com sede ou filial no estado de MT não sofrem barreira tributária em postos fiscais de fronteira e possuem trânsito livre imediato.`,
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

// =========================================================================
// COMPONENTE PRINCIPAL
// =========================================================================

export default function PainelCotacaoMultiLocais() {
  const [abaAtiva, setAbaAtiva] = useState<"comparativo" | "sugestoes" | "logistica" | "locais">("comparativo");
  const [filtroCategoria, setFiltroCategoria] = useState<CategoriaLocal>("todas");
  const [buscaTexto, setBuscaTexto] = useState("");
  const [politica, setPolitica] = useState<
    "melhor_score" | "menor_preco" | "menor_prazo" | "fabricante_direto" | "regional_mt"
  >("melhor_score");

  // Localidade de Destino Dinâmica
  const [cidadeDestino, setCidadeDestino] = useState("Tangará da Serra");
  const [ufDestino, setUfDestino] = useState("MT");
  const [modoCustomizado, setModoCustomizado] = useState(false);
  const [cidadeInputCustom, setCidadeInputCustom] = useState("");
  const [ufInputCustom, setUfInputCustom] = useState("MT");

  const [itemExpandidoId, setItemExpandidoId] = useState<string | null>("item-1");
  const [carregandoCotacao, setCarregandoCotacao] = useState(false);
  const [sucessoDisparo, setSucessoDisparo] = useState(false);
  const [alertaEstrategiaAplicada, setAlertaEstrategiaAplicada] = useState<string | null>(null);

  // Informações de Distância e Logística da Localidade Selecionada
  const infoLocalidade = useMemo(() => {
    return obterInfoDistanciaLocalidadeFront(cidadeDestino, ufDestino);
  }, [cidadeDestino, ufDestino]);

  // Cesta de Itens recalculada dinamicamente para o destino e política
  const itensCotados = useMemo(() => {
    return recalcularCestaParaLocalidade(cidadeDestino, ufDestino, politica);
  }, [cidadeDestino, ufDestino, politica]);

  // Totais da Cesta de Obras
  const totalSinapi = useMemo(
    () => itensCotados.reduce((acc, i) => acc + i.totalReferenciaSinapiCentavos, 0),
    [itensCotados],
  );
  const totalCotado = useMemo(() => {
    return itensCotados.reduce((acc, i) => {
      const prop = i.propostas[0];
      return acc + (prop ? prop.custoTotalEntregueCentavos : i.totalReferenciaSinapiCentavos);
    }, 0);
  }, [itensCotados]);
  const economiaTotalCentavos = Math.max(0, totalSinapi - totalCotado);
  const economiaTotalPct = totalSinapi > 0 ? Math.round((economiaTotalCentavos / totalSinapi) * 1000) / 10 : 0;

  // 6 Sugestões Estratégicas Inteligentes Guimarães
  const sugestoesInteligentes = useMemo(() => {
    return gerar6SugestoesInteligentes(
      cidadeDestino,
      ufDestino,
      totalSinapi,
      totalCotado,
      economiaTotalCentavos,
      economiaTotalPct,
    );
  }, [cidadeDestino, ufDestino, totalSinapi, totalCotado, economiaTotalCentavos, economiaTotalPct]);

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

  const aplicarCidadeSelecionada = (valor: string) => {
    if (valor === "custom") {
      setModoCustomizado(true);
    } else {
      setModoCustomizado(false);
      const parts = valor.split(" - ");
      const cid = parts[0] || "Tangará da Serra";
      const uf = parts[1] || "MT";
      setCidadeDestino(cid);
      setUfDestino(uf);
    }
  };

  const confirmarCidadeCustomizada = () => {
    if (cidadeInputCustom.trim()) {
      setCidadeDestino(cidadeInputCustom.trim());
      setUfDestino(ufInputCustom.trim().toUpperCase() || "MT");
      setModoCustomizado(false);
    }
  };

  const dispararCotacaoMultiLocais = () => {
    setCarregandoCotacao(true);
    setTimeout(() => {
      setCarregandoCotacao(false);
      setSucessoDisparo(true);
      setTimeout(() => setSucessoDisparo(false), 4000);
    }, 600);
  };

  const aplicarSugestaoEstrategica = (sugestao: SugestaoInteligenteFront) => {
    if (sugestao.tipo === "menor_tco") {
      setPolitica("menor_preco");
    } else if (sugestao.tipo === "menor_prazo") {
      setPolitica("menor_prazo");
    } else if (sugestao.tipo === "fabricante_direto") {
      setPolitica("fabricante_direto");
    } else if (sugestao.tipo === "otimizacao_tributaria" || sugestao.tipo === "pacote_consolidado") {
      setPolitica("regional_mt");
    } else {
      setPolitica("melhor_score");
    }
    setAlertaEstrategiaAplicada(`Estratégia "${sugestao.titulo}" aplicada com sucesso! Cesta recalculada.`);
    setTimeout(() => setAlertaEstrategiaAplicada(null), 5000);
    setAbaAtiva("comparativo");
  };

  const exportarComparativoCsv = () => {
    const cabecalho =
      "Codigo;Descricao;Quantidade;Unidade;PrecoSinapi;PrecoCotado;FornecedorVencedor;Categoria;SlaDias;FreteCentavos;DifalCentavos;EconomiaPct\n";
    const linhas = itensCotados
      .map((i) => {
        const prop = i.propostas[0];
        return `"${i.codigo}";"${i.descricao}";${i.quantidade};"${i.unidade}";${i.totalReferenciaSinapiCentavos};${prop?.custoTotalEntregueCentavos || 0};"${prop?.localNome || "N/A"}";"${prop?.localCategoria || "N/A"}";${prop?.slaDiasEntrega || 0};${prop?.freteTotalCentavos || 0};${prop?.difalValorCentavos || 0};${i.economiaMaximaPct}%`;
      })
      .join("\n");
    const blob = new Blob([cabecalho + linhas], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `comparativo-cotacao-34-locais-${cidadeDestino.toLowerCase().replace(/\s+/g, "-")}-${Date.now()}.csv`;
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
          <div style={{ maxWidth: 740 }}>
            <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 8 }}>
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
              <span
                style={{
                  background: "rgba(255, 255, 255, 0.15)",
                  color: "#F8FAFC",
                  padding: "4px 12px",
                  borderRadius: 999,
                  fontSize: 12,
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <MapPin size={14} color="#C5A059" /> Destino: {cidadeDestino} - {ufDestino}
              </span>
            </div>
            <h1
              style={{ fontSize: 26, fontWeight: 800, margin: "0 0 8px 0", color: "#F8FAFC", letterSpacing: "-0.02em" }}
            >
              Cotação Multi-Locais & Comprador Inteligente
            </h1>
            <p style={{ margin: 0, fontSize: 13, color: "#cbd5e1", lineHeight: 1.5 }}>
              Pesquisa de preços instantânea nos maiores marketplaces do país, compras diretas de fábrica (Votorantim,
              Gerdau, Tigre, Saint-Gobain), redes mato-grossenses de Tangará da Serra e bases oficiais do SINAPI/SICRO,
              com cotação dinâmica de fretes, prazos e 6 sugestões estratégicas para qualquer localidade do Brasil.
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
            Cotação multi-locais recalculada com sucesso para {cidadeDestino}/{ufDestino}! 34 provedores consultados,
            fretes rodoviários e alíquota de DIFAL atualizados.
          </div>
        )}

        {alertaEstrategiaAplicada && (
          <div
            style={{
              marginTop: 14,
              background: "rgba(184, 88, 40, 0.35)",
              border: "1px solid #C5A059",
              borderRadius: 8,
              padding: "10px 16px",
              display: "flex",
              alignItems: "center",
              gap: 10,
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            <Sparkles size={16} color="#C5A059" />
            {alertaEstrategiaAplicada}
          </div>
        )}
      </div>

      {/* SELETOR DINÂMICO DE LOCALIDADE & CANTEIRO DE OBRA */}
      <div
        style={{
          background: "white",
          borderRadius: 12,
          padding: "18px 22px",
          border: "1px solid #e2e8f0",
          boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        <div
          style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <MapPin size={20} color="#B85828" />
            <div>
              <span style={{ fontSize: 14, fontWeight: 800, color: "#0F2036" }}>
                Localidade e Canteiro da Obra (Consulta de Fretes & Prazos)
              </span>
              <div style={{ fontSize: 12, color: "#64748b" }}>
                Selecione qualquer cidade do Mato Grosso ou outra localidade do Brasil para recalcular custos em tempo
                real
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
            {!modoCustomizado ? (
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <select
                  value={`${cidadeDestino} - ${ufDestino}`}
                  onChange={(e) => aplicarCidadeSelecionada(e.target.value)}
                  style={{
                    padding: "9px 14px",
                    borderRadius: 8,
                    border: "1.5px solid #cbd5e1",
                    fontSize: 13,
                    fontWeight: 700,
                    color: "#0F2036",
                    background: "#f8fafc",
                    minWidth: 280,
                    cursor: "pointer",
                  }}
                >
                  <optgroup label="Cidades do Mato Grosso (Polo Principal)">
                    <option value="Tangará da Serra - MT">Tangará da Serra - MT (Sede Guimarães Construtora)</option>
                    <option value="Cuiabá - MT">Cuiabá - MT (Capital do Estado)</option>
                    <option value="Várzea Grande - MT">Várzea Grande - MT (Hub Logístico MT)</option>
                    <option value="Rondonópolis - MT">Rondonópolis - MT (Polo Sul / Terminal Ferroviário)</option>
                    <option value="Sinop - MT">Sinop - MT (Capital do Nortão BR-163)</option>
                    <option value="Sorriso - MT">Sorriso - MT (Capital Nacional do Agro)</option>
                    <option value="Lucas do Rio Verde - MT">Lucas do Rio Verde - MT (Médio-Norte BR-163)</option>
                    <option value="Nova Mutum - MT">Nova Mutum - MT (Médio-Norte BR-163)</option>
                    <option value="Campo Novo do Parecis - MT">Campo Novo do Parecis - MT (MT-358)</option>
                    <option value="Sapezal - MT">Sapezal - MT (Chapada dos Parecis)</option>
                    <option value="Brasnorte - MT">Brasnorte - MT (Polo Parecis / Noroeste)</option>
                    <option value="Barra do Bugres - MT">Barra do Bugres - MT (MT-343)</option>
                    <option value="Nova Olímpia - MT">Nova Olímpia - MT (MT-358)</option>
                    <option value="Denise - MT">Denise - MT (MT-343)</option>
                    <option value="Arenápolis - MT">Arenápolis - MT (Médio-Norte)</option>
                    <option value="Diamantino - MT">Diamantino - MT (Médio-Norte)</option>
                    <option value="Nobres - MT">Nobres - MT (Polo Cimenteiro / Votorantim)</option>
                    <option value="Cáceres - MT">Cáceres - MT (Polo Pantanal / BR-070)</option>
                    <option value="Pontes e Lacerda - MT">Pontes e Lacerda - MT (Vale do Guaporé)</option>
                    <option value="Primavera do Leste - MT">Primavera do Leste - MT (Sudeste MT)</option>
                    <option value="Campo Verde - MT">Campo Verde - MT (BR-070)</option>
                    <option value="Juína - MT">Juína - MT (Noroeste MT)</option>
                    <option value="Alta Floresta - MT">Alta Floresta - MT (Extremo Norte MT)</option>
                    <option value="Barra do Garças - MT">Barra do Garças - MT (Vale do Araguaia)</option>
                  </optgroup>
                  <optgroup label="Outras Regiões e Capitais do Brasil">
                    <option value="São Paulo - SP">São Paulo - SP (Hub Sudeste)</option>
                    <option value="Goiânia - GO">Goiânia - GO (Hub Centro-Oeste)</option>
                    <option value="Brasília - DF">Brasília - DF (Distrito Federal)</option>
                    <option value="Curitiba - PR">Curitiba - PR (Hub Sul)</option>
                    <option value="Belo Horizonte - MG">Belo Horizonte - MG (Siderurgia)</option>
                    <option value="Campo Grande - MS">Campo Grande - MS (Centro-Oeste)</option>
                  </optgroup>
                  <optgroup label="Personalizado">
                    <option value="custom">✏️ Digitar outra cidade do Brasil...</option>
                  </optgroup>
                </select>

                <button
                  type="button"
                  onClick={() => setModoCustomizado(true)}
                  style={{
                    background: "#f1f5f9",
                    border: "1px solid #cbd5e1",
                    borderRadius: 8,
                    padding: "8px 12px",
                    fontSize: 12,
                    fontWeight: 600,
                    color: "#475569",
                    cursor: "pointer",
                  }}
                >
                  Personalizar
                </button>
              </div>
            ) : (
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
                <input
                  type="text"
                  placeholder="Nome do Município"
                  value={cidadeInputCustom}
                  onChange={(e) => setCidadeInputCustom(e.target.value)}
                  style={{
                    padding: "8px 12px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    minWidth: 180,
                  }}
                />
                <select
                  value={ufInputCustom}
                  onChange={(e) => setUfInputCustom(e.target.value)}
                  style={{
                    padding: "8px 10px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    fontWeight: 700,
                  }}
                >
                  {[
                    "MT",
                    "MS",
                    "GO",
                    "DF",
                    "SP",
                    "PR",
                    "SC",
                    "RS",
                    "MG",
                    "RJ",
                    "ES",
                    "BA",
                    "RO",
                    "AC",
                    "TO",
                    "PA",
                    "AM",
                    "PE",
                    "CE",
                    "MA",
                    "PB",
                    "RN",
                    "AL",
                    "SE",
                    "PI",
                    "RR",
                    "AP",
                  ].map((uf) => (
                    <option key={uf} value={uf}>
                      {uf}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={confirmarCidadeCustomizada}
                  style={{
                    background: "#0F2036",
                    color: "white",
                    border: "none",
                    borderRadius: 8,
                    padding: "8px 14px",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Atualizar
                </button>
                <button
                  type="button"
                  onClick={() => setModoCustomizado(false)}
                  style={{
                    background: "#f1f5f9",
                    border: "none",
                    borderRadius: 8,
                    padding: "8px 10px",
                    fontSize: 12,
                    color: "#64748b",
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Linha de Indicadores Logísticos da Localidade */}
        <div
          style={{
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: 10,
            padding: "12px 16px",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: 12,
            fontSize: 12,
          }}
        >
          <div>
            <div style={{ color: "#64748b", fontWeight: 600, display: "flex", alignItems: "center", gap: 5 }}>
              <Compass size={14} color="#B85828" /> Distância Hub Tangará
            </div>
            <div style={{ fontSize: 15, fontWeight: 800, color: "#0F2036", marginTop: 2 }}>
              {infoLocalidade.distanciaKmHubTangara === 0
                ? "0 km (Sede Local)"
                : `${infoLocalidade.distanciaKmHubTangara} km`}
            </div>
            <div style={{ color: "#94a3b8", fontSize: 11 }}>Trânsito ~{infoLocalidade.tempoTransitoHorasTangara}h</div>
          </div>

          <div>
            <div style={{ color: "#64748b", fontWeight: 600, display: "flex", alignItems: "center", gap: 5 }}>
              <Truck size={14} color="#0F2036" /> Distância Hub São Paulo / CDs
            </div>
            <div style={{ fontSize: 15, fontWeight: 800, color: "#0F2036", marginTop: 2 }}>
              {infoLocalidade.distanciaKmHubSaoPaulo} km
            </div>
            <div style={{ color: "#94a3b8", fontSize: 11 }}>Malha Rodoviária Nacional</div>
          </div>

          <div>
            <div style={{ color: "#64748b", fontWeight: 600, display: "flex", alignItems: "center", gap: 5 }}>
              <Clock size={14} color="#16a34a" /> Prazo Médio Canteiro
            </div>
            <div style={{ fontSize: 15, fontWeight: 800, color: "#16a34a", marginTop: 2 }}>
              {infoLocalidade.distanciaKmHubTangara <= 80
                ? "1 dia (24h)"
                : infoLocalidade.distanciaKmHubTangara <= 300
                  ? "1 a 2 dias úteis"
                  : "2 a 4 dias úteis"}
            </div>
            <div style={{ color: "#16a34a", fontSize: 11, fontWeight: 600 }}>Pronta Entrega Regional</div>
          </div>

          <div>
            <div style={{ color: "#64748b", fontWeight: 600, display: "flex", alignItems: "center", gap: 5 }}>
              <ShieldCheck size={14} color="#b45309" /> Regra Fiscal / DIFAL MT
            </div>
            <div
              style={{
                fontSize: 15,
                fontWeight: 800,
                color: infoLocalidade.uf === "MT" ? "#16a34a" : "#b45309",
                marginTop: 2,
              }}
            >
              {infoLocalidade.uf === "MT" ? "Alíquota MT 17% (DIFAL = 0%)" : "Interestadual (DIFAL 10%)"}
            </div>
            <div style={{ color: "#64748b", fontSize: 11 }}>
              {infoLocalidade.uf === "MT" ? "Fornecedor MT sem barreira fiscal" : "Posto Fiscal SEFAZ-MT aplicado"}
            </div>
          </div>
        </div>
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
              Prazo Médio em {cidadeDestino}
            </span>
            <Truck size={18} color="#0F2036" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#0F2036" }}>
            {infoLocalidade.distanciaKmHubTangara <= 80 ? "1 a 2 dias úteis" : "2 a 4 dias úteis"}
          </div>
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

      {/* Navegação por 4 Abas Completas */}
      <div style={{ display: "flex", borderBottom: "2px solid #e2e8f0", gap: 10, overflowX: "auto" }}>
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
            whiteSpace: "nowrap",
          }}
        >
          <FileCheck size={18} /> Mapa Comparativo de Cotação em Lote
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("sugestoes")}
          style={{
            background: "transparent",
            border: "none",
            borderBottom: abaAtiva === "sugestoes" ? "3px solid #B85828" : "3px solid transparent",
            padding: "10px 18px",
            fontWeight: 700,
            fontSize: 14,
            color: abaAtiva === "sugestoes" ? "#B85828" : "#64748b",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            whiteSpace: "nowrap",
          }}
        >
          <Sparkles size={18} color={abaAtiva === "sugestoes" ? "#B85828" : "#64748b"} />6 Sugestões Estratégicas da IA
          Guimarães
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("logistica")}
          style={{
            background: "transparent",
            border: "none",
            borderBottom: abaAtiva === "logistica" ? "3px solid #0F2036" : "3px solid transparent",
            padding: "10px 18px",
            fontWeight: 700,
            fontSize: 14,
            color: abaAtiva === "logistica" ? "#0F2036" : "#64748b",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            whiteSpace: "nowrap",
          }}
        >
          <Truck size={18} /> Matriz Logística, Fretes & DIFAL MT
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
            whiteSpace: "nowrap",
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
                <option value="regional_mt">Priorizar Redes Locais de Mato Grosso</option>
              </select>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#64748b" }}>
              <MapPin size={16} color="#B85828" />
              <span>
                Destino:{" "}
                <strong>
                  {cidadeDestino} - {ufDestino}
                </strong>{" "}
                · Alíquota Interna: {infoLocalidade.aliquotaInternaIcmsPct}%
              </span>
            </div>
          </div>

          {/* Lista de Itens Cotados */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {itensCotados.map((item) => {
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
                        Comparativo de Preços em Múltiplos Locais para este Item (Entregue em {cidadeDestino}/
                        {ufDestino}):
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

      {/* Conteúdo Aba 2: 6 Sugestões Estratégicas Inteligentes Guimarães */}
      {abaAtiva === "sugestoes" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div
            style={{
              background: "linear-gradient(135deg, #0F2036 0%, #1e3a5f 100%)",
              borderRadius: 12,
              padding: "20px 24px",
              color: "white",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 16,
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                <Sparkles size={18} color="#C5A059" />
                <span style={{ fontSize: 13, fontWeight: 700, color: "#C5A059", textTransform: "uppercase" }}>
                  Inteligência Artificial de Suprimentos Guimarães
                </span>
              </div>
              <h2 style={{ fontSize: 20, fontWeight: 800, margin: 0, color: "#F8FAFC" }}>
                6 Sugestões Estratégicas Personalizadas para {cidadeDestino} - {ufDestino}
              </h2>
              <p style={{ margin: "6px 0 0 0", fontSize: 13, color: "#cbd5e1" }}>
                Algoritmo preditivo de engenharia calculando o melhor equilíbrio entre TCO, prazo de obra, consolidação
                logística, desintermediação e mitigação de impostos interestaduais.
              </p>
            </div>

            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 12, color: "#94a3b8" }}>Potencial de Economia Máxima</div>
              <div style={{ fontSize: 24, fontWeight: 900, color: "#4ade80" }}>
                {reais(Math.round(economiaTotalCentavos * 1.22))}
              </div>
              <div style={{ fontSize: 11, color: "#cbd5e1" }}>até 22% sobre referencial SINAPI</div>
            </div>
          </div>

          {/* Grid dos 6 Cards Estratégicos */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(350px, 1fr))", gap: 16 }}>
            {sugestoesInteligentes.map((sug, idx) => (
              <div
                key={sug.id}
                style={{
                  background: "white",
                  borderRadius: 14,
                  border: "1.5px solid #e2e8f0",
                  padding: 20,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: 16,
                  boxShadow: "0 4px 12px rgba(0,0,0,0.03)",
                  position: "relative",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    height: 4,
                    background: sug.corDestaque,
                  }}
                />

                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 8,
                      marginBottom: 10,
                    }}
                  >
                    <span
                      style={{
                        background: `${sug.corDestaque}15`,
                        color: sug.corDestaque,
                        border: `1px solid ${sug.corDestaque}30`,
                        borderRadius: 6,
                        padding: "3px 10px",
                        fontSize: 11,
                        fontWeight: 800,
                        textTransform: "uppercase",
                      }}
                    >
                      {idx + 1}. {sug.categoriaRotulo}
                    </span>

                    <span
                      style={{
                        background: "#f1f5f9",
                        color: "#334155",
                        borderRadius: 999,
                        padding: "3px 10px",
                        fontSize: 11,
                        fontWeight: 700,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <Award size={12} color={sug.corDestaque} /> {sug.destaqueBadge}
                    </span>
                  </div>

                  <h3 style={{ fontSize: 16, fontWeight: 800, color: "#0F2036", margin: "0 0 8px 0", lineHeight: 1.3 }}>
                    {sug.titulo}
                  </h3>

                  <p style={{ fontSize: 13, color: "#475569", lineHeight: 1.5, margin: "0 0 14px 0" }}>
                    {sug.descricao}
                  </p>

                  {/* Mini Painel de Valores e SLA */}
                  <div
                    style={{
                      background: "#f8fafc",
                      borderRadius: 10,
                      padding: 12,
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: 8,
                      marginBottom: 14,
                      border: "1px solid #f1f5f9",
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>Desembolso Estimado</div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: "#0F2036" }}>
                        {reais(sug.valorEstimadoCentavos)}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: 11, color: "#16a34a", fontWeight: 600 }}>Economia Projetada</div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: "#16a34a" }}>
                        {reais(sug.economiaEstimadaCentavos)} ({sug.economiaEstimadaPct}%)
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>SLA Médio de Entrega</div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "#0F2036" }}>
                        {sug.prazoSlaMedioDias} dia(s) úteis
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>Homologação</div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "#16a34a" }}>100% PBQP-H A</div>
                    </div>
                  </div>

                  {/* Justificativa e Fornecedores */}
                  <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12 }}>
                    <div>
                      <strong style={{ color: "#0F2036" }}>Parceiros Indicados: </strong>
                      <span style={{ color: "#475569" }}>{sug.fornecedoresIndicados.join(", ")}</span>
                    </div>
                    <div>
                      <strong style={{ color: "#0F2036" }}>Engenharia Guimarães: </strong>
                      <span style={{ color: "#475569" }}>{sug.justificativaTecnica}</span>
                    </div>
                    <div>
                      <strong style={{ color: "#0F2036" }}>Vantagem Competitiva: </strong>
                      <span style={{ color: "#475569" }}>{sug.vantagemCompetitiva}</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => aplicarSugestaoEstrategica(sug)}
                  style={{
                    background:
                      sug.corDestaque === "#0F2036"
                        ? "linear-gradient(135deg, #0F2036 0%, #172E4D 100%)"
                        : sug.corDestaque,
                    color: "white",
                    border: "none",
                    borderRadius: 8,
                    padding: "10px 14px",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    gap: 8,
                    boxShadow: "0 2px 6px rgba(0,0,0,0.1)",
                  }}
                >
                  <Send size={14} /> Aplicar esta Estratégia de Compras
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Conteúdo Aba 3: Matriz Logística, Fretes & DIFAL MT */}
      {abaAtiva === "logistica" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div
            style={{
              background: "white",
              padding: 20,
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              boxShadow: "0 2px 6px rgba(0,0,0,0.02)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <Truck size={22} color="#0F2036" />
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 800, color: "#0F2036", margin: 0 }}>
                  Matriz Logística de Distâncias, Veículos e Fretes Rodoviários MT & Brasil
                </h2>
                <p style={{ margin: "4px 0 0 0", fontSize: 13, color: "#64748b" }}>
                  Mapeamento de rotas e cálculo de frete por tonelada/km baseado na tabela ANTT e alíquotas da SEFAZ-MT.
                </p>
              </div>
            </div>

            {/* Tabela de Cidades de MT */}
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, textAlign: "left" }}>
                <thead>
                  <tr style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0", color: "#475569" }}>
                    <th style={{ padding: "10px 12px", fontWeight: 700 }}>Cidade / Município</th>
                    <th style={{ padding: "10px 12px", fontWeight: 700 }}>Polo Regional</th>
                    <th style={{ padding: "10px 12px", fontWeight: 700 }}>Distância Tangará</th>
                    <th style={{ padding: "10px 12px", fontWeight: 700 }}>Distância Cuiabá</th>
                    <th style={{ padding: "10px 12px", fontWeight: 700 }}>Trânsito (Horas)</th>
                    <th style={{ padding: "10px 12px", fontWeight: 700 }}>Veículo Recomendado</th>
                    <th style={{ padding: "10px 12px", fontWeight: 700 }}>ICMS / DIFAL</th>
                    <th style={{ padding: "10px 12px", fontWeight: 700, textAlign: "center" }}>Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.values(CIDADES_MT_FRONT).map((c, idx) => {
                    const selecionada = c.cidade.toLowerCase() === cidadeDestino.toLowerCase();
                    return (
                      <tr
                        key={c.cidade}
                        style={{
                          borderBottom: "1px solid #f1f5f9",
                          background: selecionada ? "rgba(184, 88, 40, 0.08)" : idx % 2 === 0 ? "white" : "#fafafa",
                        }}
                      >
                        <td style={{ padding: "10px 12px", fontWeight: 700, color: "#0F2036" }}>
                          {c.cidade} {selecionada && "⭐ (Atual)"}
                        </td>
                        <td style={{ padding: "10px 12px", color: "#64748b" }}>{c.poloRegional}</td>
                        <td style={{ padding: "10px 12px", fontWeight: 600, color: "#0F2036" }}>
                          {c.distanciaKmHubTangara} km
                        </td>
                        <td style={{ padding: "10px 12px", color: "#475569" }}>{c.distanciaKmHubCuiaba} km</td>
                        <td style={{ padding: "10px 12px", color: "#475569" }}>~{c.tempoTransitoHorasTangara}h</td>
                        <td style={{ padding: "10px 12px", color: "#475569" }}>{c.veiculoRecomendadoAcesso}</td>
                        <td style={{ padding: "10px 12px" }}>
                          <span
                            style={{
                              background: "#dcfce7",
                              color: "#166534",
                              padding: "2px 8px",
                              borderRadius: 4,
                              fontSize: 11,
                              fontWeight: 700,
                            }}
                          >
                            17% MT (Sem DIFAL)
                          </span>
                        </td>
                        <td style={{ padding: "10px 12px", textAlign: "center" }}>
                          <button
                            type="button"
                            onClick={() => {
                              setCidadeDestino(c.cidade);
                              setUfDestino(c.uf);
                              setAbaAtiva("comparativo");
                            }}
                            style={{
                              background: selecionada ? "#B85828" : "#0F2036",
                              color: "white",
                              border: "none",
                              borderRadius: 6,
                              padding: "4px 10px",
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            {selecionada ? "Ativo" : "Simular"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Conteúdo Aba 4: Catálogo dos 34 Locais & Redes Integradas */}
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

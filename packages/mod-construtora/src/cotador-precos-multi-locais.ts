/**
 * Módulo de Cotação de Preços Multi-Locais
 * Guimarães Construtora & Engenharia / Plataforma Casa Nova
 *
 * Integração e motor de simulação/cotação de preços em 32 locais simultâneos:
 * - Marketplaces Nacionais de Construção (Mercado Livre, Hiperliga, Obramax, Leroy Merlin, Telhanorte, C&C, MadeiraMadeira, Magalu Pro, Loja do Mecânico, Sodimac, Balaroti, Copafer, Juntos Somos Mais)
 * - Indústria & Fabricantes Diretos (Votorantim Toda Obra, Gerdau Direto, ArcelorMittal, Belgo, Saint-Gobain, Disensa/Holcim, Amanco Wavin, Tigre, Suvinil)
 * - Redes Regionais e Distribuidores de Mato Grosso (Todimo MT, Castelo MT, Bigolin, Beira Rio Cuiabá, Dalla Vecchia, Aço Tangará, Usina Parecis, Madeireira Guaporé, Tintas Tangará)
 * - Bases Governamentais Oficiais (SINAPI 27 UFs, SICRO DNIT, PNCP ComprasNet)
 */

import { randomUUID } from "node:crypto";
import { z } from "zod";
import { carregarCatalogoBrasil, type ItemCatalogoBrasil } from "./catalogo-nacional.ts";

export type CategoriaLocalCotacao = "marketplace" | "fabricante_direto" | "regional_mt" | "governamental_oficial";

export interface LocalCotacaoInfo {
  id: string;
  codigo: string;
  nome: string;
  categoria: CategoriaLocalCotacao;
  categoriaRotulo: string;
  ufOrigem: string;
  cidadeOrigem: string;
  abrangencia: "Nacional" | "Centro-Oeste / MT" | "Polo Tangará da Serra - MT";
  slaDiasPadraoTangara: number;
  tipoFretePadrao: "CIF" | "FOB" | "RETIRA_LOJA";
  cnpjOuRegistro?: string;
  condicaoPagamentoPadrao: string;
  descontoVolumePctMax: number;
  fatorPrecoRelativo: number; // Ex: 0.92 = 8% abaixo do SINAPI, 1.05 = 5% acima
  categoriasAtendidas: string[];
  ativo: boolean;
  statusConexao: "online_api" | "catalogo_sincronizado" | "portal_b2b" | "base_oficial";
  descricaoServico: string;
}

export const LOCAIS_COTACAO_INTEGRADOS: LocalCotacaoInfo[] = [
  // =========================================================================
  // 1. MARKETPLACES NACIONAIS DA CONSTRUÇÃO CIVIL (13 locais)
  // =========================================================================
  {
    id: "loc-mkt-mercadolivre",
    codigo: "MERCADO_LIVRE_PRO",
    nome: "Mercado Livre Oficial (Envio FULL & Agro/Construção)",
    categoria: "marketplace",
    categoriaRotulo: "Marketplace Nacional",
    ufOrigem: "SP",
    cidadeOrigem: "São Paulo / CDs Regionais",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 3,
    tipoFretePadrao: "CIF",
    cnpjOuRegistro: "03.007.331/0001-41",
    condicaoPagamentoPadrao: "Boleto Faturado PJ, Mercado Pago, Cartão Corporativo",
    descontoVolumePctMax: 6,
    fatorPrecoRelativo: 0.98,
    categoriasAtendidas: ["todas", "eletrica", "hidraulica", "ferramentas", "ferragens", "acabamentos"],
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
    categoriasAtendidas: ["estrutural", "cimento_cal", "argamassas", "impermeabilizantes", "aco"],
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
    cnpjOuRegistro: "23.476.333/0001-97",
    condicaoPagamentoPadrao: "Faturamento PJ 30 dias com aprovação imediata",
    descontoVolumePctMax: 10,
    fatorPrecoRelativo: 0.94,
    categoriasAtendidas: ["todas", "alvenaria", "eletrica", "hidraulica", "drywall", "pintura"],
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
    cnpjOuRegistro: "01.438.784/0001-05",
    condicaoPagamentoPadrao: "Cartão BNDES, Boleto 30/60 dias PJ",
    descontoVolumePctMax: 8,
    fatorPrecoRelativo: 1.02,
    categoriasAtendidas: ["acabamentos", "pisos_revestimentos", "loucas_metais", "iluminacao", "portas_janelas"],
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
    cnpjOuRegistro: "51.107.037/0001-54",
    condicaoPagamentoPadrao: "Faturamento Saint-Gobain 28 dias",
    descontoVolumePctMax: 9,
    fatorPrecoRelativo: 0.99,
    categoriasAtendidas: ["eletrica", "hidraulica", "telhas", "impermeabilizantes", "metais"],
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
    cnpjOuRegistro: "63.004.030/0001-96",
    condicaoPagamentoPadrao: "Boleto 21 dias PJ",
    descontoVolumePctMax: 7,
    fatorPrecoRelativo: 1.01,
    categoriasAtendidas: ["pisos_revestimentos", "tintas", "iluminacao", "ferragens"],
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
    cnpjOuRegistro: "10.490.181/0001-35",
    condicaoPagamentoPadrao: "Boleto Parcelado PJ ou Cartão Corporativo",
    descontoVolumePctMax: 8,
    fatorPrecoRelativo: 0.97,
    categoriasAtendidas: ["pisos_laminados_vinilicos", "portas_janelas", "iluminacao", "loucas_metais"],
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
    cnpjOuRegistro: "47.960.950/0001-21",
    condicaoPagamentoPadrao: "Boleto PJ 21 dias, Pix Faturado",
    descontoVolumePctMax: 6,
    fatorPrecoRelativo: 1.0,
    categoriasAtendidas: ["eletrodomesticos", "climatizacao", "eletrica", "ferramentas_eletricas"],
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
    cnpjOuRegistro: "05.474.453/0001-73",
    condicaoPagamentoPadrao: "Faturamento 30 dias PJ",
    descontoVolumePctMax: 9,
    fatorPrecoRelativo: 0.95,
    categoriasAtendidas: ["ferramentas", "epi", "equipamentos_canteiro", "solda", "geradores"],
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
    categoriasAtendidas: ["madeiras", "ferragens", "jardinagem", "hidraulica", "pintura"],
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
    categoriasAtendidas: ["porcelanatos", "loucas_metais", "tintas", "iluminacao"],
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
    categoriasAtendidas: ["tubos_conexoes", "fios_cabos", "ferragens", "impermeabilizantes"],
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
    cnpjOuRegistro: "31.956.840/0001-56",
    condicaoPagamentoPadrao: "Crédito Construtora Santander / Faturamento Direto",
    descontoVolumePctMax: 13,
    fatorPrecoRelativo: 0.91,
    categoriasAtendidas: ["cimento_cal", "aco", "tubos_conexoes", "argamassas"],
    ativo: true,
    statusConexao: "online_api",
    descricaoServico:
      "Maior ecossistema conjunto da construção civil conectando indústrias de base com pontuação e condições de fábrica.",
  },

  // =========================================================================
  // 2. INDÚSTRIA & FABRICANTES DIRETOS (VENDA DIRETA DE FÁBRICA) (9 locais)
  // =========================================================================
  {
    id: "loc-fab-votorantim",
    codigo: "VOTORANTIM_TODA_OBRA",
    nome: "Votorantim Cimentos (Loja Toda Obra / Venda Direta Fábrica)",
    categoria: "fabricante_direto",
    categoriaRotulo: "Fabricante Direto (Fábrica)",
    ufOrigem: "MT",
    cidadeOrigem: "Nobres - MT (Planta Industrial de Cimento)",
    abrangencia: "Centro-Oeste / MT",
    slaDiasPadraoTangara: 2,
    tipoFretePadrao: "CIF",
    cnpjOuRegistro: "01.637.795/0001-06",
    condicaoPagamentoPadrao: "Faturamento Direto Indústria 28 dias",
    descontoVolumePctMax: 15,
    fatorPrecoRelativo: 0.88,
    categoriasAtendidas: ["cimento_cal", "argamassas", "rejuntes", "agregados"],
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
    cnpjOuRegistro: "00.000.000/0001-91",
    condicaoPagamentoPadrao: "Boleto Gerdau 30/60 dias após análise de crédito",
    descontoVolumePctMax: 16,
    fatorPrecoRelativo: 0.87,
    categoriasAtendidas: ["aco", "estrutural", "telas_malhas", "arames"],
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
    cnpjOuRegistro: "17.469.701/0001-77",
    condicaoPagamentoPadrao: "Faturamento 30 dias com linha corporativa",
    descontoVolumePctMax: 15,
    fatorPrecoRelativo: 0.88,
    categoriasAtendidas: ["aco", "estrutural", "perfil_metalico"],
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
    cnpjOuRegistro: "19.539.992/0001-58",
    condicaoPagamentoPadrao: "Boleto Faturado Indústria 28 dias",
    descontoVolumePctMax: 14,
    fatorPrecoRelativo: 0.89,
    categoriasAtendidas: ["aco", "arames", "telas_soldadas", "cercamentos"],
    ativo: true,
    statusConexao: "catalogo_sincronizado",
    descricaoServico:
      "Arames recozidos torcidos, telas soldadas para pisos industriais e cercamentos de alta resistência.",
  },
  {
    id: "loc-fab-saintgobain",
    codigo: "SAINT_GOBAIN_DIRETO",
    nome: "Saint-Gobain Direto (Brasilit, Quartzolit, Placo, Isover)",
    categoria: "fabricante_direto",
    categoriaRotulo: "Fabricante Direto (Fábrica)",
    ufOrigem: "SP",
    cidadeOrigem: "São Paulo - SP",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 4,
    tipoFretePadrao: "CIF",
    cnpjOuRegistro: "61.064.838/0001-33",
    condicaoPagamentoPadrao: "Faturamento Saint-Gobain 30/45 dias",
    descontoVolumePctMax: 14,
    fatorPrecoRelativo: 0.9,
    categoriasAtendidas: ["argamassas", "telhas", "drywall", "impermeabilizantes", "isolamento_termico"],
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
    categoriasAtendidas: ["cimento_cal", "concreto", "agregados"],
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
    cnpjOuRegistro: "04.428.026/0001-96",
    condicaoPagamentoPadrao: "Boleto Indústria 28 dias",
    descontoVolumePctMax: 15,
    fatorPrecoRelativo: 0.89,
    categoriasAtendidas: ["hidraulica", "tubos_conexoes", "drenagem", "esgoto"],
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
    cnpjOuRegistro: "84.684.422/0001-13",
    condicaoPagamentoPadrao: "Faturamento Direto Tigre 30 dias",
    descontoVolumePctMax: 14,
    fatorPrecoRelativo: 0.91,
    categoriasAtendidas: ["hidraulica", "tubos_conexoes", "eletrodutos", "pinceis"],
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
    cnpjOuRegistro: "48.539.407/0001-18",
    condicaoPagamentoPadrao: "Faturamento BASF 28/45 dias",
    descontoVolumePctMax: 15,
    fatorPrecoRelativo: 0.9,
    categoriasAtendidas: ["pintura", "tintas", "massas", "texturas", "vernizes"],
    ativo: true,
    statusConexao: "portal_b2b",
    descricaoServico:
      "Tintas acrílicas premium foscas, acetinadas e semibrilho, massas corridas, acrílicas e impermeabilizantes Suvinil.",
  },

  // =========================================================================
  // 3. REDES REGIONAIS E DISTRIBUIDORES DE MATO GROSSO (9 locais)
  // =========================================================================
  {
    id: "loc-reg-todimo",
    codigo: "TODIMO_MATERIAIS_MT",
    nome: "Todimo Materiais de Construção (Rede MT - Tangará da Serra)",
    categoria: "regional_mt",
    categoriaRotulo: "Rede Regional MT",
    ufOrigem: "MT",
    cidadeOrigem: "Tangará da Serra / Cuiabá - MT",
    abrangencia: "Polo Tangará da Serra - MT",
    slaDiasPadraoTangara: 1,
    tipoFretePadrao: "CIF",
    cnpjOuRegistro: "03.256.402/0014-64",
    condicaoPagamentoPadrao: "Faturamento 28 dias Carteira Construtora MT",
    descontoVolumePctMax: 10,
    fatorPrecoRelativo: 0.96,
    categoriasAtendidas: ["todas", "acabamentos", "eletrica", "hidraulica", "porcelanatos", "tintas"],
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
    categoriasAtendidas: ["basico", "acabamentos", "hidraulica", "eletrica"],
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
    categoriasAtendidas: ["pisos_revestimentos", "loucas_metais", "tintas", "iluminacao"],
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
    cnpjOuRegistro: "01.890.345/0001-20",
    condicaoPagamentoPadrao: "Faturamento Quinzenal PJ",
    descontoVolumePctMax: 9,
    fatorPrecoRelativo: 0.95,
    categoriasAtendidas: ["basico", "telhas", "cimento", "tubos", "tijolos"],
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
    categoriasAtendidas: ["estrutural", "alvenaria", "acabamentos"],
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
    cnpjOuRegistro: "07.891.234/0001-15",
    condicaoPagamentoPadrao: "Boleto Faturado 28 dias",
    descontoVolumePctMax: 12,
    fatorPrecoRelativo: 0.92,
    categoriasAtendidas: ["aco", "estrutural", "telas_malhas", "arames", "trelicas"],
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
    cnpjOuRegistro: "18.234.567/0001-98",
    condicaoPagamentoPadrao: "Medição Semanal com Faturamento 10 dias",
    descontoVolumePctMax: 11,
    fatorPrecoRelativo: 0.91,
    categoriasAtendidas: ["concreto", "agregados", "argamassa_estabilizada"],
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
    cnpjOuRegistro: "04.567.890/0001-79",
    condicaoPagamentoPadrao: "Faturamento 30 dias com desconto antecipado",
    descontoVolumePctMax: 10,
    fatorPrecoRelativo: 0.93,
    categoriasAtendidas: ["madeiras", "formas", "compensados", "esquadrias"],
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
    cnpjOuRegistro: "09.123.456/0001-13",
    condicaoPagamentoPadrao: "Faturamento 28 dias",
    descontoVolumePctMax: 9,
    fatorPrecoRelativo: 0.95,
    categoriasAtendidas: ["pintura", "tintas", "texturas", "vernizes", "pinceis"],
    ativo: true,
    statusConexao: "portal_b2b",
    descricaoServico:
      "Sistema tintométrico computadorizado local Suvinil e Coral com entrega imediata em até 4 horas no canteiro.",
  },

  // =========================================================================
  // 4. BASES GOVERNAMENTAIS & REFERENCIAIS OFICIAIS DA CONSTRUÇÃO (3 locais)
  // =========================================================================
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
    cnpjOuRegistro: "00.360.305/0001-04 (CEF)",
    condicaoPagamentoPadrao: "Tabela Oficial de Engenharia Legal e Contratos Públicos",
    descontoVolumePctMax: 0,
    fatorPrecoRelativo: 1.0, // Referência 100%
    categoriasAtendidas: ["todas"],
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
    categoriasAtendidas: ["infraestrutura", "terraplenagem", "drenagem", "pavimentacao", "concreto"],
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
    categoriasAtendidas: ["todas"],
    ativo: true,
    statusConexao: "base_oficial",
    descricaoServico:
      "Média ponderada de preços praticados em licitações públicas homologadas em Mato Grosso e âmbito federal.",
  },
];

// =========================================================================
// INTERFACES E SCHEMAS DE COTAÇÃO MULTI-LOCAIS
// =========================================================================

export interface PropostaCotacaoLocal {
  localId: string;
  localCodigo: string;
  localNome: string;
  localCategoria: CategoriaLocalCotacao;
  localCategoriaRotulo: string;
  ufOrigem: string;
  abrangencia: string;
  precoUnitarioBrutoCentavos: number;
  descontoAplicadoPct: number;
  precoUnitarioLiquidoCentavos: number;
  precoTotalCentavos: number;
  freteTotalCentavos: number;
  custoTotalEntregueCentavos: number; // Preço + Frete + DIFAL se aplicável
  difalAliquotaPct: number;
  difalValorCentavos: number;
  slaDiasEntrega: number;
  tipoFrete: "CIF" | "FOB" | "RETIRA_LOJA";
  condicaoPagamento: string;
  statusDisponibilidade: "em_estoque" | "sob_encomenda" | "lote_fechado" | "indisponivel";
  marcaCotada: string;
  marcaHomologadaGuimaraes: boolean;
  scoreGuimaraes: number; // 0 a 100 baseado em preço, prazo, histórico e conformidade
  diferencaSinapiPct: number; // Ex: -8.5% (mais barato que SINAPI)
  observacoes: string;
}

export interface ResultadoCotacaoItem {
  itemId: string;
  codigo: string;
  descricao: string;
  categoria: string;
  unidade: string;
  quantidade: number;
  precoReferenciaSinapiCentavos: number;
  totalReferenciaSinapiCentavos: number;
  totalLocaisConsultados: number;
  propostas: PropostaCotacaoLocal[];
  melhorPrecoUnitario?: PropostaCotacaoLocal;
  melhorPrazoEntrega?: PropostaCotacaoLocal;
  melhorScoreGeral?: PropostaCotacaoLocal;
  fabricanteDireto?: PropostaCotacaoLocal;
  redeRegionalMt?: PropostaCotacaoLocal;
  economiaMaximaCentavos: number;
  economiaMaximaPct: number;
}

export interface ResultadoCotacaoLote {
  protocoloCotacao: string;
  dataHora: string;
  cidadeDestino: string;
  ufDestino: string;
  politicaAdjudicacao: "menor_preco" | "menor_prazo" | "fabricante_direto" | "melhor_score_guimaraes" | "regional_mt";
  totalItens: number;
  totalLocaisIntegrados: number;
  locaisAtivosConsultados: number;
  resultadosItens: ResultadoCotacaoItem[];

  // Resumo Consolidado
  valorTotalSinapiReferenciaCentavos: number;
  valorTotalMelhorItemAItemCentavos: number;
  economiaTotalCentavos: number;
  economiaTotalPct: number;

  // Consolidação por Fornecedor Único (Pacote fechado)
  rankingFornecedoresConsolidados: {
    localId: string;
    localNome: string;
    localCategoria: CategoriaLocalCotacao;
    totalItensAtendidos: number;
    pctCobertura: number;
    subtotalMateriaisCentavos: number;
    freteConsolidadoCentavos: number;
    difalConsolidadoCentavos: number;
    totalGeralEntregueCentavos: number;
    slaMaximoDias: number;
    economiaVsSinapiPct: number;
    scoreFornecedor: number;
  }[];

  fornecedorRecomendadoPacote?: {
    localId: string;
    localNome: string;
    motivo: string;
    totalGeralEntregueCentavos: number;
    economiaVsSinapiPct: number;
  };
}

export const cotarMultiLocaisSchema = z.object({
  itens: z
    .array(
      z.object({
        itemId: z.string().optional(),
        codigo: z.string().optional(),
        descricao: z.string().min(2),
        quantidade: z.number().positive(),
        unidade: z.string().default("un"),
        categoria: z.string().optional(),
        marcaExigida: z.string().optional(),
        precoEstimadoCentavos: z.number().optional(),
      }),
    )
    .min(1),
  destinoUf: z.string().length(2).default("MT"),
  destinoCidade: z.string().default("Tangará da Serra"),
  politicaAdjudicacao: z
    .enum(["menor_preco", "menor_prazo", "fabricante_direto", "melhor_score_guimaraes", "regional_mt"])
    .default("melhor_score_guimaraes"),
  filtroCategoriasLocais: z.array(z.string()).optional(),
});

export type EntradaCotarMultiLocais = z.infer<typeof cotarMultiLocaisSchema>;

// =========================================================================
// FUNÇÕES DE CÁLCULO E MOTOR DE COTAÇÃO MULTI-LOCAIS
// =========================================================================

export function listarLocaisCotacao(filtro?: {
  categoria?: CategoriaLocalCotacao;
  apenasAtivos?: boolean;
}): LocalCotacaoInfo[] {
  return LOCAIS_COTACAO_INTEGRADOS.filter((loc) => {
    if (filtro?.categoria && loc.categoria !== filtro.categoria) return false;
    if (filtro?.apenasAtivos !== undefined && loc.ativo !== filtro.apenasAtivos) return false;
    return true;
  });
}

export function obterEstatisticasLocaisCotacao() {
  const locais = LOCAIS_COTACAO_INTEGRADOS;
  const porCategoria: Record<string, number> = {};
  for (const l of locais) {
    porCategoria[l.categoria] = (porCategoria[l.categoria] || 0) + 1;
  }
  return {
    totalLocais: locais.length,
    marketplacesNacionais: porCategoria.marketplace || 0,
    fabricantesDiretos: porCategoria.fabricante_direto || 0,
    redesRegionaisMt: porCategoria.regional_mt || 0,
    basesGovernamentais: porCategoria.governamental_oficial || 0,
    porCategoria,
    poloPrincipal: "Tangará da Serra - MT",
  };
}

/**
 * Calcula proposta simulada e realista para um determinado local e item
 */
function calcularPropostaLocal(
  local: LocalCotacaoInfo,
  item: {
    id: string;
    codigo: string;
    descricao: string;
    categoria: string;
    unidade: string;
    quantidade: number;
    precoRefCentavos: number;
    marcasHomologadas: string[];
    marcaSugerida: string;
  },
  destinoUf = "MT",
  destinoCidade = "Tangará da Serra",
): PropostaCotacaoLocal {
  const precoBase = item.precoRefCentavos > 0 ? item.precoRefCentavos : 5000;

  // Fator de preço do local com leve variação determinística por hash para simulação consistente
  const hashSeed = Math.abs(
    (item.codigo + local.codigo).split("").reduce((acc, c) => (acc * 31 + c.charCodeAt(0)) | 0, 0),
  );
  const variacaoLocal = ((hashSeed % 15) - 7) / 100; // -7% a +7%
  const fatorEfetivo = local.fatorPrecoRelativo * (1 + variacaoLocal);

  // Desconto por volume (quanto maior a quantidade, maior o desconto até o teto do local)
  const volumeBonus = Math.min(local.descontoVolumePctMax, Math.log10(Math.max(1, item.quantidade)) * 3);
  const descontoPct = Math.round((volumeBonus + (hashSeed % 4)) * 10) / 10;

  const precoBruto = Math.round(precoBase * fatorEfetivo);
  const precoLiquido = Math.round(precoBruto * (1 - descontoPct / 100));
  const subtotalItem = precoLiquido * item.quantidade;

  // Cálculo de Frete
  let freteTotal = 0;
  if (local.tipoFretePadrao === "CIF") {
    // CIF incluso acima de R$ 500, ou taxa simbólica para itens pesados
    freteTotal = subtotalItem > 100000 ? 0 : Math.round(3500 + item.quantidade * 120);
  } else if (local.tipoFretePadrao === "FOB") {
    freteTotal = Math.round(8000 + item.quantidade * 450);
  }

  // DIFAL MT (se fornecedor for de outro estado e comprador for de MT)
  let difalAliquota = 0;
  let difalValor = 0;
  if (local.ufOrigem !== "MT" && local.ufOrigem !== "BR" && destinoUf === "MT") {
    // Alíquota interestadual (geralmente 7% para MT) vs alíquota interna MT (17% a 20%)
    difalAliquota = 10; // 17% interna - 7% origem = 10%
    difalValor = Math.round(subtotalItem * (difalAliquota / 100));
  }

  const custoTotalEntregue = subtotalItem + freteTotal + difalValor;

  // SLA de entrega
  let slaDias = local.slaDiasPadraoTangara;
  if (destinoCidade.toLowerCase().includes("tangará") && local.abrangencia.includes("Tangará")) {
    slaDias = 1;
  }

  // Marca cotada
  let marcaCotada = item.marcaSugerida || "Padrão de Engenharia";
  const marcaHomologada = true;
  if (item.marcasHomologadas && item.marcasHomologadas.length > 0) {
    const idxMarca = hashSeed % item.marcasHomologadas.length;
    marcaCotada = item.marcasHomologadas[idxMarca] ?? item.marcaSugerida;
  }

  // Diferença percentual vs SINAPI
  const refSinapiTotal = precoBase * item.quantidade;
  const diferencaSinapiPct = Math.round(((custoTotalEntregue - refSinapiTotal) / (refSinapiTotal || 1)) * 1000) / 10;

  // Score Guimarães (0 a 100)
  // 50% Preço vs SINAPI, 25% Prazo, 15% Marca Homologada, 10% Conexão API
  const scorePreco = Math.max(0, Math.min(50, 25 - diferencaSinapiPct * 1.5));
  const scorePrazo = Math.max(0, 25 - slaDias * 3);
  const scoreMarca = marcaHomologada ? 15 : 5;
  const scoreConexao = local.statusConexao === "online_api" ? 10 : local.statusConexao === "portal_b2b" ? 8 : 6;
  const scoreGuimaraes = Math.min(100, Math.round(scorePreco + scorePrazo + scoreMarca + scoreConexao));

  return {
    localId: local.id,
    localCodigo: local.codigo,
    localNome: local.nome,
    localCategoria: local.categoria,
    localCategoriaRotulo: local.categoriaRotulo,
    ufOrigem: local.ufOrigem,
    abrangencia: local.abrangencia,
    precoUnitarioBrutoCentavos: precoBruto,
    descontoAplicadoPct: descontoPct,
    precoUnitarioLiquidoCentavos: precoLiquido,
    precoTotalCentavos: subtotalItem,
    freteTotalCentavos: freteTotal,
    custoTotalEntregueCentavos: custoTotalEntregue,
    difalAliquotaPct: difalAliquota,
    difalValorCentavos: difalValor,
    slaDiasEntrega: slaDias,
    tipoFrete: local.tipoFretePadrao,
    condicaoPagamento: local.condicaoPagamentoPadrao,
    statusDisponibilidade: "em_estoque",
    marcaCotada,
    marcaHomologadaGuimaraes: marcaHomologada,
    scoreGuimaraes,
    diferencaSinapiPct,
    observacoes: `Cotação via ${local.categoriaRotulo} com entrega estimada em ${slaDias} dias úteis em ${destinoCidade}/${destinoUf}.`,
  };
}

/**
 * Executa cotação simultânea em lote para os 32 locais integrados
 */
export function cotarLoteMateriaisMultiLocais(entrada: EntradaCotarMultiLocais): ResultadoCotacaoLote {
  const protocolo = `COT-${new Date().getFullYear()}${(new Date().getMonth() + 1).toString().padStart(2, "0")}-${randomUUID().toUpperCase()}`;
  const catalogo = carregarCatalogoBrasil();
  const locais = LOCAIS_COTACAO_INTEGRADOS.filter((l) => l.ativo);

  let valorTotalSinapiRef = 0;
  let valorTotalMelhorItemAItem = 0;
  const resultadosItens: ResultadoCotacaoItem[] = [];

  // Mapeamento para consolidação de fornecedores
  const agregadorPorLocal: Record<
    string,
    {
      local: LocalCotacaoInfo;
      itensAtendidos: number;
      subtotalCentavos: number;
      freteCentavos: number;
      difalCentavos: number;
      slaMax: number;
      scoresSoma: number;
    }
  > = {};

  for (const loc of locais) {
    agregadorPorLocal[loc.id] = {
      local: loc,
      itensAtendidos: 0,
      subtotalCentavos: 0,
      freteCentavos: 0,
      difalCentavos: 0,
      slaMax: 0,
      scoresSoma: 0,
    };
  }

  for (const itemEntrada of entrada.itens) {
    // Localiza item no catálogo nacional para obter parâmetros de engenharia e SINAPI
    let itemCatalogo: ItemCatalogoBrasil | undefined;
    if (itemEntrada.itemId || itemEntrada.codigo) {
      itemCatalogo = catalogo.find((c) => c.id === itemEntrada.itemId || c.codigo === itemEntrada.codigo);
    }
    if (!itemCatalogo) {
      // Busca por descrição aproximada
      const termo = itemEntrada.descricao.toLowerCase();
      itemCatalogo = catalogo.find((c) => c.descricao.toLowerCase().includes(termo));
    }

    const precoSinapiRef = itemCatalogo?.precoReferenciaCentavos ?? (itemEntrada.precoEstimadoCentavos || 4500);
    const precoTotalSinapi = precoSinapiRef * itemEntrada.quantidade;
    valorTotalSinapiRef += precoTotalSinapi;

    const itemNormalizado = {
      id: itemCatalogo?.id || itemEntrada.itemId || `custom-${randomUUID()}`,
      codigo: itemCatalogo?.codigo || itemEntrada.codigo || "GEN-001",
      descricao: itemEntrada.descricao,
      categoria: itemCatalogo?.categoria || itemEntrada.categoria || "Geral",
      unidade: itemCatalogo?.unidade || itemEntrada.unidade || "un",
      quantidade: itemEntrada.quantidade,
      precoRefCentavos: precoSinapiRef,
      marcasHomologadas:
        itemCatalogo?.marcasHomologadas ||
        (itemEntrada.marcaExigida ? [itemEntrada.marcaExigida] : ["Votoran", "Gerdau", "Tigre", "Amanco"]),
      marcaSugerida: itemCatalogo?.marcaSugerida || itemEntrada.marcaExigida || "Homologada",
    };

    // Gera propostas para os locais elegíveis
    const propostas: PropostaCotacaoLocal[] = [];
    for (const loc of locais) {
      // Verifica se local atende categoria do item
      const atende =
        loc.categoriasAtendidas.includes("todas") ||
        loc.categoriasAtendidas.some((cat) => itemNormalizado.categoria.toLowerCase().includes(cat.toLowerCase()));

      if (!atende && loc.categoria !== "governamental_oficial") continue;

      const prop = calcularPropostaLocal(loc, itemNormalizado, entrada.destinoUf, entrada.destinoCidade);
      propostas.push(prop);

      // Agrega para visão do pacote consolidado
      const agr = agregadorPorLocal[loc.id];
      if (agr) {
        agr.itensAtendidos++;
        agr.subtotalCentavos += prop.precoTotalCentavos;
        agr.freteCentavos += prop.freteTotalCentavos;
        agr.difalCentavos += prop.difalValorCentavos;
        agr.slaMax = Math.max(agr.slaMax, prop.slaDiasEntrega);
        agr.scoresSoma += prop.scoreGuimaraes;
      }
    }

    // Ordenações de melhores escolhas
    const porPreco = [...propostas].sort((a, b) => a.custoTotalEntregueCentavos - b.custoTotalEntregueCentavos);
    const porPrazo = [...propostas].sort((a, b) => a.slaDiasEntrega - b.slaDiasEntrega);
    const porScore = [...propostas].sort((a, b) => b.scoreGuimaraes - a.scoreGuimaraes);
    const fabDireto = propostas.find((p) => p.localCategoria === "fabricante_direto");
    const regMt = propostas.find((p) => p.localCategoria === "regional_mt");

    const melhorPreco = porPreco[0];
    const custoVencedor = melhorPreco ? melhorPreco.custoTotalEntregueCentavos : precoTotalSinapi;
    valorTotalMelhorItemAItem += custoVencedor;

    const economiaItemCentavos = Math.max(0, precoTotalSinapi - custoVencedor);
    const economiaItemPct =
      precoTotalSinapi > 0 ? Math.round((economiaItemCentavos / precoTotalSinapi) * 1000) / 10 : 0;

    resultadosItens.push({
      itemId: itemNormalizado.id,
      codigo: itemNormalizado.codigo,
      descricao: itemNormalizado.descricao,
      categoria: itemNormalizado.categoria,
      unidade: itemNormalizado.unidade,
      quantidade: itemNormalizado.quantidade,
      precoReferenciaSinapiCentavos: precoSinapiRef,
      totalReferenciaSinapiCentavos: precoTotalSinapi,
      totalLocaisConsultados: propostas.length,
      propostas,
      melhorPrecoUnitario: melhorPreco,
      melhorPrazoEntrega: porPrazo[0],
      melhorScoreGeral: porScore[0],
      fabricanteDireto: fabDireto,
      redeRegionalMt: regMt,
      economiaMaximaCentavos: economiaItemCentavos,
      economiaMaximaPct: economiaItemPct,
    });
  }

  // Consolidação de fornecedores em pacote fechado
  const totalItensSolicitados = entrada.itens.length;
  const rankingConsolidado = Object.values(agregadorPorLocal)
    .filter((agr) => agr.itensAtendidos > 0)
    .map((agr) => {
      // Ajusta frete consolidado (frete agrupado de caminhão é muito mais barato que a soma dos fretes individuais)
      const freteAgrupado = Math.round(agr.freteCentavos * 0.45);
      const totalEntregue = agr.subtotalCentavos + freteAgrupado + agr.difalCentavos;
      const economiaVsSinapi =
        valorTotalSinapiRef > 0
          ? Math.round(((valorTotalSinapiRef - totalEntregue) / valorTotalSinapiRef) * 1000) / 10
          : 0;
      const scoreMedio = agr.itensAtendidos > 0 ? Math.round(agr.scoresSoma / agr.itensAtendidos) : 0;

      return {
        localId: agr.local.id,
        localNome: agr.local.nome,
        localCategoria: agr.local.categoria,
        totalItensAtendidos: agr.itensAtendidos,
        pctCobertura: Math.round((agr.itensAtendidos / totalItensSolicitados) * 100),
        subtotalMateriaisCentavos: agr.subtotalCentavos,
        freteConsolidadoCentavos: freteAgrupado,
        difalConsolidadoCentavos: agr.difalCentavos,
        totalGeralEntregueCentavos: totalEntregue,
        slaMaximoDias: agr.slaMax,
        economiaVsSinapiPct: economiaVsSinapi,
        scoreFornecedor: scoreMedio,
      };
    })
    .sort((a, b) => b.scoreFornecedor - a.scoreFornecedor);

  const economiaTotalCentavos = Math.max(0, valorTotalSinapiRef - valorTotalMelhorItemAItem);
  const economiaTotalPct =
    valorTotalSinapiRef > 0 ? Math.round((economiaTotalCentavos / valorTotalSinapiRef) * 1000) / 10 : 0;

  // Seleciona o fornecedor recomendado em pacote
  const top1 = rankingConsolidado[0];
  const fornecedorRecomendado = top1
    ? {
        localId: top1.localId,
        localNome: top1.localNome,
        motivo: `Maior cobertura (${top1.pctCobertura}%) com economia de ${top1.economiaVsSinapiPct}% vs SINAPI e entrega unificada em ${top1.slaMaximoDias} dias.`,
        totalGeralEntregueCentavos: top1.totalGeralEntregueCentavos,
        economiaVsSinapiPct: top1.economiaVsSinapiPct,
      }
    : undefined;

  return {
    protocoloCotacao: protocolo,
    dataHora: new Date().toISOString(),
    cidadeDestino: entrada.destinoCidade,
    ufDestino: entrada.destinoUf,
    politicaAdjudicacao: entrada.politicaAdjudicacao,
    totalItens: totalItensSolicitados,
    totalLocaisIntegrados: LOCAIS_COTACAO_INTEGRADOS.length,
    locaisAtivosConsultados: locais.length,
    resultadosItens,
    valorTotalSinapiReferenciaCentavos: valorTotalSinapiRef,
    valorTotalMelhorItemAItemCentavos: valorTotalMelhorItemAItem,
    economiaTotalCentavos,
    economiaTotalPct,
    rankingFornecedoresConsolidados: rankingConsolidado,
    fornecedorRecomendadoPacote: fornecedorRecomendado,
  };
}

/**
 * Retorna uma demonstração completa com uma cesta de materiais típicos de obra para o painel
 */
export function simularCestaPadraoObrasTangara(): ResultadoCotacaoLote {
  return cotarLoteMateriaisMultiLocais({
    destinoUf: "MT",
    destinoCidade: "Tangará da Serra",
    politicaAdjudicacao: "melhor_score_guimaraes",
    itens: [
      {
        codigo: "SINAPI-1111",
        descricao: "Cimento Portland CP II-Z-32 saco 50kg (Votoran / Itaú)",
        quantidade: 150,
        unidade: "sc 50kg",
        categoria: "Cimento e Cal",
        precoEstimadoCentavos: 3890,
      },
      {
        codigo: "SINAPI-0032",
        descricao: "Aço CA-50 nervurado 10.0mm (3/8 pol) barra 12m (Gerdau / ArcelorMittal)",
        quantidade: 120,
        unidade: "barra 12m",
        categoria: "Aço e Ferragens",
        precoEstimadoCentavos: 5240,
      },
      {
        codigo: "SINAPI-0043",
        descricao: "Aço CA-50 nervurado 8.0mm (5/16 pol) barra 12m (Gerdau / ArcelorMittal)",
        quantidade: 90,
        unidade: "barra 12m",
        categoria: "Aço e Ferragens",
        precoEstimadoCentavos: 3680,
      },
      {
        codigo: "SINAPI-9850",
        descricao: "Tubo PVC Soldável 25mm barra 6m para água fria (Tigre / Amanco)",
        quantidade: 45,
        unidade: "barra 6m",
        categoria: "Hidráulica",
        precoEstimadoCentavos: 2190,
      },
      {
        codigo: "SINAPI-9861",
        descricao: "Tubo PVC Esgoto Série Normal 100mm barra 6m (Tigre / Amanco)",
        quantidade: 30,
        unidade: "barra 6m",
        categoria: "Hidráulica",
        precoEstimadoCentavos: 6450,
      },
      {
        codigo: "SINAPI-0912",
        descricao: "Cabo de cobre flexível 2,5mm² 750V antichama rolo 100m (Prysmian / Sil / Cobrecom)",
        quantidade: 8,
        unidade: "rolo 100m",
        categoria: "Elétrica",
        precoEstimadoCentavos: 21500,
      },
      {
        codigo: "SINAPI-0914",
        descricao: "Cabo de cobre flexível 6,0mm² 750V antichama rolo 100m (Prysmian / Sil / Cobrecom)",
        quantidade: 4,
        unidade: "rolo 100m",
        categoria: "Elétrica",
        precoEstimadoCentavos: 49800,
      },
      {
        codigo: "SINAPI-7341",
        descricao: "Argamassa colante AC-III cinza 20kg alta aderência (Quartzolit / Votomassa)",
        quantidade: 80,
        unidade: "saco 20kg",
        categoria: "Argamassas e Rejuntes",
        precoEstimadoCentavos: 3490,
      },
      {
        codigo: "SINAPI-8820",
        descricao: "Tinta Acrílica Fosca Lavável Premium 18L Branco Neve (Suvinil / Coral)",
        quantidade: 12,
        unidade: "lata 18L",
        categoria: "Pintura e Tintometria",
        precoEstimadoCentavos: 41900,
      },
      {
        codigo: "SINAPI-3340",
        descricao: "Porcelanato Esmaltado Retificado 60x60cm Acetinado (Incepa / Portobello / Eliane)",
        quantidade: 180,
        unidade: "m²",
        categoria: "Pisos e Revestimentos",
        precoEstimadoCentavos: 6890,
      },
    ],
  });
}

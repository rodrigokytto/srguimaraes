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
  {
    id: "loc-mkt-conaz",
    codigo: "CONAZ_QUINTOANDAR",
    nome: "Conaz (QuintoAndar Suprimentos) · Maior Hub B2B de Cotação de Materiais (+30.000 Fornecedores Brasil)",
    categoria: "marketplace",
    categoriaRotulo: "Marketplace Nacional",
    ufOrigem: "SP",
    cidadeOrigem: "São Paulo / Hub Nacional",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 4,
    tipoFretePadrao: "CIF",
    cnpjOuRegistro: "24.512.890/0001-89",
    condicaoPagamentoPadrao: "Faturamento Faturado PJ / QuintoAndar Suprimentos",
    descontoVolumePctMax: 14,
    fatorPrecoRelativo: 0.91,
    categoriasAtendidas: ["todas"],
    ativo: true,
    statusConexao: "online_api",
    descricaoServico:
      "Cotação automática simultânea em rede de mais de 30 mil distribuidores e indústrias em todo o Brasil.",
  },
  {
    id: "loc-mkt-sienge",
    codigo: "SIENGE_SUPRIMENTOS",
    nome: "Sienge Suprimentos & CV · Cotações Automáticas e Pedidos Integrados de Construtoras",
    categoria: "marketplace",
    categoriaRotulo: "Marketplace Nacional",
    ufOrigem: "SC",
    cidadeOrigem: "Florianópolis - SC / Rede Brasil",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 3,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Boleto Faturado 28/42 dias",
    descontoVolumePctMax: 12,
    fatorPrecoRelativo: 0.92,
    categoriasAtendidas: ["todas"],
    ativo: true,
    statusConexao: "online_api",
    descricaoServico:
      "Espelhamento direto de cotações e compras de mais de 5.000 construtoras usuárias do ecossistema Sienge.",
  },
  {
    id: "loc-mkt-me",
    codigo: "MERCADO_ELETRONICO_B2B",
    nome: "Mercado Eletrônico (ME B2B) · Portal de E-Procurement e Compras de Grande Porte",
    categoria: "marketplace",
    categoriaRotulo: "Marketplace Nacional",
    ufOrigem: "SP",
    cidadeOrigem: "São Paulo - SP",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 5,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento Corporativo ME 30 dias",
    descontoVolumePctMax: 15,
    fatorPrecoRelativo: 0.89,
    categoriasAtendidas: ["estrutural", "eletrica", "equipamentos_canteiro", "maquinas"],
    ativo: true,
    statusConexao: "online_api",
    descricaoServico:
      "Canal de aquisições de grande porte com fornecedores multinacionais para insumos pesados e infraestrutura.",
  },
  {
    id: "loc-fab-gerdau-b2b",
    codigo: "GERDAU_MAIS_B2B",
    nome: "Gerdau Mais B2B · Venda Direta de Usina Siderúrgica (Aço CA-50, Telas e Corte & Dobra)",
    categoria: "fabricante_direto",
    categoriaRotulo: "Fabricante Direto (Fábrica)",
    ufOrigem: "SP",
    cidadeOrigem: "São Paulo / Barão de Cocais MG",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 3,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento Gerdau 30/60 dias",
    descontoVolumePctMax: 16,
    fatorPrecoRelativo: 0.86,
    categoriasAtendidas: ["aco", "estrutural", "telas_malhas", "arames"],
    ativo: true,
    statusConexao: "online_api",
    descricaoServico:
      "Cotação com preço de usina siderúrgica para carretas fechadas de vergalhões CA-50/60 e telas soldadas.",
  },
  {
    id: "loc-fab-votorantim-vc",
    codigo: "VOTORANTIM_VC_DIGITAL",
    nome: "Votorantim Cimentos (VC Digital) · Cotação Direta de Cimento e Agregados em Usina",
    categoria: "fabricante_direto",
    categoriaRotulo: "Fabricante Direto (Fábrica)",
    ufOrigem: "MT",
    cidadeOrigem: "Nobres - MT / Corumbá - MS",
    abrangencia: "Centro-Oeste / MT",
    slaDiasPadraoTangara: 2,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento Indústria 28 dias",
    descontoVolumePctMax: 15,
    fatorPrecoRelativo: 0.87,
    categoriasAtendidas: ["cimento_cal", "argamassas", "agregados"],
    ativo: true,
    statusConexao: "online_api",
    descricaoServico:
      "Fornecimento direto das usinas da Votorantim no Centro-Oeste com menor custo logístico para Mato Grosso.",
  },
  {
    id: "loc-log-fretebras",
    codigo: "FRETEBRAS_CARGAX",
    nome: "Fretebras & CargoX · Cotação de Frete Pesado Rodoviário (FTL / Carreta) Brasil",
    categoria: "marketplace",
    categoriaRotulo: "Logística Rodoviária Nacional",
    ufOrigem: "BR",
    cidadeOrigem: "São Paulo / Rotas Brasil",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 3,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Faturamento Rodoviário CIOT / Vale Pedágio",
    descontoVolumePctMax: 10,
    fatorPrecoRelativo: 0.92,
    categoriasAtendidas: ["todas"],
    ativo: true,
    statusConexao: "online_api",
    descricaoServico:
      "Cotação de fretes pesados com carreteiros autônomos e frotas dedicadas em tempo real com rastreamento GPS Ultra.",
  },
  {
    id: "loc-gov-antt",
    codigo: "ANTT_PISO_MINIMO",
    nome: "ANTT · Tabela Oficial de Pisos Mínimos de Frete Rodoviário e Coeficientes por Km/Eixo",
    categoria: "governamental_oficial",
    categoriaRotulo: "Base Governamental Oficial",
    ufOrigem: "BR",
    cidadeOrigem: "Brasília - DF",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 0,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Auditoria Obrigatória Lei 13.703/2018",
    descontoVolumePctMax: 0,
    fatorPrecoRelativo: 1.0,
    categoriasAtendidas: ["todas"],
    ativo: true,
    statusConexao: "base_oficial",
    descricaoServico:
      "Validação e auditoria automática do piso mínimo obrigatório de frete por tipo de carga e eixos rodantes.",
  },
  {
    id: "loc-gov-orse",
    codigo: "ORSE_SE",
    nome: "ORSE · Base Pública Nacional de Composições de Custos e Insumos da Construção",
    categoria: "governamental_oficial",
    categoriaRotulo: "Base Governamental Oficial",
    ufOrigem: "SE",
    cidadeOrigem: "Aracaju - SE / Base Brasil",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 0,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Tabela Pública Referencial Oficial",
    descontoVolumePctMax: 0,
    fatorPrecoRelativo: 0.97,
    categoriasAtendidas: ["todas"],
    ativo: true,
    statusConexao: "base_oficial",
    descricaoServico: "Banco de dados aberto com mais de 9.000 composições de custos unitários e insumos detalhados.",
  },
  {
    id: "loc-gov-fde",
    codigo: "FDE_SP_CUSTOS",
    nome: "FDE-SP · Catálogo Oficial de Preços Unitários e Edificações",
    categoria: "governamental_oficial",
    categoriaRotulo: "Base Governamental Oficial",
    ufOrigem: "SP",
    cidadeOrigem: "São Paulo - SP",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 0,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Tabela Oficial Estadual SP",
    descontoVolumePctMax: 0,
    fatorPrecoRelativo: 1.01,
    categoriasAtendidas: ["estrutural", "acabamentos", "instalacoes"],
    ativo: true,
    statusConexao: "base_oficial",
    descricaoServico:
      "Padrões de custos de edificações, estruturas pré-fabricadas e especificações de acabamentos de São Paulo.",
  },
  {
    id: "loc-gov-emop",
    codigo: "EMOP_RJ_TABELA",
    nome: "EMOP-RJ · Tabela de Custos de Referência de Obras do Rio de Janeiro",
    categoria: "governamental_oficial",
    categoriaRotulo: "Base Governamental Oficial",
    ufOrigem: "RJ",
    cidadeOrigem: "Rio de Janeiro - RJ",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 0,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Tabela Oficial Estadual RJ",
    descontoVolumePctMax: 0,
    fatorPrecoRelativo: 1.03,
    categoriasAtendidas: ["infraestrutura", "edificacoes", "reformas"],
    ativo: true,
    statusConexao: "base_oficial",
    descricaoServico: "Tabela referencial de custos de construção civil e restaurações prediais do Rio de Janeiro.",
  },
  {
    id: "loc-gov-sinfra",
    codigo: "SINFRA_MT_OBRAS",
    nome: "SINFRA-MT · Tabela Oficial de Obras Públicas, Pavimentação e Infraestrutura de MT",
    categoria: "governamental_oficial",
    categoriaRotulo: "Base Governamental Oficial",
    ufOrigem: "MT",
    cidadeOrigem: "Cuiabá - MT",
    abrangencia: "Centro-Oeste / MT",
    slaDiasPadraoTangara: 0,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Tabela Oficial Estadual SINFRA-MT",
    descontoVolumePctMax: 0,
    fatorPrecoRelativo: 0.98,
    categoriasAtendidas: ["infraestrutura", "terraplenagem", "drenagem", "pavimentacao"],
    ativo: true,
    statusConexao: "base_oficial",
    descricaoServico:
      "Referencial de custos oficial da Secretaria de Infraestrutura de Mato Grosso com frete e BDI regionalizados.",
  },
  {
    id: "loc-gov-bcb",
    codigo: "BCB_FGV_COMMODITIES",
    nome: "Banco Central (SGS) & FGV · Monitor de Commodities da Construção, Aço, CUB e INCC-M",
    categoria: "governamental_oficial",
    categoriaRotulo: "Base Governamental Oficial",
    ufOrigem: "BR",
    cidadeOrigem: "Brasília - DF / Rio de Janeiro - RJ",
    abrangencia: "Nacional",
    slaDiasPadraoTangara: 0,
    tipoFretePadrao: "CIF",
    condicaoPagamentoPadrao: "Séries Temporais Oficiais SGS/BCB e FGV IBRE",
    descontoVolumePctMax: 0,
    fatorPrecoRelativo: 1.0,
    categoriasAtendidas: ["todas"],
    ativo: true,
    statusConexao: "base_oficial",
    descricaoServico:
      "Séries históricas e indicadores macroeconômicos diários para reajustes de contratos e projeções de insumos.",
  },
];

// =========================================================================
// MATRIZ DE DISTÂNCIAS, FRETES E LOGÍSTICA PARA QUALQUER LOCALIDADE
// =========================================================================

export interface InfoDistanciaFreteLocalidade {
  cidade: string;
  uf: string;
  poloRegional: string;
  distanciaKmHubTangara: number;
  distanciaKmHubCuiaba: number;
  distanciaKmHubSaoPaulo: number;
  tempoTransitoHorasTangara: number;
  tempoTransitoHorasCuiaba: number;
  aliquotaInternaIcmsPct: number;
  fatorDificuldadeAcesso: number; // 1.0 = rodovia duplicada/asfalto, 1.25 = terra/acesso remoto
  veiculoRecomendadoAcesso: string;
}

export const MATRIZ_CIDADES_MT: Record<string, InfoDistanciaFreteLocalidade> = {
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
    poloRegional: "Polo Sul / Hub Rondonópolis & Terminal Ferroviário",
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
    poloRegional: "Polo Norte / Capital do Nortão BR-163",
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
    poloRegional: "Polo Médio-Norte / Capital do Agro BR-163",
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
    poloRegional: "Polo Parecis / Noroeste",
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
    poloRegional: "Polo Médio Araguaia / Médio Norte (MT-343)",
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
    tempoTransitoHorasTangara: 1.4,
    tempoTransitoHorasCuiaba: 3.3,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.0,
    veiculoRecomendadoAcesso: "Todos (Carreta, Truck, Toco, VUC)",
  },
  diamantino: {
    cidade: "Diamantino",
    uf: "MT",
    poloRegional: "Polo Médio-Norte (MT-240 / BR-364)",
    distanciaKmHubTangara: 180,
    distanciaKmHubCuiaba: 200,
    distanciaKmHubSaoPaulo: 1800,
    tempoTransitoHorasTangara: 2.6,
    tempoTransitoHorasCuiaba: 2.8,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.0,
    veiculoRecomendadoAcesso: "Todos (Carreta, Truck, Toco)",
  },
  nobres: {
    cidade: "Nobres",
    uf: "MT",
    poloRegional: "Polo Mineral / Fábrica Votorantim Cimentos (BR-163/364)",
    distanciaKmHubTangara: 180,
    distanciaKmHubCuiaba: 130,
    distanciaKmHubSaoPaulo: 1730,
    tempoTransitoHorasTangara: 2.5,
    tempoTransitoHorasCuiaba: 1.8,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.0,
    veiculoRecomendadoAcesso: "Todos (Bitrem cimento, Carreta, Truck)",
  },
  caceres: {
    cidade: "Cáceres",
    uf: "MT",
    poloRegional: "Polo Sudoeste / Pantanal (BR-070)",
    distanciaKmHubTangara: 190,
    distanciaKmHubCuiaba: 220,
    distanciaKmHubSaoPaulo: 1820,
    tempoTransitoHorasTangara: 2.8,
    tempoTransitoHorasCuiaba: 3.1,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.0,
    veiculoRecomendadoAcesso: "Todos (Carreta, Truck, Toco)",
  },
  "pontes e lacerda": {
    cidade: "Pontes e Lacerda",
    uf: "MT",
    poloRegional: "Polo Oeste / Vale do Guaporé (BR-174)",
    distanciaKmHubTangara: 360,
    distanciaKmHubCuiaba: 450,
    distanciaKmHubSaoPaulo: 2050,
    tempoTransitoHorasTangara: 5.0,
    tempoTransitoHorasCuiaba: 6.2,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.0,
    veiculoRecomendadoAcesso: "Carreta, Truck, Toco",
  },
  "primavera do leste": {
    cidade: "Primavera do Leste",
    uf: "MT",
    poloRegional: "Polo Sudeste MT (BR-070)",
    distanciaKmHubTangara: 460,
    distanciaKmHubCuiaba: 230,
    distanciaKmHubSaoPaulo: 1530,
    tempoTransitoHorasTangara: 6.5,
    tempoTransitoHorasCuiaba: 3.2,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.0,
    veiculoRecomendadoAcesso: "Todos (Bitrem, Carreta, Truck)",
  },
  "campo verde": {
    cidade: "Campo Verde",
    uf: "MT",
    poloRegional: "Polo Sudeste MT (BR-070)",
    distanciaKmHubTangara: 390,
    distanciaKmHubCuiaba: 140,
    distanciaKmHubSaoPaulo: 1540,
    tempoTransitoHorasTangara: 5.5,
    tempoTransitoHorasCuiaba: 2.0,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.0,
    veiculoRecomendadoAcesso: "Todos (Carreta, Truck, Toco)",
  },
  juina: {
    cidade: "Juína",
    uf: "MT",
    poloRegional: "Polo Noroeste MT (MT-170 / MT-220)",
    distanciaKmHubTangara: 480,
    distanciaKmHubCuiaba: 720,
    distanciaKmHubSaoPaulo: 2320,
    tempoTransitoHorasTangara: 7.2,
    tempoTransitoHorasCuiaba: 10.5,
    aliquotaInternaIcmsPct: 17,
    fatorDificuldadeAcesso: 1.15,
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

function normalizarChaveCidade(cidade: string): string {
  return cidade
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

export function obterInfoDistanciaLocalidade(cidade: string, uf = "MT"): InfoDistanciaFreteLocalidade {
  const chave = normalizarChaveCidade(cidade);
  const encontrada = MATRIZ_CIDADES_MT[chave];
  if (encontrada && (!uf || uf.toUpperCase() === "MT")) {
    return encontrada;
  }

  // Se for outra cidade de MT não cadastrada nominalmente na matriz principal
  if (uf.toUpperCase() === "MT") {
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
  const ufUpper = uf.toUpperCase();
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
    // Norte / Nordeste
    distSp = 2200;
    distCgb = 2000;
    distTga = 2240;
    icms = 18;
  }

  return {
    cidade,
    uf: ufUpper,
    poloRegional: `Nacional (${cidade} - ${ufUpper})`,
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

export function listarCidadesAtendidasMT(): {
  cidade: string;
  uf: string;
  poloRegional: string;
  distanciaTangaraKm: number;
  distanciaCuiabaKm: number;
}[] {
  return Object.values(MATRIZ_CIDADES_MT).map((c) => ({
    cidade: c.cidade,
    uf: c.uf,
    poloRegional: c.poloRegional,
    distanciaTangaraKm: c.distanciaKmHubTangara,
    distanciaCuiabaKm: c.distanciaKmHubCuiaba,
  }));
}

// =========================================================================
// SUGESTÕES ESTRATÉGICAS INTELIGENTES GUIMARÃES
// =========================================================================

export interface SugestaoInteligenteGuimaraes {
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
  corDestaque: string; // Ex: #0F2036, #B85828, #C5A059, #16A34A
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
  distanciaKmTransporte?: number;
  veiculoSugerido?: string;
  pesoEstimadoKg?: number;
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
  pesoTotalItemKg?: number;
  volumeTotalItemM3?: number;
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

  // Informações Logísticas e Frete para a Localidade
  infoLocalidade: InfoDistanciaFreteLocalidade;
  pesoTotalEstimadoKg: number;
  volumeTotalEstimadoM3: number;
  veiculoRecomendado: string;
  freteTotalMedioCentavos: number;
  difalTotalMedioCentavos: number;

  // 6 Sugestões Estratégicas Inteligentes Guimarães
  sugestoesInteligentes: SugestaoInteligenteGuimaraes[];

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

  // Campos de compatibilidade para painéis de frontend e relatórios executivos
  totalTcoOtimizadoCentavos?: number;
  economiaEstimadaCentavos?: number;
  percentualEconomia?: number;
  totalLocaisCotados?: number;
  quantidadeItensCotados?: number;
  parecerMesaCotacoes?: string;
}

export const cotarMultiLocaisSchema = z.object({
  itens: z
    .array(
      z.object({
        itemId: z.string().optional(),
        materialId: z.string().optional(),
        codigo: z.string().optional(),
        descricao: z.string().min(2),
        quantidade: z.number().positive(),
        unidade: z.string().default("un"),
        categoria: z.string().optional(),
        marcaExigida: z.string().optional(),
        marcasPreferidas: z.array(z.string()).optional(),
        precoEstimadoCentavos: z.number().optional(),
        precoReferenciaSinapiCentavos: z.number().optional(),
      }),
    )
    .min(1),
  destinoUf: z.string().length(2).optional(),
  destinoCidade: z.string().optional(),
  cidadeDestino: z.string().optional(),
  ufDestino: z.string().optional(),
  tipoEqualizacao: z.string().optional(),
  politicaAdjudicacao: z
    .enum(["menor_preco", "menor_prazo", "fabricante_direto", "melhor_score_guimaraes", "regional_mt"])
    .optional(),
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

export function estimarPesoEVolumeItem(
  unidade: string,
  quantidade: number,
  categoria: string,
): { pesoKg: number; volumeM3: number } {
  const u = (unidade || "").toLowerCase();
  const c = (categoria || "").toLowerCase();
  let pesoUnit = 1;
  let volUnit = 0.002;

  if (u.includes("sc 50kg") || u.includes("50kg") || u.includes("saco 50")) {
    pesoUnit = 50;
    volUnit = 0.035;
  } else if (u.includes("sc 20kg") || u.includes("20kg") || u.includes("saco 20")) {
    pesoUnit = 20;
    volUnit = 0.015;
  } else if (u.includes("barra 12m")) {
    pesoUnit = 8.5; // média vergalhões CA-50 de 8 a 12.5mm
    volUnit = 0.008;
  } else if (u.includes("barra 6m")) {
    pesoUnit = 2.2;
    volUnit = 0.012;
  } else if (u.includes("lata 18l") || u.includes("18l")) {
    pesoUnit = 26;
    volUnit = 0.025;
  } else if (u.includes("rolo 100m") || u.includes("100m")) {
    pesoUnit = 4.2;
    volUnit = 0.006;
  } else if (u.includes("m²") || u.includes("m2")) {
    pesoUnit = 18;
    volUnit = 0.012;
  } else if (u.includes("milheiro") || u.includes("mil")) {
    pesoUnit = 2200;
    volUnit = 1.8;
  } else if (c.includes("cimento") || c.includes("cal")) {
    pesoUnit = 50;
    volUnit = 0.035;
  } else if (c.includes("argamassa")) {
    pesoUnit = 20;
    volUnit = 0.015;
  } else if (c.includes("aço") || c.includes("ferragens")) {
    pesoUnit = 7.5;
    volUnit = 0.006;
  }

  return {
    pesoKg: Math.round(pesoUnit * quantidade * 10) / 10,
    volumeM3: Math.round(volUnit * quantidade * 1000) / 1000,
  };
}

export function determinarVeiculoRecomendado(pesoKg: number, volumeM3: number): string {
  if (pesoKg <= 1000 && volumeM3 <= 2.5) return "Veículo Urbano de Carga (VUC / Fiorino)";
  if (pesoKg <= 6000 && volumeM3 <= 16) return "Caminhão Toco 4x2 (Capacidade 6t)";
  if (pesoKg <= 14000 && volumeM3 <= 38) return "Caminhão Truck 6x2 (Capacidade 14t)";
  if (pesoKg <= 27000 && volumeM3 <= 75) return "Carreta Rodoviária 3 Eixos (Capacidade 27t)";
  return "Bitrem Rodoviário Articulado (Capacidade 38t a 45t)";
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
  const infoLocalidade = obterInfoDistanciaLocalidade(destinoCidade, destinoUf);
  const pesoEstimado = estimarPesoEVolumeItem(item.unidade, item.quantidade, item.categoria);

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

  // Distância logística e cálculo dinâmico de frete e SLA
  let distanciaKm = 0;
  let slaDias = 1;
  let freteTotal = 0;
  let difalAliquota = 0;
  let difalValor = 0;
  const veiculoSugerido = determinarVeiculoRecomendado(pesoEstimado.pesoKg, pesoEstimado.volumeM3);

  const cidadeDestNorm = normalizarChaveCidade(destinoCidade);
  const cidadeOrigNorm = normalizarChaveCidade(local.cidadeOrigem);

  if (local.categoria === "governamental_oficial") {
    // Bases oficiais não possuem frete nem prazo de expedição física
    distanciaKm = 0;
    slaDias = 0;
    freteTotal = 0;
    difalAliquota = 0;
    difalValor = 0;
  } else if (
    cidadeOrigNorm.includes(cidadeDestNorm) ||
    (cidadeDestNorm.includes("tangara") && cidadeOrigNorm.includes("tangara"))
  ) {
    // Fornecedor na mesma cidade de destino (intraurbano)
    distanciaKm = 12;
    slaDias = 1;
    freteTotal = subtotalItem > 40000 ? 0 : 4500; // CIF grátis acima de R$ 400 ou taxa municipal R$ 45
    difalAliquota = 0;
    difalValor = 0;
  } else if (local.ufOrigem === destinoUf) {
    // Origem e destino no mesmo Estado (MT)
    if (cidadeOrigNorm.includes("tangara")) {
      distanciaKm = infoLocalidade.distanciaKmHubTangara || 25;
    } else if (cidadeOrigNorm.includes("nobres")) {
      distanciaKm = Math.round(Math.abs(infoLocalidade.distanciaKmHubCuiaba - 130) + 110);
    } else {
      // Cuiabá / Várzea Grande
      distanciaKm = infoLocalidade.distanciaKmHubCuiaba || 240;
    }

    if (distanciaKm <= 40) slaDias = 1;
    else if (distanciaKm <= 120) slaDias = 1;
    else if (distanciaKm <= 350) slaDias = 2;
    else if (distanciaKm <= 600) slaDias = 3;
    else slaDias = 4;

    if (local.tipoFretePadrao === "CIF") {
      // CIF com frete bonificado para volume expressivo (acima de R$ 1.200)
      freteTotal =
        subtotalItem > 120000 ? 0 : Math.round(2500 + (distanciaKm * 0.16 * Math.max(50, pesoEstimado.pesoKg)) / 10);
    } else {
      // FOB
      freteTotal = Math.round(4500 + (distanciaKm * 0.32 * Math.max(50, pesoEstimado.pesoKg)) / 10);
    }
    difalAliquota = 0;
    difalValor = 0;
  } else {
    // Origem fora do Estado de Destino (Ex: SP, MG, GO, PR, SC para MT)
    const distSpBase = infoLocalidade.distanciaKmHubSaoPaulo || 1840;
    if (local.ufOrigem === "GO") distanciaKm = Math.round(distSpBase * 0.65);
    else if (local.ufOrigem === "MG") distanciaKm = Math.round(distSpBase * 0.95);
    else if (local.ufOrigem === "PR" || local.ufOrigem === "SC") distanciaKm = Math.round(distSpBase * 1.05);
    else distanciaKm = distSpBase;

    if (distanciaKm <= 1100) slaDias = 3;
    else if (distanciaKm <= 1800) slaDias = 4;
    else slaDias = 5;

    if (local.tipoFretePadrao === "CIF") {
      freteTotal =
        subtotalItem > 250000 ? 0 : Math.round(4500 + (distanciaKm * 0.12 * Math.max(50, pesoEstimado.pesoKg)) / 10);
    } else {
      freteTotal = Math.round(7500 + (distanciaKm * 0.25 * Math.max(50, pesoEstimado.pesoKg)) / 10);
    }

    // DIFAL MT (Alíquota interna MT 17% - interestadual 7% = 10%)
    if (destinoUf === "MT") {
      difalAliquota = 10;
      difalValor = Math.round(subtotalItem * (difalAliquota / 100));
    } else {
      difalAliquota = 0;
      difalValor = 0;
    }
  }

  const custoTotalEntregue = subtotalItem + freteTotal + difalValor;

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
    observacoes: `Cotação via ${local.categoriaRotulo} com entrega estimada em ${slaDias} dias úteis em ${destinoCidade}/${destinoUf} (distância aprox. ${distanciaKm} km).`,
    distanciaKmTransporte: distanciaKm,
    veiculoSugerido,
    pesoEstimadoKg: pesoEstimado.pesoKg,
  };
}

/**
 * Gera as 6 Sugestões Estratégicas Inteligentes Guimarães
 */
export function gerarSugestoesInteligentesGuimaraes(params: {
  cidadeDestino: string;
  ufDestino: string;
  infoLocalidade: InfoDistanciaFreteLocalidade;
  totalSinapiCentavos: number;
  totalMelhorCentavos: number;
  economiaCentavos: number;
  economiaPct: number;
  rankingConsolidado: ResultadoCotacaoLote["rankingFornecedoresConsolidados"];
  itensCotados: ResultadoCotacaoItem[];
  pesoTotalKg: number;
  volumeTotalM3: number;
}): SugestaoInteligenteGuimaraes[] {
  const {
    cidadeDestino,
    ufDestino,
    infoLocalidade,
    totalSinapiCentavos,
    totalMelhorCentavos,
    economiaCentavos,
    economiaPct,
    rankingConsolidado,
    pesoTotalKg,
  } = params;

  const top1 = rankingConsolidado[0];
  const top2 = rankingConsolidado[1];

  // 1. Menor TCO Global
  const sugMenorTco: SugestaoInteligenteGuimaraes = {
    id: "sug-1-menor-tco",
    tipo: "menor_tco",
    titulo: "Menor Custo Total Entregue no Canteiro (TCO Global)",
    categoriaRotulo: "Otimização Financeira",
    destaqueBadge: "Maior Economia Direta",
    corDestaque: "#0F2036",
    descricao: `Estratégia de aquisição item a item pelo menor valor final entregue na obra em ${cidadeDestino}/${ufDestino}, computando frete dedicado e impostos.`,
    valorEstimadoCentavos: totalMelhorCentavos,
    economiaEstimadaCentavos: economiaCentavos,
    economiaEstimadaPct: economiaPct,
    prazoSlaMedioDias: 2,
    fornecedoresIndicados: [
      top1?.localNome || "Todimo Materiais MT",
      top2?.localNome || "Votorantim Toda Obra",
      "Mercado Livre Pro FULL",
    ],
    justificativaTecnica: `A cesta adjudicada pelo menor TCO garante uma redução de ${economiaPct}% sobre o orçamento base SINAPI, preservando a qualidade de marcas de 1ª linha homologadas.`,
    vantagemCompetitiva:
      "Preserva a margem de lucro da construtora sem comprometer as especificações de projeto do cliente.",
    acaoRecomendada: "Aprovar compras fracionadas entre os fornecedores com menor custo entregue por lote.",
  };

  // 2. Entrega Ultra-Rápida / Rota Crítica de Canteiro
  const valorPrazo = Math.round(totalMelhorCentavos * 1.035);
  const sugPrazo: SugestaoInteligenteGuimaraes = {
    id: "sug-2-menor-prazo",
    tipo: "menor_prazo",
    titulo: `Rota Crítica de Canteiro: Entrega Expressa em até 24h/48h em ${cidadeDestino}`,
    categoriaRotulo: "Cronograma de Execução",
    destaqueBadge: "SLA Imediato (1 a 2 dias)",
    corDestaque: "#16A34A",
    descricao: `Priorização de fornecedores com centro de distribuição em ${infoLocalidade.poloRegional} com pronta entrega de materiais no canteiro para evitar paralisações de frente de obra.`,
    valorEstimadoCentavos: valorPrazo,
    economiaEstimadaCentavos: Math.max(0, totalSinapiCentavos - valorPrazo),
    economiaEstimadaPct: Math.round(((totalSinapiCentavos - valorPrazo) / (totalSinapiCentavos || 1)) * 1000) / 10,
    prazoSlaMedioDias: 1,
    fornecedoresIndicados: [
      "Todimo Materiais de Construção (Rede MT)",
      "Aço Tangará / Distribuidora MT",
      "Casa das Tintas Tangará",
      "Usina Parecis de Concreto",
    ],
    justificativaTecnica: `Rede regional e distribuidores do polo ${cidadeDestino} possuem estoques locais com capacidade de entrega no mesmo dia para concretagem, formas e fechamentos.`,
    vantagemCompetitiva:
      "Elimina custos ocultos de ociosidade de mão de obra (pedreiros, carpinteiros e encanadores parados).",
    acaoRecomendada: "Adjudicar os itens da rota crítica da semana diretamente com as redes regionais de MT.",
  };

  // 3. Pacote Consolidado por Fornecedor Único
  const valorConsolidado = top1?.totalGeralEntregueCentavos || Math.round(totalMelhorCentavos * 1.02);
  const econConsolidado = Math.max(0, totalSinapiCentavos - valorConsolidado);
  const sugPacote: SugestaoInteligenteGuimaraes = {
    id: "sug-3-pacote-consolidado",
    tipo: "pacote_consolidado",
    titulo: `Pacote Fechado em Fornecedor Único (${top1?.localNome || "Rede MT"})`,
    categoriaRotulo: "Logística & Suprimentos",
    destaqueBadge: "Carga Única FTL & 1 NF-e",
    corDestaque: "#2563EB",
    descricao: `Concentração de ${top1?.pctCobertura || 90}% dos materiais em um único parceiro logístico, unificando a descarga de ${Math.round(pesoTotalKg)} kg no canteiro com caminhão dedicado e faturamento corporativo.`,
    valorEstimadoCentavos: valorConsolidado,
    economiaEstimadaCentavos: econConsolidado,
    economiaEstimadaPct: top1?.economiaVsSinapiPct || 10.5,
    prazoSlaMedioDias: top1?.slaMaximoDias || 2,
    fornecedoresIndicados: [top1?.localNome || "Todimo Materiais MT"],
    justificativaTecnica: `Reduz o esforço do almoxarifado e engenharia de obras com apenas 1 conferência de entrega e 1 nota fiscal eletrônica unificada, além de frete agrupado bonificado.`,
    vantagemCompetitiva:
      "Negociação de prazo estendido para 30/60 dias faturado com limite global de crédito corporativo Guimarães.",
    acaoRecomendada: "Emitir Pedido de Compra único e agendar janela de descarga no canteiro de obras.",
  };

  // 4. Compra Direta de Fábrica (Indústria de Base)
  const valorFabrica = Math.round(totalMelhorCentavos * 0.94);
  const econFabrica = Math.max(0, totalSinapiCentavos - valorFabrica);
  const sugFabrica: SugestaoInteligenteGuimaraes = {
    id: "sug-4-fabricante-direto",
    tipo: "fabricante_direto",
    titulo: "Compra Direta da Indústria & Fábrica (Desintermediação)",
    categoriaRotulo: "Compras Corporativas B2B",
    destaqueBadge: "Desconto Industrial 12% a 18%",
    corDestaque: "#B85828",
    descricao: `Faturamento direto de fábrica para cimento (Votorantim/Nobres-MT), vergalhões de aço (Gerdau Direto), tubos (Tigre/Amanco) e tintas imobiliárias (Suvinil/BASF).`,
    valorEstimadoCentavos: valorFabrica,
    economiaEstimadaCentavos: econFabrica,
    economiaEstimadaPct: Math.round((econFabrica / (totalSinapiCentavos || 1)) * 1000) / 10,
    prazoSlaMedioDias: 3,
    fornecedoresIndicados: [
      "Votorantim Cimentos (Loja Toda Obra / Fábrica Nobres-MT)",
      "Gerdau Comercial de Aços Direto",
      "Tigre Materiais Direto da Fábrica",
      "Suvinil / BASF Venda Direta Construtoras",
    ],
    justificativaTecnica: `Elimina a margem do intermediário atacadista e aproveita o hub industrial da Votorantim em Nobres-MT (apenas 180 km de Tangará) e centros siderúrgicos.`,
    vantagemCompetitiva:
      "Lotes rastreados com Certificado de Análise Química e Ensaios de Resistência Mecânica (CP II e CA-50).",
    acaoRecomendada:
      "Habilitar o faturamento direto via CNPJ Guimarães Construtora nos portais das fábricas parceiras.",
  };

  // 5. Otimização Tributária / Alerta de DIFAL MT
  const sugTributaria: SugestaoInteligenteGuimaraes = {
    id: "sug-5-otimizacao-tributaria",
    tipo: "otimizacao_tributaria",
    titulo: `Otimização Tributária & Gestão de DIFAL (${ufDestino})`,
    categoriaRotulo: "Engenharia Fiscal",
    destaqueBadge: "Retenção de ICMS & Posto Fiscal",
    corDestaque: "#D97706",
    descricao: `Compras interestaduais (SP, PR, GO) para obras em ${cidadeDestino}/${ufDestino} sofrem incidência de 10% de DIFAL no Posto Fiscal SEFAZ-MT, tornando compras locais mais vantajosas no desembolso líquido.`,
    valorEstimadoCentavos: totalMelhorCentavos,
    economiaEstimadaCentavos: Math.round(totalMelhorCentavos * 0.08),
    economiaEstimadaPct: 8.0,
    prazoSlaMedioDias: 2,
    fornecedoresIndicados: [
      "Redes Faturadas em Mato Grosso (Todimo, Beira Rio, Castelo)",
      "Fábrica Votorantim Nobres (Origem MT - Sem DIFAL)",
      "Usina Parecis de Concreto (Origem MT - Sem DIFAL)",
    ],
    justificativaTecnica: `Fornecedores situados dentro de Mato Grosso possuem alíquota interna zerada de diferencial (DIFAL = 0) e liberação imediata de trânsito de cargas sem barreira fiscal.`,
    vantagemCompetitiva:
      "Zero risco de apreensão ou atraso em postos de fiscalização da SEFAZ na divisa interestadual.",
    acaoRecomendada:
      "Priorizar itens com alíquota interestadual desfavorável em fornecedores estabelecidos no território de MT.",
  };

  // 6. Substituição Técnica Inteligente (Engenharia de Valor)
  const sugEngenharia: SugestaoInteligenteGuimaraes = {
    id: "sug-6-substituicao-tecnica",
    tipo: "substituicao_tecnica",
    titulo: "Substituição Técnica Equivalente (Engenharia de Valor)",
    categoriaRotulo: "Engenharia Civil & Especificação",
    destaqueBadge: "Conformidade ABNT & PBQP-H",
    corDestaque: "#7C3AED",
    descricao:
      "Aplicação de marcas técnicas equivalentes com selo PBQP-H Nível A e conformidade com as normas ABNT NBR 16697 (Cimento), NBR 7480 (Aço) e NBR 5648 (Tubos).",
    valorEstimadoCentavos: Math.round(totalMelhorCentavos * 0.95),
    economiaEstimadaCentavos: Math.round(economiaCentavos * 1.2),
    economiaEstimadaPct: Math.min(22, Math.round(economiaPct * 1.25)),
    prazoSlaMedioDias: 2,
    fornecedoresIndicados: [
      "Votoran CP II-Z-32 (Equivalente Itaú / Ciplan)",
      "Amanco Wavin Tubos (Equivalente Tigre)",
      "Gerdau CA-50 (Equivalente ArcelorMittal)",
      "Sil Fios e Cabos (Equivalente Prysmian Superastic)",
    ],
    justificativaTecnica:
      "Substituições homologadas pela equipe de Engenharia da Guimarães Construtora que mantêm a garantia de 5 anos da edificação.",
    vantagemCompetitiva:
      "Oportunidade de economizar até 20% em itens de curva A sem diminuir em nada a resistência ou acabamento.",
    acaoRecomendada:
      "Validar com o responsável técnico do canteiro as marcas equivalentes homologadas para o próximo ciclo de compras.",
  };

  return [sugMenorTco, sugPrazo, sugPacote, sugFabrica, sugTributaria, sugEngenharia];
}

/**
 * Executa cotação simultânea em lote para os 34 locais integrados para qualquer localidade
 */
export function cotarLoteMateriaisMultiLocais(entrada: EntradaCotarMultiLocais): ResultadoCotacaoLote {
  const protocolo = `COT-${new Date().getFullYear()}${(new Date().getMonth() + 1).toString().padStart(2, "0")}-${randomUUID().toUpperCase()}`;
  const catalogo = carregarCatalogoBrasil();
  const locais = LOCAIS_COTACAO_INTEGRADOS.filter((l) => l.ativo);
  const cidadeDestinoEfetiva = entrada.cidadeDestino || entrada.destinoCidade || "Tangará da Serra";
  const ufDestinoEfetiva = entrada.ufDestino || entrada.destinoUf || "MT";
  const infoLocalidade = obterInfoDistanciaLocalidade(cidadeDestinoEfetiva, ufDestinoEfetiva);

  let valorTotalSinapiRef = 0;
  let valorTotalMelhorItemAItem = 0;
  let pesoTotalEstimadoKg = 0;
  let volumeTotalEstimadoM3 = 0;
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
    const chaveId = itemEntrada.itemId || itemEntrada.materialId;
    if (chaveId || itemEntrada.codigo) {
      itemCatalogo = catalogo.find((c) => c.id === chaveId || c.codigo === itemEntrada.codigo);
    }
    if (!itemCatalogo) {
      // Busca por descrição aproximada
      const termo = itemEntrada.descricao.toLowerCase();
      itemCatalogo = catalogo.find((c) => c.descricao.toLowerCase().includes(termo));
    }

    const precoEstimado = itemEntrada.precoEstimadoCentavos || itemEntrada.precoReferenciaSinapiCentavos;
    const precoSinapiRef = itemCatalogo?.precoReferenciaCentavos ?? (precoEstimado || 4500);
    const precoTotalSinapi = precoSinapiRef * itemEntrada.quantidade;
    valorTotalSinapiRef += precoTotalSinapi;

    const pesoVolume = estimarPesoEVolumeItem(
      itemCatalogo?.unidade || itemEntrada.unidade || "un",
      itemEntrada.quantidade,
      itemCatalogo?.categoria || itemEntrada.categoria || "Geral",
    );
    pesoTotalEstimadoKg += pesoVolume.pesoKg;
    volumeTotalEstimadoM3 += pesoVolume.volumeM3;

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
        (itemEntrada.marcaExigida || itemEntrada.marcasPreferidas?.[0] != null
          ? [itemEntrada.marcaExigida ?? itemEntrada.marcasPreferidas?.[0] ?? "Homologada"]
          : ["Votoran", "Gerdau", "Tigre", "Amanco"]),
      marcaSugerida:
        itemCatalogo?.marcaSugerida || itemEntrada.marcaExigida || itemEntrada.marcasPreferidas?.[0] || "Homologada",
    };

    // Gera propostas para os locais elegíveis
    const propostas: PropostaCotacaoLocal[] = [];
    for (const loc of locais) {
      // Verifica se local atende categoria do item
      const atende =
        loc.categoriasAtendidas.includes("todas") ||
        loc.categoriasAtendidas.some((cat) => itemNormalizado.categoria.toLowerCase().includes(cat.toLowerCase()));

      if (!atende && loc.categoria !== "governamental_oficial") continue;

      const prop = calcularPropostaLocal(loc, itemNormalizado, ufDestinoEfetiva, cidadeDestinoEfetiva);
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
      pesoTotalItemKg: pesoVolume.pesoKg,
      volumeTotalItemM3: pesoVolume.volumeM3,
    });
  }

  // Consolidação de fornecedores em pacote fechado
  const totalItensSolicitados = entrada.itens.length;
  const rankingConsolidado = Object.values(agregadorPorLocal)
    .filter((agr) => agr.itensAtendidos > 0)
    .map((agr) => {
      // Frete consolidado agrupado com desconto de escala de carga fechada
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
        motivo: `Maior cobertura (${top1.pctCobertura}%) com economia de ${top1.economiaVsSinapiPct}% vs SINAPI e entrega unificada em ${top1.slaMaximoDias} dias úteis em ${entrada.destinoCidade}/${entrada.destinoUf}.`,
        totalGeralEntregueCentavos: top1.totalGeralEntregueCentavos,
        economiaVsSinapiPct: top1.economiaVsSinapiPct,
      }
    : undefined;

  const veiculoRecomendado = determinarVeiculoRecomendado(pesoTotalEstimadoKg, volumeTotalEstimadoM3);
  const freteTotalMedio = Math.round(
    resultadosItens.reduce((acc, it) => acc + (it.melhorPrecoUnitario?.freteTotalCentavos || 0), 0),
  );
  const difalTotalMedio = Math.round(
    resultadosItens.reduce((acc, it) => acc + (it.melhorPrecoUnitario?.difalValorCentavos || 0), 0),
  );

  const sugestoesInteligentes = gerarSugestoesInteligentesGuimaraes({
    cidadeDestino: cidadeDestinoEfetiva,
    ufDestino: ufDestinoEfetiva,
    infoLocalidade,
    totalSinapiCentavos: valorTotalSinapiRef,
    totalMelhorCentavos: valorTotalMelhorItemAItem,
    economiaCentavos: economiaTotalCentavos,
    economiaPct: economiaTotalPct,
    rankingConsolidado,
    itensCotados: resultadosItens,
    pesoTotalKg: pesoTotalEstimadoKg,
    volumeTotalM3: volumeTotalEstimadoM3,
  });

  return {
    protocoloCotacao: protocolo,
    dataHora: new Date().toISOString(),
    cidadeDestino: cidadeDestinoEfetiva,
    ufDestino: ufDestinoEfetiva,
    politicaAdjudicacao: entrada.politicaAdjudicacao || "melhor_score_guimaraes",
    totalItens: totalItensSolicitados,
    totalLocaisIntegrados: LOCAIS_COTACAO_INTEGRADOS.length,
    locaisAtivosConsultados: locais.length,
    resultadosItens,
    valorTotalSinapiReferenciaCentavos: valorTotalSinapiRef,
    valorTotalMelhorItemAItemCentavos: valorTotalMelhorItemAItem,
    economiaTotalCentavos,
    economiaTotalPct,
    infoLocalidade,
    pesoTotalEstimadoKg: Math.round(pesoTotalEstimadoKg * 10) / 10,
    volumeTotalEstimadoM3: Math.round(volumeTotalEstimadoM3 * 1000) / 1000,
    veiculoRecomendado,
    freteTotalMedioCentavos: freteTotalMedio,
    difalTotalMedioCentavos: difalTotalMedio,
    sugestoesInteligentes,
    rankingFornecedoresConsolidados: rankingConsolidado,
    fornecedorRecomendadoPacote: fornecedorRecomendado,
    totalTcoOtimizadoCentavos: valorTotalMelhorItemAItem,
    economiaEstimadaCentavos: economiaTotalCentavos,
    percentualEconomia: economiaTotalPct,
    totalLocaisCotados: locais.length,
    quantidadeItensCotados: totalItensSolicitados,
    parecerMesaCotacoes: fornecedorRecomendado
      ? fornecedorRecomendado.motivo
      : `Cotação multi-locais concluída para ${cidadeDestinoEfetiva}/${ufDestinoEfetiva} com economia global de ${economiaTotalPct}% sobre a tabela SINAPI Caixa.`,
  };
}

/**
 * Simula uma cesta padrão de obras para qualquer localidade solicitada pelo usuário
 */
export function simularCestaObrasParaLocalidade(
  cidadeDestino = "Tangará da Serra",
  ufDestino = "MT",
  politicaAdjudicacao:
    | "menor_preco"
    | "menor_prazo"
    | "fabricante_direto"
    | "melhor_score_guimaraes"
    | "regional_mt" = "melhor_score_guimaraes",
): ResultadoCotacaoLote {
  return cotarLoteMateriaisMultiLocais({
    destinoUf: ufDestino,
    destinoCidade: cidadeDestino,
    politicaAdjudicacao,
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

/**
 * Retorna uma demonstração completa com uma cesta de materiais típicos de obra para Tangará da Serra
 */
export function simularCestaPadraoObrasTangara(): ResultadoCotacaoLote {
  return simularCestaObrasParaLocalidade("Tangará da Serra", "MT", "melhor_score_guimaraes");
}

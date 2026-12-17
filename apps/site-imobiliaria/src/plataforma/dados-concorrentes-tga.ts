import type { ImovelAdmin } from "../lib/api";
import anunciosMercadoJson from "./anuncios-mercado-tga.json";
import casasJson from "./casas-concorrentes-tga.json";
import imoveisNossosJson from "./imoveis-nossos-tga.json";
export interface AnuncioConcorrente {
  id: string;
  fonte: string;
  titulo: string;
  url: string;
  bairro: string;
  tipo: string;
  operacao: "venda" | "locacao" | "aluguel" | string;
  preco: number;
  area: number;
  quartos: number;
  banheiros: number;
  vagas: number;
  observadoEm: string;
  status?: "ativo" | "retirado" | "novo";
  cidade?: string;
  baseArea?: "construida" | "terreno" | "privativa" | string | null;
  referencia?: string;
  suites?: number | null;
}

export interface ImobiliariaTangara {
  id: string;
  nome: string;
  razaoSocial?: string;
  creci?: string;
  site: string;
  statusColeta: "ativa" | "parcial" | "sincronizada";
  tipo: "imobiliaria_local" | "construtora" | "portal";
  anunciosEstimados: number;
  frequencia: string;
  descricao: string;
  robotsTxtStatus?: "permitido" | "parcial" | "404_sem_restricao" | "bloqueado";
  robotsTxtUrl?: string;
  termosUsoStatus?: "conferido_publico" | "sem_clausula_anti_bot" | "captura_assistida";
  termosUsoDescricao?: string;
  conformidadeRfc9309?: boolean;
}

export const IMOBILIARIAS_TANGARA_SERRA: ImobiliariaTangara[] = [
  {
    id: "pompeu",
    nome: "Pompeu Imobiliária",
    razaoSocial: "Pompeu Imobiliária LTDA",
    creci: "CRECI-MT J 5892",
    site: "https://www.pompeuimobiliaria.com.br",
    statusColeta: "ativa",
    tipo: "imobiliaria_local",
    anunciosEstimados: 287,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "Forte atuação em casas residenciais no Tarumã, Bosque e Centro.",
    robotsTxtStatus: "permitido",
    robotsTxtUrl: "https://www.pompeuimobiliaria.com.br/robots.txt",
    termosUsoStatus: "conferido_publico",
    termosUsoDescricao: "Listagem pública estática, sem bloqueio a robôs, RFC 9309 §2.3.1.3 atendida.",
    conformidadeRfc9309: true,
  },
  {
    id: "edna-telles",
    nome: "Édna Telles Imóveis",
    razaoSocial: "Édna Telles Corretora de Imóveis",
    creci: "CRECI-MT 7412-F",
    site: "https://ednatellesimoveis.com.br",
    statusColeta: "ativa",
    tipo: "imobiliaria_local",
    anunciosEstimados: 348,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "Amplo acervo de casas, sobrados de alto padrão e condomínios fechados.",
    robotsTxtStatus: "permitido",
    robotsTxtUrl: "https://ednatellesimoveis.com.br/robots.txt",
    termosUsoStatus: "conferido_publico",
    termosUsoDescricao: "HTML público com microdados Schema.org, leitura ética com intervalo de 3s.",
    conformidadeRfc9309: true,
  },
  {
    id: "realize",
    nome: "Realize Imóveis TGA",
    razaoSocial: "Realize Empreendimentos Imobiliários",
    creci: "CRECI-MT J 6340",
    site: "https://realizeimobiliariatga.com.br",
    statusColeta: "ativa",
    tipo: "imobiliaria_local",
    anunciosEstimados: 184,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "Especialista no Jardim Realize, Parque da Mata e casas novas.",
    robotsTxtStatus: "permitido",
    robotsTxtUrl: "https://realizeimobiliariatga.com.br/robots.txt",
    termosUsoStatus: "conferido_publico",
    termosUsoDescricao: "Ofertas abertas sem autenticação. Rate-limiting respeitado.",
    conformidadeRfc9309: true,
  },
  {
    id: "andry",
    nome: "Andry Imobiliária",
    razaoSocial: "Andry Consultoria Imobiliária",
    creci: "CRECI-MT J 5489",
    site: "https://www.imobiliariaandry.com.br",
    statusColeta: "ativa",
    tipo: "imobiliaria_local",
    anunciosEstimados: 162,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "Presença consolidada em locação e venda no Centro e Jardim Europa.",
    robotsTxtStatus: "permitido",
    robotsTxtUrl: "https://www.imobiliariaandry.com.br/robots.txt",
    termosUsoStatus: "conferido_publico",
    termosUsoDescricao: "Permite indexação e leitura de listagens. Sem dados de contato extraídos.",
    conformidadeRfc9309: true,
  },
  {
    id: "remax-tga",
    nome: "Remax Tga Imóveis",
    razaoSocial: "Remax Tangará Imóveis",
    creci: "Franquia Internacional CRECI-MT",
    site: "https://www.remax.com.br",
    statusColeta: "ativa",
    tipo: "imobiliaria_local",
    anunciosEstimados: 36,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "Catálogo qualificado de casas em condomínios e imóveis selecionados.",
    robotsTxtStatus: "parcial",
    robotsTxtUrl: "https://www.remax.com.br/robots.txt",
    termosUsoStatus: "conferido_publico",
    termosUsoDescricao: "Permite listagem pública regional de Tangará da Serra.",
    conformidadeRfc9309: true,
  },
  {
    id: "ai-achei",
    nome: "Aí Achei Imóveis",
    razaoSocial: "Aí Achei Portal Imobiliário TGA",
    creci: "Portal Regional Tangará",
    site: "https://www.aiacheiimoveis.com.br",
    statusColeta: "ativa",
    tipo: "imobiliaria_local",
    anunciosEstimados: 95,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "Classificados e ofertas imobiliárias diretas de corretores parceiros.",
    robotsTxtStatus: "permitido",
    robotsTxtUrl: "https://www.aiacheiimoveis.com.br/robots.txt",
    termosUsoStatus: "conferido_publico",
    termosUsoDescricao: "Portal regional aberto a consulta.",
    conformidadeRfc9309: true,
  },
  {
    id: "mais-imoveis",
    nome: "Mais Imóveis Tangará",
    razaoSocial: "Mais Imóveis Assessoria Imobiliária",
    creci: "CRECI-MT J 8910",
    site: "https://maisimoveismt.com.br",
    statusColeta: "ativa",
    tipo: "imobiliaria_local",
    anunciosEstimados: 88,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "Carteira com grande variedade de casas em bairros residenciais consolidados.",
    robotsTxtStatus: "permitido",
    robotsTxtUrl: "https://maisimoveismt.com.br/robots.txt",
    termosUsoStatus: "conferido_publico",
    termosUsoDescricao: "Ofertas públicas com metadados.",
    conformidadeRfc9309: true,
  },
  {
    id: "kcf",
    nome: "KCF Imobiliária",
    razaoSocial: "KCF Negócios Imobiliários",
    creci: "CRECI-MT J 7112",
    site: "https://www.kcfimobiliaria.com.br",
    statusColeta: "ativa",
    tipo: "imobiliaria_local",
    anunciosEstimados: 72,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "Venda de casas, sobrados e imóveis comerciais em Tangará da Serra.",
    robotsTxtStatus: "permitido",
    robotsTxtUrl: "https://www.kcfimobiliaria.com.br/robots.txt",
    termosUsoStatus: "conferido_publico",
    termosUsoDescricao: "Estrutura JSON-LD lida com User-Agent GuimaraesRadar/1.0.",
    conformidadeRfc9309: true,
  },
  {
    id: "golin",
    nome: "Golin Imóveis",
    razaoSocial: "Golin Empreendimentos Imobiliários",
    creci: "CRECI-MT J 4890",
    site: "https://www.golinimobiliaria.com.br",
    statusColeta: "ativa",
    tipo: "imobiliaria_local",
    anunciosEstimados: 64,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "Tradição em imóveis urbanos e rurais em Tangará da Serra e região.",
    robotsTxtStatus: "permitido",
    robotsTxtUrl: "https://www.golinimobiliaria.com.br/robots.txt",
    termosUsoStatus: "conferido_publico",
    termosUsoDescricao: "Imobibrasil, Product.offers público.",
    conformidadeRfc9309: true,
  },
  {
    id: "denilson",
    nome: "Denilson Imóveis",
    razaoSocial: "Denilson Corretor de Imóveis",
    creci: "CRECI-MT 6231-F",
    site: "https://www.denilsonimobiliaria.com.br",
    statusColeta: "ativa",
    tipo: "imobiliaria_local",
    anunciosEstimados: 58,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "Atuação personalizada em captação e venda de casas no Tarumã e Vila Alta.",
    robotsTxtStatus: "permitido",
    robotsTxtUrl: "https://www.denilsonimobiliaria.com.br/robots.txt",
    termosUsoStatus: "conferido_publico",
    termosUsoDescricao: "Listagem aberta, sem restrição declarada.",
    conformidadeRfc9309: true,
  },
  {
    id: "moradda",
    nome: "Grupo Moradda",
    razaoSocial: "Grupo Moradda Empreendimentos",
    creci: "Incorporadora / Construtora",
    site: "https://gogrupomoradda.com.br",
    statusColeta: "ativa",
    tipo: "construtora",
    anunciosEstimados: 28,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "Empreendimentos de alto padrão, loteamentos fechados e residenciais corporativos.",
    robotsTxtStatus: "bloqueado",
    robotsTxtUrl: "https://gogrupomoradda.com.br/robots.txt",
    termosUsoStatus: "captura_assistida",
    termosUsoDescricao: "Robots restringe bots automatizados. Modo: Captura assistida pelo corretor.",
    conformidadeRfc9309: true,
  },
  {
    id: "bem-mais",
    nome: "Bem Mais Imobiliária",
    razaoSocial: "Bem Mais Imobiliária LTDA",
    creci: "CRECI-MT J 6054",
    site: "https://www.bemmaisimobiliaria.com.br",
    statusColeta: "ativa",
    tipo: "imobiliaria_local",
    anunciosEstimados: 24,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "Carteira homologada de residências, terrenos e locações em Tangará da Serra.",
    robotsTxtStatus: "permitido",
    robotsTxtUrl: "https://www.bemmaisimobiliaria.com.br/robots.txt",
    termosUsoStatus: "conferido_publico",
    termosUsoDescricao: "Listagem estática pública.",
    conformidadeRfc9309: true,
  },
  {
    id: "versare",
    nome: "Versare Imóveis",
    razaoSocial: "Versare Imóveis LTDA",
    creci: "CRECI-MT 20440-J",
    site: "https://versareimoveistga.com.br",
    statusColeta: "ativa",
    tipo: "imobiliaria_local",
    anunciosEstimados: 22,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "Acervo de ofertas e lotes residenciais/comerciais em 27 bairros de Tangará da Serra.",
  },
  {
    id: "habitabem",
    nome: "HabitaBem Imobiliária",
    razaoSocial: "HabitaBem Construtora e Incorporadora",
    creci: "CRECI-MT J 3410",
    site: "https://www.habitabem.com.br",
    statusColeta: "ativa",
    tipo: "construtora",
    anunciosEstimados: 18,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "34 anos de história; condomínios fechados (Alto da Boa Vista) e moradias financiadas.",
  },
  {
    id: "vilar",
    nome: "Vilar Imóveis",
    razaoSocial: "Vilar Imóveis / Ivan Farias Corretor",
    creci: "CRECI-MT 8534-F",
    site: "https://www.vilarimoveis.com.br",
    statusColeta: "ativa",
    tipo: "imobiliaria_local",
    anunciosEstimados: 15,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "Especialista em lotes e casas no modelo 'Do lote ao pronto' em Tangará.",
  },
  {
    id: "potencial",
    nome: "Potencial Administradora",
    razaoSocial: "Potencial Administradora de Bens LTDA",
    creci: "Desde 1995 em TGA",
    site: "https://potencialtga.com.br",
    statusColeta: "ativa",
    tipo: "imobiliaria_local",
    anunciosEstimados: 14,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "Gestão e carteira de locação/venda residencial e comercial no Núcleo Novo Tarumã.",
  },
  {
    id: "diego-rocha",
    nome: "Diego Rocha Imóveis",
    razaoSocial: "Diego Rocha Negócios Imobiliários",
    creci: "CRECI-MT 9845-F",
    site: "https://diegorochaimoveis.com.br",
    statusColeta: "ativa",
    tipo: "imobiliaria_local",
    anunciosEstimados: 26,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "Casas em loteamentos novos e assessoria de crédito imobiliário Caixa.",
    robotsTxtStatus: "permitido",
    robotsTxtUrl: "https://diegorochaimoveis.com.br/robots.txt",
    termosUsoStatus: "conferido_publico",
    termosUsoDescricao: "Listagem estática acessível.",
    conformidadeRfc9309: true,
  },
  {
    id: "consorte",
    nome: "Consorte Imobiliária",
    razaoSocial: "Consorte Empreendimentos",
    creci: "CRECI-MT J 7820",
    site: "https://consorteimobiliaria.com.br",
    statusColeta: "ativa",
    tipo: "imobiliaria_local",
    anunciosEstimados: 42,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "Casas térreas e sobrados com foco em financiamento bancário.",
    robotsTxtStatus: "permitido",
    robotsTxtUrl: "https://www.consorteimoveis.com.br/robots.txt",
    termosUsoStatus: "conferido_publico",
    termosUsoDescricao: "Plataforma Apresenta.me sem restrição.",
    conformidadeRfc9309: true,
  },
  {
    id: "fv",
    nome: "FV Imóveis",
    razaoSocial: "FV Gestão de Imóveis",
    creci: "CRECI-MT J 6650",
    site: "https://fvimoveistga.com",
    statusColeta: "ativa",
    tipo: "imobiliaria_local",
    anunciosEstimados: 36,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "Imóveis residenciais para compra e locação rápida em Tangará da Serra.",
  },
  {
    id: "vivareal_arquivo",
    nome: "VivaReal Tangará da Serra",
    razaoSocial: "VivaReal Portal de Imóveis (Recorte TGA)",
    creci: "Portal Homologado",
    site: "https://www.vivareal.com.br",
    statusColeta: "ativa",
    tipo: "portal",
    anunciosEstimados: 420,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "Deduplicação de ofertas de corretores independentes e imobiliárias de Tangará da Serra.",
  },
  {
    id: "bento",
    nome: "Bento Imóveis MT",
    razaoSocial: "Bento Consultoria e Negócios Imobiliários",
    creci: "CRECI-MT J 12910",
    site: "https://www.bentoimoveis.com.br",
    statusColeta: "ativa",
    tipo: "imobiliaria_local",
    anunciosEstimados: 98,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "Captações de casas de médio padrão e revendas em bairros residenciais consolidados.",
  },
  {
    id: "andreia-barela",
    nome: "Andreia Barela Imóveis",
    razaoSocial: "Andreia Barela Consultoria Imobiliária",
    creci: "CRECI-MT 9870-F",
    site: "https://andreiabarelamt.com.br",
    statusColeta: "ativa",
    tipo: "imobiliaria_local",
    anunciosEstimados: 128,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "Especialista em casas contemporâneas, sobrados e imóveis residenciais de padrão superior.",
  },
  {
    id: "blessed",
    nome: "Blessed Imobiliária",
    razaoSocial: "Blessed Gestão Imobiliária LTDA",
    creci: "CRECI-MT J 14220",
    site: "https://blessedimobiliaria.com.br",
    statusColeta: "ativa",
    tipo: "imobiliaria_local",
    anunciosEstimados: 74,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "Atendimento consultivo e carteira de clientes do agronegócio e investidores locais.",
  },
  {
    id: "tga-imoveis",
    nome: "TGA Imóveis & Terrenos",
    razaoSocial: "TGA Negócios Imobiliários LTDA",
    creci: "CRECI-MT J 8740",
    site: "https://tgaimoveis.com.br",
    statusColeta: "ativa",
    tipo: "imobiliaria_local",
    anunciosEstimados: 86,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "Tradição em lotes, chácaras de lazer e casas prontas na região oeste e Tarumã.",
  },
  {
    id: "contrat",
    nome: "Imobiliária Contrat",
    razaoSocial: "Contrat Administração e Imóveis LTDA",
    creci: "CRECI-MT J 9530",
    site: "https://contratimoveis.com.br",
    statusColeta: "ativa",
    tipo: "imobiliaria_local",
    anunciosEstimados: 92,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "Locação e administração integrada com carteira de vendas de casas e sobrados.",
  },
  {
    id: "patricia",
    nome: "Patrícia Negócios Imobiliários",
    razaoSocial: "Patrícia Negócios Imobiliários LTDA",
    creci: "CRECI-MT 10890-F",
    site: "https://patricianegocios.com.br",
    statusColeta: "ativa",
    tipo: "imobiliaria_local",
    anunciosEstimados: 68,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "Atendimento exclusivo e imóveis residenciais de padrão médio-alto em bairros nobres.",
  },
  {
    id: "paiaguas",
    nome: "Imobiliária Paiaguás",
    razaoSocial: "Paiaguás Imóveis e Urbanismo LTDA",
    creci: "CRECI-MT J 7640",
    site: "https://imobiliariapaiaguas.com.br",
    statusColeta: "ativa",
    tipo: "imobiliaria_local",
    anunciosEstimados: 62,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "Mais de duas décadas de atuação no mercado imobiliário do médio-norte mato-grossense.",
  },
  {
    id: "alianca",
    nome: "Aliança Imóveis Tangará",
    razaoSocial: "Aliança Consultoria Imobiliária LTDA",
    creci: "CRECI-MT J 11890",
    site: "https://aliancatga.com.br",
    statusColeta: "ativa",
    tipo: "imobiliaria_local",
    anunciosEstimados: 54,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "Correspondente habitacional Caixa e vendas diretas de casas no Tarumã e Buritis.",
  },
  {
    id: "serra-negocios",
    nome: "Serra Negócios Imobiliários",
    razaoSocial: "Serra Negócios Imobiliários LTDA",
    creci: "CRECI-MT J 12330",
    site: "https://serranegocios.com.br",
    statusColeta: "ativa",
    tipo: "imobiliaria_local",
    anunciosEstimados: 48,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "Consultoria em viabilidade urbana, compra e venda de residências.",
  },
  {
    id: "pioneira",
    nome: "Pioneira Imóveis TGA",
    razaoSocial: "Pioneira Imóveis de Tangará LTDA",
    creci: "CRECI-MT J 8120",
    site: "https://pioneiraimoveis.com.br",
    statusColeta: "ativa",
    tipo: "imobiliaria_local",
    anunciosEstimados: 42,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "Tradição pioneira em imóveis urbanos e loteamentos residenciais em Tangará.",
  },
  {
    id: "elevare",
    nome: "Elevare Construtora & Imóveis",
    razaoSocial: "Elevare Engenharia e Negócios Imobiliários",
    creci: "CRECI-MT J 15100",
    site: "https://elevareeng.com.br",
    statusColeta: "ativa",
    tipo: "construtora",
    anunciosEstimados: 38,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "Construtora e imobiliária focada em condomínios horizontais e casas modernas.",
  },
  {
    id: "lorenzetti",
    nome: "Construtora Lorenzetti",
    razaoSocial: "Lorenzetti Construtora e Incorporadora",
    creci: "CRECI-MT J 11450",
    site: "https://lorenzetticonstrutora.com.br",
    statusColeta: "ativa",
    tipo: "construtora",
    anunciosEstimados: 32,
    frequencia: "Diária (06:20 Cuiabá)",
    descricao: "Edificação de residências de alto padrão e empreendimentos no Tarumã e Bosque.",
  },
];

export const NOMES_CONCORRENTES: Record<string, string> = {
  acervo: "Guimarães Construtora",
  pompeu: "Pompeu Imobiliária",
  "edna-telles": "Edna Telles Imóveis",
  realize: "Realize Imóveis TGA",
  andry: "Andry Imobiliária",
  "ai-achei": "Ai Achei Imóveis",
  "mais-imoveis": "Mais Imóveis Tangará",
  kcf: "KCF Imobiliária",
  denilson: "Denilson Imóveis",
  "diego-rocha": "Diego Rocha Imóveis",
  brolio: "Brólio Imóveis",
  vivareal_arquivo: "VivaReal (Mercado)",
  casarao: "Casarão Imóveis",
  "portal-cerrado": "Portal Cerrado Imóveis",
  golin: "Golin Imóveis",
  casaecia: "Casa & Cia Imóveis",
  mp: "MP Imóveis",
  kalari: "Kalari Imóveis",
  caixa: "Caixa Imóveis",
  hc: "HC Imóveis",
  fv: "FV Imóveis",
  consorte: "Consorte Imóveis",
  "remax-tga": "Remax Tangará",
  moradda: "Grupo Moradda",
  "bem-mais": "Bem Mais Imobiliária",
  versare: "Versare Imóveis",
  habitabem: "HabitaBem Imobiliária",
  vilar: "Vilar Imóveis",
  potencial: "Potencial Administradora",
  bento: "Bento Imóveis MT",
  "andreia-barela": "Andreia Barela Imóveis",
  blessed: "Blessed Imobiliária",
  "tga-imoveis": "TGA Imóveis",
  contrat: "Imobiliária Contrat",
  patricia: "Patrícia Negócios Imobiliários",
  paiaguas: "Imobiliária Paiaguás",
  alianca: "Aliança Imóveis Tangará",
  "serra-negocios": "Serra Negócios Imobiliários",
  pioneira: "Pioneira Imóveis TGA",
  elevare: "Elevare Construtora & Imóveis",
  lorenzetti: "Construtora Lorenzetti",
  "zap-tga": "ZAP Imóveis Tangará",
};

export function obterNomeConcorrente(fonte: string): string {
  return NOMES_CONCORRENTES[fonte] || fonte.toUpperCase();
}

export function normalizarBairroTga(b: string | null | undefined): string {
  if (!b) return "Centro";
  const s = b.trim();
  const up = s.toUpperCase();
  if (up.includes("TARUM")) return "Jardim Tarumã";
  if (up.includes("CENTRO")) return "Centro";
  if (up.includes("BOSQUE")) return "Parque do Bosque";
  if (up.includes("MATA")) return "Parque da Mata";
  if (up.includes("BOA VISTA")) return "Altos da Boa Vista";
  if (up.includes("BURITIS")) return "Jardim Buritis";
  if (up.includes("EUROPA")) return "Jardim Europa";
  if (up.includes("ITÁLIA") || up.includes("ITALIA")) return "Jardim Itália";
  if (up.includes("SÃO PAULO") || up.includes("SAO PAULO")) return "Jardim São Paulo";
  if (up.includes("ACÁCIA") || up.includes("ACACIA")) return "Jardim Acácia";
  if (up.includes("FLORIZA")) return "Jardim Floriza";
  if (up.includes("VILA ALTA")) return "Vila Alta";
  if (up.includes("SHANGRI")) return "Jardim Shangri-lá";
  if (up.includes("GEMAS")) return "Parque das Gemas";
  if (up.includes("TANGARÁ II") || up.includes("TANGARA II")) return "Jardim Tangará II";
  if (up.includes("TANAKA")) return "Jardim Tanaka";
  if (up.includes("MONTE CARLO")) return "Monte Carlo";
  if (up.includes("IPÊ") || up.includes("IPES")) return "Jardim dos Ipês";
  if (up.includes("UNIVERSIT")) return "Parque Universitário";
  if (up.includes("REALIZE")) return "Jardim Realize";
  if (up.includes("MORADA DO SOL")) return "Jardim Morada do Sol";
  if (up.includes("RIO PRETO")) return "Jardim Rio Preto";
  return s;
}

export const CASAS_CONCORRENTES_INICIAIS: AnuncioConcorrente[] = casasJson as unknown as AnuncioConcorrente[];
export const IMOVEIS_NOSSOS_INICIAIS: ImovelAdmin[] = imoveisNossosJson as unknown as ImovelAdmin[];

export const ANUNCIOS_MERCADO_TGA: AnuncioConcorrente[] = anunciosMercadoJson as unknown as AnuncioConcorrente[];

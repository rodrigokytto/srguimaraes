// Tipos, Interfaces e Parâmetros de Engenharia de Edifícios Verticais (NBR 12721 / NBR 6118 / CUB-MT)

export interface TipologiaPredial {
  id: string;
  codigo: string;
  nome: string;
  subtitulo: string;
  descricao: string;
  obraVinculadaId?: string;
  localizacao: string;
  pavimentosPadrao: number;
  subsolosPadrao: number;
  areaPavimentoPadrao: number;
  cubBaseM2: number; // em Reais (R$/m²)
  taxaAcoKgM3: number; // kg de aço por m³ de concreto
  taxaConcretoM3M2: number; // m³ de concreto por m² construído
  diasPorLajePadrao: number; // ritmo Lean em dias úteis
  populacaoPorUnidade: number; // habitantes por apto/sala
  unidadesPorAndarPadrao: number;
  elevadoresPadrao: number;
  fckPadrao: number; // MPa
}

export const TIPOLOGIAS_PREDIAIS: TipologiaPredial[] = [
  {
    id: "ob-prime",
    codigo: "OB-PRIME",
    nome: "Edifício Tangará Prime Residencial & Comercial",
    subtitulo: "Torre Ícone no Centro de Tangará da Serra · 16 Pavimentos",
    descricao:
      "Empreendimento real da Guimarães Construtora em Tangará da Serra/MT. 16 pavimentos tipo, 2 subsolos de garagem, hall social com pé-direito duplo, 4 apartamentos por andar de alto padrão, lajes maciças protendidas e rooftop panorâmico.",
    obraVinculadaId: "OB-PRIME",
    localizacao: "Av. Brasil, Tangará da Serra - MT",
    pavimentosPadrao: 16,
    subsolosPadrao: 2,
    areaPavimentoPadrao: 420,
    cubBaseM2: 3890.4,
    taxaAcoKgM3: 98,
    taxaConcretoM3M2: 0.38,
    diasPorLajePadrao: 8,
    populacaoPorUnidade: 3.5,
    unidadesPorAndarPadrao: 4,
    elevadoresPadrao: 2,
    fckPadrao: 40,
  },
  {
    id: "ob-meandro",
    codigo: "OB-MEANDRO",
    nome: "Residencial Tangará Meandro",
    subtitulo: "Edifício Residencial Médio Porte · 8 Pavimentos",
    descricao:
      "Edifício residencial com 8 pavimentos e 1 subsolo em Tangará da Serra/MT. Apartamentos de 2 a 3 dormitórios, estrutura em concreto armado convencional com lajes nervuradas e área de lazer integrada.",
    obraVinculadaId: "OB-MEANDRO",
    localizacao: "Jardim Meandro, Tangará da Serra - MT",
    pavimentosPadrao: 8,
    subsolosPadrao: 1,
    areaPavimentoPadrao: 380,
    cubBaseM2: 3245.8,
    taxaAcoKgM3: 88,
    taxaConcretoM3M2: 0.34,
    diasPorLajePadrao: 10,
    populacaoPorUnidade: 3.0,
    unidadesPorAndarPadrao: 4,
    elevadoresPadrao: 2,
    fckPadrao: 35,
  },
  {
    id: "ob-logistica",
    codigo: "OB-LOGISTICA",
    nome: "Centro Corporativo & Logístico Guimarães",
    subtitulo: "Edifício Administrativo & Pavilhões Industriais",
    descricao:
      "Complexo empresarial com bloco administrativo vertical de 5 pavimentos e galpões logísticos integrados, piso de alta resistência para empilhadeiras e subestação abrigada dedicada.",
    obraVinculadaId: "OB-LOGISTICA",
    localizacao: "Distrito Industrial, Tangará da Serra - MT",
    pavimentosPadrao: 5,
    subsolosPadrao: 1,
    areaPavimentoPadrao: 620,
    cubBaseM2: 2980.0,
    taxaAcoKgM3: 82,
    taxaConcretoM3M2: 0.32,
    diasPorLajePadrao: 9,
    populacaoPorUnidade: 15.0,
    unidadesPorAndarPadrao: 2,
    elevadoresPadrao: 2,
    fckPadrao: 35,
  },
  {
    id: "r16-alto",
    codigo: "R-16A",
    nome: "Torre Residencial Padrão NBR 12721 (R-16 Alto)",
    subtitulo: "Projeto Padrão CBIC / Sinduscon-MT",
    descricao:
      "Modelo paramétrico oficial NBR 12721 para torre de 16 pavimentos, 2 subsolos, 4 aptos por andar de 85m² a 110m², salão de festas, academia e piscina.",
    localizacao: "Mato Grosso (Referencial CUB-MT)",
    pavimentosPadrao: 16,
    subsolosPadrao: 2,
    areaPavimentoPadrao: 450,
    cubBaseM2: 3890.4,
    taxaAcoKgM3: 98,
    taxaConcretoM3M2: 0.38,
    diasPorLajePadrao: 8,
    populacaoPorUnidade: 3.5,
    unidadesPorAndarPadrao: 4,
    elevadoresPadrao: 2,
    fckPadrao: 40,
  },
  {
    id: "c16-corp",
    codigo: "C-16",
    nome: "Edifício Comercial Corporativo (C-16 Andares Corridos)",
    subtitulo: "Torre Corporativa Triple A · Fachada Unitizada Pele de Vidro",
    descricao:
      "Torre comercial corporativa de 16 andares com lajes abertas de vão livre, piso elevado para cabeamento estruturado, sistema de ar-condicionado central VRF e 4 elevadores de alta velocidade.",
    localizacao: "Avenida Miguel Sutil / Centro Político - Cuiabá/MT",
    pavimentosPadrao: 16,
    subsolosPadrao: 3,
    areaPavimentoPadrao: 560,
    cubBaseM2: 4450.0,
    taxaAcoKgM3: 112,
    taxaConcretoM3M2: 0.42,
    diasPorLajePadrao: 7,
    populacaoPorUnidade: 25.0,
    unidadesPorAndarPadrao: 2,
    elevadoresPadrao: 4,
    fckPadrao: 45,
  },
  {
    id: "r24-luxury",
    codigo: "R-24L",
    nome: "Horizon Luxury Tower (24 Pavimentos Super-Luxo)",
    subtitulo: "Arranha-Céu Residencial Exclusivo · 1 Unidade por Andar de 320m²",
    descricao:
      "Torre residencial de 24 andares com pé-direito livre de 3,30m, lajes maciças protendidas, gerador 100%, 3 subsolos com 4 vagas por apartamento, piscina com borda infinita no rooftop e controle biométrico nos elevadores.",
    localizacao: "Bairro Nobre / Alta Valorização - MT",
    pavimentosPadrao: 24,
    subsolosPadrao: 3,
    areaPavimentoPadrao: 420,
    cubBaseM2: 5120.0,
    taxaAcoKgM3: 115,
    taxaConcretoM3M2: 0.44,
    diasPorLajePadrao: 7,
    populacaoPorUnidade: 4.5,
    unidadesPorAndarPadrao: 1,
    elevadoresPadrao: 3,
    fckPadrao: 45,
  },
];

export interface CalculosAreas {
  totalPavimentos: number;
  areaConstruidaTotal: number;
  areaGaragens: number;
  areaTipoTotal: number;
  areaPrivativaEstimada: number;
  areaComum: number;
  areaEquivalenteNbr12721: number;
  coeficienteEquivalencia: number;
  totalUnidades: number;
  volumeConcretoM3: number;
  pesoAcoKg: number;
  pesoAcoTon: number;
  cordoalhasProtensaoTon: number;
  areaFormasM2: number;
}

export interface CalculosCustos {
  cubEfetivoM2: number;
  baseCusto: number;
  fundacoes: number;
  estrutura: number;
  vedacoesDrywall: number;
  fachada: number;
  hidrossanitarias: number;
  eletricaSubestacao: number;
  incendioSpcip: number;
  climatizacao: number;
  transporteVertical: number;
  automacaoSeguranca: number;
  acabamentosLazer: number;
  administracaoObra: number;
  custoTotalObra: number;
  custoM2Construido: number;
  custoM2Privativo: number;
  custoM2Equivalente: number;
  custoPorPavimento: number;
  custoPorApartamento: number;
  precoVendaM2Privativo: number;
  vgvProjetado: number;
  margemBrutaEstimada: number;
  margemBrutaPercentual: number;
}

export interface ItemLajeVertical {
  nivel: number;
  cotaMetros: number;
  rotulo: string;
  tipo: "subsolo" | "terreo" | "tipo" | "cobertura" | "barrilete";
  fck: number;
  volumeM3: number;
  pesoAcoTon: number;
  status: "concluido" | "em_execucao" | "programado";
  dataConcretagem: string;
  fckAtingidoMpa?: number;
  temperaturaCuraGraus?: number;
  diasCura?: number;
}

export interface CalculosLinhaBalanco {
  totalLajes: number;
  diasUteisTotais: number;
  mesesEstimados: number;
  lajes: ItemLajeVertical[];
}

export interface CalculosTrafego {
  populacaoTotal: number;
  hc5Exigido: number;
  velocidadeElevador: number;
  percursoMetros: number;
  tempoViagemRedondoSegundos: number;
  viagensEm5Min: number;
  capacidadeTransportada5Min: number;
  intervaloEsperaSegundos: number;
  atendeNorma: boolean;
  potenciaMotorKw: number;
  dimensaoCaxaMetros: string;
}

// Formatadores seguros de moeda, área e números (em Reais, sem risco de bugs * 100)
export function fmtMoeda(valorEmReais: number): string {
  if (Number.isNaN(valorEmReais) || !Number.isFinite(valorEmReais)) return "R$ 0,00";
  return valorEmReais.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function fmtMoedaInt(valorEmReais: number): string {
  if (Number.isNaN(valorEmReais) || !Number.isFinite(valorEmReais)) return "R$ 0";
  return valorEmReais.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  });
}

export function fmtNumero(v: number, decimais = 0): string {
  if (Number.isNaN(v) || !Number.isFinite(v)) return "0";
  return v.toLocaleString("pt-BR", {
    minimumFractionDigits: decimais,
    maximumFractionDigits: decimais,
  });
}

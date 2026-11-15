/**
 * Catálogo Oficial de Bairros e CEPs de Tangará da Serra - MT (TGA)
 * Faixa DNE Correios: 78300-000 até 78309-999
 * Código do Município IBGE: 5107958 | DDD: 65
 */

export interface ItemCepTangara {
  cep: string;
  bairro: string;
  bairroId: string;
  zona: "Central" | "Norte" | "Sul" | "Leste" | "Oeste" | "Rural";
  faixaInicio?: string;
  faixaFim?: string;
  logradourosPrincipais: string[];
  tempoMedioMin: number;
  taxaDeslocamento: number;
  destaque?: string;
}

export const CEPS_TANGARA: ItemCepTangara[] = [
  {
    cep: "78300-000",
    bairro: "Tangará da Serra (Geral)",
    bairroId: "centro",
    zona: "Central",
    faixaInicio: "78300-000",
    faixaFim: "78309-999",
    logradourosPrincipais: ["Centro da Cidade", "Prefeitura Municipal", "Praça dos Pioneiros"],
    tempoMedioMin: 15,
    taxaDeslocamento: 0,
    destaque: "CEP Geral do Município",
  },
  {
    cep: "78300-060",
    bairro: "Centro Comercial",
    bairroId: "centro",
    zona: "Central",
    faixaInicio: "78300-060",
    faixaFim: "78300-971",
    logradourosPrincipais: [
      "Av. Brasil",
      "Av. Tancredo Neves",
      "Rua 19",
      "Rua Celso Rosa Lima (Rua 26)",
      "Rua Antônio Hortolani",
    ],
    tempoMedioMin: 15,
    taxaDeslocamento: 0,
    destaque: "Base Central dos Técnicos",
  },
  {
    cep: "78300-001",
    bairro: "Jardim Acácia",
    bairroId: "jd-acacia",
    zona: "Central",
    faixaInicio: "78300-001",
    faixaFim: "78300-055",
    logradourosPrincipais: ["Rua das Acácias", "Rua das Mangueiras", "Rua das Orquídeas"],
    tempoMedioMin: 16,
    taxaDeslocamento: 0,
  },
  {
    cep: "78300-100",
    bairro: "Jardim Paraíso",
    bairroId: "jd-paraiso",
    zona: "Central",
    faixaInicio: "78300-100",
    faixaFim: "78300-199",
    logradourosPrincipais: ["Av. Paraíso", "Rua das Flores", "Rua Primavera"],
    tempoMedioMin: 18,
    taxaDeslocamento: 0,
  },
  {
    cep: "78300-130",
    bairro: "Jardim Europa",
    bairroId: "jd-europa",
    zona: "Oeste",
    faixaInicio: "78300-130",
    faixaFim: "78300-901",
    logradourosPrincipais: ["Rua Paris", "Rua Roma", "Rua Madri", "Av. Europa", "Rua Lisboa"],
    tempoMedioMin: 20,
    taxaDeslocamento: 0,
  },
  {
    cep: "78300-200",
    bairro: "Jardim Floriza",
    bairroId: "jd-floriza",
    zona: "Central",
    faixaInicio: "78300-200",
    faixaFim: "78300-288",
    logradourosPrincipais: ["Rua Floriza", "Rua das Camélias", "Rua das Violetas"],
    tempoMedioMin: 17,
    taxaDeslocamento: 0,
  },
  {
    cep: "78301-000",
    bairro: "Jardim Goiás",
    bairroId: "vila-goias",
    zona: "Sul",
    faixaInicio: "78301-000",
    faixaFim: "78301-049",
    logradourosPrincipais: ["Av. Goiás", "Rua Goiânia", "Rua Rio Verde", "Rua Anápolis"],
    tempoMedioMin: 18,
    taxaDeslocamento: 0,
  },
  {
    cep: "78301-050",
    bairro: "São Cristóvão",
    bairroId: "vila-goias",
    zona: "Sul",
    faixaInicio: "78301-050",
    faixaFim: "78301-118",
    logradourosPrincipais: ["Rua São Cristóvão", "Av. Lions Internacional", "Rua Santos Dumont"],
    tempoMedioMin: 20,
    taxaDeslocamento: 0,
  },
  {
    cep: "78301-500",
    bairro: "Jardim Aeroporto",
    bairroId: "jd-aeroporto",
    zona: "Sul",
    faixaInicio: "78301-500",
    faixaFim: "78301-535",
    logradourosPrincipais: ["Av. Santos Dumont", "Rua do Hangar", "Rua 48"],
    tempoMedioMin: 22,
    taxaDeslocamento: 0,
  },
  {
    cep: "78301-550",
    bairro: "Vila Alta I, II e III",
    bairroId: "vila-alta",
    zona: "Norte",
    faixaInicio: "78301-550",
    faixaFim: "78301-556",
    logradourosPrincipais: ["Rua Celso Rosa Lima", "Rua Sebastião Barreto", "Rua 26", "Rua 24", "Rua das Palmeiras"],
    tempoMedioMin: 18,
    taxaDeslocamento: 0,
    destaque: "Alta Cobertura Técnica",
  },
  {
    cep: "78302-000",
    bairro: "Parque Mansões",
    bairroId: "parque-mansoes",
    zona: "Central",
    faixaInicio: "78302-000",
    faixaFim: "78302-048",
    logradourosPrincipais: ["Av. das Mansões", "Rua das Magnólias", "Alameda Central"],
    tempoMedioMin: 17,
    taxaDeslocamento: 0,
  },
  {
    cep: "78302-050",
    bairro: "Jardim Tanaka",
    bairroId: "jd-tanaka",
    zona: "Central",
    faixaInicio: "78302-050",
    faixaFim: "78302-900",
    logradourosPrincipais: ["Rua Tanaka", "Rua Hiroshi", "Rua dos Ipês Amarelos"],
    tempoMedioMin: 18,
    taxaDeslocamento: 0,
  },
  {
    cep: "78302-100",
    bairro: "Jardim Horizonte",
    bairroId: "jd-horizonte",
    zona: "Oeste",
    faixaInicio: "78302-100",
    faixaFim: "78302-152",
    logradourosPrincipais: ["Av. Horizonte", "Rua Bela Vista", "Rua Nova Esperança"],
    tempoMedioMin: 19,
    taxaDeslocamento: 0,
  },
  {
    cep: "78302-170",
    bairro: "Jardim Mituo",
    bairroId: "jd-mituo",
    zona: "Oeste",
    faixaInicio: "78302-170",
    faixaFim: "78302-215",
    logradourosPrincipais: ["Rua Mituo", "Rua 32", "Rua 34"],
    tempoMedioMin: 20,
    taxaDeslocamento: 0,
  },
  {
    cep: "78302-500",
    bairro: "Jardim São Paulo",
    bairroId: "jd-sao-paulo",
    zona: "Sul",
    faixaInicio: "78302-500",
    faixaFim: "78302-621",
    logradourosPrincipais: ["Av. Paulista", "Rua São Paulo", "Rua Santos", "Rua Campinas"],
    tempoMedioMin: 20,
    taxaDeslocamento: 0,
  },
  {
    cep: "78303-000",
    bairro: "Jardim Tarumã",
    bairroId: "jd-taruma",
    zona: "Sul",
    faixaInicio: "78303-000",
    faixaFim: "78303-096",
    logradourosPrincipais: ["Rua dos Tarumãs", "Rua das Castanheiras", "Rua dos Cedros"],
    tempoMedioMin: 22,
    taxaDeslocamento: 0,
  },
  {
    cep: "78303-500",
    bairro: "Jardim Dona Júlia",
    bairroId: "jd-dona-julia",
    zona: "Sul",
    faixaInicio: "78303-500",
    faixaFim: "78303-548",
    logradourosPrincipais: ["Rua Dona Júlia", "Rua 38", "Rua 40"],
    tempoMedioMin: 21,
    taxaDeslocamento: 0,
  },
  {
    cep: "78303-600",
    bairro: "Jardim Buritis",
    bairroId: "jd-buritis",
    zona: "Leste",
    faixaInicio: "78303-600",
    faixaFim: "78303-727",
    logradourosPrincipais: ["Av. dos Buritis", "Rua Palmeira Imperial", "Rua Açaí"],
    tempoMedioMin: 22,
    taxaDeslocamento: 0,
  },
  {
    cep: "78304-000",
    bairro: "Jardim Santa Lúcia",
    bairroId: "jd-santa-lucia",
    zona: "Leste",
    faixaInicio: "78304-000",
    faixaFim: "78304-082",
    logradourosPrincipais: ["Rua Santa Lúcia", "Rua São Pedro", "Rua São Lucas"],
    tempoMedioMin: 23,
    taxaDeslocamento: 0,
  },
  {
    cep: "78304-100",
    bairro: "Parque Tangará / Tangará I",
    bairroId: "tangara-2",
    zona: "Sul",
    faixaInicio: "78304-100",
    faixaFim: "78304-129",
    logradourosPrincipais: ["Rua das Araras", "Rua dos Canários", "Rua dos Beija-Flores"],
    tempoMedioMin: 24,
    taxaDeslocamento: 0,
  },
  {
    cep: "78304-130",
    bairro: "Tangará II",
    bairroId: "tangara-2",
    zona: "Sul",
    faixaInicio: "78304-130",
    faixaFim: "78304-156",
    logradourosPrincipais: ["Rua dos Tucanos", "Rua das Garças", "Rua 44"],
    tempoMedioMin: 25,
    taxaDeslocamento: 0,
  },
  {
    cep: "78304-170",
    bairro: "Jardim Morada do Sol",
    bairroId: "morada-sol",
    zona: "Leste",
    faixaInicio: "78304-170",
    faixaFim: "78304-900",
    logradourosPrincipais: ["Rua do Sol", "Av. Poente", "Rua Aurora", "Rua Nascente"],
    tempoMedioMin: 22,
    taxaDeslocamento: 0,
  },
  {
    cep: "78304-970",
    bairro: "Triângulo",
    bairroId: "triangulo",
    zona: "Central",
    faixaInicio: "78304-970",
    faixaFim: "78304-970",
    logradourosPrincipais: ["Rua do Triângulo", "Trevo Central"],
    tempoMedioMin: 18,
    taxaDeslocamento: 0,
  },
  {
    cep: "78304-971",
    bairro: "São Jorge",
    bairroId: "sao-jorge",
    zona: "Sul",
    faixaInicio: "78304-971",
    faixaFim: "78304-971",
    logradourosPrincipais: ["Rua São Jorge", "Rua da Paz"],
    tempoMedioMin: 20,
    taxaDeslocamento: 0,
  },
  {
    cep: "78305-000",
    bairro: "Jardim Monte Líbano",
    bairroId: "monte-libano",
    zona: "Norte",
    faixaInicio: "78305-000",
    faixaFim: "78305-055",
    logradourosPrincipais: ["Rua Monte Líbano", "Rua Beirute", "Rua Damasco"],
    tempoMedioMin: 18,
    taxaDeslocamento: 0,
  },
  {
    cep: "78305-100",
    bairro: "Vila Esmeralda / Jardim Esmeralda",
    bairroId: "vila-esmeralda",
    zona: "Leste",
    faixaInicio: "78305-100",
    faixaFim: "78305-209",
    logradourosPrincipais: ["Rua das Esmeraldas", "Rua dos Rubis", "Rua das Safiras"],
    tempoMedioMin: 25,
    taxaDeslocamento: 0,
  },
  {
    cep: "78305-120",
    bairro: "Jardim Barcelona",
    bairroId: "barcelona",
    zona: "Oeste",
    faixaInicio: "78305-120",
    faixaFim: "78305-180",
    logradourosPrincipais: ["Rua Catalunha", "Rua Sevilha", "Rua Valência"],
    tempoMedioMin: 25,
    taxaDeslocamento: 0,
  },
  {
    cep: "78305-230",
    bairro: "Zona Oeste / Perimetral",
    bairroId: "zona-oeste",
    zona: "Oeste",
    faixaInicio: "78305-230",
    faixaFim: "78305-234",
    logradourosPrincipais: ["Av. Perimetral Oeste", "Rua dos Carajás"],
    tempoMedioMin: 24,
    taxaDeslocamento: 0,
  },
  {
    cep: "78305-500",
    bairro: "Parque da Serra",
    bairroId: "parque-serra",
    zona: "Norte",
    faixaInicio: "78305-500",
    faixaFim: "78305-510",
    logradourosPrincipais: ["Rua da Serra", "Rua do Mirante"],
    tempoMedioMin: 22,
    taxaDeslocamento: 0,
  },
  {
    cep: "78306-000",
    bairro: "Jardim Rio Preto",
    bairroId: "jd-rio-preto",
    zona: "Norte",
    faixaInicio: "78306-000",
    faixaFim: "78306-106",
    logradourosPrincipais: ["Rua Rio Preto", "Rua Rio Claro", "Rua Sepotuba"],
    tempoMedioMin: 21,
    taxaDeslocamento: 0,
  },
  {
    cep: "78306-110",
    bairro: "Cidade Alta",
    bairroId: "cidade-alta",
    zona: "Norte",
    faixaInicio: "78306-110",
    faixaFim: "78306-177",
    logradourosPrincipais: ["Av. Mauá", "Rua dos Pioneiros", "Rua Júlio Martinez Benevides", "Rua 30", "Rua 32"],
    tempoMedioMin: 18,
    taxaDeslocamento: 0,
  },
  {
    cep: "78306-210",
    bairro: "Parque Universitário (UNEMAT)",
    bairroId: "parque-universitario",
    zona: "Norte",
    faixaInicio: "78306-210",
    faixaFim: "78306-229",
    logradourosPrincipais: ["Av. Universitária", "Rua da Faculdade", "Rua dos Mestrandos"],
    tempoMedioMin: 20,
    taxaDeslocamento: 0,
    destaque: "Campus UNEMAT",
  },
  {
    cep: "78306-495",
    bairro: "Parque das Gemas",
    bairroId: "parque-gemas",
    zona: "Sul",
    faixaInicio: "78306-495",
    faixaFim: "78306-515",
    logradourosPrincipais: ["Rua dos Diamantes", "Rua das Ametistas", "Rua das Pérolas", "Rua dos Cristais"],
    tempoMedioMin: 22,
    taxaDeslocamento: 0,
  },
  {
    cep: "78306-516",
    bairro: "Parque Figueira",
    bairroId: "parque-figueira",
    zona: "Sul",
    faixaInicio: "78306-516",
    faixaFim: "78306-525",
    logradourosPrincipais: ["Rua das Figueiras", "Rua dos Ipês", "Rua das Pitangueiras"],
    tempoMedioMin: 23,
    taxaDeslocamento: 0,
  },
  {
    cep: "78306-970",
    bairro: "Central / Vila Portuguesa",
    bairroId: "centro",
    zona: "Central",
    faixaInicio: "78306-970",
    faixaFim: "78306-970",
    logradourosPrincipais: ["Rua Portugal", "Av. Brasil Norte"],
    tempoMedioMin: 16,
    taxaDeslocamento: 0,
  },
  {
    cep: "78307-000",
    bairro: "Jardim Shangri-lá",
    bairroId: "jd-shangrila",
    zona: "Oeste",
    faixaInicio: "78307-000",
    faixaFim: "78307-064",
    logradourosPrincipais: ["Av. Shangri-lá", "Rua das Acácias do Shangri-lá", "Rua Harmonia"],
    tempoMedioMin: 23,
    taxaDeslocamento: 0,
  },
  {
    cep: "78307-100",
    bairro: "Jardim Nazaré",
    bairroId: "jd-nazare",
    zona: "Oeste",
    faixaInicio: "78307-100",
    faixaFim: "78307-150",
    logradourosPrincipais: ["Rua Nazaré", "Rua Belém", "Rua Jerusalém"],
    tempoMedioMin: 22,
    taxaDeslocamento: 0,
  },
  {
    cep: "78307-190",
    bairro: "Jardim dos Ipês",
    bairroId: "jd-ipes",
    zona: "Oeste",
    faixaInicio: "78307-190",
    faixaFim: "78307-249",
    logradourosPrincipais: ["Av. dos Ipês", "Rua dos Ipês Roxos", "Rua dos Ipês Brancos", "Rua das Quaresmeiras"],
    tempoMedioMin: 18,
    taxaDeslocamento: 0,
  },
  {
    cep: "78307-490",
    bairro: "Alto da Boa Vista",
    bairroId: "alto-boa-vista",
    zona: "Norte",
    faixaInicio: "78307-490",
    faixaFim: "78307-567",
    logradourosPrincipais: ["Av. Boa Vista", "Rua do Belvedere", "Rua Panorâmica"],
    tempoMedioMin: 25,
    taxaDeslocamento: 0,
  },
  {
    cep: "78307-899",
    bairro: "Área Rural / Chácaras / Anel Viário / Progresso",
    bairroId: "chacaras-anel",
    zona: "Rural",
    faixaInicio: "78307-899",
    faixaFim: "78307-899",
    logradourosPrincipais: ["Anel Viário", "Estrada da Chácara", "Setor de Chácaras Progresso", "Rodovia MT-358"],
    tempoMedioMin: 40,
    taxaDeslocamento: 35,
    destaque: "Atendimento Rural Especializado",
  },
  {
    cep: "78308-000",
    bairro: "Distrito de São Joaquim / Povoado São Bento",
    bairroId: "distrito-sao-joaquim",
    zona: "Rural",
    faixaInicio: "78308-000",
    faixaFim: "78308-999",
    logradourosPrincipais: ["Estrada Principal de São Joaquim", "Vila de São Joaquim"],
    tempoMedioMin: 55,
    taxaDeslocamento: 50,
    destaque: "Atendimento Rural e Fazendas",
  },
  {
    cep: "78309-000",
    bairro: "Fazendas & Rio Sepotuba / Linha 12",
    bairroId: "distrito-sao-joaquim",
    zona: "Rural",
    faixaInicio: "78309-000",
    faixaFim: "78309-999",
    logradourosPrincipais: ["Linha 12", "Região das Fazendas", "Cachoeira do Sepotuba"],
    tempoMedioMin: 60,
    taxaDeslocamento: 60,
    destaque: "Equipe com Viatura 4x4",
  },
];

/** Formata string de dígitos para 00000-000 */
export function formatarCep(valor: string): string {
  const digitos = valor.replace(/\D/g, "").slice(0, 8);
  if (digitos.length <= 5) return digitos;
  return `${digitos.slice(0, 5)}-${digitos.slice(5)}`;
}

/** Limpa CEP deixando apenas dígitos */
export function limparCep(valor: string): string {
  return valor.replace(/\D/g, "");
}

/** Localiza item de Tangará da Serra pelo CEP digitado */
export function buscarCepTangara(cepInformado: string): ItemCepTangara | null {
  const limpo = limparCep(cepInformado);
  if (!limpo) return null;

  // Busca exata pelo CEP formatado ou limpo
  const formatado = formatarCep(limpo);
  const exato = CEPS_TANGARA.find((c) => c.cep === formatado || limparCep(c.cep) === limpo);
  if (exato) return exato;

  // Busca por faixa numérica de CEP
  const num = parseInt(limpo, 10);
  if (!Number.isNaN(num)) {
    const porFaixa = CEPS_TANGARA.find((c) => {
      if (!c.faixaInicio || !c.faixaFim) return false;
      const inicio = parseInt(limparCep(c.faixaInicio), 10);
      const fim = parseInt(limparCep(c.faixaFim), 10);
      return num >= inicio && num <= fim;
    });
    if (porFaixa) return porFaixa;
  }

  // Se começar com 7830 (Tangará da Serra), retorna o geral do centro como fallback seguro
  if (limpo.startsWith("7830")) {
    return CEPS_TANGARA[0] ?? null; // Tangará da Serra Geral
  }

  return null;
}

/** Obtém o CEP padrão do bairro selecionado */
export function obterCepPadraoBairro(bairroId: string): string {
  const item = CEPS_TANGARA.find((c) => c.bairroId === bairroId && c.cep !== "78300-000");
  return item ? item.cep : "78300-060";
}

export interface BairroTga {
  id: string;
  nome: string;
  zona: "Central" | "Norte" | "Sul" | "Leste" | "Oeste" | "Rural";
  tempoMedioMin: number;
  taxaDeslocamento: number;
  tecnicosNaRegiao: number;
  destaque?: string;
}

export const BAIRROS_TANGARA: BairroTga[] = [
  {
    id: "centro",
    nome: "Centro Comercial (Av. Brasil / Av. Tancredo Neves)",
    zona: "Central",
    tempoMedioMin: 15,
    taxaDeslocamento: 0,
    tecnicosNaRegiao: 4,
    destaque: "Base Central",
  },
  {
    id: "vila-alta",
    nome: "Vila Alta (I, II e III)",
    zona: "Norte",
    tempoMedioMin: 18,
    taxaDeslocamento: 0,
    tecnicosNaRegiao: 3,
    destaque: "Alta Cobertura",
  },
  {
    id: "jd-europa",
    nome: "Jardim Europa",
    zona: "Oeste",
    tempoMedioMin: 20,
    taxaDeslocamento: 0,
    tecnicosNaRegiao: 2,
  },
  { id: "jd-taruma", nome: "Jardim Tarumã", zona: "Sul", tempoMedioMin: 22, taxaDeslocamento: 0, tecnicosNaRegiao: 2 },
  {
    id: "morada-sol",
    nome: "Morada do Sol",
    zona: "Leste",
    tempoMedioMin: 22,
    taxaDeslocamento: 0,
    tecnicosNaRegiao: 2,
  },
  {
    id: "jd-ipes",
    nome: "Jardim dos Ipês",
    zona: "Oeste",
    tempoMedioMin: 18,
    taxaDeslocamento: 0,
    tecnicosNaRegiao: 2,
  },
  {
    id: "cidade-alta",
    nome: "Cidade Alta",
    zona: "Norte",
    tempoMedioMin: 18,
    taxaDeslocamento: 0,
    tecnicosNaRegiao: 2,
  },
  {
    id: "vila-esmeralda",
    nome: "Vila Esmeralda",
    zona: "Leste",
    tempoMedioMin: 25,
    taxaDeslocamento: 0,
    tecnicosNaRegiao: 1,
  },
  {
    id: "monte-libano",
    nome: "Monte Líbano",
    zona: "Norte",
    tempoMedioMin: 18,
    taxaDeslocamento: 0,
    tecnicosNaRegiao: 2,
  },
  {
    id: "parque-gemas",
    nome: "Parque das Gemas",
    zona: "Sul",
    tempoMedioMin: 22,
    taxaDeslocamento: 0,
    tecnicosNaRegiao: 1,
  },
  {
    id: "barcelona",
    nome: "Jardim Barcelona",
    zona: "Oeste",
    tempoMedioMin: 25,
    taxaDeslocamento: 0,
    tecnicosNaRegiao: 1,
  },
  { id: "tangara-2", nome: "Tangará II", zona: "Sul", tempoMedioMin: 25, taxaDeslocamento: 0, tecnicosNaRegiao: 1 },
  {
    id: "jd-paraiso",
    nome: "Jardim Paraíso",
    zona: "Central",
    tempoMedioMin: 18,
    taxaDeslocamento: 0,
    tecnicosNaRegiao: 2,
  },
  {
    id: "alto-boa-vista",
    nome: "Alto da Boa Vista",
    zona: "Norte",
    tempoMedioMin: 25,
    taxaDeslocamento: 0,
    tecnicosNaRegiao: 1,
  },
  {
    id: "vila-goias",
    nome: "Vila Goiás / São Cristóvão",
    zona: "Sul",
    tempoMedioMin: 20,
    taxaDeslocamento: 0,
    tecnicosNaRegiao: 2,
  },
  {
    id: "chacaras-anel",
    nome: "Chácaras / Anel Viário / Progresso",
    zona: "Rural",
    tempoMedioMin: 40,
    taxaDeslocamento: 35,
    tecnicosNaRegiao: 1,
    destaque: "Atendimento Rural",
  },
  {
    id: "distrito-sao-joaquim",
    nome: "Distrito de São Joaquim / Fazendas",
    zona: "Rural",
    tempoMedioMin: 55,
    taxaDeslocamento: 50,
    tecnicosNaRegiao: 1,
    destaque: "Atendimento Rural",
  },
];

export function buscarBairroPorCepTangara(cepInformado: string): { nome: string } | null {
  const achado = buscarCepTangara(cepInformado);
  if (achado) {
    return { nome: achado.bairro };
  }
  return null;
}

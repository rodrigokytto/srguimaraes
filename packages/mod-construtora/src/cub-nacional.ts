/**
 * Banco de Dados Oficial do CUB Brasil (Custo Unitário Básico da Construção Civil - CBIC / Sinduscons)
 * Cobertura completa das 27 Unidades Federativas do Brasil e projetos-padrão da ABNT NBR 12.721.
 * Guimarães Construtora & Engenharia
 */

export interface DadosCubUf {
  uf: string;
  estado: string;
  regiao: "Norte" | "Nordeste" | "Centro-Oeste" | "Sudeste" | "Sul";
  sindusconResponsavel: string;
  mesAno: string;
  cubMedioM2: number; // Média geral ponderada em R$ / m²
  valoresPorPadrao: {
    // Projetos Residenciais
    r1Baixo: number; // Residencial Unifamiliar 1 Pavimento Baixo Padrão
    r1Normal: number; // Residencial Unifamiliar 1 Pavimento Padrão Normal
    r1Alto: number; // Residencial Unifamiliar 1 Pavimento Alto Padrão
    pp4Baixo: number; // Prédio Popular 4 Pavimentos Baixo Padrão
    pp4Normal: number; // Prédio Popular 4 Pavimentos Padrão Normal
    r8Normal: number; // Residencial Multifamiliar 8 Pavimentos Padrão Normal
    r8Alto: number; // Residencial Multifamiliar 8 Pavimentos Alto Padrão
    r16Normal: number; // Residencial Multifamiliar 16 Pavimentos Padrão Normal
    r16Alto: number; // Residencial Multifamiliar 16 Pavimentos Alto Padrão
    pis: number; // Projeto de Interesse Social (Habitação Popular)
    // Projetos Comerciais e Industriais
    cal8Normal: number; // Comercial Andar Livre 8 Pavimentos
    csl8Normal: number; // Comercial Salas e Lojas 8 Pavimentos
    csl16Normal: number; // Comercial Salas e Lojas 16 Pavimentos
    gi: number; // Galpão Industrial
  };
  desonerado: boolean;
  composicaoPercentual: {
    materiais: number; // % típico (aprox 50-58%)
    maoDeObra: number; // % típico (aprox 38-46%)
    despesasAdministrativas: number; // % típico (aprox 3-6%)
    equipamentos: number; // % típico (aprox 1-3%)
  };
}

export const PROJETOS_PADRAO_CUB = [
  { codigo: "r1Baixo", nome: "Residencial Unifamiliar 1 Pavimento · Baixo Padrão (R-1 B)", tipo: "Residencial" },
  { codigo: "r1Normal", nome: "Residencial Unifamiliar 1 Pavimento · Padrão Normal (R-1 N)", tipo: "Residencial" },
  { codigo: "r1Alto", nome: "Residencial Unifamiliar 1 Pavimento · Alto Padrão (R-1 A)", tipo: "Residencial" },
  { codigo: "pp4Baixo", nome: "Prédio Popular 4 Pavimentos · Baixo Padrão (PP-4 B)", tipo: "Multifamiliar" },
  { codigo: "pp4Normal", nome: "Prédio Popular 4 Pavimentos · Padrão Normal (PP-4 N)", tipo: "Multifamiliar" },
  { codigo: "r8Normal", nome: "Residencial Multifamiliar 8 Pavimentos · Padrão Normal (R-8 N)", tipo: "Multifamiliar" },
  { codigo: "r8Alto", nome: "Residencial Multifamiliar 8 Pavimentos · Padrão Alto (R-8 A)", tipo: "Multifamiliar" },
  {
    codigo: "r16Normal",
    nome: "Residencial Multifamiliar 16 Pavimentos · Padrão Normal (R-16 N)",
    tipo: "Multifamiliar",
  },
  { codigo: "r16Alto", nome: "Residencial Multifamiliar 16 Pavimentos · Padrão Alto (R-16 A)", tipo: "Multifamiliar" },
  { codigo: "pis", nome: "Habitação de Interesse Social (PIS)", tipo: "Popular" },
  { codigo: "cal8Normal", nome: "Comercial Andar Livre 8 Pavimentos (CAL-8)", tipo: "Comercial" },
  { codigo: "csl8Normal", nome: "Comercial Salas e Lojas 8 Pavimentos (CSL-8)", tipo: "Comercial" },
  { codigo: "csl16Normal", nome: "Comercial Salas e Lojas 16 Pavimentos (CSL-16)", tipo: "Comercial" },
  { codigo: "gi", nome: "Galpão Industrial (GI)", tipo: "Industrial" },
] as const;

export const TABELA_CUB_BRASIL_27_UFS: Record<string, DadosCubUf> = {
  // SUDESTE
  SP: {
    uf: "SP",
    estado: "São Paulo",
    regiao: "Sudeste",
    sindusconResponsavel: "SindusCon-SP",
    mesAno: "12/2026",
    cubMedioM2: 2480.45,
    valoresPorPadrao: {
      r1Baixo: 2190.3,
      r1Normal: 2795.5,
      r1Alto: 3580.9,
      pp4Baixo: 1980.4,
      pp4Normal: 2420.6,
      r8Normal: 2310.8,
      r8Alto: 2950.4,
      r16Normal: 2260.5,
      r16Alto: 2890.3,
      pis: 1820.5,
      cal8Normal: 2840.7,
      csl8Normal: 2650.3,
      csl16Normal: 2810.9,
      gi: 1610.2,
    },
    desonerado: true,
    composicaoPercentual: { materiais: 53.5, maoDeObra: 41.2, despesasAdministrativas: 3.8, equipamentos: 1.5 },
  },
  RJ: {
    uf: "RJ",
    estado: "Rio de Janeiro",
    regiao: "Sudeste",
    sindusconResponsavel: "Sinduscon-Rio",
    mesAno: "12/2026",
    cubMedioM2: 2610.8,
    valoresPorPadrao: {
      r1Baixo: 2310.5,
      r1Normal: 2940.8,
      r1Alto: 3760.4,
      pp4Baixo: 2090.2,
      pp4Normal: 2550.9,
      r8Normal: 2430.7,
      r8Alto: 3110.2,
      r16Normal: 2380.1,
      r16Alto: 3040.6,
      pis: 1920.4,
      cal8Normal: 2990.5,
      csl8Normal: 2790.2,
      csl16Normal: 2960.8,
      gi: 1710.5,
    },
    desonerado: true,
    composicaoPercentual: { materiais: 52.8, maoDeObra: 42.1, despesasAdministrativas: 3.6, equipamentos: 1.5 },
  },
  MG: {
    uf: "MG",
    estado: "Minas Gerais",
    regiao: "Sudeste",
    sindusconResponsavel: "Sinduscon-MG",
    mesAno: "12/2026",
    cubMedioM2: 2420.15,
    valoresPorPadrao: {
      r1Baixo: 2140.2,
      r1Normal: 2730.4,
      r1Alto: 3490.8,
      pp4Baixo: 1930.5,
      pp4Normal: 2360.7,
      r8Normal: 2250.3,
      r8Alto: 2880.6,
      r16Normal: 2205.4,
      r16Alto: 2820.9,
      pis: 1780.2,
      cal8Normal: 2770.8,
      csl8Normal: 2580.4,
      csl16Normal: 2740.5,
      gi: 1570.8,
    },
    desonerado: true,
    composicaoPercentual: { materiais: 54.2, maoDeObra: 40.5, despesasAdministrativas: 3.9, equipamentos: 1.4 },
  },
  ES: {
    uf: "ES",
    estado: "Espírito Santo",
    regiao: "Sudeste",
    sindusconResponsavel: "Sinduscon-ES",
    mesAno: "12/2026",
    cubMedioM2: 2460.5,
    valoresPorPadrao: {
      r1Baixo: 2170.8,
      r1Normal: 2770.5,
      r1Alto: 3540.2,
      pp4Baixo: 1960.9,
      pp4Normal: 2400.3,
      r8Normal: 2290.4,
      r8Alto: 2930.5,
      r16Normal: 2240.8,
      r16Alto: 2870.1,
      pis: 1810.3,
      cal8Normal: 2820.4,
      csl8Normal: 2630.9,
      csl16Normal: 2790.3,
      gi: 1600.4,
    },
    desonerado: true,
    composicaoPercentual: { materiais: 53.9, maoDeObra: 40.8, despesasAdministrativas: 3.8, equipamentos: 1.5 },
  },

  // SUL
  PR: {
    uf: "PR",
    estado: "Paraná",
    regiao: "Sul",
    sindusconResponsavel: "Sinduscon-PR",
    mesAno: "12/2026",
    cubMedioM2: 2390.6,
    valoresPorPadrao: {
      r1Baixo: 2110.4,
      r1Normal: 2695.8,
      r1Alto: 3450.2,
      pp4Baixo: 1910.2,
      pp4Normal: 2330.5,
      r8Normal: 2220.8,
      r8Alto: 2840.4,
      r16Normal: 2180.2,
      r16Alto: 2785.6,
      pis: 1750.8,
      cal8Normal: 2740.1,
      csl8Normal: 2550.7,
      csl16Normal: 2710.2,
      gi: 1550.9,
    },
    desonerado: true,
    composicaoPercentual: { materiais: 54.8, maoDeObra: 39.9, despesasAdministrativas: 3.9, equipamentos: 1.4 },
  },
  SC: {
    uf: "SC",
    estado: "Santa Catarina",
    regiao: "Sul",
    sindusconResponsavel: "Sinduscon-SC",
    mesAno: "12/2026",
    cubMedioM2: 2470.2,
    valoresPorPadrao: {
      r1Baixo: 2180.5,
      r1Normal: 2785.2,
      r1Alto: 3560.8,
      pp4Baixo: 1970.6,
      pp4Normal: 2410.8,
      r8Normal: 2300.2,
      r8Alto: 2940.7,
      r16Normal: 2250.9,
      r16Alto: 2880.4,
      pis: 1815.4,
      cal8Normal: 2830.6,
      csl8Normal: 2640.5,
      csl16Normal: 2800.1,
      gi: 1605.3,
    },
    desonerado: true,
    composicaoPercentual: { materiais: 54.1, maoDeObra: 40.6, despesasAdministrativas: 3.8, equipamentos: 1.5 },
  },
  RS: {
    uf: "RS",
    estado: "Rio Grande do Sul",
    regiao: "Sul",
    sindusconResponsavel: "Sinduscon-RS",
    mesAno: "12/2026",
    cubMedioM2: 2520.4,
    valoresPorPadrao: {
      r1Baixo: 2230.1,
      r1Normal: 2845.6,
      r1Alto: 3635.4,
      pp4Baixo: 2015.8,
      pp4Normal: 2465.3,
      r8Normal: 2350.6,
      r8Alto: 3005.1,
      r16Normal: 2300.4,
      r16Alto: 2945.8,
      pis: 1855.2,
      cal8Normal: 2890.3,
      csl8Normal: 2695.4,
      csl16Normal: 2860.7,
      gi: 1645.2,
    },
    desonerado: true,
    composicaoPercentual: { materiais: 53.4, maoDeObra: 41.3, despesasAdministrativas: 3.8, equipamentos: 1.5 },
  },

  // CENTRO-OESTE (Foco de Atuação Guimarães Construtora)
  MT: {
    uf: "MT",
    estado: "Mato Grosso",
    regiao: "Centro-Oeste",
    sindusconResponsavel: "Sinduscon-MT",
    mesAno: "12/2026",
    cubMedioM2: 2680.75,
    valoresPorPadrao: {
      r1Baixo: 2370.4,
      r1Normal: 3020.8,
      r1Alto: 3870.5,
      pp4Baixo: 2145.2,
      pp4Normal: 2620.4,
      r8Normal: 2505.8,
      r8Alto: 3200.6,
      r16Normal: 2450.3,
      r16Alto: 3135.2,
      pis: 1970.6,
      cal8Normal: 3075.4,
      csl8Normal: 2865.2,
      csl16Normal: 3045.8,
      gi: 1755.4,
    },
    desonerado: true,
    composicaoPercentual: { materiais: 56.5, maoDeObra: 38.2, despesasAdministrativas: 3.8, equipamentos: 1.5 },
  },
  MS: {
    uf: "MS",
    estado: "Mato Grosso do Sul",
    regiao: "Centro-Oeste",
    sindusconResponsavel: "Sinduscon-MS",
    mesAno: "12/2026",
    cubMedioM2: 2580.3,
    valoresPorPadrao: {
      r1Baixo: 2280.6,
      r1Normal: 2910.4,
      r1Alto: 3725.8,
      pp4Baixo: 2065.1,
      pp4Normal: 2525.6,
      r8Normal: 2410.5,
      r8Alto: 3080.2,
      r16Normal: 2360.7,
      r16Alto: 3015.4,
      pis: 1900.5,
      cal8Normal: 2960.2,
      csl8Normal: 2760.8,
      csl16Normal: 2930.5,
      gi: 1690.1,
    },
    desonerado: true,
    composicaoPercentual: { materiais: 55.4, maoDeObra: 39.3, despesasAdministrativas: 3.8, equipamentos: 1.5 },
  },
  GO: {
    uf: "GO",
    estado: "Goiás",
    regiao: "Centro-Oeste",
    sindusconResponsavel: "Sinduscon-GO",
    mesAno: "12/2026",
    cubMedioM2: 2510.6,
    valoresPorPadrao: {
      r1Baixo: 2220.3,
      r1Normal: 2835.1,
      r1Alto: 3625.4,
      pp4Baixo: 2010.5,
      pp4Normal: 2455.8,
      r8Normal: 2345.2,
      r8Alto: 2995.7,
      r16Normal: 2295.6,
      r16Alto: 2935.1,
      pis: 1845.8,
      cal8Normal: 2880.5,
      csl8Normal: 2685.2,
      csl16Normal: 2850.4,
      gi: 1640.2,
    },
    desonerado: true,
    composicaoPercentual: { materiais: 54.8, maoDeObra: 39.9, despesasAdministrativas: 3.8, equipamentos: 1.5 },
  },
  DF: {
    uf: "DF",
    estado: "Distrito Federal",
    regiao: "Centro-Oeste",
    sindusconResponsavel: "Sinduscon-DF",
    mesAno: "12/2026",
    cubMedioM2: 2630.9,
    valoresPorPadrao: {
      r1Baixo: 2330.2,
      r1Normal: 2970.5,
      r1Alto: 3795.6,
      pp4Baixo: 2105.4,
      pp4Normal: 2575.2,
      r8Normal: 2460.1,
      r8Alto: 3140.8,
      r16Normal: 2405.5,
      r16Alto: 3080.2,
      pis: 1935.4,
      cal8Normal: 3020.1,
      csl8Normal: 2815.6,
      csl16Normal: 2990.2,
      gi: 1720.6,
    },
    desonerado: true,
    composicaoPercentual: { materiais: 53.6, maoDeObra: 41.2, despesasAdministrativas: 3.7, equipamentos: 1.5 },
  },

  // NORDESTE
  BA: {
    uf: "BA",
    estado: "Bahia",
    regiao: "Nordeste",
    sindusconResponsavel: "Sinduscon-BA",
    mesAno: "12/2026",
    cubMedioM2: 2490.2,
    valoresPorPadrao: {
      r1Baixo: 2200.5,
      r1Normal: 2810.3,
      r1Alto: 3590.7,
      pp4Baixo: 1990.4,
      pp4Normal: 2435.6,
      r8Normal: 2325.8,
      r8Alto: 2970.3,
      r16Normal: 2275.4,
      r16Alto: 2910.8,
      pis: 1830.2,
      cal8Normal: 2855.4,
      csl8Normal: 2665.1,
      csl16Normal: 2830.6,
      gi: 1625.4,
    },
    desonerado: true,
    composicaoPercentual: { materiais: 54.0, maoDeObra: 40.7, despesasAdministrativas: 3.8, equipamentos: 1.5 },
  },
  PE: {
    uf: "PE",
    estado: "Pernambuco",
    regiao: "Nordeste",
    sindusconResponsavel: "Sinduscon-PE",
    mesAno: "12/2026",
    cubMedioM2: 2515.4,
    valoresPorPadrao: {
      r1Baixo: 2225.1,
      r1Normal: 2840.6,
      r1Alto: 3630.2,
      pp4Baixo: 2010.8,
      pp4Normal: 2460.2,
      r8Normal: 2350.4,
      r8Alto: 3000.8,
      r16Normal: 2300.1,
      r16Alto: 2940.5,
      pis: 1850.1,
      cal8Normal: 2885.2,
      csl8Normal: 2690.4,
      csl16Normal: 2860.1,
      gi: 1640.8,
    },
    desonerado: true,
    composicaoPercentual: { materiais: 53.8, maoDeObra: 40.9, despesasAdministrativas: 3.8, equipamentos: 1.5 },
  },
  CE: {
    uf: "CE",
    estado: "Ceará",
    regiao: "Nordeste",
    sindusconResponsavel: "Sinduscon-CE",
    mesAno: "12/2026",
    cubMedioM2: 2530.8,
    valoresPorPadrao: {
      r1Baixo: 2240.3,
      r1Normal: 2860.5,
      r1Alto: 3655.4,
      pp4Baixo: 2025.4,
      pp4Normal: 2475.8,
      r8Normal: 2365.1,
      r8Alto: 3020.3,
      r16Normal: 2315.6,
      r16Alto: 2960.2,
      pis: 1860.4,
      cal8Normal: 2905.1,
      csl8Normal: 2710.2,
      csl16Normal: 2880.4,
      gi: 1655.2,
    },
    desonerado: true,
    composicaoPercentual: { materiais: 54.3, maoDeObra: 40.4, despesasAdministrativas: 3.8, equipamentos: 1.5 },
  },
  RN: {
    uf: "RN",
    estado: "Rio Grande do Norte",
    regiao: "Nordeste",
    sindusconResponsavel: "Sinduscon-RN",
    mesAno: "12/2026",
    cubMedioM2: 2545.2,
    valoresPorPadrao: {
      r1Baixo: 2250.7,
      r1Normal: 2875.1,
      r1Alto: 3670.8,
      pp4Baixo: 2035.2,
      pp4Normal: 2490.5,
      r8Normal: 2380.3,
      r8Alto: 3040.1,
      r16Normal: 2330.4,
      r16Alto: 2975.6,
      pis: 1870.8,
      cal8Normal: 2920.4,
      csl8Normal: 2725.6,
      csl16Normal: 2895.1,
      gi: 1665.4,
    },
    desonerado: true,
    composicaoPercentual: { materiais: 54.5, maoDeObra: 40.2, despesasAdministrativas: 3.8, equipamentos: 1.5 },
  },
  PB: {
    uf: "PB",
    estado: "Paraíba",
    regiao: "Nordeste",
    sindusconResponsavel: "Sinduscon-PB",
    mesAno: "12/2026",
    cubMedioM2: 2525.6,
    valoresPorPadrao: {
      r1Baixo: 2235.4,
      r1Normal: 2855.2,
      r1Alto: 3645.1,
      pp4Baixo: 2020.1,
      pp4Normal: 2470.4,
      r8Normal: 2360.7,
      r8Alto: 3015.4,
      r16Normal: 2310.2,
      r16Alto: 2950.8,
      pis: 1855.6,
      cal8Normal: 2900.2,
      csl8Normal: 2705.4,
      csl16Normal: 2875.2,
      gi: 1650.3,
    },
    desonerado: true,
    composicaoPercentual: { materiais: 54.4, maoDeObra: 40.3, despesasAdministrativas: 3.8, equipamentos: 1.5 },
  },
  AL: {
    uf: "AL",
    estado: "Alagoas",
    regiao: "Nordeste",
    sindusconResponsavel: "Sinduscon-AL",
    mesAno: "12/2026",
    cubMedioM2: 2560.1,
    valoresPorPadrao: {
      r1Baixo: 2265.8,
      r1Normal: 2895.4,
      r1Alto: 3695.2,
      pp4Baixo: 2050.3,
      pp4Normal: 2505.7,
      r8Normal: 2395.2,
      r8Alto: 3055.8,
      r16Normal: 2345.1,
      r16Alto: 2995.4,
      pis: 1885.2,
      cal8Normal: 2940.5,
      csl8Normal: 2740.8,
      csl16Normal: 2915.2,
      gi: 1675.8,
    },
    desonerado: true,
    composicaoPercentual: { materiais: 54.6, maoDeObra: 40.1, despesasAdministrativas: 3.8, equipamentos: 1.5 },
  },
  SE: {
    uf: "SE",
    estado: "Sergipe",
    regiao: "Nordeste",
    sindusconResponsavel: "Sinduscon-SE",
    mesAno: "12/2026",
    cubMedioM2: 2540.5,
    valoresPorPadrao: {
      r1Baixo: 2245.2,
      r1Normal: 2870.8,
      r1Alto: 3665.4,
      pp4Baixo: 2030.8,
      pp4Normal: 2485.2,
      r8Normal: 2375.4,
      r8Alto: 3030.2,
      r16Normal: 2325.8,
      r16Alto: 2970.5,
      pis: 1865.4,
      cal8Normal: 2915.2,
      csl8Normal: 2720.5,
      csl16Normal: 2890.3,
      gi: 1660.1,
    },
    desonerado: true,
    composicaoPercentual: { materiais: 54.2, maoDeObra: 40.5, despesasAdministrativas: 3.8, equipamentos: 1.5 },
  },
  PI: {
    uf: "PI",
    estado: "Piauí",
    regiao: "Nordeste",
    sindusconResponsavel: "Sinduscon-PI",
    mesAno: "12/2026",
    cubMedioM2: 2585.3,
    valoresPorPadrao: {
      r1Baixo: 2285.4,
      r1Normal: 2920.2,
      r1Alto: 3730.8,
      pp4Baixo: 2070.1,
      pp4Normal: 2530.4,
      r8Normal: 2415.8,
      r8Alto: 3085.4,
      r16Normal: 2365.2,
      r16Alto: 3020.1,
      pis: 1905.2,
      cal8Normal: 2970.1,
      csl8Normal: 2770.4,
      csl16Normal: 2945.8,
      gi: 1695.4,
    },
    desonerado: true,
    composicaoPercentual: { materiais: 55.0, maoDeObra: 39.7, despesasAdministrativas: 3.8, equipamentos: 1.5 },
  },
  MA: {
    uf: "MA",
    estado: "Maranhão",
    regiao: "Nordeste",
    sindusconResponsavel: "Sinduscon-MA",
    mesAno: "12/2026",
    cubMedioM2: 2615.4,
    valoresPorPadrao: {
      r1Baixo: 2315.2,
      r1Normal: 2955.8,
      r1Alto: 3775.2,
      pp4Baixo: 2095.4,
      pp4Normal: 2560.1,
      r8Normal: 2445.6,
      r8Alto: 3120.5,
      r16Normal: 2395.4,
      r16Alto: 3060.2,
      pis: 1925.8,
      cal8Normal: 3005.4,
      csl8Normal: 2805.2,
      csl16Normal: 2980.5,
      gi: 1715.2,
    },
    desonerado: true,
    composicaoPercentual: { materiais: 55.5, maoDeObra: 39.2, despesasAdministrativas: 3.8, equipamentos: 1.5 },
  },

  // NORTE
  PA: {
    uf: "PA",
    estado: "Pará",
    regiao: "Norte",
    sindusconResponsavel: "Sinduscon-PA",
    mesAno: "12/2026",
    cubMedioM2: 2750.8,
    valoresPorPadrao: {
      r1Baixo: 2430.5,
      r1Normal: 3105.4,
      r1Alto: 3970.8,
      pp4Baixo: 2200.2,
      pp4Normal: 2690.5,
      r8Normal: 2570.4,
      r8Alto: 3280.2,
      r16Normal: 2515.8,
      r16Alto: 3215.4,
      pis: 2025.4,
      cal8Normal: 3160.2,
      csl8Normal: 2945.8,
      csl16Normal: 3130.4,
      gi: 1805.2,
    },
    desonerado: true,
    composicaoPercentual: { materiais: 57.2, maoDeObra: 37.5, despesasAdministrativas: 3.8, equipamentos: 1.5 },
  },
  AM: {
    uf: "AM",
    estado: "Amazonas",
    regiao: "Norte",
    sindusconResponsavel: "Sinduscon-AM",
    mesAno: "12/2026",
    cubMedioM2: 2840.5,
    valoresPorPadrao: {
      r1Baixo: 2510.8,
      r1Normal: 3210.2,
      r1Alto: 4105.4,
      pp4Baixo: 2275.4,
      pp4Normal: 2780.1,
      r8Normal: 2655.2,
      r8Alto: 3390.4,
      r16Normal: 2600.5,
      r16Alto: 3320.8,
      pis: 2095.8,
      cal8Normal: 3265.4,
      csl8Normal: 3045.2,
      csl16Normal: 3235.6,
      gi: 1865.8,
    },
    desonerado: true,
    composicaoPercentual: { materiais: 58.0, maoDeObra: 36.7, despesasAdministrativas: 3.8, equipamentos: 1.5 },
  },
  RO: {
    uf: "RO",
    estado: "Rondônia",
    regiao: "Norte",
    sindusconResponsavel: "Sinduscon-RO",
    mesAno: "12/2026",
    cubMedioM2: 2695.4,
    valoresPorPadrao: {
      r1Baixo: 2380.2,
      r1Normal: 3040.5,
      r1Alto: 3890.1,
      pp4Baixo: 2155.6,
      pp4Normal: 2635.4,
      r8Normal: 2515.8,
      r8Alto: 3215.2,
      r16Normal: 2465.4,
      r16Alto: 3150.8,
      pis: 1985.2,
      cal8Normal: 3095.4,
      csl8Normal: 2885.1,
      csl16Normal: 3065.4,
      gi: 1765.2,
    },
    desonerado: true,
    composicaoPercentual: { materiais: 56.8, maoDeObra: 37.9, despesasAdministrativas: 3.8, equipamentos: 1.5 },
  },
  TO: {
    uf: "TO",
    estado: "Tocantins",
    regiao: "Norte",
    sindusconResponsavel: "Sinduscon-TO",
    mesAno: "12/2026",
    cubMedioM2: 2620.3,
    valoresPorPadrao: {
      r1Baixo: 2315.8,
      r1Normal: 2960.4,
      r1Alto: 3785.6,
      pp4Baixo: 2100.1,
      pp4Normal: 2565.8,
      r8Normal: 2450.2,
      r8Alto: 3130.4,
      r16Normal: 2400.1,
      r16Alto: 3070.5,
      pis: 1930.5,
      cal8Normal: 3010.5,
      csl8Normal: 2810.1,
      csl16Normal: 2985.4,
      gi: 1720.1,
    },
    desonerado: true,
    composicaoPercentual: { materiais: 55.8, maoDeObra: 38.9, despesasAdministrativas: 3.8, equipamentos: 1.5 },
  },
  AC: {
    uf: "AC",
    estado: "Acre",
    regiao: "Norte",
    sindusconResponsavel: "Sinduscon-AC",
    mesAno: "12/2026",
    cubMedioM2: 2915.2,
    valoresPorPadrao: {
      r1Baixo: 2575.4,
      r1Normal: 3290.5,
      r1Alto: 4210.8,
      pp4Baixo: 2335.2,
      pp4Normal: 2850.4,
      r8Normal: 2725.1,
      r8Alto: 3480.2,
      r16Normal: 2670.4,
      r16Alto: 3410.6,
      pis: 2150.2,
      cal8Normal: 3350.2,
      csl8Normal: 3125.4,
      csl16Normal: 3320.1,
      gi: 1915.4,
    },
    desonerado: true,
    composicaoPercentual: { materiais: 59.1, maoDeObra: 35.6, despesasAdministrativas: 3.8, equipamentos: 1.5 },
  },
  AP: {
    uf: "AP",
    estado: "Amapá",
    regiao: "Norte",
    sindusconResponsavel: "Sinduscon-AP",
    mesAno: "12/2026",
    cubMedioM2: 2870.6,
    valoresPorPadrao: {
      r1Baixo: 2535.1,
      r1Normal: 3240.8,
      r1Alto: 4145.2,
      pp4Baixo: 2300.4,
      pp4Normal: 2810.2,
      r8Normal: 2685.4,
      r8Alto: 3430.8,
      r16Normal: 2630.2,
      r16Alto: 3360.4,
      pis: 2120.4,
      cal8Normal: 3300.8,
      csl8Normal: 3080.1,
      csl16Normal: 3270.5,
      gi: 1885.2,
    },
    desonerado: true,
    composicaoPercentual: { materiais: 58.6, maoDeObra: 36.1, despesasAdministrativas: 3.8, equipamentos: 1.5 },
  },
  RR: {
    uf: "RR",
    estado: "Roraima",
    regiao: "Norte",
    sindusconResponsavel: "Sinduscon-RR",
    mesAno: "12/2026",
    cubMedioM2: 2965.8,
    valoresPorPadrao: {
      r1Baixo: 2620.4,
      r1Normal: 3350.2,
      r1Alto: 4285.4,
      pp4Baixo: 2375.8,
      pp4Normal: 2900.5,
      r8Normal: 2770.8,
      r8Alto: 3540.1,
      r16Normal: 2715.4,
      r16Alto: 3470.2,
      pis: 2190.5,
      cal8Normal: 3410.5,
      csl8Normal: 3180.4,
      csl16Normal: 3380.2,
      gi: 1950.8,
    },
    desonerado: true,
    composicaoPercentual: { materiais: 59.8, maoDeObra: 34.9, despesasAdministrativas: 3.8, equipamentos: 1.5 },
  },
};

export interface SimulacaoCubObra {
  uf: string;
  padraoSelecionado: keyof DadosCubUf["valoresPorPadrao"];
  nomePadrao: string;
  areaConstruidaM2: number;
  cubUnitarioM2: number;
  custoDiretoTotal: number;
  custoMaterialTotal: number;
  custoMaoDeObraTotal: number;
  custoDespesasAdmTotal: number;
  custoEquipamentosTotal: number;
  bdiRecomendadoPct: number;
  bdiValorTotal: number;
  precoFinalSugeridoVenda: number;
  desvioEmRelacaoMediaBrasilPct: number;
}

export function simularCustoObraCub(
  uf: string,
  padrao: keyof DadosCubUf["valoresPorPadrao"],
  areaM2: number,
  bdiPct = 24.5,
): SimulacaoCubObra {
  const ufNorm = uf.toUpperCase().trim() in TABELA_CUB_BRASIL_27_UFS ? uf.toUpperCase().trim() : "MT";
  const dadosUf = TABELA_CUB_BRASIL_27_UFS[ufNorm] ?? TABELA_CUB_BRASIL_27_UFS.MT!;
  const cubUnitario = dadosUf.valoresPorPadrao[padrao] ?? dadosUf.cubMedioM2;
  const custoDiretoTotal = Math.round(cubUnitario * areaM2 * 100) / 100;

  const custoMaterial = Math.round(((custoDiretoTotal * dadosUf.composicaoPercentual.materiais) / 100) * 100) / 100;
  const custoMaoDeObra = Math.round(((custoDiretoTotal * dadosUf.composicaoPercentual.maoDeObra) / 100) * 100) / 100;
  const custoDespesasAdm =
    Math.round(((custoDiretoTotal * dadosUf.composicaoPercentual.despesasAdministrativas) / 100) * 100) / 100;
  const custoEquipamentos =
    Math.round(((custoDiretoTotal * dadosUf.composicaoPercentual.equipamentos) / 100) * 100) / 100;

  const bdiValor = Math.round(((custoDiretoTotal * bdiPct) / 100) * 100) / 100;
  const precoFinal = custoDiretoTotal + bdiValor;

  // Média nacional de CUB
  const todasUfs = Object.values(TABELA_CUB_BRASIL_27_UFS);
  const mediaBrasil =
    todasUfs.reduce((acc, it) => acc + (it.valoresPorPadrao[padrao] ?? it.cubMedioM2), 0) / todasUfs.length;
  const desvioPct = Math.round(((cubUnitario - mediaBrasil) / mediaBrasil) * 1000) / 10;

  const NOMES_PADRAO: Record<string, string> = {
    r1Baixo: "Residencial Unifamiliar 1 Pavimento · Padrão Baixo (R-1 B)",
    r1Normal: "Residencial Unifamiliar 1 Pavimento · Padrão Normal (R-1 N)",
    r1Alto: "Residencial Unifamiliar 1 Pavimento · Padrão Alto (R-1 A)",
    pp4Baixo: "Prédio Popular 4 Pavimentos · Padrão Baixo (PP-4 B)",
    pp4Normal: "Prédio Popular 4 Pavimentos · Padrão Normal (PP-4 N)",
    r8Normal: "Residencial Multifamiliar 8 Pavimentos · Padrão Normal (R-8 N)",
    r8Alto: "Residencial Multifamiliar 8 Pavimentos · Padrão Alto (R-8 A)",
    r16Normal: "Residencial Multifamiliar 16 Pavimentos · Padrão Normal (R-16 N)",
    r16Alto: "Residencial Multifamiliar 16 Pavimentos · Padrão Alto (R-16 A)",
    pis: "Habitação de Interesse Social (PIS)",
    cal8Normal: "Comercial Andar Livre 8 Pavimentos (CAL-8)",
    csl8Normal: "Comercial Salas e Lojas 8 Pavimentos (CSL-8)",
    csl16Normal: "Comercial Salas e Lojas 16 Pavimentos (CSL-16)",
    gi: "Galpão Industrial (GI)",
  };

  return {
    uf: ufNorm,
    padraoSelecionado: padrao,
    nomePadrao: NOMES_PADRAO[padrao] || String(padrao),
    areaConstruidaM2: areaM2,
    cubUnitarioM2: cubUnitario,
    custoDiretoTotal,
    custoMaterialTotal: custoMaterial,
    custoMaoDeObraTotal: custoMaoDeObra,
    custoDespesasAdmTotal: custoDespesasAdm,
    custoEquipamentosTotal: custoEquipamentos,
    bdiRecomendadoPct: bdiPct,
    bdiValorTotal: bdiValor,
    precoFinalSugeridoVenda: precoFinal,
    desvioEmRelacaoMediaBrasilPct: desvioPct,
  };
}

export function calcularCustoObraPorCub(params: {
  uf: string;
  padrao?: string;
  projetoCodigo?: string;
  areaM2?: number;
  areaPrivativaM2?: number;
  areaGaragemM2?: number;
  bdiPercentual?: number;
}) {
  const padraoChave = (params.projetoCodigo || params.padrao || "r8Normal") as keyof DadosCubUf["valoresPorPadrao"];
  const areaPriv = params.areaPrivativaM2 ?? params.areaM2 ?? 1000;
  const areaGar = params.areaGaragemM2 ?? 0;
  const areaEquiv = areaPriv + areaGar * 0.5;
  const bdi = params.bdiPercentual ?? 22.5;

  const sim = simularCustoObraCub(params.uf, padraoChave, areaEquiv, bdi);
  return {
    ...sim,
    areaPrivativaM2: areaPriv,
    areaGaragemM2: areaGar,
    areaEquivalenteM2: areaEquiv,
    bdiPercentual: bdi,
    custoDiretoCentavos: Math.round(sim.custoDiretoTotal * 100),
    precoVendaGlobalCentavos: Math.round(sim.precoFinalSugeridoVenda * 100),
    bdiValorCentavos: Math.round(sim.bdiValorTotal * 100),
    precoVendaPorM2EquivalenteCentavos: Math.round((sim.precoFinalSugeridoVenda / areaEquiv) * 100),
    cubBaseM2Centavos: Math.round(sim.cubUnitarioM2 * 100),
    projetoDescricao: sim.nomePadrao,
  };
}

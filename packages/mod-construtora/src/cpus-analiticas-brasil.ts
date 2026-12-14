/**
 * Banco de Composições de Preços Unitários (CPUs Analíticas) Nacionais - SINAPI & SICRO
 * Coeficientes técnicos de consumo de materiais, produtividade de mão de obra e equipamentos.
 * Guimarães Construtora & Engenharia
 */

import { FATORES_REGIONAL_UF } from "./fatores-regionais.ts";

export interface ItemInsumoCpu {
  tipo: "material" | "mao_de_obra" | "equipamento";
  codigoSinapi: string;
  descricao: string;
  unidade: string;
  coeficiente: number; // Consumo por unidade de serviço produzido
  precoUnitarioBaseSpCentavos: number;
  perdaTecnicaPct?: number;
}

export interface ComposicaoAnaliticaCpu {
  id: string;
  codigoSinapi: string;
  macroFase: string;
  titulo: string;
  unidadeMedida: string;
  normaAbntReferencia: string;
  especificacaoTecnica: string;
  insumos: ItemInsumoCpu[];
  bdiPadraoPct: number;
}

export const BANCO_CPUS_ANALITICAS_BRASIL: ComposicaoAnaliticaCpu[] = [
  // 01. FUNDAÇÕES E CONTENÇÕES
  {
    id: "CPU-FND-001",
    codigoSinapi: "96531",
    macroFase: "03-FUNDAÇÕES E CONTENÇÕES",
    titulo: "Estaca Hélice Contínua Monitorada Ø 600 mm em Concreto Usinado C30",
    unidadeMedida: "M",
    normaAbntReferencia: "ABNT NBR 6122:2019",
    especificacaoTecnica:
      "Perfuração contínua com trado helicoidal, injeção de concreto C30 com fck 30 MPa através da haste central e colocação de armadura em gaiola.",
    bdiPadraoPct: 24.5,
    insumos: [
      {
        tipo: "material",
        codigoSinapi: "1114",
        descricao: "Concreto usinado bombeável fck 30 MPa brita 0 e 1 slump 22+-3",
        unidade: "M3",
        coeficiente: 0.311,
        precoUnitarioBaseSpCentavos: 44500,
        perdaTecnicaPct: 10,
      },
      {
        tipo: "material",
        codigoSinapi: "32",
        descricao: "Aço CA-50 em barras nervuradas soldáveis",
        unidade: "KG",
        coeficiente: 18.5,
        precoUnitarioBaseSpCentavos: 780,
        perdaTecnicaPct: 8,
      },
      {
        tipo: "equipamento",
        codigoSinapi: "88821",
        descricao: "Perfuratriz hidráulica sobre esteiras tipo hélice contínua 180 HP",
        unidade: "CHP",
        coeficiente: 0.08,
        precoUnitarioBaseSpCentavos: 52000,
      },
      {
        tipo: "mao_de_obra",
        codigoSinapi: "88283",
        descricao: "Operador de perfuratriz de fundações",
        unidade: "H",
        coeficiente: 0.08,
        precoUnitarioBaseSpCentavos: 3150,
      },
      {
        tipo: "mao_de_obra",
        codigoSinapi: "88316",
        descricao: "Servente de obras gerais",
        unidade: "H",
        coeficiente: 0.24,
        precoUnitarioBaseSpCentavos: 1980,
      },
    ],
  },
  {
    id: "CPU-FND-002",
    codigoSinapi: "96544",
    macroFase: "03-FUNDAÇÕES E CONTENÇÕES",
    titulo: "Bloco de Coroamento em Concreto Armado fck 35 MPa para 2 Estacas",
    unidadeMedida: "M3",
    normaAbntReferencia: "ABNT NBR 6118:2023",
    especificacaoTecnica:
      "Bloco de fundação rígido com fôrma compensada resinada 18mm, armadura CA-50/CA-60 e concreto bombeável fck 35 MPa.",
    bdiPadraoPct: 24.5,
    insumos: [
      {
        tipo: "material",
        codigoSinapi: "1116",
        descricao: "Concreto usinado bombeável fck 35 MPa brita 1 slump 12+-2",
        unidade: "M3",
        coeficiente: 1.05,
        precoUnitarioBaseSpCentavos: 47500,
      },
      {
        tipo: "material",
        codigoSinapi: "32",
        descricao: "Aço CA-50 em barras dobradas e armadas",
        unidade: "KG",
        coeficiente: 95.0,
        precoUnitarioBaseSpCentavos: 820,
      },
      {
        tipo: "material",
        codigoSinapi: "4514",
        descricao: "Chapa compensado resinado 18 mm (reaproveitamento 3x)",
        unidade: "M2",
        coeficiente: 4.8,
        precoUnitarioBaseSpCentavos: 3850,
      },
      {
        tipo: "mao_de_obra",
        codigoSinapi: "88245",
        descricao: "Armador com encargos complementares",
        unidade: "H",
        coeficiente: 9.5,
        precoUnitarioBaseSpCentavos: 2850,
      },
      {
        tipo: "mao_de_obra",
        codigoSinapi: "88262",
        descricao: "Carpinteiro de fôrmas com encargos",
        unidade: "H",
        coeficiente: 7.2,
        precoUnitarioBaseSpCentavos: 2850,
      },
      {
        tipo: "mao_de_obra",
        codigoSinapi: "88316",
        descricao: "Servente de obras com encargos",
        unidade: "H",
        coeficiente: 14.0,
        precoUnitarioBaseSpCentavos: 1980,
      },
    ],
  },

  // 02. SUPERESTRUTURA
  {
    id: "CPU-EST-001",
    codigoSinapi: "103670",
    macroFase: "04-ESTRUTURA",
    titulo: "Pilar em Concreto Armado fck 40 MPa para Edifício Vertical (1º ao 15º Pavimento)",
    unidadeMedida: "M3",
    normaAbntReferencia: "ABNT NBR 6118:2023",
    especificacaoTecnica:
      "Fôrma plastificada 18mm com escoramento metálico, armadura densa CA-50 e concretagem bombeada em altura com aditivo superplastificante.",
    bdiPadraoPct: 24.5,
    insumos: [
      {
        tipo: "material",
        codigoSinapi: "1120",
        descricao: "Concreto usinado bombeável fck 40 MPa brita 1 com superplastificante",
        unidade: "M3",
        coeficiente: 1.05,
        precoUnitarioBaseSpCentavos: 52000,
      },
      {
        tipo: "material",
        codigoSinapi: "32",
        descricao: "Aço CA-50 cortado e dobrado em central",
        unidade: "KG",
        coeficiente: 135.0,
        precoUnitarioBaseSpCentavos: 840,
      },
      {
        tipo: "material",
        codigoSinapi: "4516",
        descricao: "Chapa compensado plastificado 18 mm (reaproveitamento 5x)",
        unidade: "M2",
        coeficiente: 8.5,
        precoUnitarioBaseSpCentavos: 4800,
      },
      {
        tipo: "equipamento",
        codigoSinapi: "88830",
        descricao: "Bomba estacionária de concreto para edifícios altos",
        unidade: "H",
        coeficiente: 0.35,
        precoUnitarioBaseSpCentavos: 18500,
      },
      {
        tipo: "mao_de_obra",
        codigoSinapi: "88245",
        descricao: "Armador de estruturas",
        unidade: "H",
        coeficiente: 13.5,
        precoUnitarioBaseSpCentavos: 2850,
      },
      {
        tipo: "mao_de_obra",
        codigoSinapi: "88262",
        descricao: "Carpinteiro de estruturas",
        unidade: "H",
        coeficiente: 11.2,
        precoUnitarioBaseSpCentavos: 2850,
      },
      {
        tipo: "mao_de_obra",
        codigoSinapi: "88316",
        descricao: "Servente geral",
        unidade: "H",
        coeficiente: 18.0,
        precoUnitarioBaseSpCentavos: 1980,
      },
    ],
  },
  {
    id: "CPU-EST-002",
    codigoSinapi: "103685",
    macroFase: "04-ESTRUTURA",
    titulo: "Laje Maciça Protendida com Cordoalhas Engraxadas Ø 12.7 mm CP-190 RB",
    unidadeMedida: "M2",
    normaAbntReferencia: "ABNT NBR 6118 / NBR 7483",
    especificacaoTecnica:
      "Laje nervurada/plana protendida espessura média 20 cm, fck 35 MPa, protensão monocordoalha não aderente e ancoragens ativas/passivas.",
    bdiPadraoPct: 24.5,
    insumos: [
      {
        tipo: "material",
        codigoSinapi: "1116",
        descricao: "Concreto usinado fck 35 MPa brita 0 e 1",
        unidade: "M3",
        coeficiente: 0.205,
        precoUnitarioBaseSpCentavos: 47500,
      },
      {
        tipo: "material",
        codigoSinapi: "348",
        descricao: "Cordoalha de aço para protensão 7 fios Ø 12.7 mm CP-190 RB plastificada",
        unidade: "KG",
        coeficiente: 4.8,
        precoUnitarioBaseSpCentavos: 1650,
      },
      {
        tipo: "material",
        codigoSinapi: "32",
        descricao: "Aço CA-50 armadura passiva e de punção",
        unidade: "KG",
        coeficiente: 9.5,
        precoUnitarioBaseSpCentavos: 820,
      },
      {
        tipo: "material",
        codigoSinapi: "9821",
        descricao: "Conjunto ancoragem ativa monocordoalha 12.7 mm (trombeta + cunha)",
        unidade: "UN",
        coeficiente: 0.42,
        precoUnitarioBaseSpCentavos: 3800,
      },
      {
        tipo: "mao_de_obra",
        codigoSinapi: "88289",
        descricao: "Técnico especialista em protensão pós-tensionada",
        unidade: "H",
        coeficiente: 0.45,
        precoUnitarioBaseSpCentavos: 3600,
      },
      {
        tipo: "mao_de_obra",
        codigoSinapi: "88245",
        descricao: "Armador com encargos",
        unidade: "H",
        coeficiente: 0.85,
        precoUnitarioBaseSpCentavos: 2850,
      },
      {
        tipo: "mao_de_obra",
        codigoSinapi: "88316",
        descricao: "Servente com encargos",
        unidade: "H",
        coeficiente: 1.2,
        precoUnitarioBaseSpCentavos: 1980,
      },
    ],
  },

  // 03. ALVENARIAS E FECHAMENTOS
  {
    id: "CPU-ALV-001",
    codigoSinapi: "87495",
    macroFase: "05-ALVENARIA E FECHAMENTOS",
    titulo: "Alvenaria de Vedação em Bloco Cerâmico 9x19x29 cm com Argamassa Mista 1:2:8",
    unidadeMedida: "M2",
    normaAbntReferencia: "ABNT NBR 15270:2017",
    especificacaoTecnica:
      "Alvenaria de blocos cerâmicos vazados assentados com junta horizontal e vertical de 15 mm e tela metálica de amarração pilar-alvenaria.",
    bdiPadraoPct: 24.5,
    insumos: [
      {
        tipo: "material",
        codigoSinapi: "7271",
        descricao: "Bloco cerâmico vazado de vedação 9 x 19 x 29 cm",
        unidade: "MIL",
        coeficiente: 0.018,
        precoUnitarioBaseSpCentavos: 135000,
        perdaTecnicaPct: 6,
      },
      {
        tipo: "material",
        codigoSinapi: "88629",
        descricao: "Argamassa traço 1:2:8 (cimento, cal e areia média) para assentamento",
        unidade: "M3",
        coeficiente: 0.015,
        precoUnitarioBaseSpCentavos: 42000,
      },
      {
        tipo: "material",
        codigoSinapi: "3892",
        descricao: "Tela de amarração de alvenaria galvanizada 6x50 cm",
        unidade: "UN",
        coeficiente: 0.65,
        precoUnitarioBaseSpCentavos: 340,
      },
      {
        tipo: "mao_de_obra",
        codigoSinapi: "88309",
        descricao: "Pedreiro de alvenaria",
        unidade: "H",
        coeficiente: 0.95,
        precoUnitarioBaseSpCentavos: 2850,
      },
      {
        tipo: "mao_de_obra",
        codigoSinapi: "88316",
        descricao: "Servente de pedreiro",
        unidade: "H",
        coeficiente: 0.65,
        precoUnitarioBaseSpCentavos: 1980,
      },
    ],
  },
  {
    id: "CPU-ALV-002",
    codigoSinapi: "87522",
    macroFase: "05-ALVENARIA E FECHAMENTOS",
    titulo: "Parede Drywall 73/48 Placas Standard ST 12.5 mm com Lã de Vidro 50 mm",
    unidadeMedida: "M2",
    normaAbntReferencia: "ABNT NBR 15758:2009",
    especificacaoTecnica:
      "Divisória interna drywall com estrutura em aço galvanizado montantes 48 mm, placa ST 12.5 mm em ambas as faces e miolo de isolamento acústico.",
    bdiPadraoPct: 24.5,
    insumos: [
      {
        tipo: "material",
        codigoSinapi: "39420",
        descricao: "Placa de gesso acartonado standard ST 12.5 mm x 1.20 x 2.40 m Placo/Knauf",
        unidade: "M2",
        coeficiente: 2.1,
        precoUnitarioBaseSpCentavos: 3650,
      },
      {
        tipo: "material",
        codigoSinapi: "39435",
        descricao: "Perfil montante em aço galvanizado 48 x 3000 mm esp. 0.50 mm",
        unidade: "M",
        coeficiente: 2.3,
        precoUnitarioBaseSpCentavos: 920,
      },
      {
        tipo: "material",
        codigoSinapi: "39438",
        descricao: "Perfil guia em aço galvanizado 48 x 3000 mm",
        unidade: "M",
        coeficiente: 0.85,
        precoUnitarioBaseSpCentavos: 850,
      },
      {
        tipo: "material",
        codigoSinapi: "7320",
        descricao: "Manta de lã de vidro espessura 50 mm densidade 14 kg/m3 Isover",
        unidade: "M2",
        coeficiente: 1.05,
        precoUnitarioBaseSpCentavos: 1850,
      },
      {
        tipo: "material",
        codigoSinapi: "39445",
        descricao: "Massa de rejunte para drywall e fita microperfurada",
        unidade: "KG",
        coeficiente: 0.95,
        precoUnitarioBaseSpCentavos: 580,
      },
      {
        tipo: "mao_de_obra",
        codigoSinapi: "88278",
        descricao: "Montador de sistemas drywall",
        unidade: "H",
        coeficiente: 0.75,
        precoUnitarioBaseSpCentavos: 3100,
      },
      {
        tipo: "mao_de_obra",
        codigoSinapi: "88316",
        descricao: "Ajudante de montagem",
        unidade: "H",
        coeficiente: 0.5,
        precoUnitarioBaseSpCentavos: 1980,
      },
    ],
  },

  // 04. INSTALAÇÕES HIDROSSANITÁRIAS
  {
    id: "CPU-HID-001",
    codigoSinapi: "89958",
    macroFase: "07-INSTALAÇÕES HIDROSSANITÁRIAS",
    titulo: "Ponto de Água Fria e Quente em Tubulação PPR Termofusão PN 25 Ø 25 mm",
    unidadeMedida: "PT",
    normaAbntReferencia: "ABNT NBR 5626 / NBR 15884",
    especificacaoTecnica:
      "Ramal e sub-ramal de água quente e fria embutido com tubos e conexões PPR termofundidos, registros de pressão e teste de estanqueidade a 10 bar.",
    bdiPadraoPct: 24.5,
    insumos: [
      {
        tipo: "material",
        codigoSinapi: "11980",
        descricao: "Tubo PPR PN 25 termofusão 25 mm Tigre/Amanco",
        unidade: "M",
        coeficiente: 3.8,
        precoUnitarioBaseSpCentavos: 1720,
      },
      {
        tipo: "material",
        codigoSinapi: "11995",
        descricao: "Conexões PPR termofusão 25 mm variadas (joelhos, tês, luvas)",
        unidade: "UN",
        coeficiente: 4.2,
        precoUnitarioBaseSpCentavos: 680,
      },
      {
        tipo: "material",
        codigoSinapi: "6012",
        descricao: 'Registro de pressão com volante em latão Docol/Deca 3/4"',
        unidade: "UN",
        coeficiente: 1.0,
        precoUnitarioBaseSpCentavos: 6450,
      },
      {
        tipo: "mao_de_obra",
        codigoSinapi: "88267",
        descricao: "Encanador ou bombeiro hidráulico qualificado",
        unidade: "H",
        coeficiente: 2.4,
        precoUnitarioBaseSpCentavos: 2950,
      },
      {
        tipo: "mao_de_obra",
        codigoSinapi: "88316",
        descricao: "Servente auxiliar",
        unidade: "H",
        coeficiente: 1.6,
        precoUnitarioBaseSpCentavos: 1980,
      },
    ],
  },

  // 05. REVESTIMENTOS E PISOS
  {
    id: "CPU-REV-001",
    codigoSinapi: "87258",
    macroFase: "10-REVESTIMENTOS E PISOS",
    titulo: "Revestimento em Porcelanato Esmaltado Retificado 80x80 cm com Argamassa AC-III",
    unidadeMedida: "M2",
    normaAbntReferencia: "ABNT NBR 13753 / NBR 15463",
    especificacaoTecnica:
      "Assentamento com dupla colagem em piso e contra-piso, niveladores de piso tipo cunha, espaçamento de 1.5 mm e rejunte resinado antifungos.",
    bdiPadraoPct: 24.5,
    insumos: [
      {
        tipo: "material",
        codigoSinapi: "38120",
        descricao: "Porcelanato retificado esmaltado 80 x 80 cm Portobello/Eliane",
        unidade: "M2",
        coeficiente: 1.1,
        precoUnitarioBaseSpCentavos: 9800,
        perdaTecnicaPct: 10,
      },
      {
        tipo: "material",
        codigoSinapi: "3742",
        descricao: "Argamassa colante AC-III cinza de alto desempenho Quartzolit/Votoran",
        unidade: "KG",
        coeficiente: 7.5,
        precoUnitarioBaseSpCentavos: 240,
      },
      {
        tipo: "material",
        codigoSinapi: "3445",
        descricao: "Rejunte acrílico/resinado premium antifungos e antibactérias",
        unidade: "KG",
        coeficiente: 0.35,
        precoUnitarioBaseSpCentavos: 2150,
      },
      {
        tipo: "material",
        codigoSinapi: "38990",
        descricao: "Espaçadores niveladores e cunhas plásticas de assentamento",
        unidade: "UN",
        coeficiente: 5.5,
        precoUnitarioBaseSpCentavos: 45,
      },
      {
        tipo: "mao_de_obra",
        codigoSinapi: "88256",
        descricao: "Ladrilhista / Azulejista de acabamento fino",
        unidade: "H",
        coeficiente: 0.9,
        precoUnitarioBaseSpCentavos: 3100,
      },
      {
        tipo: "mao_de_obra",
        codigoSinapi: "88316",
        descricao: "Servente ajudante de azulejista",
        unidade: "H",
        coeficiente: 0.6,
        precoUnitarioBaseSpCentavos: 1980,
      },
    ],
  },

  // 06. PINTURA E TRATAMENTO
  {
    id: "CPU-PIN-001",
    codigoSinapi: "88489",
    macroFase: "12-PINTURA E TEXTURA",
    titulo: "Pintura Látex Acrílica Premium Fosca em Paredes Internas (Selador + 2x Massa + 2x Tinta)",
    unidadeMedida: "M2",
    normaAbntReferencia: "ABNT NBR 11702 / NBR 13245",
    especificacaoTecnica:
      "Lixamento e limpeza de reboco, 1 demão de fundo preparador/selador acrílico, 2 demãos de massa corrida PVA/acrílica e 2 demãos de tinta látex acrílica premium Suvinil/Coral.",
    bdiPadraoPct: 24.5,
    insumos: [
      {
        tipo: "material",
        codigoSinapi: "6085",
        descricao: "Fundo selador acrílico fosco base água",
        unidade: "L",
        coeficiente: 0.12,
        precoUnitarioBaseSpCentavos: 1250,
      },
      {
        tipo: "material",
        codigoSinapi: "4056",
        descricao: "Massa acrílica pronta para nivelamento interno/externo",
        unidade: "KG",
        coeficiente: 0.85,
        precoUnitarioBaseSpCentavos: 580,
      },
      {
        tipo: "material",
        codigoSinapi: "7340",
        descricao: "Tinta látex acrílica premium acabamento fosco aveludado Suvinil/Coral",
        unidade: "L",
        coeficiente: 0.28,
        precoUnitarioBaseSpCentavos: 3450,
      },
      {
        tipo: "material",
        codigoSinapi: "3768",
        descricao: "Lixas de papel para massa grão 150 a 220 e fita crepe",
        unidade: "UN",
        coeficiente: 0.45,
        precoUnitarioBaseSpCentavos: 280,
      },
      {
        tipo: "mao_de_obra",
        codigoSinapi: "88310",
        descricao: "Pintor de acabamento imobiliário",
        unidade: "H",
        coeficiente: 0.65,
        precoUnitarioBaseSpCentavos: 2950,
      },
      {
        tipo: "mao_de_obra",
        codigoSinapi: "88316",
        descricao: "Ajudante de pintor",
        unidade: "H",
        coeficiente: 0.35,
        precoUnitarioBaseSpCentavos: 1980,
      },
    ],
  },

  // 07. IMPERMEABILIZAÇÃO
  {
    id: "CPU-IMP-001",
    codigoSinapi: "98557",
    macroFase: "09-IMPERMEABILIZAÇÃO",
    titulo: "Impermeabilização de Lajes com Manta Asfáltica Poliéster 4 mm Tipo III com Primer",
    unidadeMedida: "M2",
    normaAbntReferencia: "ABNT NBR 9575 / NBR 9952",
    especificacaoTecnica:
      "Regularização com caimento 1%, primer asfáltico base solvente e manta asfáltica armada com estruturante de não-tecido de poliéster 4 mm colada a maçarico.",
    bdiPadraoPct: 24.5,
    insumos: [
      {
        tipo: "material",
        codigoSinapi: "4012",
        descricao: "Primer asfáltico de aderência Viapol/Vedacit",
        unidade: "L",
        coeficiente: 0.45,
        precoUnitarioBaseSpCentavos: 2400,
      },
      {
        tipo: "material",
        codigoSinapi: "4028",
        descricao: "Manta asfáltica poliéster 4 mm Tipo III Viapol/Vedacit/Sika",
        unidade: "M2",
        coeficiente: 1.15,
        precoUnitarioBaseSpCentavos: 5200,
        perdaTecnicaPct: 15,
      },
      {
        tipo: "material",
        codigoSinapi: "3120",
        descricao: "Gás GLP industrial para maçarico de colagem",
        unidade: "KG",
        coeficiente: 0.6,
        precoUnitarioBaseSpCentavos: 980,
      },
      {
        tipo: "mao_de_obra",
        codigoSinapi: "88277",
        descricao: "Impermeabilizador oficial com certificação NR-35",
        unidade: "H",
        coeficiente: 0.75,
        precoUnitarioBaseSpCentavos: 3100,
      },
      {
        tipo: "mao_de_obra",
        codigoSinapi: "88316",
        descricao: "Servente ajudante de impermeabilizador",
        unidade: "H",
        coeficiente: 0.55,
        precoUnitarioBaseSpCentavos: 1980,
      },
    ],
  },
];

export interface CalculoCpuUf {
  cpu: ComposicaoAnaliticaCpu;
  uf: string;
  fatorRegional: number;
  custoMaterialCentavos: number;
  custoMaoDeObraCentavos: number;
  custoEquipamentoCentavos: number;
  custoDiretoTotalCentavos: number;
  bdiValorCentavos: number;
  precoFinalVendaCentavos: number;
}

export function calcularCpuParaUf(cpu: ComposicaoAnaliticaCpu, uf = "SP", bdiCustomizadoPct?: number): CalculoCpuUf {
  const ufNorm = uf.toUpperCase().trim() in FATORES_REGIONAL_UF ? uf.toUpperCase().trim() : "SP";
  const infoUf = FATORES_REGIONAL_UF[ufNorm] ?? { fator: 1.0, icms: 18, regiao: "Sudeste" };
  const bdi = bdiCustomizadoPct !== undefined ? bdiCustomizadoPct : cpu.bdiPadraoPct;

  let matCent = 0;
  let moCent = 0;
  let eqCent = 0;

  for (const ins of cpu.insumos) {
    const fatorAplicado = ins.tipo === "material" ? infoUf.fator : 1.0;
    const precoUnitarioAjustado = Math.round(ins.precoUnitarioBaseSpCentavos * fatorAplicado);
    const subtotal = Math.round(precoUnitarioAjustado * ins.coeficiente);
    if (ins.tipo === "material") matCent += subtotal;
    else if (ins.tipo === "mao_de_obra") moCent += subtotal;
    else eqCent += subtotal;
  }

  const custoDiretoTotal = matCent + moCent + eqCent;
  const bdiValor = Math.round((custoDiretoTotal * bdi) / 100);
  const precoFinal = custoDiretoTotal + bdiValor;

  return {
    cpu,
    uf: ufNorm,
    fatorRegional: infoUf.fator,
    custoMaterialCentavos: matCent,
    custoMaoDeObraCentavos: moCent,
    custoEquipamentoCentavos: eqCent,
    custoDiretoTotalCentavos: custoDiretoTotal,
    bdiValorCentavos: bdiValor,
    precoFinalVendaCentavos: precoFinal,
  };
}

export const COMPOSICOES_ANALITICAS_BRASIL = BANCO_CPUS_ANALITICAS_BRASIL;
export type ComposicaoAnalitica = ComposicaoAnaliticaCpu;
export function calcularPrecoCpuComBdi(cpu: ComposicaoAnaliticaCpu, bdiPct = 22.5) {
  const calc = calcularCpuParaUf(cpu, "MT", bdiPct);
  return {
    ...calc,
    custoDiretoCentavos: calc.custoDiretoTotalCentavos,
    valorBdiCentavos: calc.bdiValorCentavos,
    precoFinalComBdiCentavos: calc.precoFinalVendaCentavos,
  };
}

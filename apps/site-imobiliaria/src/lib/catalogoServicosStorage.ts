/**
 * catalogoServicosStorage.ts
 * Catálogo Oficial de Serviços & Tabela de Preços do Resolve Guimarães (ERP Kytto)
 * Gestão completa de Serviços (mão de obra, pacotes, reparos):
 * - Alterar valor / preço unitário com histórico de auditoria
 * - Editar dados fiscais (LC 116, ISSQN 2% Tangará da Serra, CNAE, CFOP 5.933, NCM)
 * - Excluir serviço com confirmação
 * - Cadastrar novos serviços com validação completa
 * - Reajuste em lote percentual
 * - Decomposição tributária (ISSQN, impostos federais, margem líquida)
 * - Sincronização reativa em tempo real com a Loja Pública (/loja-resolve) e App do Técnico
 */

export type CategoriaResolve =
  | "poco_bomba"
  | "climatizacao"
  | "telhados_calhas"
  | "limpeza_pressao"
  | "seguranca"
  | "eletrica"
  | "hidraulica"
  | "alvenaria"
  | "pintura"
  | "montagem"
  | "decks_madeira"
  | "marcenaria"
  | "materiais_madeira"
  | "gesso_drywall"
  | "vidros_esquadrias"
  | "jardinagem_lotes"
  | "desentupimento_fossas"
  | "diarias"
  | "outros"
  | "sinapi_obras"
  | "sinapi_materiais";

export interface RegistroHistoricoPreco {
  data: string;
  precoAnterior: number;
  novoPreco: number;
  tipoPrecoAnterior?: string;
  novoTipoPreco?: string;
  responsavel: string;
  motivo?: string;
}

export interface ServicoResolve {
  id: string;
  categoria: CategoriaResolve;
  categoriaNome: string;
  titulo: string;
  descricao: string;
  incluso: string[];
  tempoEstimado: string;
  preco: number;
  tipoPreco: "fixo" | "a_partir" | "hora" | "diaria" | "m2";
  destaque?: boolean;
  popular?: boolean;
  iconeRegional?: string;
  ncm?: string;
  lc116?: string;
  cnae?: string;
  cfop?: string;
  issqn?: number;
  unidade?: string;
  codigoFiscal?: string;
  origemTipo?: "resolve" | "sinapi_servico" | "sinapi_material" | "outros";
  origemLabel?: "Catálogo ERP";
  imagemUrl?: string;
  tags?: string[];
  garantiaDias?: number;
  status?: "ATIVO" | "PAUSADO" | "EM_PROMOCAO";
  atualizadoEm?: string;
  materiaisSugeridos?: string[];
  historicoPrecos?: RegistroHistoricoPreco[];
}

export const CHAVE_STORAGE_SERVICOS = "guimaraes_erp_servicos_catalogo_v1";

const ITENS_RAW: Record<string, unknown>[] = [
  // 1. POÇO ARTESIANO, BOMBAS & FILTRAGEM MT
  {
    id: "srv-030",
    categoria: "poco_bomba",
    categoriaNome: "Poço Artesiano & Bombas",
    titulo: "Manutenção e Troca de Bomba Submersa (Palito / Ebara / Schneider)",
    descricao:
      "Içamento da coluna edutora, teste de enrolamento, substituição de capacitor de partida e reinstalação com cabo chato e fita isolante de autofusão 3M.",
    incluso: [
      "Içamento e descida da coluna edutora até 60m",
      "Medição de resistência de isolamento com megômetro",
      "Conexão elétrica com emenda resinada estanque",
      "Teste de vazão e corrente nominal do motor",
      "Garantia estendida de 90 dias",
    ],
    tempoEstimado: "3h a 5h",
    preco: 380,
    tipoPreco: "a_partir",
    destaque: true,
    popular: true,
    iconeRegional: "poco",
    ncm: "8413.70.10",
    lc116: "14.01",
    cnae: "4322-3/01",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["bomba", "poço", "ebara", "submersa", "água", "palito", "schneider", "vazão"],
    garantiaDias: 90,
    status: "ATIVO",
    materiaisSugeridos: ["MAT-005", "MAT-006", "MAT-015"],
  },
  {
    id: "srv-031",
    categoria: "poco_bomba",
    categoriaNome: "Poço Artesiano & Bombas",
    titulo: "Instalação e Troca de Pressurizador Residencial / Chácara",
    descricao:
      "Instalação hidráulica com bypass de segurança, registros de esfera em metal e ligação elétrica com disjuntor dedicado e tomada com aterramento.",
    incluso: [
      "Montagem do bypass com registros de esfera tigre",
      "Ligação elétrica com terminal ilhós estanhado",
      "Regulagem do fluxostato / pressostato de linha",
      "Teste anti-golpe de aríete na rede SAMAE",
    ],
    tempoEstimado: "2h a 3h",
    preco: 220,
    tipoPreco: "fixo",
    destaque: false,
    popular: true,
    ncm: "8413.70.90",
    lc116: "14.01",
    cnae: "4322-3/01",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["pressurizador", "pressão", "chuveiro fraco", "bomba", "rowa", "lorenzetti"],
    garantiaDias: 90,
    status: "ATIVO",
    materiaisSugeridos: ["MAT-002", "MAT-006", "MAT-020"],
  },
  {
    id: "srv-032",
    categoria: "poco_bomba",
    categoriaNome: "Poço Artesiano & Bombas",
    titulo: "Instalação de Filtro Central Anti-Calcário e Remoção de Sedimento",
    descricao:
      "Filtro de entrada lavável instalado após o hidrômetro SAMAE ou saída do poço para reter calcário, areia e barro típicos do solo de Tangará da Serra.",
    incluso: [
      "Instalação do copo e carcaça do filtro central",
      "Conexões em PPR ou PVC soldável reforçado",
      "Carga inicial de polipropileno ranhurado 20 micras",
      "Instalação de válvula de alívio e manômetro",
    ],
    tempoEstimado: "2h",
    preco: 190,
    tipoPreco: "fixo",
    destaque: true,
    ncm: "8421.21.00",
    lc116: "14.01",
    cnae: "4322-3/01",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["calcário", "filtro", "água limpa", "areia", "sedimento", "poço", "barro"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-033",
    categoria: "poco_bomba",
    categoriaNome: "Poço Artesiano & Bombas",
    titulo: "Limpeza Química e Desinfecção de Caixa d'Água (Até 5.000 Litros)",
    descricao:
      "Esgotamento controlado, lavagem mecânica com escovas de nylon, desinfecção com solução clorada hospitalar e laudo de higienização conforme padrão sanitário.",
    incluso: [
      "Fechamento do cavalete e esgotamento técnico",
      "Remoção de lodo, calcário e biofilme das paredes",
      "Desinfecção bactericida com hipoclorito padronizado",
      "Verificação da boia mecânica e tubo extravasor (ladrão)",
      "Vedação hermética da tampa contra poeira e pragas",
    ],
    tempoEstimado: "2h a 4h",
    preco: 250,
    tipoPreco: "a_partir",
    destaque: false,
    popular: true,
    lc116: "07.13",
    cnae: "8129-0/00",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["caixa d'água", "limpeza", "higienização", "cloro", "fortlev", "bactéria", "lodo"],
    garantiaDias: 90,
    status: "ATIVO",
  },

  // 2. CLIMATIZAÇÃO & AR CONDICIONADO SPLIT (TANGARÁ 42°C)
  {
    id: "srv-034",
    categoria: "climatizacao",
    categoriaNome: "Climatização & Ar Split",
    titulo: "Instalação Completa de Ar Condicionado Split Hi-Wall (9.000 a 12.000 BTUs)",
    descricao:
      "Instalação padrão com tubulação de cobre isolada, suporte galvanizado reforçado, furação de parede e vácuo na linha abaixo de 500 micras com vacuômetro digital.",
    incluso: [
      "Até 3 metros de linha de cobre com isolamento elastomérico",
      "Suporte metálico externo com amortecedores de vibração",
      "Carga de vácuo profundo com bomba de 2 estágios",
      "Conexão elétrica até o ponto pré-existente",
      "Liberação do fluido refrigerante ecológico R410a / R32",
    ],
    tempoEstimado: "2h a 3h",
    preco: 380,
    tipoPreco: "fixo",
    destaque: true,
    popular: true,
    ncm: "8415.10.11",
    lc116: "14.01",
    cnae: "4322-3/02",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["ar condicionado", "split", "instalação", "inverter", "gree", "daikin", "lg", "calor"],
    garantiaDias: 90,
    status: "ATIVO",
    materiaisSugeridos: ["MAT-001", "MAT-008", "MAT-011"],
  },
  {
    id: "srv-035",
    categoria: "climatizacao",
    categoriaNome: "Climatização & Ar Split",
    titulo: "Instalação de Ar Split Porte Médio e Grande (18.000 a 30.000 BTUs)",
    descricao:
      "Instalação para salas amplas, clínicas e escritórios com suporte reforçado e cabeamento de força balanceado.",
    incluso: [
      "Até 3m de tubulação de cobre bitola reforçada 3/8 e 5/8",
      "Fixação pesada da condensadora com chumbadores metálicos",
      "Processo de desumidificação com vácuo rigoroso",
      "Teste de rendimento térmico com termômetro laser",
    ],
    tempoEstimado: "3h a 4h",
    preco: 480,
    tipoPreco: "fixo",
    destaque: false,
    ncm: "8415.10.11",
    lc116: "14.01",
    cnae: "4322-3/02",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["ar 18000", "ar 24000", "split pesado", "comercial", "escritório"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-036",
    categoria: "climatizacao",
    categoriaNome: "Climatização & Ar Split",
    titulo: "Higienização Completa Anti-Fungo e Desmontagem da Turbina",
    descricao:
      "Limpeza profunda desmontando a carenagem e turbina, aplicação de bactericida hospitalar e lavagem de serpentina com lavadora de baixa pressão.",
    incluso: [
      "Desmontagem da bandeja de dreno e turbina ventiladora",
      "Aplicação de produto biodegradável homologado Anvisa",
      "Desobstrução e lavagem da mangueira de drenagem",
      "Higienização da unidade condensadora externa",
      "Medição da corrente elétrica e eficiência de refrigeração",
    ],
    tempoEstimado: "1h30 a 2h",
    preco: 160,
    tipoPreco: "fixo",
    destaque: true,
    popular: true,
    lc116: "14.01",
    cnae: "4322-3/02",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["limpeza ar", "higienização", "mofo", "cheiro ruim", "alergia", "rinite", "bactéria"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-037",
    categoria: "climatizacao",
    categoriaNome: "Climatização & Ar Split",
    titulo: "Recarga de Gás Refrigerante Ecológico (R410a / R32 / R22) e Teste de Vazamento",
    descricao:
      "Localização de microvazamento nas porcas flange com detector ultrassônico/espuma, aperto torqueado e recarga por peso em balança de precisão.",
    incluso: [
      "Teste de pressão estática com nitrogênio seco",
      "Reflangeamento das conexões de cobre com vazamento",
      "Carga de gás refrigerante virgem dosada por balança",
      "Aferição do superaquecimento e sub-resfriamento",
    ],
    tempoEstimado: "2h",
    preco: 240,
    tipoPreco: "a_partir",
    destaque: false,
    ncm: "3824.78.00",
    lc116: "14.01",
    cnae: "4322-3/02",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["gás", "ar não gela", "r410a", "r32", "vazamento de gás", "recarga"],
    garantiaDias: 90,
    status: "ATIVO",
    materiaisSugeridos: ["MAT-007"],
  },
  {
    id: "srv-038",
    categoria: "climatizacao",
    categoriaNome: "Climatização & Ar Split",
    titulo: "Troca de Capacitor de Partida e Manutenção Elétrica de Ar Split",
    descricao:
      "Diagnóstico quando o ventilador gira mas o compressor não arma no calor intenso; substituição do capacitor por modelo com blindagem metálica.",
    incluso: [
      "Diagnóstico com capacímetro digital profissional",
      "Substituição de capacitor do ventilador ou compressor",
      "Reaperto dos bornes elétricos da contatora",
      "Teste de partida sob carga térmica máxima",
    ],
    tempoEstimado: "1h",
    preco: 140,
    tipoPreco: "fixo",
    destaque: false,
    ncm: "8532.22.00",
    lc116: "14.01",
    cnae: "4322-3/02",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["capacitor", "ar desarmando", "compressor", "placa", "não liga"],
    garantiaDias: 90,
    status: "ATIVO",
  },

  // 3. TELHADOS, CALHAS & RUFOS (ANTI-TEMPORAL DO CERRADO)
  {
    id: "srv-039",
    categoria: "telhados_calhas",
    categoriaNome: "Telhados & Calhas",
    titulo: "Reparo Emergencial de Goteiras e Troca de Telhas Quebradas pós-Temporal",
    descricao:
      "Atendimento ágil para conter infiltrações imediatas após ventanias e tempestades; substituição de telhas de cerâmica, concreto ou fibrocimento.",
    incluso: [
      "Subida em cobertura com linha de vida e EPI NR-35",
      "Inspeção visual minuciosa do madeiramento e ripas",
      "Substituição de até 15 telhas danificadas",
      "Aplicação de fita asfáltica aluminizada e vedação PU",
      "Descarte de entulhos quebrados",
    ],
    tempoEstimado: "2h a 4h",
    preco: 260,
    tipoPreco: "a_partir",
    destaque: true,
    popular: true,
    lc116: "07.02",
    cnae: "4399-1/03",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["telhado", "goteira", "infiltração", "temporal", "telha quebrada", "vento", "vazamento"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-040",
    categoria: "telhados_calhas",
    categoriaNome: "Telhados & Calhas",
    titulo: "Limpeza, Desobstrução e Vedação de Calhas e Rufos",
    descricao:
      "Remoção de folhas, ninhos de pássaros, terra e poeira acumulada nas calhas; revedação das emendas com selante poliuretano PU-40 impermeável.",
    incluso: [
      "Retirada de resíduos sólidos de toda a extensão da calha",
      "Lavagem e teste de escoamento até a coluna pluvial",
      "Rebitagem de juntas folgadas e reforço de suportes",
      "Vedação com PU-40 resistente aos raios UV de Tangará",
    ],
    tempoEstimado: "2h a 3h",
    preco: 180,
    tipoPreco: "fixo",
    destaque: false,
    popular: true,
    lc116: "07.02",
    cnae: "4399-1/03",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["calha", "rufo", "limpeza de calha", "água transbordando", "folhas", "pu40"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-041",
    categoria: "telhados_calhas",
    categoriaNome: "Telhados & Calhas",
    titulo: "Impermeabilização de Lajes, Muretas e Calhas de Concreto com Manta Líquida",
    descricao:
      "Regularização da superfície com argamassa acrílica, aplicação de 3 demãos cruzadas de manta elástica impermeabilizante com tela de poliéster estruturante.",
    incluso: [
      "Lavagem de alta pressão para remover pó e gordura",
      "Tratamento de trincas e fissuras com fita e selante",
      "Aplicação de primer promotor de aderência",
      "Três demãos de impermeabilizante de alta elasticidade",
      "Garantia de estanqueidade formal",
    ],
    tempoEstimado: "1 a 2 dias",
    preco: 45,
    tipoPreco: "m2",
    destaque: true,
    lc116: "07.02",
    cnae: "4330-4/01",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "M2",
    tags: ["impermeabilização", "manta líquida", "laje", "infiltração no teto", "mofo laje"],
    garantiaDias: 180,
    status: "ATIVO",
  },

  // 4. ELÉTRICA PREDIAL & PADRÃO ENERGISA MT
  {
    id: "srv-001",
    categoria: "eletrica",
    categoriaNome: "Elétrica & Padrão Energisa",
    titulo: "Instalação Completa de Chuveiro Elétrico 220V com Teste de Aterramento",
    descricao:
      "Instalação com fiação dimensionada em 6mm² ou 10mm², conector de porcelana ou Wago reforçado, haste de aterramento e teste de corrente.",
    incluso: [
      "Remoção segura do aparelho anterior",
      "Conexão com conectores de cerâmica anti-aquecimento",
      "Vedação com fita veda-rosca Tigre de alta densidade",
      "Verificação da tensão e aperto dos bornes no disjuntor",
      "Teste funcional em potência máxima",
    ],
    tempoEstimado: "45min a 1h",
    preco: 95,
    tipoPreco: "fixo",
    destaque: true,
    popular: true,
    lc116: "14.01",
    cnae: "4321-5/00",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["chuveiro", "elétrica", "lorenzetti", "220v", "água quente", "banho", "fiação"],
    garantiaDias: 90,
    status: "ATIVO",
    materiaisSugeridos: ["MAT-001", "MAT-002", "MAT-010"],
  },
  {
    id: "srv-002",
    categoria: "eletrica",
    categoriaNome: "Elétrica & Padrão Energisa",
    titulo: "Substituição e Troca de Resistência de Chuveiro Lorenzetti / Hydra",
    descricao:
      "Troca rápida da resistência blindada ou comum com limpeza da câmara térmica e teste com multímetro digital.",
    incluso: [
      "Abertura técnica do compartimento sem danificar roscas",
      "Troca da resistência e alinhamento dos contatos",
      "Eliminação de bolsão de ar antes de religar a energia",
      "Teste com voltímetro/amperímetro",
    ],
    tempoEstimado: "30min",
    preco: 60,
    tipoPreco: "fixo",
    destaque: false,
    popular: true,
    lc116: "14.01",
    cnae: "4321-5/00",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["resistência", "chuveiro frio", "não esquenta", "lorenzetti", "hydra"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-003",
    categoria: "eletrica",
    categoriaNome: "Elétrica & Padrão Energisa",
    titulo: "Troca de Disjuntor no Quadro de Distribuição (Monopolar ou Bipolar)",
    descricao:
      "Substituição de disjuntor antigo desarmando ou aquecido por novo padrão DIN curva C compatível com a carga dos equipamentos.",
    incluso: [
      "Desligamento seguro e bloqueio elétrico LOTO",
      "Substituição pelo disjuntor DIN homologado NBR 5410",
      "Reaperto de todos os barramentos de fase e neutro",
      "Termometria dos cabos de alimentação",
    ],
    tempoEstimado: "45min",
    preco: 80,
    tipoPreco: "fixo",
    destaque: false,
    lc116: "14.01",
    cnae: "4321-5/00",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["disjuntor", "queda de energia", "cheiro de queimado", "quadro de força", "curto"],
    garantiaDias: 90,
    status: "ATIVO",
    materiaisSugeridos: ["MAT-001"],
  },
  {
    id: "srv-004",
    categoria: "eletrica",
    categoriaNome: "Elétrica & Padrão Energisa",
    titulo: "Instalação de Tomada Dedicada 20A para Micro-ondas, Forno ou Fritadeira",
    descricao:
      "Passagem de fiação nova em conduíte existente com disjuntor exclusivo, módulo 20A com pinos grossos e acabamento fino.",
    incluso: [
      "Sondagem do eletroduto com passa-fios profissional",
      "Fiação flexível antichama 2,5mm² ou 4,0mm² homologada",
      "Instalação do módulo 20A padrão ABNT",
      "Identificação visual no espelho da tomada",
    ],
    tempoEstimado: "1h a 1h30",
    preco: 110,
    tipoPreco: "fixo",
    destaque: false,
    lc116: "14.01",
    cnae: "4321-5/00",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["tomada 20a", "micro-ondas", "airfryer", "forno elétrico", "pino grosso"],
    garantiaDias: 90,
    status: "ATIVO",
    materiaisSugeridos: ["MAT-010"],
  },
  {
    id: "srv-005",
    categoria: "eletrica",
    categoriaNome: "Elétrica & Padrão Energisa",
    titulo: "Montagem, Balanceamento de Fases e Identificação de Quadro Elétrico (QDC)",
    descricao:
      "Organização completa de quadros caóticos, instalação de Dispositivo Protetor contra Surtos (DPS anti-raios) e Diferencial Residual (DR salva-vidas).",
    incluso: [
      "Dimensionamento das cargas por circuito",
      "Instalação de barramento tipo pente de cobre isolado",
      "Instalação de protetores DPS contra descargas atmosféricas",
      "Rotulagem clara de cada disjuntor (Chuveiro, Ar, Tomadas, Luz)",
      "Medição da corrente e equilíbrio térmico",
    ],
    tempoEstimado: "3h a 5h",
    preco: 320,
    tipoPreco: "a_partir",
    destaque: true,
    lc116: "14.01",
    cnae: "4321-5/00",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["quadro elétrico", "qdc", "dps", "dr", "organização", "energisa", "queda de raio"],
    garantiaDias: 90,
    status: "ATIVO",
    materiaisSugeridos: ["MAT-001"],
  },

  // 5. HIDRÁULICA PREDIAL & SAMAE TANGARÁ
  {
    id: "srv-006",
    categoria: "hidraulica",
    categoriaNome: "Hidráulica & SAMAE",
    titulo: "Instalação e Troca de Torneira Monocomando, Gourmet ou Convencional",
    descricao:
      "Instalação em bancada de granito ou parede, com engates flexíveis de inox, vedações e teste de estanqueidade total sem pingos.",
    incluso: [
      "Remoção do equipamento danificado",
      "Fixação firme com porca de aperto e arruela emborrachada",
      "Conexão dos flexíveis em malha de inox trançada",
      "Regulagem de arejador e vazão de saída",
    ],
    tempoEstimado: "45min",
    preco: 75,
    tipoPreco: "fixo",
    destaque: false,
    popular: true,
    lc116: "14.01",
    cnae: "4322-3/01",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["torneira", "monocomando", "gourmet", "pingando", "pia", "cozinha", "banheiro"],
    garantiaDias: 90,
    status: "ATIVO",
    materiaisSugeridos: ["MAT-002"],
  },
  {
    id: "srv-007",
    categoria: "hidraulica",
    categoriaNome: "Hidráulica & SAMAE",
    titulo: "Troca e Manutenção de Válvula de Descarga Hydra ou Caixa Acoplada",
    descricao:
      "Substituição do reparo de descarga embutida Hydra Max/Docol ou mecanismo duplo fluxo (3L/6L) de caixa acoplada para cessar vazamento no vaso.",
    incluso: [
      "Fechamento do registro hidráulico do ramal",
      "Desmontagem do êmbolo/sede com chave específica",
      "Substituição do kit completo de vedação e mola inox",
      "Regulagem do volume de descarga para economia de água",
    ],
    tempoEstimado: "1h",
    preco: 110,
    tipoPreco: "fixo",
    destaque: true,
    popular: true,
    lc116: "14.01",
    cnae: "4322-3/01",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["descarga", "hydra", "caixa acoplada", "vaso vazando", "água escorrendo", "reparo"],
    garantiaDias: 90,
    status: "ATIVO",
    materiaisSugeridos: ["MAT-002", "MAT-003"],
  },
  {
    id: "srv-008",
    categoria: "hidraulica",
    categoriaNome: "Hidráulica & SAMAE",
    titulo: "Instalação Completa de Vaso Sanitário com Bacia, Anel de Vedação e Engate",
    descricao:
      "Instalação nivelada com anel de vedação de cera com guia contra mau cheiro, fixação com parafusos de inox de bucha 10 e rejunte antibacteriano.",
    incluso: [
      "Furação precisa no piso cerâmico/porcelanato com broca diamantada",
      "Aplicação de anel de cera especial anti-odor",
      "Conexão do engate de água e regulagem da boia",
      "Acabamento perimetral com silicone acético ou rejunte",
    ],
    tempoEstimado: "1h30 a 2h",
    preco: 150,
    tipoPreco: "fixo",
    destaque: false,
    lc116: "14.01",
    cnae: "4322-3/01",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["vaso sanitário", "bacia", "privada", "banheiro", "instalação louça", "deca", "incepa"],
    garantiaDias: 90,
    status: "ATIVO",
    materiaisSugeridos: ["MAT-002", "MAT-003"],
  },
  {
    id: "srv-009",
    categoria: "hidraulica",
    categoriaNome: "Hidráulica & SAMAE",
    titulo: "Localização e Conserto de Vazamento em Tubulação Oculta (Geofone / Teste)",
    descricao:
      "Identificação do ponto exato do vazamento na parede ou chão sem quebra-quebra generalizado; abertura cirúrgica e conserto com luva de correr Tigre.",
    incluso: [
      "Diagnóstico sonoro e termográfico de pressão na rede",
      "Abertura restrita da alvenaria apenas no ponto danificado",
      "Substituição do trecho rompido com conexões soldáveis Tigre",
      "Fechamento provisório e teste com rede pressurizada",
    ],
    tempoEstimado: "2h a 4h",
    preco: 280,
    tipoPreco: "a_partir",
    destaque: true,
    lc116: "14.01",
    cnae: "4322-3/01",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["vazamento", "conta alta samae", "cano furado", "infiltração parede", "geofone"],
    garantiaDias: 90,
    status: "ATIVO",
    materiaisSugeridos: ["MAT-002", "MAT-006"],
  },

  // 6. ALVENARIA, REFORMAS & OBRAS PESADAS
  {
    id: "srv-010",
    categoria: "alvenaria",
    categoriaNome: "Alvenaria & Reformas",
    titulo: "Assentamento de Piso Cerâmico e Porcelanato com Niveladores",
    descricao:
      "Aplicação profissional com argamassa AC-III de alta aderência, dupla colagem para grandes formatos, espaçadores niveladores de cunha e rejunte epóxi ou acrílico.",
    incluso: [
      "Conferência do contrapiso e esquadro do ambiente",
      "Cortes retos e circulares com serra mármore diamantada refrigerada",
      "Dupla camada de argamassa no piso e na peça",
      "Nivelamento de precisão milimétrica",
      "Limpeza final pós-assentamento",
    ],
    tempoEstimado: "Conforme metragem",
    preco: 55,
    tipoPreco: "m2",
    destaque: true,
    popular: true,
    lc116: "07.02",
    cnae: "4330-4/05",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "M2",
    tags: ["porcelanato", "piso", "cerâmica", "revestimento", "azulejo", "banheiro piso"],
    garantiaDias: 90,
    status: "ATIVO",
    materiaisSugeridos: ["MAT-012"],
  },
  {
    id: "srv-011",
    categoria: "alvenaria",
    categoriaNome: "Alvenaria & Reformas",
    titulo: "Execução de Contrapiso Farofa Nivelado e Sarrafeado",
    descricao:
      "Preparo de argamassa de cimento e areia média com aditivo impermeabilizante, mestras a laser, sarrafeamento e desempeno para receber piso.",
    incluso: [
      "Limpeza da laje/base e aplicação de nata de cimento adesiva",
      "Marcação de taliscas e mestras de nível a laser",
      "Compactação e sarrafeamento manual com régua de alumínio",
      "Caimento correto para ralos e áreas molhadas",
    ],
    tempoEstimado: "Conforme metragem",
    preco: 35,
    tipoPreco: "m2",
    destaque: false,
    lc116: "07.02",
    cnae: "4330-4/05",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "M2",
    tags: ["contrapiso", "regularização", "cimento", "farofa", "caimento ralo"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-012",
    categoria: "alvenaria",
    categoriaNome: "Alvenaria & Reformas",
    titulo: "Abertura de Vão para Porta ou Janela em Alvenaria com Verga Concretada",
    descricao:
      "Corte cirúrgico em parede de tijolos para instalação de novas esquadrias, com confecção de verga/contraverga armada para evitar trincas na estrutura.",
    incluso: [
      "Marcação e escoramento preventivo se necessário",
      "Corte com serra para evitar abalo na alvenaria vizinha",
      "Concretagem da verga superior armada com ferro 5/16",
      "Regularização das bonecas e requadros laterais",
      "Ensacamento dos entulhos gerados",
    ],
    tempoEstimado: "1 dia",
    preco: 320,
    tipoPreco: "fixo",
    destaque: false,
    lc116: "07.02",
    cnae: "4399-1/03",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["abrir porta", "abrir janela", "quebrar parede", "verga", "reforma alvenaria"],
    garantiaDias: 90,
    status: "ATIVO",
  },

  // 7. PINTURA PREDIAL ANTI-POEIRA VERMELHA DE TANGARÁ
  {
    id: "srv-013",
    categoria: "pintura",
    categoriaNome: "Pintura & Texturas MT",
    titulo: "Pintura Residencial Interna com Emassamento e Tinta Acrílica Lavável",
    descricao:
      "Lixamento mecanizado com aspirador acoplado (quase sem poeira), correção de trincas, selador acrílico, 2 demãos de massa e 2 demãos de tinta acetinada Suvinil/Coral.",
    incluso: [
      "Proteção total de pisos, rodapés e esquadrias com lona e fita crepe",
      "Tratamento de mofo com fungicida bactericida",
      "Aplicação de massa corrida/acrílica e lixamento fino",
      "Pintura uniforme com rolo de microfibra sem marcas",
      "Limpeza completa após o serviço",
    ],
    tempoEstimado: "Conforme metragem",
    preco: 28,
    tipoPreco: "m2",
    destaque: true,
    popular: true,
    lc116: "07.02",
    cnae: "4330-4/04",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "M2",
    tags: ["pintura", "tinta lavável", "massa corrida", "suvinil", "coral", "parede branca"],
    garantiaDias: 90,
    status: "ATIVO",
    materiaisSugeridos: ["MAT-009", "MAT-013"],
  },
  {
    id: "srv-014",
    categoria: "pintura",
    categoriaNome: "Pintura & Texturas MT",
    titulo: "Aplicação de Textura Projetada ou Grafiato em Fachada Externa",
    descricao:
      "Revestimento decorativo e hidrorrepelente para muros e fachadas, altamente resistente à poeira vermelha de MT e às fortes chuvas da região.",
    incluso: [
      "Lavagem preliminar para eliminação de pó e fungos",
      "Fundo selador acrílico pigmentado na cor da textura",
      "Aplicação do grafiato/projetada com desempenadeira plástica",
      "Capa final impermeabilizante com resina acrílica",
    ],
    tempoEstimado: "Conforme metragem",
    preco: 38,
    tipoPreco: "m2",
    destaque: false,
    popular: true,
    lc116: "07.02",
    cnae: "4330-4/04",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "M2",
    tags: ["grafiato", "textura projetada", "fachada", "muro", "poeira vermelha", "tinta emborrachada"],
    garantiaDias: 180,
    status: "ATIVO",
  },
  {
    id: "srv-015",
    categoria: "pintura",
    categoriaNome: "Pintura & Texturas MT",
    titulo: "Pintura em Esmalte Sintético de Portões, Grades e Esquadrias Metálicas",
    descricao:
      "Lixamento manual e escova de aço para remover ferrugem solta, primer antiferrugem zarcão e 2 demãos de esmalte sintético brilhante ou acetinado.",
    incluso: [
      "Desengorduramento e raspagem das partes oxidadas",
      "Aplicação de fundo convertedor de ferrugem e zarcão",
      "Pintura com rolo de espuma especial ou pistola de pintura",
      "Secagem rápida com acabamento liso e espelhado",
    ],
    tempoEstimado: "1 dia",
    preco: 32,
    tipoPreco: "m2",
    destaque: false,
    lc116: "07.02",
    cnae: "4330-4/04",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "M2",
    tags: ["pintar portão", "grade", "esmalte sintético", "ferrugem", "serralheria pintura"],
    garantiaDias: 90,
    status: "ATIVO",
  },

  // 8. MARCENARIA, MONTAGEM & FECHADURAS
  {
    id: "srv-016",
    categoria: "montagem",
    categoriaNome: "Montagem & Fechaduras",
    titulo: "Instalação e Troca de Fechadura Digital Biométrica / Senha / Tag",
    descricao:
      "Instalação em portas de madeira maciça, pivotantes ou alumínio; furação milimétrica do miolo e batente, calibração do sensor e cadastro de usuários.",
    incluso: [
      "Furação com gabarito metálico e broca forstner sem lascar a madeira",
      "Embutimento da máquina de tranca e chicote elétrico",
      "Regulagem da contra-chapa no batente para fechamento suave",
      "Configuração inicial de senhas de administrador, biometrias e tags",
      "Treinamento do cliente sobre bateria de emergência 9V",
    ],
    tempoEstimado: "1h30 a 2h",
    preco: 180,
    tipoPreco: "fixo",
    destaque: true,
    popular: true,
    lc116: "14.01",
    cnae: "4330-4/02",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["fechadura digital", "biometria", "senha", "intelbras", "porta", "segurança"],
    garantiaDias: 90,
    status: "ATIVO",
    materiaisSugeridos: ["MAT-014"],
  },
  {
    id: "srv-017",
    categoria: "montagem",
    categoriaNome: "Montagem & Fechaduras",
    titulo: "Montagem Completa de Guarda-Roupa Grande (6 Portas com Gaveteiros)",
    descricao:
      "Montagem técnica com nivelamento dos pés, fixação traseira de reforço estrutural, alinhamento milimétrico de portas de correr ou bater e gavetas.",
    incluso: [
      "Conferência de peças e ferragens da caixa",
      "Fixação com parafusos e cavilhas com cola PVA",
      "Regulagem de dobradiças tipo caneco e corrediças telescópicas",
      "Fixação de puxadores e espelhos originais",
    ],
    tempoEstimado: "3h a 5h",
    preco: 220,
    tipoPreco: "fixo",
    destaque: false,
    popular: true,
    lc116: "14.01",
    cnae: "4330-4/02",
    cfop: "5.933",
    unidade: "UN",
    tags: ["montador de móveis", "guarda-roupa", "roupeiro", "montagem", "mdf", "gaveta"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-018",
    categoria: "montagem",
    categoriaNome: "Montagem & Fechaduras",
    titulo: "Instalação de Painel de TV / Suporte Articulado ou Fixo (Até 85 Polegadas)",
    descricao:
      "Fixação pesada com parafusos sextavados e buchas especiais para alvenaria ou drywall, conferência de nível a laser e organização de cabos.",
    incluso: [
      "Identificação de tubulações elétricas na parede com detector",
      "Furação com broca de vídea e fixação com buchas Fischer UX",
      "Encaixe da TV no suporte com travas de segurança anti-queda",
      "Passagem dos cabos HDMI e energia pelo duto",
    ],
    tempoEstimado: "1h",
    preco: 95,
    tipoPreco: "fixo",
    destaque: false,
    popular: true,
    lc116: "14.01",
    cnae: "4330-4/02",
    cfop: "5.933",
    unidade: "UN",
    tags: ["suporte de tv", "painel tv", "instalar tv", "suporte articulado", "sala"],
    garantiaDias: 90,
    status: "ATIVO",
    materiaisSugeridos: ["MAT-010"],
  },

  // 9. SEGURANÇA ELETRÔNICA & AUTOMAÇÃO RESIDENCIAL
  {
    id: "srv-019",
    categoria: "seguranca",
    categoriaNome: "Segurança & Câmeras",
    titulo: "Instalação e Configuração de Câmera de Segurança Wi-Fi Externa (Intelbras / Imou)",
    descricao:
      "Instalação em altura com caixa de passagem hermética IP66, passagem de cabo de alimentação, conexão no app do celular e configuração de alertas.",
    incluso: [
      "Fixação firme do suporte articulado à prova de intempéries",
      "Conexão da fonte de alimentação estabilizada",
      "Configuração no Wi-Fi 2.4GHz e emparelhamento no smartphone",
      "Ajuste da sensibilidade de detecção de movimento e visão noturna",
    ],
    tempoEstimado: "1h30",
    preco: 130,
    tipoPreco: "fixo",
    destaque: true,
    popular: true,
    lc116: "14.01",
    cnae: "4321-5/00",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["câmera", "intelbras", "cftv", "segurança", "alarme", "wi-fi", "celular", "vigilância"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-020",
    categoria: "seguranca",
    categoriaNome: "Segurança & Câmeras",
    titulo: "Manutenção e Troca de Motor de Portão Eletrônico (Deslizante / Basculante)",
    descricao:
      "Troca de placa controladora, troca de capacitor, regulagem de fim de curso imã/analógico e codificação de controles remotos na frequência 433MHz.",
    incluso: [
      "Diagnóstico elétrico e mecânico da engrenagem e cremalheira",
      "Substituição de placa controladora ou motor PPA/Rossi/Peccinin",
      "Ajuste de rampa de desaceleração e embreagem anti-esmagamento",
      "Codificação de até 3 controles remotos do cliente",
    ],
    tempoEstimado: "1h30 a 2h",
    preco: 160,
    tipoPreco: "fixo",
    destaque: false,
    popular: true,
    lc116: "14.01",
    cnae: "4321-5/00",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["portão eletrônico", "motor de portão", "rossi", "ppa", "controle portão", "cremalheira"],
    garantiaDias: 90,
    status: "ATIVO",
  },

  // 10. GESSO, DRYWALL & SANCAS ILUMINADAS
  {
    id: "srv-021",
    categoria: "gesso_drywall",
    categoriaNome: "Gesso & Drywall",
    titulo: "Instalação de Forro de Gesso Acartonado Estruturado (Drywall F530)",
    descricao:
      "Forro rebaixado montado sobre perfilados de aço galvanizado, tirantes reguláveis, juntas tratadas com fita de papel microperfurada e massa especial Knauf/Placo.",
    incluso: [
      "Marcação perimetral a laser com canaleta tabica metálica",
      "Estrutura rígida com espaçamento máximo de 60cm",
      "Placas de drywall ST (standard) ou RU (resistente à umidade)",
      "Tratamento completo das emendas pronto para pintura",
    ],
    tempoEstimado: "Conforme metragem",
    preco: 65,
    tipoPreco: "m2",
    destaque: true,
    lc116: "07.02",
    cnae: "4330-4/03",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "M2",
    tags: ["gesso", "drywall", "forro rebaixado", "sanca", "knauf", "teto gesso"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-022",
    categoria: "gesso_drywall",
    categoriaNome: "Gesso & Drywall",
    titulo: "Reparo de Furos e Recortes em Forro de Gesso (Após Manutenções de Ar/Luz)",
    descricao:
      "Fechamento cirúrgico de alçapões, furos e rasgos deixados por passagem de tubulação de ar ou eletrodutos com reforço estrutural.",
    incluso: [
      "Confecção de reforço metálico ou ripa de madeira interna",
      "Recorte e encaixe de placa de gesso sob medida",
      "Aplicação de fita telada e massa de acabamento fino",
      "Lixamento alinhado pronto para o pintor",
    ],
    tempoEstimado: "1h30",
    preco: 120,
    tipoPreco: "fixo",
    destaque: false,
    lc116: "07.02",
    cnae: "4330-4/03",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["remendo gesso", "teto furado", "conserto gesso", "alçapão"],
    garantiaDias: 90,
    status: "ATIVO",
  },

  // 11. VIDRAÇARIA, BOX BLINDEX & ESQUADRIAS
  {
    id: "srv-023",
    categoria: "vidros_esquadrias",
    categoriaNome: "Vidros & Esquadrias",
    titulo: "Instalação e Manutenção de Box Blindex para Banheiro (Vidro Temperado 8mm)",
    descricao:
      "Montagem de kit frontal ou de canto em alumínio anodizado, com vidros temperados 8mm, roldanas com rolamento blindado e vedação silicone anti-mofo.",
    incluso: [
      "Fixação dos perfis superior e laterais com buchas e parafusos inox",
      "Regulagem das roldanas excêntricas com trava de segurança",
      "Instalação do puxador e batedores de borracha",
      "Calafetação perimetral com silicone neutro bactericida",
    ],
    tempoEstimado: "2h",
    preco: 190,
    tipoPreco: "fixo",
    destaque: true,
    popular: true,
    lc116: "14.01",
    cnae: "4330-4/02",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["box blindex", "vidro temperado", "box banheiro", "roldana box", "vazamento box"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-024",
    categoria: "vidros_esquadrias",
    categoriaNome: "Vidros & Esquadrias",
    titulo: "Manutenção de Porta / Janela de Alumínio e Troca de Roldanas Emperradas",
    descricao:
      "Substituição de roldanas gastas ou travadas pela poeira, troca de escovinhas de vedação e alinhamento do trilho para deslize leve.",
    incluso: [
      "Retirada das folhas de correr para fora do trilho",
      "Troca das roldanas por modelos com rolamento de nylon blindado",
      "Substituição das vedações tipo escovinha contra pó e vento",
      "Lubrificação seca com teflon e reaperto de fechos concha",
    ],
    tempoEstimado: "1h30",
    preco: 130,
    tipoPreco: "fixo",
    destaque: false,
    lc116: "14.01",
    cnae: "4330-4/02",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["roldana janela", "porta emperrada", "esquadria alumínio", "trilho", "fecho concha"],
    garantiaDias: 90,
    status: "ATIVO",
  },

  // 12. DESENTUPIMENTO & LIMPEZA DE FOSSAS SÉPTICAS
  {
    id: "srv-025",
    categoria: "desentupimento_fossas",
    categoriaNome: "Desentupimento & Esgoto",
    titulo: "Desentupimento Mecânico com Máquina Rotativa K-50 / Roto-Rooter",
    descricao:
      "Desobstrução rápida de pias, ralos, vasos ou rede coletora com cabos flexíveis espirais que removem gordura, cabelos e raízes sem quebrar o piso.",
    incluso: [
      "Passagem da mola rotativa até 15 metros de tubulação",
      "Trituração de placas de gordura e resíduos orgânicos",
      "Lavagem de fluxo para certificar escoamento livre",
      "Higienização da área atendida",
    ],
    tempoEstimado: "1h a 2h",
    preco: 180,
    tipoPreco: "fixo",
    destaque: true,
    popular: true,
    lc116: "07.11",
    cnae: "3702-9/00",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["desentupimento", "pia entupida", "ralo voltando água", "vaso entupido", "esgoto"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-026",
    categoria: "desentupimento_fossas",
    categoriaNome: "Desentupimento & Esgoto",
    titulo: "Limpeza e Desengorduramento de Caixa de Gordura com Descarte Legal",
    descricao:
      "Raspagem mecânica da crosta de gordura solidificada, desinfecção e recolhimento dos resíduos para descarte ambientalmente correto.",
    incluso: [
      "Abertura hermética da tampa da caixa de gordura",
      "Coleta do cesto coletor e raspagem das paredes internas",
      "Acondicionamento dos resíduos em sacos reforçados para destinação",
      "Revedação da tampa com graxa/silicone contra baratas e odores",
    ],
    tempoEstimado: "1h",
    preco: 120,
    tipoPreco: "fixo",
    destaque: false,
    lc116: "07.11",
    cnae: "3702-9/00",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["caixa de gordura", "cheiro de esgoto", "gordura pia", "limpar gordura"],
    garantiaDias: 90,
    status: "ATIVO",
  },

  // 13. JARDINAGEM, PODA & LIMPEZA DE LOTES EM TANGARÁ
  {
    id: "srv-027",
    categoria: "jardinagem_lotes",
    categoriaNome: "Jardinagem & Lotes",
    titulo: "Roçada Mecanizada de Lote Urbano ou Chácara com Roçadeira Stihl",
    descricao:
      "Corte de mato alto e capim brachiária com roçadeiras a combustão potentes, raspagem rente ao solo e limpeza de calçadas perimetrais.",
    incluso: [
      "Operador treinado com roçadeira Stihl FS 220 e EPI completo",
      "Roçada de toda a área interna do terreno",
      "Corte do mato na calçada e sarjeta frontal",
      "Aplicação de soprador térmico nas calçadas",
    ],
    tempoEstimado: "Conforme metragem",
    preco: 0.65,
    tipoPreco: "m2",
    destaque: true,
    popular: true,
    lc116: "07.11",
    cnae: "8130-3/00",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "M2",
    tags: ["roçada", "limpeza de lote", "mato alto", "terreno", "roçadeira stihl", "chácara"],
    garantiaDias: 30,
    status: "ATIVO",
  },
  {
    id: "srv-028",
    categoria: "jardinagem_lotes",
    categoriaNome: "Jardinagem & Lotes",
    titulo: "Poda Técnica de Árvores, Palmeiras e Arbustos Ornamentais",
    descricao:
      "Poda de condução, limpeza de galhos secos com motosserra/motopoda e desobstrução de fios de energia e telhados com segurança.",
    incluso: [
      "Corte seletivo de galhos com risco de queda sobre o telhado",
      "Trituração e empilhamento ordenado dos galhos",
      "Aplicação de pasta cicatrizante nas secções cortadas",
      "Limpeza do pátio e folhas caídas",
    ],
    tempoEstimado: "2h a 4h",
    preco: 220,
    tipoPreco: "a_partir",
    destaque: false,
    lc116: "07.11",
    cnae: "8130-3/00",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["poda de árvore", "galho no telhado", "motosserra", "palmeira", "jardineiro"],
    garantiaDias: 30,
    status: "ATIVO",
  },

  // 14. DIÁRIAS & PACOTES TÉCNICOS ESPECIAIS
  {
    id: "srv-029",
    categoria: "diarias",
    categoriaNome: "Diárias & Pacotes",
    titulo: "Diária de Oficial / Marido de Aluguel Multidisciplinar (8 Horas)",
    descricao:
      "Profissional experiente e uniformizado com carro próprio e mala completa de ferramentas profissionais à sua disposição para múltiplos reparos na residência.",
    incluso: [
      "Jornada de 8 horas de trabalho produtivo (8h às 18h com intervalo)",
      "Mala com mais de 100 ferramentas elétricas e manuais",
      "Execução de serviços elétricos, hidráulicos, pintura e montagens",
      "Supervisão e suporte técnico da engenharia Resolve Guimarães",
      "Garantia de 90 dias em todos os reparos efetuados",
    ],
    tempoEstimado: "8 horas",
    preco: 320,
    tipoPreco: "diaria",
    destaque: true,
    popular: true,
    lc116: "14.01",
    cnae: "4399-1/03",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "DIÁRIA",
    tags: ["diária marido de aluguel", "oficial de manutenção", "faz tudo", "diária reforma", "8 horas"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-042",
    categoria: "diarias",
    categoriaNome: "Diárias & Pacotes",
    titulo: "Meia Diária de Pequenos Reparos (4 Horas Concentradas)",
    descricao:
      "Ideal para resolver aquela lista pendente de pequenas trocas acumuladas: torneiras, chuveiros, luminárias, tomadas e quadros decorativos.",
    incluso: [
      "Período de 4 horas contínuas matutino ou vespertino",
      "Até 6 reparos rápidos inclusos na mesma visita",
      "Kit básico de buchas, parafusos e fita isolante cortesia",
      "Relatório fotográfico digital no App do Técnico",
    ],
    tempoEstimado: "4 horas",
    preco: 190,
    tipoPreco: "fixo",
    destaque: true,
    popular: true,
    lc116: "14.01",
    cnae: "4399-1/03",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["meia diária", "pequenos reparos", "lista de consertos", "rápido", "econômico"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  // ==========================================
  // 15. DECKS DE MADEIRA & ÁREAS EXTERNAS (TANGARÁ DA SERRA)
  // ==========================================
  {
    id: "srv-043",
    categoria: "decks_madeira",
    categoriaNome: "Decks de Madeira & Piscinas",
    titulo: "Construção de Deck de Madeira Cumaru / Ipê Nobre para Piscinas e Varandas",
    descricao:
      "Estrutura de barrotes em madeira de lei imunizada, réguas de cumaru ou ipê secas em estufa, fixação em parafuso inox 304 oculto, lixamento e 3 demãos de verniz/stain náutico UV.",
    incluso: [
      "Barrotes nivelados e isolados do piso com calços de PU anti-umidade",
      "Réguas de cumaru/ipê aparelhadas com cantos arredondados",
      "Fixação com parafusos de aço inox 304 resistentes a cloro de piscina",
      "Acabamento completo com stain naval Osmocolor UV Gold triplo filtro",
      "Garantia formal de 90 dias com emissão de ART/NFS-e",
    ],
    tempoEstimado: "3 a 7 dias úteis",
    preco: 380,
    tipoPreco: "m2",
    destaque: true,
    popular: true,
    iconeRegional: "deck",
    ncm: "4407.29.90",
    lc116: "07.02",
    cnae: "4330-4/02",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "M2",
    tags: ["deck", "madeira", "cumaru", "ipê", "piscina", "varanda", "área gourmet", "stain", "verniz"],
    garantiaDias: 90,
    status: "ATIVO",
    materiaisSugeridos: ["MAT-055", "MAT-056", "MAT-057", "MAT-066"],
  },
  {
    id: "srv-044",
    categoria: "decks_madeira",
    categoriaNome: "Decks de Madeira & Piscinas",
    titulo: "Construção de Deck Ecológico em Madeira Plástica (WPC Anti-Térmico)",
    descricao:
      "Instalação de deck ecológico WPC em réguas frisadas resistentes ao calor de até 42°C de Tangará da Serra. Zero manutenção com verniz, não solta farpas e é imune a cupins e umidade de piscina.",
    incluso: [
      "Estrutura de suporte com barrotes em composite/alumínio",
      "Réguas WPC frisadas antiderrapantes de alta durabilidade",
      "Presilhas e clips de fixação invisível em aço inoxidável",
      "Acabamento de cantoneiras perimetrais na mesma tonalidade",
      "Termo de garantia de 90 dias e ART de engenharia",
    ],
    tempoEstimado: "2 a 5 dias úteis",
    preco: 420,
    tipoPreco: "m2",
    destaque: true,
    popular: true,
    iconeRegional: "deck",
    ncm: "3925.90.90",
    lc116: "07.02",
    cnae: "4330-4/02",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "M2",
    tags: ["deck ecológico", "madeira plástica", "wpc", "piscina", "sem verniz", "anti-térmico"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-045",
    categoria: "decks_madeira",
    categoriaNome: "Decks de Madeira & Piscinas",
    titulo: "Construção de Deck em Pinus Autoclavado Tratado (Linha Econômica)",
    descricao:
      "Madeira de reflorestamento imunizada sob alta pressão em autoclave contra brocas e cupins. Excelente custo-benefício para decks de chácaras, pergolados e spas residenciais em Tangará da Serra.",
    incluso: [
      "Madeira tratada com garantia contra cupins e apodrecimento",
      "Parafusos bicromatizados de alta fixação estrutural",
      "Aplicação de 2 demãos de stain impregnante castanho/imbuia",
      "Nivelamento e ancoragem mecânica em contrapiso ou terra compactada",
    ],
    tempoEstimado: "2 a 4 dias úteis",
    preco: 220,
    tipoPreco: "m2",
    destaque: false,
    popular: true,
    iconeRegional: "deck",
    ncm: "4407.11.00",
    lc116: "07.02",
    cnae: "4330-4/02",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "M2",
    tags: ["deck pinus", "madeira tratada", "autoclave", "econômico", "chácara", "spa"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-046",
    categoria: "decks_madeira",
    categoriaNome: "Decks de Madeira & Piscinas",
    titulo: "Restauração, Lixamento Pesado e Revitalização de Deck de Madeira Envelhecido",
    descricao:
      "Recuperação de decks acinzentados ou manchados pelo sol e chuvas de Tangará da Serra. Lixamento mecânico em 3 etapas (grãos 40, 80 e 120), clareamento de fibras, reaperto de tábuas e 3 demãos de Stain Náutico Montana.",
    incluso: [
      "Lixamento mecânico completo com aspiração de pó",
      "Substituição de parafusos frouxos ou espanados",
      "Aplicação de neutralizador e clareador de madeira",
      "3 demãos de Stain Osmocolor UV com fungicida e hidrorrepelente",
      "Termo de garantia de 90 dias Resolve Guimarães",
    ],
    tempoEstimado: "1 a 2 dias úteis",
    preco: 85,
    tipoPreco: "m2",
    destaque: true,
    popular: true,
    iconeRegional: "deck",
    ncm: "4407.29.90",
    lc116: "07.05",
    cnae: "4330-4/99",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "M2",
    tags: ["restauração de deck", "lixamento deck", "verniz deck", "stain náutico", "clareador", "revitalização"],
    garantiaDias: 90,
    status: "ATIVO",
    materiaisSugeridos: ["MAT-056", "MAT-060"],
  },
  {
    id: "srv-047",
    categoria: "decks_madeira",
    categoriaNome: "Decks de Madeira & Piscinas",
    titulo: "Reparo Pontual de Réguas Podres, Barrotes e Fixações de Deck",
    descricao:
      "Conserto emergencial para áreas de deck com tábuas soltas, podres ou afundando. Troca das réguas danificadas, calçamento de barrotes de apoio e calafetação com PU estrutural.",
    incluso: [
      "Desmontagem cirúrgica da seção danificada sem abalar o restante",
      "Substituição de até 3 réguas lineares e reforço de viga",
      "Parafusamento novo em aço inox 304",
      "Aplicação de selador e acabamento na tonalidade original",
    ],
    tempoEstimado: "3h a 5h",
    preco: 290,
    tipoPreco: "a_partir",
    destaque: false,
    popular: true,
    iconeRegional: "deck",
    ncm: "4407.29.90",
    lc116: "07.05",
    cnae: "4330-4/99",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["reparo deck", "tábua podre", "conserto deck", "madeira solta", "barrote"],
    garantiaDias: 90,
    status: "ATIVO",
    materiaisSugeridos: ["MAT-055", "MAT-057"],
  },
  {
    id: "srv-064",
    categoria: "decks_madeira",
    categoriaNome: "Decks de Madeira & Piscinas",
    titulo: "Deck Modular Removível em Madeira Maciça para Sacadas e Spas (Placas 50x50cm)",
    descricao:
      "Instalação de pisos em réguas de madeira maciça sobre base de polietileno de alta densidade com engate rápido e dreno integrado. Não necessita de cola nem furos no piso, perfeito para apartamentos e sacadas.",
    incluso: [
      "Placas modulares 50x50cm pré-envernizadas com stain",
      "Montagem rápida com encaixe por clique sem quebrar piso",
      "Recortes perimetrais para ralos e colunas",
      "Fácil remoção para lavagem ou mudança de imóvel",
    ],
    tempoEstimado: "4h a 8h",
    preco: 195,
    tipoPreco: "m2",
    destaque: false,
    popular: true,
    iconeRegional: "deck",
    ncm: "4418.99.00",
    lc116: "07.02",
    cnae: "4330-4/02",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "M2",
    tags: ["deck modular", "deck sacada", "placa 50x50", "apartamento deck", "piso removível madeira"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-054",
    categoria: "decks_madeira",
    categoriaNome: "Decks de Madeira & Piscinas",
    titulo: "Construção de Pergolado em Madeira Nobre Maciça (Garapeira / Itaúba)",
    descricao:
      "Execução de pergolado decorativo e sombreado para jardins, áreas gourmet e garagens. Pilares maciços 15x15cm chumbados com sapatas metálicas elevadas, vigas e caibros aparelhados e envernizados.",
    incluso: [
      "Projeto executivo e dimensionamento estrutural",
      "Sapatas galvanizadas para isolamento de umidade do solo",
      "Cortes e encaixes respigados de alta precisão",
      "Aplicação de 3 demãos de verniz filtro solar náutico",
      "Garantia de 90 dias com ART de engenharia",
    ],
    tempoEstimado: "4 a 8 dias úteis",
    preco: 450,
    tipoPreco: "m2",
    destaque: true,
    popular: true,
    iconeRegional: "deck",
    ncm: "4418.99.00",
    lc116: "07.02",
    cnae: "4399-1/03",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "M2",
    tags: ["pergolado", "madeira maciça", "garapeira", "itaúba", "área gourmet", "jardim", "sombreamento"],
    garantiaDias: 90,
    status: "ATIVO",
  },

  // ==========================================
  // 16. MARCENARIA & MÓVEIS PLANEJADOS (TANGARÁ DA SERRA)
  // ==========================================
  {
    id: "srv-048",
    categoria: "marcenaria",
    categoriaNome: "Marcenaria & Móveis Planejados",
    titulo: "Ajuste Fino, Alinhamento e Regulagem de Portas e Gavetas Planejadas",
    descricao:
      "Regulagem milimétrica das dobradiças e corrediças em armários de cozinha, banheiros, quartos e closets. Eliminação de desníveis, portas que batem e gavetas que emperram.",
    incluso: [
      "Regulagem de até 8 portas ou gavetas por chamado",
      "Aperto e calço de parafusos frouxos no MDF",
      "Lubrificação de corrediças com silicone seco",
      "Alinhamento estético das folgas frontais",
    ],
    tempoEstimado: "2h a 3h",
    preco: 160,
    tipoPreco: "fixo",
    destaque: true,
    popular: true,
    iconeRegional: "marcenaria",
    ncm: "9403.90.90",
    lc116: "14.01",
    cnae: "4330-4/02",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["marcenaria", "ajuste de porta", "gaveta emperrada", "cozinha planejada", "guarda-roupa", "armário"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-049",
    categoria: "marcenaria",
    categoriaNome: "Marcenaria & Móveis Planejados",
    titulo: "Troca de Dobradiças Convencionais por Dobradiças com Amortecedor Slow-Motion",
    descricao:
      "Substituição de dobradiças caneco 35mm simples por dobradiças com pistão de amortecimento integrado. Fechamento suave, silencioso e sem impacto que protege as portas dos móveis planejados.",
    incluso: [
      "Remoção das dobradiças antigas oxidadas ou frouxas",
      "Instalação de dobradiça niquelada com pistão hidráulico slow-motion",
      "Regulagem tridimensional de altura, profundidade e alinhamento",
      "Garantia de 90 dias Resolve Guimarães",
    ],
    tempoEstimado: "15min por porta",
    preco: 35,
    tipoPreco: "fixo",
    destaque: true,
    popular: true,
    iconeRegional: "marcenaria",
    ncm: "8302.10.00",
    lc116: "14.01",
    cnae: "4330-4/02",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["dobradiça amortecedor", "slow motion", "fechamento suave", "móveis planejados", "troca de dobradiça"],
    garantiaDias: 90,
    status: "ATIVO",
    materiaisSugeridos: ["MAT-058"],
  },
  {
    id: "srv-050",
    categoria: "marcenaria",
    categoriaNome: "Marcenaria & Móveis Planejados",
    titulo: "Troca de Corrediças Simples por Corrediças Telescópicas Reforçadas (45kg)",
    descricao:
      "Substituição de trilhos plásticos ou de roldana simples por corrediças telescópicas de extração total com esferas de aço e capacidade para 45kg em gaveteiros de cozinha e escritório.",
    incluso: [
      "Desmontagem da gaveta e remoção do trilho antigo desgastado",
      "Furação e instalação do trilho telescópico 35cm a 55cm",
      "Ajuste do esquadro da frente da gaveta",
      "Teste com peso e garantia de deslizamento macio sem emperrar",
    ],
    tempoEstimado: "45min por gaveta",
    preco: 75,
    tipoPreco: "fixo",
    destaque: true,
    popular: true,
    iconeRegional: "marcenaria",
    ncm: "8302.42.00",
    lc116: "14.01",
    cnae: "4330-4/02",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["corrediça telescópica", "gaveta pesada", "trilho gaveta", "extração total", "marcenaria gaveta"],
    garantiaDias: 90,
    status: "ATIVO",
    materiaisSugeridos: ["MAT-059"],
  },
  {
    id: "srv-051",
    categoria: "marcenaria",
    categoriaNome: "Marcenaria & Móveis Planejados",
    titulo: "Reforma de Gabinete de Pia e Substituição de MDF Inchado por Compensado Naval",
    descricao:
      "Salvação de gabinetes de cozinha e banheiro danificados por vazamento de sifão ou encanamento. Substituição da base estufada por compensado naval imunizado ou MDF Ultra anti-umidade.",
    incluso: [
      "Corte sob medida da nova base/fundo em compensado naval 18mm",
      "Selamento perimetral de bordas com fita PVC 1mm",
      "Aplicação de silicone anti-mofo nas junções com a parede",
      "Remontagem e fixação estrutural reforçada",
    ],
    tempoEstimado: "3h a 5h",
    preco: 280,
    tipoPreco: "a_partir",
    destaque: true,
    popular: true,
    iconeRegional: "marcenaria",
    ncm: "9403.90.90",
    lc116: "14.01",
    cnae: "4330-4/02",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["mdf inchado", "gabinete pia", "compensado naval", "mdf ultra", "conserto armário cozinha"],
    garantiaDias: 90,
    status: "ATIVO",
    materiaisSugeridos: ["MAT-061", "MAT-062"],
  },
  {
    id: "srv-052",
    categoria: "marcenaria",
    categoriaNome: "Marcenaria & Móveis Planejados",
    titulo: "Fabricação e Instalação de Painel Ripado sob Medida (MDF ou Madeira Nobre)",
    descricao:
      "Criação e fixação de painel ripado para salas de TV, cabeceiras de cama, halls de entrada e recepções comerciais. Ripas com espaçamento padronizado, passagem embutida para cabos e opção de LED.",
    incluso: [
      "Estrutura de barramento oculto para ancoragem na parede",
      "Ripas com acabamento melamínico nobre ou madeira maciça",
      "Corte e acabamento para tomadas e interruptores",
      "Passa-cabos para televisão sem fios aparentes",
    ],
    tempoEstimado: "1 a 2 dias úteis",
    preco: 340,
    tipoPreco: "m2",
    destaque: true,
    popular: true,
    iconeRegional: "marcenaria",
    ncm: "4418.99.00",
    lc116: "07.02",
    cnae: "4330-4/02",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "M2",
    tags: ["painel ripado", "ripado madeira", "painel tv", "marcenaria sob medida", "cabeceira ripada"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-053",
    categoria: "marcenaria",
    categoriaNome: "Marcenaria & Móveis Planejados",
    titulo: "Plainamento e Ajuste de Portas de Madeira Maciça que Raspam ou Emperram",
    descricao:
      "Serviço de carpintaria fina para portas de entrada ou internas que empenaram com a umidade ou calor. Retirada da folha, aplainamento milimétrico, refilamento e repintura/selamento das bordas.",
    incluso: [
      "Desencaixe e transporte cuidadoso da porta até a bancada",
      "Aplainamento elétrico inferior, superior ou lateral",
      "Lixamento e retoque com selador/verniz no corte exposto",
      "Reinstalação com teste de fechadura e trinco sem folga",
    ],
    tempoEstimado: "1h30 a 2h",
    preco: 140,
    tipoPreco: "fixo",
    destaque: false,
    popular: true,
    iconeRegional: "marcenaria",
    ncm: "4418.10.00",
    lc116: "14.01",
    cnae: "4330-4/02",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["porta raspando", "plainar porta", "porta madeira emperrada", "carpintaria", "marcenaria porta"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-063",
    categoria: "marcenaria",
    categoriaNome: "Marcenaria & Móveis Planejados",
    titulo: "Restauração e Envernizamento de Móveis Rústicos e Mesas em Madeira Maciça",
    descricao:
      "Recuperação de mesas de jantar, aparadores, bancos de praça e cadeiras em madeira de demolição, peroba rosa ou ipê. Remoção de manchas, lixamento e selamento com cera de carnaúba ou verniz poliuretano.",
    incluso: [
      "Lixamento gradual em 4 etapas para restaurar o veio original",
      "Aplicação de cera de abelha/carnaúba ou verniz PU bicomponente",
      "Reaperto de parafusos e colagem estrutural de travessas frouxas",
      "Garantia formal de 90 dias",
    ],
    tempoEstimado: "1 a 2 dias úteis",
    preco: 350,
    tipoPreco: "a_partir",
    destaque: false,
    popular: true,
    iconeRegional: "marcenaria",
    ncm: "9403.60.00",
    lc116: "14.01",
    cnae: "4330-4/02",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["móvel rústico", "mesa de madeira", "restauração móvel", "cera carnaúba", "verniz pu", "peroba rosa"],
    garantiaDias: 90,
    status: "ATIVO",
  },

  // ==========================================
  // 17. MATERIAIS & PEÇAS PARA DECKS E MARCENARIA (TANGARÁ DA SERRA)
  // ==========================================
  {
    id: "srv-055",
    categoria: "materiais_madeira",
    categoriaNome: "Insumos & Peças de Madeira",
    titulo: "Régua de Deck Cumaru Extra Seca em Estufa (10cm x 2cm x Metro Linear)",
    descricao:
      "Madeira nobre cumaru champanhe de alta densidade (madeira-ferro), aparelhada nos 4 lados com cantos arredondados, pronta para instalação em decks de piscinas em Tangará da Serra.",
    incluso: [
      "Madeira legalizada com DOF / Nota Fiscal SEMA-MT",
      "Secagem controlada em estufa (teor umidade 12% a 14%)",
      "Resistente ao ataque de brocas, cupins e apodrecimento",
      "Venda fracionada por metro linear",
    ],
    tempoEstimado: "Pronta Entrega em Tangará",
    preco: 38.5,
    tipoPreco: "fixo",
    destaque: true,
    popular: true,
    iconeRegional: "madeira",
    ncm: "4407.29.90",
    lc116: "",
    cnae: "4744-0/02",
    cfop: "5.102",
    issqn: 0,
    unidade: "M",
    tags: ["régua deck", "cumaru", "madeira deck", "metro linear", "piscina cumaru"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-056",
    categoria: "materiais_madeira",
    categoriaNome: "Insumos & Peças de Madeira",
    titulo: "Stain Preservativo Osmocolor Montana UV Gold Castanho / Natural (Galão 3,6L)",
    descricao:
      "Stain impregnante premium com triplo filtro solar UV, hidrorrepelente e fungicida. Não forma película plástica que descasca, ideal para decks, pergolados e fachadas de madeira expostas ao sol forte de MT.",
    incluso: [
      "Rendimento de até 72m² por demão",
      "Ação hidro-repelente com microporosidade respirável",
      "Filtro UV contra degradação solar de Tangará da Serra",
      "Pronto para uso sem necessidade de diluição",
    ],
    tempoEstimado: "Pronta Entrega em Tangará",
    preco: 265,
    tipoPreco: "fixo",
    destaque: true,
    popular: true,
    iconeRegional: "madeira",
    ncm: "3208.90.10",
    lc116: "",
    cnae: "4744-0/05",
    cfop: "5.405",
    issqn: 0,
    unidade: "UN",
    tags: ["stain", "osmocolor", "montana", "verniz deck", "filtro uv", "castanho", "proteção madeira"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-057",
    categoria: "materiais_madeira",
    categoriaNome: "Insumos & Peças de Madeira",
    titulo: "Kit de Parafusos Inox 304 Especial para Deck de Madeira (Caixa com 100 Unidades)",
    descricao:
      "Parafusos em aço inoxidável AISI 304 autoperfurantes com cabeça cônica e fenda Torx anti-espanamento. Não enferrujam mesmo em contato direto com a água tratada com cloro de piscinas.",
    incluso: [
      "100 parafusos inox 304 (dimensão 4,5mm x 50mm)",
      "Bit Torx magnético incluso na caixa",
      "Rosca especial para madeira nobre com ponta broca",
      "Embalagem lacrada com laudo de composição inox",
    ],
    tempoEstimado: "Pronta Entrega em Tangará",
    preco: 89,
    tipoPreco: "fixo",
    destaque: true,
    popular: true,
    iconeRegional: "madeira",
    ncm: "7318.15.00",
    lc116: "",
    cnae: "4744-0/01",
    cfop: "5.405",
    issqn: 0,
    unidade: "CX",
    tags: ["parafuso inox", "parafuso deck", "inox 304", "não enferruja", "piscina", "torx"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-058",
    categoria: "materiais_madeira",
    categoriaNome: "Insumos & Peças de Madeira",
    titulo: "Par de Dobradiças Caneco 35mm com Pistão Amortecedor Slow-Motion + Calço 3D",
    descricao:
      "Dobradiças metálicas niqueladas com sistema de amortecimento hidráulico embutido no braço. Abertura 105° e calço com regulagem excêntrica tridimensional para portas de armários planejados.",
    incluso: [
      "2 dobradiças caneco 35mm slow motion",
      "2 calços com ajuste milimétrico de profundidade",
      "Capa de acabamento para parafuso",
      "Kit de parafusos de fixação em MDF",
    ],
    tempoEstimado: "Pronta Entrega em Tangará",
    preco: 28,
    tipoPreco: "fixo",
    destaque: true,
    popular: true,
    iconeRegional: "marcenaria",
    ncm: "8302.10.00",
    lc116: "",
    cnae: "4744-0/01",
    cfop: "5.405",
    issqn: 0,
    unidade: "PAR",
    tags: ["dobradiça 35mm", "slow motion", "amortecedor armário", "mdf", "ferragem marcenaria"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-059",
    categoria: "materiais_madeira",
    categoriaNome: "Insumos & Peças de Madeira",
    titulo: "Par de Corrediças Telescópicas Largas 45mm Zincadas Carga 45kg (45cm / 50cm)",
    descricao:
      "Corrediças telescópicas de extração total com três estágios e trilho em esferas de aço de alta precisão. Acabamento zincado brilhante com trava de segurança anti-desarme.",
    incluso: [
      "1 par de trilhos telescópicos completos (esquerdo + direito)",
      "Capacidade de suporte testada para 45kg dinâmicos",
      "Extensão de 100% da profundidade da gaveta",
      "Parafusos auto-atarraxantes para MDF inclusos",
    ],
    tempoEstimado: "Pronta Entrega em Tangará",
    preco: 46,
    tipoPreco: "fixo",
    destaque: true,
    popular: true,
    iconeRegional: "marcenaria",
    ncm: "8302.42.00",
    lc116: "",
    cnae: "4744-0/01",
    cfop: "5.405",
    issqn: 0,
    unidade: "PAR",
    tags: ["corrediça telescópica", "trilho gaveta", "45kg", "marcenaria", "ferragem gaveta"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-060",
    categoria: "materiais_madeira",
    categoriaNome: "Insumos & Peças de Madeira",
    titulo: "Massa Especial para Calafetar Madeira F12 Viapol / Cumaru / Ipê (Pote 400g)",
    descricao:
      "Massa à base de emulsão acrílica e farinha de madeira para preenchimento de trincas, furos de parafusos, juntas de deck e imperfeições em móveis. Aceita verniz, stain e lixa.",
    incluso: [
      "Pote de 400g pronto para aplicação com espátula",
      "Secagem rápida (2 horas ao toque)",
      "Compatível com seladores, vernizes e óleos",
      "Tonalidades disponíveis: Cumaru, Ipê, Sucupira e Mogno",
    ],
    tempoEstimado: "Pronta Entrega em Tangará",
    preco: 24,
    tipoPreco: "fixo",
    destaque: false,
    popular: true,
    iconeRegional: "madeira",
    ncm: "3214.10.10",
    lc116: "",
    cnae: "4744-0/05",
    cfop: "5.405",
    issqn: 0,
    unidade: "UN",
    tags: ["massa f12", "calafetar madeira", "tapar furo deck", "massa cumaru", "marcenaria reparo"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-061",
    categoria: "materiais_madeira",
    categoriaNome: "Insumos & Peças de Madeira",
    titulo: "Cola para Madeira Resistente à Umidade PVA D3 / Adesivo PU Wood (500g)",
    descricao:
      "Adesivo profissional para colagem estrutural de madeiras, compensados, MDF e juntas de espiga. Norma internacional D3 com alta resistência à umidade em cozinhas e áreas externas.",
    incluso: [
      "Frasco de 500g com bico dosador aplicador",
      "Força de colagem superior à resistência das fibras da madeira",
      "Secagem transparente e sem manchas",
      "Lixável e pintável após a cura total",
    ],
    tempoEstimado: "Pronta Entrega em Tangará",
    preco: 38,
    tipoPreco: "fixo",
    destaque: false,
    popular: true,
    iconeRegional: "madeira",
    ncm: "3506.91.90",
    lc116: "",
    cnae: "4744-0/05",
    cfop: "5.405",
    issqn: 0,
    unidade: "UN",
    tags: ["cola madeira", "cola pva d3", "adesivo pu", "marcenaria cola", "resistente umidade"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-062",
    categoria: "materiais_madeira",
    categoriaNome: "Insumos & Peças de Madeira",
    titulo: "Chapa de Compensado Naval Imunizado e Fenólico 18mm (Placa 2,20m x 1,60m)",
    descricao:
      "Chapa de compensado com lâminas de madeira selecionada prensadas com cola fenólica naval WBP resistente à fervura e água. Não delamina, ideal para bases de gabinetes de pia e furgões.",
    incluso: [
      "Painel de 2,20m x 1,60m (espessura 18mm)",
      "Tratamento antifúngico e anticupim nas camadas internas",
      "Superfície lixada e calibrada nos dois lados",
      "Certificação florestal e procedência garantida",
    ],
    tempoEstimado: "Pronta Entrega em Tangará",
    preco: 310,
    tipoPreco: "fixo",
    destaque: true,
    popular: true,
    iconeRegional: "madeira",
    ncm: "4412.33.00",
    lc116: "",
    cnae: "4744-0/02",
    cfop: "5.102",
    issqn: 0,
    unidade: "CH",
    tags: ["compensado naval", "18mm", "resistente água", "gabinete pia", "chapa madeira naval"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-065",
    categoria: "materiais_madeira",
    categoriaNome: "Insumos & Peças de Madeira",
    titulo: "Imunizante e Preservativo Cupinicida Concentrado Penetrol Montana (Frasco 1 Litro)",
    descricao:
      "Inseticida e fungicida organossolúvel concentrado com alto poder de penetração nas fibras da madeira. Previne e combate cupins de madeira seca, brocas e fungos apodrecedores.",
    incluso: [
      "Rendimento de 8m² a 10m² por litro",
      "Não altera a cor natural da madeira",
      "Fixação permanente nas fibras após evaporação do solvente",
      "Pronto para uso por trincha, pulverização ou imersão",
    ],
    tempoEstimado: "Pronta Entrega em Tangará",
    preco: 68,
    tipoPreco: "fixo",
    destaque: false,
    popular: true,
    iconeRegional: "madeira",
    ncm: "3808.99.99",
    lc116: "",
    cnae: "4744-0/05",
    cfop: "5.405",
    issqn: 0,
    unidade: "UN",
    tags: ["cupinicida", "penetrol", "montana", "mata cupim", "imunizante madeira", "broca"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-066",
    categoria: "materiais_madeira",
    categoriaNome: "Insumos & Peças de Madeira",
    titulo: "Barrote de Madeira Nobre Aparelhada para Estrutura de Deck (5cm x 5cm x Metro Linear)",
    descricao:
      "Vigas e barrotes de sustentação em itaúba ou garapeira tratada, imunes à umidade e ao contato com o contrapiso ou grama. Base sólida para aparafusar as réguas de deck de piscina.",
    incluso: [
      "Bitola regular 5cm x 5cm aparelhada",
      "Madeira dura de alta densidade sem nós soltos",
      "Venda fracionada por metro linear",
      "Imunizado com tratamento cupinicida",
    ],
    tempoEstimado: "Pronta Entrega em Tangará",
    preco: 22.5,
    tipoPreco: "fixo",
    destaque: false,
    popular: true,
    iconeRegional: "madeira",
    ncm: "4407.29.90",
    lc116: "",
    cnae: "4744-0/02",
    cfop: "5.102",
    issqn: 0,
    unidade: "M",
    tags: ["barrote deck", "viga de madeira", "itaúba barrote", "estrutura deck", "metro linear madeira"],
    garantiaDias: 90,
    status: "ATIVO",
  },
];

export const SERVICOS_RESOLVE_PADRAO: ServicoResolve[] = ITENS_RAW.map((s, idx) => ({
  id: (s.id as string) || `srv-${String(idx + 1).padStart(3, "0")}`,
  categoria: (s.categoria as CategoriaResolve) || "outros",
  categoriaNome: (s.categoriaNome as string) || "Geral",
  titulo: (s.titulo as string) || "Serviço Padrão",
  descricao: (s.descricao as string) || "",
  incluso: Array.isArray(s.incluso) ? (s.incluso as string[]) : [],
  tempoEstimado: (s.tempoEstimado as string) || "1h",
  preco: typeof s.preco === "number" ? s.preco : 100,
  tipoPreco: (s.tipoPreco as "fixo") || "fixo",
  destaque: !!s.destaque,
  popular: !!s.popular,
  iconeRegional: s.iconeRegional as string | undefined,
  ncm: (s.ncm as string) || "8413.70.10",
  lc116: (s.lc116 as string) || "14.01",
  cnae:
    (s.cnae as string) ||
    (s.categoria === "eletrica"
      ? "4321-5/00"
      : s.categoria === "hidraulica" || s.categoria === "poco_bomba"
        ? "4322-3/01"
        : s.categoria === "climatizacao"
          ? "4322-3/02"
          : s.categoria === "pintura"
            ? "4330-4/04"
            : s.categoria === "alvenaria"
              ? "4399-1/03"
              : s.categoria === "decks_madeira" || s.categoria === "marcenaria"
                ? "4330-4/02"
                : s.categoria === "materiais_madeira"
                  ? "4744-0/02"
                  : "4330-4/99"),
  cfop: (s.cfop as string) || "5.933",
  issqn: typeof s.issqn === "number" ? s.issqn : 2.0,
  unidade: (s.unidade as string) || "UN",
  garantiaDias: (s.garantiaDias as number) || 90,
  status: (s.status as "ATIVO") || "ATIVO",
  tags: Array.isArray(s.tags) ? (s.tags as string[]) : [],
  materiaisSugeridos: Array.isArray(s.materiaisSugeridos) ? (s.materiaisSugeridos as string[]) : [],
  historicoPrecos: Array.isArray(s.historicoPrecos) ? (s.historicoPrecos as RegistroHistoricoPreco[]) : [],
}));

export const SERVICOS_RESOLVE = SERVICOS_RESOLVE_PADRAO;

/**
 * Carrega a lista de serviços do LocalStorage ou retorna os serviços padrão
 */
export function carregarServicosCatalogo(): ServicoResolve[] {
  if (typeof window === "undefined") return SERVICOS_RESOLVE_PADRAO;
  try {
    const salvo = localStorage.getItem(CHAVE_STORAGE_SERVICOS);
    if (salvo) {
      const parsed = JSON.parse(salvo);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const idsSalvos = new Set(parsed.map((p: ServicoResolve) => p.id));
        const novosNaoPresentes = SERVICOS_RESOLVE_PADRAO.filter((p) => !idsSalvos.has(p.id));
        if (novosNaoPresentes.length > 0) {
          const mesclado = [...parsed, ...novosNaoPresentes];
          salvarServicosCatalogo(mesclado);
          return mesclado;
        }
        return parsed;
      }
    }
  } catch (e) {
    console.warn("Falha ao ler serviços do localStorage:", e);
  }
  return SERVICOS_RESOLVE_PADRAO;
}

/**
 * Salva a lista de serviços e notifica todos os ouvintes internos (Loja Pública, App, ERP)
 */
export function salvarServicosCatalogo(novos: ServicoResolve[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CHAVE_STORAGE_SERVICOS, JSON.stringify(novos));
  } catch (e) {
    console.error("Falha ao salvar serviços no localStorage:", e);
  }
  window.dispatchEvent(new CustomEvent("guimaraes_servicos_alterados", { detail: novos }));
  window.dispatchEvent(new CustomEvent("resolve_servicos_update", { detail: novos }));
}

/**
 * Restaura o catálogo para os serviços padrão homologados de Tangará da Serra
 */
export function restaurarServicosPadrao(): ServicoResolve[] {
  salvarServicosCatalogo(SERVICOS_RESOLVE_PADRAO);
  return SERVICOS_RESOLVE_PADRAO;
}

/**
 * Altera o valor/preço de um serviço específico registrando o histórico de auditoria
 */
export function alterarValorServico(
  id: string,
  novoPreco: number,
  tipoPreco?: "fixo" | "a_partir" | "hora" | "diaria" | "m2",
  responsavel = "Administrador ERP",
  motivo?: string,
): ServicoResolve[] {
  const listaAtual = carregarServicosCatalogo();
  const agora = new Date();
  const dataFormatada =
    agora.toLocaleDateString("pt-BR") +
    " às " +
    agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

  const novos = listaAtual.map((s) => {
    if (s.id !== id) return s;

    const registro: RegistroHistoricoPreco = {
      data: dataFormatada,
      precoAnterior: s.preco,
      novoPreco: Number(novoPreco),
      tipoPrecoAnterior: s.tipoPreco,
      novoTipoPreco: tipoPreco || s.tipoPreco,
      responsavel,
      motivo: motivo || "Ajuste manual de tabela via Backoffice ERP",
    };

    const historico = [registro, ...(s.historicoPrecos || [])].slice(0, 10);

    return {
      ...s,
      preco: Number(novoPreco),
      tipoPreco: tipoPreco || s.tipoPreco,
      atualizadoEm: `Hoje, ${agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`,
      historicoPrecos: historico,
    };
  });

  salvarServicosCatalogo(novos);
  return novos;
}

/**
 * Cria ou edita integralmente um serviço no catálogo
 */
export function salvarOuCriarServico(servico: ServicoResolve): ServicoResolve[] {
  const listaAtual = carregarServicosCatalogo();
  const agoraStr = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const itemFormatado: ServicoResolve = {
    ...servico,
    atualizadoEm: servico.atualizadoEm || `Hoje, ${agoraStr}`,
  };

  const existe = listaAtual.some((s) => s.id === itemFormatado.id);
  let novos: ServicoResolve[];
  if (existe) {
    novos = listaAtual.map((s) => (s.id === itemFormatado.id ? itemFormatado : s));
  } else {
    novos = [itemFormatado, ...listaAtual];
  }
  salvarServicosCatalogo(novos);
  return novos;
}

/**
 * Exclui um serviço do catálogo
 */
export function excluirServicoCatalogo(id: string): ServicoResolve[] {
  const listaAtual = carregarServicosCatalogo();
  const novos = listaAtual.filter((s) => s.id !== id);
  salvarServicosCatalogo(novos);
  return novos;
}

/**
 * Aplica reajuste percentual em lote com registro de histórico
 */
export function reajustarPrecosLote(
  percentual: number,
  categoria?: string,
  responsavel = "Diretoria Comercial",
): ServicoResolve[] {
  const listaAtual = carregarServicosCatalogo();
  const agora = new Date();
  const agoraStr = agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const dataFormatada = `${agora.toLocaleDateString("pt-BR")} às ${agoraStr}`;
  const fator = 1 + percentual / 100;

  const novos = listaAtual.map((s) => {
    if (categoria && categoria !== "TODAS" && s.categoria !== categoria) {
      return s;
    }
    const novoPrecoArredondado = Math.max(1, Math.round(s.preco * fator));
    const registro: RegistroHistoricoPreco = {
      data: dataFormatada,
      precoAnterior: s.preco,
      novoPreco: novoPrecoArredondado,
      tipoPrecoAnterior: s.tipoPreco,
      novoTipoPreco: s.tipoPreco,
      responsavel,
      motivo: `Reajuste em lote de ${percentual > 0 ? "+" : ""}${percentual}% aplicado na categoria ${categoria || "TODAS"}`,
    };

    const historico = [registro, ...(s.historicoPrecos || [])].slice(0, 10);

    return {
      ...s,
      preco: novoPrecoArredondado,
      atualizadoEm: `Hoje, ${agoraStr} (${percentual > 0 ? "+" : ""}${percentual}%)`,
      historicoPrecos: historico,
    };
  });

  salvarServicosCatalogo(novos);
  return novos;
}

/**
 * Simula a decomposição tributária oficial de Tangará da Serra - MT para Mão de Obra
 */
export function decomporTributosMaoDeObra(valorBruto: number, issqnPercent = 2.0) {
  const issqn = Number((valorBruto * (issqnPercent / 100)).toFixed(2));
  const inssEstimado = Number((valorBruto * 0.11).toFixed(2)); // Se retenção 11%
  const pisCofinsCsll = Number((valorBruto * 0.0465).toFixed(2)); // 4.65% federal PJ
  const irrfPj = Number((valorBruto * 0.015).toFixed(2)); // 1.5% IRRF PJ
  const liquidoAproximado = Number((valorBruto - issqn - pisCofinsCsll - irrfPj).toFixed(2));
  const descontoPix = Number((valorBruto * 0.95).toFixed(2));
  const parcelaCartao12x = Number((valorBruto / 12).toFixed(2));

  return {
    valorBruto,
    issqn,
    inssEstimado,
    pisCofinsCsll,
    irrfPj,
    liquidoAproximado,
    descontoPix,
    parcelaCartao12x,
  };
}

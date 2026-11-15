/**
 * catalogoServicosStorage.ts
 * Catálogo Oficial de Serviços & Tabela de Preços do Resolve Casa Nova (ERP Kytto)
 * Gestão completa de Serviços (mão de obra, pacotes, reparos):
 * - Alterar valor / preço unitário
 * - Editar dados fiscais (LC 116, ISSQN 2% Tangará da Serra, CNAE, CFOP 5.933)
 * - Excluir serviço
 * - Cadastrar novos serviços
 * - Reajuste em lote percentual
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
  | "diarias"
  | "outros"
  | "sinapi_obras"
  | "sinapi_materiais";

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
  tags?: string[];
  garantiaDias?: number;
  status?: "ATIVO" | "PAUSADO" | "EM_PROMOCAO";
  atualizadoEm?: string;
}

export const CHAVE_STORAGE_SERVICOS = "casanova_erp_servicos_catalogo_v1";

const ITENS_RAW: Record<string, unknown>[] = [
  // POÇO ARTESIANO, BOMBAS & FILTRAGEM MT
  {
    id: "srv-030",
    categoria: "poco_bomba",
    categoriaNome: "Poço Artesiano & Bombas",
    titulo: "Manutenção e Troca de Bomba Submersa (Palito / Ebara / Schneider)",
    descricao:
      "Diagnóstico completo em poço artesiano ou semi-artesiano em Tangará da Serra. Teste de isolamento de bobina, quadro de comando e substituição de bomba com içamento seguro.",
    incluso: [
      "Medição de corrente/amperagem no painel",
      "Teste de vazão e recalque",
      "Conexões elétricas subaquáticas com fita autofusão",
      "Garantia 90 dias",
    ],
    tempoEstimado: "2h a 4h",
    preco: 380,
    tipoPreco: "a_partir",
    destaque: true,
    popular: true,
  },
  {
    id: "srv-031",
    categoria: "poco_bomba",
    categoriaNome: "Poço Artesiano & Bombas",
    titulo: "Instalação de Filtro Central Anti-Calcário e Retenção de Sedimentos",
    descricao:
      "Tratamento na entrada da rede para eliminar a dureza da água calcária e partículas de areia típicas do solo de Tangará da Serra, protegendo chuveiros, torneiras e máquinas de lavar.",
    incluso: [
      "Instalação com registro de by-pass",
      "Elemento filtrante de polipropileno + carvão ativado",
      "Teste de pressão pós-filtro",
      "Garantia contra entupimentos prematuros",
    ],
    tempoEstimado: "1h 45min",
    preco: 220,
    tipoPreco: "fixo",
    popular: true,
  },
  {
    id: "srv-032",
    categoria: "poco_bomba",
    categoriaNome: "Poço Artesiano & Bombas",
    titulo: "Limpeza e Desinfecção de Caixa d'Água (até 5.000L)",
    descricao:
      "Esgotamento técnico, higienização das paredes com solução sanitizante aprovada, remoção de lodo/terra vermelha e vedação anti-insetos/dengue com tela de proteção.",
    incluso: [
      "Desinfecção bactericida padrão sanitário",
      "Revisão e regulagem da torneira de boia",
      "Emissão de certificado de limpeza semestral",
      "Até 3 caixas no mesmo imóvel",
    ],
    tempoEstimado: "2h",
    preco: 180,
    tipoPreco: "fixo",
    destaque: true,
  },
  {
    id: "srv-033",
    categoria: "poco_bomba",
    categoriaNome: "Poço Artesiano & Bombas",
    titulo: "Instalação de Pressurizador de Água Automático (Rede SAMAE / Caixa)",
    descricao:
      "Fim do banho fraco e torneiras sem pressão em bairros de cota alta em Tangará (Vila Alta, Jardim Europa, Monte Líbano). Instalação de pressurizador silencioso Lorenzetti/Komeco.",
    incluso: [
      "Quadro elétrico com disjuntor exclusivo",
      "Válvula de retenção em latão",
      "Ajuste do fluxostato de acionamento automático",
      "Teste de estanqueidade",
    ],
    tempoEstimado: "1h 30min",
    preco: 195,
    tipoPreco: "fixo",
  },

  // CLIMATIZAÇÃO & AR CONDICIONADO MT (ATÉ 42°C)
  {
    id: "srv-024",
    categoria: "climatizacao",
    categoriaNome: "Climatização & Ar Split",
    titulo: "Higienização Profunda com Bactericida Hospitalar para Ar Split",
    descricao:
      "Limpeza completa de evaporadora e condensadora sem sujar a parede ou piso. Eliminação de ácaros, fungos e cheiro de mofo com bactericida específico para o calor mato-grossense.",
    incluso: [
      "Bolsa coletora de água vedada",
      "Limpeza de filtros, serpentinas e turbina",
      "Desobstrução da mangueira de dreno",
      "Ganho de até 25% na economia de energia",
    ],
    tempoEstimado: "1h 15min",
    preco: 160,
    tipoPreco: "fixo",
    popular: true,
    destaque: true,
  },
  {
    id: "srv-025",
    categoria: "climatizacao",
    categoriaNome: "Climatização & Ar Split",
    titulo: "Instalação Completa de Ar Condicionado Split Inverter (9k a 18k BTUs)",
    descricao:
      "Instalação técnica com tubulação de cobre puro classe A, isolamento térmico duplo, buchas estruturais e vácuo mecânico de 500 microns para máxima durabilidade do compressor.",
    incluso: [
      "Até 3 metros de linha frigorígena de cobre",
      "Suporte galvanizado anti-corrosão para condensadora",
      "Teste estanque com nitrogênio e bomba de vácuo",
      "Garantia estendida da instalação",
    ],
    tempoEstimado: "3h",
    preco: 450,
    tipoPreco: "a_partir",
    popular: true,
  },
  {
    id: "srv-034",
    categoria: "climatizacao",
    categoriaNome: "Climatização & Ar Split",
    titulo: "Instalação de Ar Split Comercial de Alta Capacidade (24k a 36k BTUs / Piso Teto)",
    descricao:
      "Ideal para grandes salas, lojas da Av. Brasil, consultórios e sedes de fazendas. Fixação reforçada em viga/laje, fiação padrão Energisa e teste de ciclo reverso.",
    incluso: [
      "Linha de cobre reforçada",
      "Dreno rígido em PVC tigre",
      "Ligação em disjuntor curva C dedicado",
      "Balanceamento de temperatura",
    ],
    tempoEstimado: "4h",
    preco: 650,
    tipoPreco: "a_partir",
  },
  {
    id: "srv-035",
    categoria: "climatizacao",
    categoriaNome: "Climatização & Ar Split",
    titulo: "Recarga de Gás Refrigerante (R410A / R32) com Teste Eletrônico de Vazamento",
    descricao:
      "Localização eletrônica de microfissuras na tubulação e serpentina, correção de porcas flange e recarga de fluido refrigerante por balança de precisão.",
    incluso: [
      "Detecção ultra-sônica de vazamento",
      "Re-flangeamento técnico com graxa POE",
      "Carga completa por peso nominal de fábrica",
      "Teste de superaquecimento e sub-resfriamento",
    ],
    tempoEstimado: "1h 30min",
    preco: 240,
    tipoPreco: "a_partir",
  },
  {
    id: "srv-036",
    categoria: "climatizacao",
    categoriaNome: "Climatização & Ar Split",
    titulo: "Instalação de Cortina de Ar para Portas Comerciais (Lojas e Farmácias)",
    descricao:
      "Bloqueia a entrada de ar quente e poeira vermelha em lojas da Av. Brasil e Av. Tancredo Neves, mantendo o ambiente climatizado e reduzindo a conta de luz.",
    incluso: [
      "Fixação nivelada com buchas de ancoragem",
      "Instalação de sensor magnético na porta",
      "Ligação elétrica em circuito protegido",
      "Garantia 90 dias",
    ],
    tempoEstimado: "1h 30min",
    preco: 180,
    tipoPreco: "fixo",
  },

  // TELHADOS, CALHAS & PROTEÇÃO ANTI-TEMPORAL DO CERRADO
  {
    id: "srv-037",
    categoria: "telhados_calhas",
    categoriaNome: "Telhados & Calhas",
    titulo: "Limpeza, Desobstrução e Impermeabilização de Calhas e Rufos",
    descricao:
      "Prevenção contra transbordamento e infiltrações graves causadas pelos temporais de primavera/verão em MT. Retirada de terra acumulada, folhas e vedação com PU estrutural.",
    incluso: [
      "Desobstrução de todos os bocais e condutores",
      "Calafetação de emendas com selante PU anti-UV",
      "Aplicação de fita asfáltica aluminizada onde necessário",
      "Teste de escoamento com água",
    ],
    tempoEstimado: "2h a 3h",
    preco: 250,
    tipoPreco: "a_partir",
    destaque: true,
    popular: true,
  },
  {
    id: "srv-038",
    categoria: "telhados_calhas",
    categoriaNome: "Telhados & Calhas",
    titulo: "Substituição de Telhas Quebradas e Reforço Anti-Vento de Cumeeiras",
    descricao:
      "Amarração técnica e fixação de telhas cerâmicas, concreto ou fibrocimento para resistir às rajadas de vento e temporais frequentes em Tangará da Serra.",
    incluso: [
      "Substituição de até 15 telhas danificadas",
      "Emboço e fixação com argamassa polimérica de cumeeiras",
      "Alinhamento das fiadas",
      "Garantia anti-goteiras",
    ],
    tempoEstimado: "2h 30min",
    preco: 290,
    tipoPreco: "a_partir",
  },
  {
    id: "srv-039",
    categoria: "telhados_calhas",
    categoriaNome: "Telhados & Calhas",
    titulo: "Instalação de Manta Térmica Foil Subcobertura (Redução de até 8°C)",
    descricao:
      "Isolamento térmico de alto impacto para diminuir o calor insuportável irradiado pelas telhas no verão mato-grossense e eliminar qualquer risco de vazamento.",
    incluso: [
      "Manta dupla face com malha anti-rasgo",
      "Fixação sob ripas com contra-caibro",
      "Fita adesiva aluminizada em 100% das sobreposições",
      "Orçamento por metro quadrado",
    ],
    tempoEstimado: "Por m²",
    preco: 28,
    tipoPreco: "m2",
  },

  // LAVAGEM PRESSURIZADA & REMOÇÃO DE POEIRA VERMELHA
  {
    id: "srv-040",
    categoria: "limpeza_pressao",
    categoriaNome: "Lavagem VAP Anti-Poeira",
    titulo: "Lavagem Técnica de Fachadas, Muros e Calçadas com VAP Industrial (Poeira Vermelha)",
    descricao:
      "Remoção profunda da impregnação de terra e poeira vermelha em calçadas de pedra miracema, concreto estampado, pisos externos e fachadas residenciais e comerciais de Tangará.",
    incluso: [
      "Lavadora de alta pressão Kärcher de 2.500 PSI com bico turbo",
      "Detergente desincrustante biodegradável",
      "Remoção de lodo e fungos de chuva",
      "Recuperação do tom original das superfícies",
    ],
    tempoEstimado: "Meio período / diária",
    preco: 280,
    tipoPreco: "a_partir",
    popular: true,
    destaque: true,
  },
  {
    id: "srv-041",
    categoria: "limpeza_pressao",
    categoriaNome: "Lavagem VAP Anti-Poeira",
    titulo: "Lavagem Especializada e Descontaminação de Placas Solares Fotovoltaicas",
    descricao:
      "A poeira vermelha de MT cria uma crosta sobre as placas solares que reduz a geração de energia em até 35%. Limpeza com água tratada e vassouras rotativas de cerdas macias.",
    incluso: [
      "Água purificada sem resíduo mineral/calcário",
      "Técnico treinado com cinto de segurança e NR-35",
      "Inspeção visual de conectores e fiação MC4",
      "Aumento imediato na produção de KWh",
    ],
    tempoEstimado: "1h 30min a 3h",
    preco: 190,
    tipoPreco: "a_partir",
    popular: true,
  },
  {
    id: "srv-042",
    categoria: "limpeza_pressao",
    categoriaNome: "Lavagem VAP Anti-Poeira",
    titulo: "Aplicação de Resina Impermeabilizante Anti-Manchas em Tijolo e Pedras",
    descricao:
      "Selamento de muros de tijolo ecológico, calçadas e pedras decorativas para repelir a água da chuva e impedir a penetração da terra vermelha.",
    incluso: [
      "Limpeza prévia com ácido suave neutralizado",
      "Aplicação de 2 demãos de resina acrílica base solvente",
      "Acabamento com brilho molhado ou fosco natural",
      "Proteção de longa duração",
    ],
    tempoEstimado: "Por m²",
    preco: 22,
    tipoPreco: "m2",
  },

  // SEGURANÇA PERIMETRAL, CERCAS ELÉTRICAS & CFTV
  {
    id: "srv-021",
    categoria: "seguranca",
    categoriaNome: "Fechaduras & Portas",
    titulo: "Instalação de Fechadura Digital / Biométrica / Senha",
    descricao:
      "Usinagem precisa na folha da porta, instalação da fechadura eletrônica smart e configuração dos usuários e tags.",
    incluso: [
      "Furação com gabarito profissional",
      "Configuração de senhas e biometrias",
      "Instalação das pilhas e instrução",
      "Garantia 90 dias",
    ],
    tempoEstimado: "1h 30min",
    preco: 190,
    tipoPreco: "fixo",
    destaque: true,
    popular: true,
  },
  {
    id: "srv-043",
    categoria: "seguranca",
    categoriaNome: "Segurança & Cercas Elétricas",
    titulo: "Instalação e Manutenção de Cerca Elétrica (6 Fios / Haste de Alumínio) com Central e Sirene",
    descricao:
      "Proteção perimetral contra invasões com choque pulsativo de alta voltagem não-letal. Ajuste de esticadores, isoladores anti-sol e aterramento dedicado contra descargas em temporais.",
    incluso: [
      "Central de choque com arme/desarme por controle e Wi-Fi",
      "Sirene de alta potência 120dB",
      "Bateria selada no-break para queda de luz",
      "Homologação e placa de advertência ABNT",
    ],
    tempoEstimado: "3h a 6h",
    preco: 390,
    tipoPreco: "a_partir",
    destaque: true,
  },
  {
    id: "srv-044",
    categoria: "seguranca",
    categoriaNome: "Segurança & Câmeras CFTV",
    titulo: "Instalação e Configuração de Câmeras de Segurança Wi-Fi / CFTV HD (Intelbras / Hikvision)",
    descricao:
      "Monitoramento em tempo real no seu celular de qualquer lugar do mundo. Câmeras com visão noturna colorida, detecção de humanos por IA e gravação em nuvem ou cartão micro-SD.",
    incluso: [
      "Fixação em ponto estratégico",
      "Passagem de cabo de rede ou configuração no Wi-Fi 2.4/5GHz",
      "Aplicativo configurado no smartphone do cliente",
      "Ajuste de zonas de alerta",
    ],
    tempoEstimado: "1h 30min",
    preco: 140,
    tipoPreco: "fixo",
    popular: true,
  },
  {
    id: "srv-045",
    categoria: "seguranca",
    categoriaNome: "Segurança & Motores de Portão",
    titulo: "Instalação de Motor de Portão Eletrônico Rápido (Jet Flex / Rossi / PPA 4s)",
    descricao:
      "Abertura do portão em apenas 4 segundos para evitar assaltos e abordagens noturnas ao chegar em casa em Tangará. Instalação mecânica, cremalheiras e ligação elétrica.",
    incluso: [
      "Cremalheiras de nylon de alta durabilidade",
      "2 controles remotos anticlonagem codificados",
      "Configuração de parada suave e antiesmagamento",
      "Garantia mecânica de 1 ano",
    ],
    tempoEstimado: "2h 30min",
    preco: 280,
    tipoPreco: "fixo",
  },
  {
    id: "srv-022",
    categoria: "seguranca",
    categoriaNome: "Fechaduras & Portas",
    titulo: "Troca de Fechadura Convencional, Travas Tetra e Miolo",
    descricao: "Substituição de fechaduras emperradas ou com chave quebrada de portas de entrada, quartos e banheiros.",
    incluso: ["Ajuste da contra-testa", "Lubrificação com grafite seco", "Entrega com cópias de chave"],
    tempoEstimado: "45 min",
    preco: 80,
    tipoPreco: "fixo",
  },
  {
    id: "srv-023",
    categoria: "seguranca",
    categoriaNome: "Fechaduras & Portas",
    titulo: "Regulagem de Portas, Dobradiças e Instalação de Mola Aérea Comercial",
    descricao:
      "Ajuste de portas arrastando no chão, colocação de batedores, travas magnéticas e molas hidráulicas para lojas da Av. Brasil.",
    incluso: [
      "Aplainamento leve da base da porta",
      "Aperto ou troca de dobradiças",
      "Regulagem da força de fechamento",
    ],
    tempoEstimado: "1h",
    preco: 110,
    tipoPreco: "fixo",
  },

  // ELÉTRICA & ILUMINAÇÃO (PADRÃO ENERGISA-MT)
  {
    id: "srv-001",
    categoria: "eletrica",
    categoriaNome: "Elétrica & Iluminação",
    titulo: "Troca e Instalação de Lâmpadas, Plafons e Fitas LED",
    descricao: "Substituição de lâmpadas queimadas, instalação de luminárias, painéis de LED embutidos e fitas de LED.",
    incluso: [
      "Até 5 pontos no mesmo chamado",
      "Teste de tensão com multímetro",
      "Descarte correto das lâmpadas antigas",
    ],
    tempoEstimado: "45 min",
    preco: 60,
    tipoPreco: "fixo",
    popular: true,
    ncm: "9405.11.90",
    lc116: "07.02",
    cnae: "4321-5/00",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "CJ",
    origemTipo: "resolve",
    tags: [
      "troca de lampada",
      "troca de lampadas",
      "trocar lampada",
      "troca de lâmpada",
      "troca de lâmpadas",
      "substituir lampada",
      "lampada led",
      "lampada queimada",
      "lampada",
      "lampadas",
      "iluminacao",
      "spot",
      "plafon",
      "fita led",
      "painel led",
      "luminaria",
      "bocal",
      "soquete",
    ],
  },
  {
    id: "srv-002",
    categoria: "eletrica",
    categoriaNome: "Elétrica & Iluminação",
    titulo: "Instalação de Chuveiro Elétrico + Fiação Segura 220V Energisa-MT",
    descricao:
      "Troca ou instalação completa de chuveiro elétrico convencional ou eletrônico blindado, conferindo bitola de fios (6mm² / 10mm²) e aterramento.",
    incluso: [
      "Conectores de porcelana ou WAGO",
      "Veda rosca técnico",
      "Teste de aquecimento e corrente",
      "Garantia 90 dias",
    ],
    tempoEstimado: "50 min",
    preco: 95,
    tipoPreco: "fixo",
    destaque: true,
    popular: true,
  },
  {
    id: "srv-003",
    categoria: "eletrica",
    categoriaNome: "Elétrica & Iluminação",
    titulo: "Troca de Disjuntores e Adequação de Quadro Elétrico + DPS Anti-Raios",
    descricao:
      "Identificação de sobrecarga, substituição de disjuntores antigos ou desarmando e instalação de Dispositivo Protetor de Surtos (DPS) contra descargas atmosféricas típicas de tempestades em MT.",
    incluso: [
      "Disjuntor bipolar/unipolar DIN",
      "Instalação de DPS classe II",
      "Termografia rápida de conexões",
      "Etiquetagem dos circuitos",
    ],
    tempoEstimado: "1h 30min",
    preco: 140,
    tipoPreco: "a_partir",
    destaque: true,
  },
  {
    id: "srv-004",
    categoria: "eletrica",
    categoriaNome: "Elétrica & Iluminação",
    titulo: "Instalação de Tomadas e Interruptores (Novo Padrão NBR 14136)",
    descricao:
      "Substituição de tomadas antigas, instalação de pontos adicionais 10A/20A 110V ou 220V com acabamento perfeito.",
    incluso: ["Até 4 tomadas/interruptores", "Teste de polaridade e fase", "Placas e módulos de alta qualidade"],
    tempoEstimado: "1h",
    preco: 80,
    tipoPreco: "fixo",
  },
  {
    id: "srv-005",
    categoria: "eletrica",
    categoriaNome: "Elétrica & Iluminação",
    titulo: "Instalação de Ventilador de Teto com Controle de Parede / Remoto",
    descricao:
      "Montagem, balanceamento e ligação elétrica segura de ventilador de teto em laje ou estrutura reforçada de madeira.",
    incluso: [
      "Fixação com buchas estruturais",
      "Ligação na chave de parede ou controle remoto",
      "Balanceamento de pás contra ruído",
    ],
    tempoEstimado: "1h 45min",
    preco: 150,
    tipoPreco: "fixo",
    popular: true,
  },

  // HIDRÁULICA & PADRÃO SAMAE TANGARÁ DA SERRA
  {
    id: "srv-006",
    categoria: "hidraulica",
    categoriaNome: "Hidráulica & Encanador",
    titulo: "Troca de Torneiras, Sifões e Válvulas de Pia",
    descricao:
      "Substituição de torneiras de cozinha, lavatório, tanques, sifões flexíveis ou rígidos e eliminação definitiva de pinga-pinga.",
    incluso: ["Vedação com teflon alta performance", "Ajuste de sifão anti-odor", "Teste de vazão e estanqueidade"],
    tempoEstimado: "45 min",
    preco: 85,
    tipoPreco: "fixo",
    popular: true,
  },
  {
    id: "srv-007",
    categoria: "hidraulica",
    categoriaNome: "Hidráulica & Encanador",
    titulo: "Reparo de Caixa Acoplada e Válvula Hydra (Economia de Água)",
    descricao:
      "Conserto de vaso com vazamento contínuo, troca de torre de entrada, mecanismo de saída ou reparo de válvula Hydra.",
    incluso: [
      "Regulagem de nível de água",
      "Substituição da boia e vedante",
      "Eliminação do desperdício na conta do SAMAE",
    ],
    tempoEstimado: "1h 15min",
    preco: 120,
    tipoPreco: "fixo",
    destaque: true,
  },
  {
    id: "srv-008",
    categoria: "hidraulica",
    categoriaNome: "Hidráulica & Encanador",
    titulo: "Desentupimento Técnico Mecânico de Ralos, Pias e Esgoto",
    descricao: "Desobstrução técnica mecânica com mola rotativa sem quebrar pisos ou danificar louças sanitárias.",
    incluso: [
      "Máquina desentupidora profissional",
      "Limpeza de caixa de gordura ou sifão",
      "Higienização final com desinfetante",
    ],
    tempoEstimado: "1h 30min",
    preco: 160,
    tipoPreco: "a_partir",
  },
  {
    id: "srv-009",
    categoria: "hidraulica",
    categoriaNome: "Hidráulica & Encanador",
    titulo: "Instalação e Conexão de Máquina de Lavar e Lava-Louças",
    descricao:
      "Ligação dos pontos de alimentação de água, escoamento de esgoto com sifão anti-retorno e nivelamento dos pés.",
    incluso: ["Torneira dupla ou niple adaptador", "Mangueira de drenagem fixada", "Teste completo de lavagem e ciclo"],
    tempoEstimado: "1h",
    preco: 95,
    tipoPreco: "fixo",
  },

  // OBRAS PESADAS, REFORMAS & LOJAS COMERCIAIS
  {
    id: "srv-010",
    categoria: "alvenaria",
    categoriaNome: "Obras Pesadas & Reformas",
    titulo: "Assentamento de Porcelanato Retificado e Pisos Cerâmicos",
    descricao:
      "Mão de obra de pedreiro especialista para colocação de porcelanato retificado, régua amadeirada ou piso vinílico com niveladores.",
    incluso: [
      "Nivelamento e espaçadores niveladores",
      "Cortes retos e especiais com riscadeira profissional",
      "Aplicação de rejunte epóxi ou acrílico",
    ],
    tempoEstimado: "Por m² (estimativa 15m²/dia)",
    preco: 55,
    tipoPreco: "m2",
    destaque: true,
  },
  {
    id: "srv-011",
    categoria: "alvenaria",
    categoriaNome: "Obras Pesadas & Reformas",
    titulo: "Reforma Completa de Banheiro Residencial / Comercial",
    descricao:
      "Transformação do piso ao teto: demolição, impermeabilização de box, nova hidráulica, piso, louças e iluminação.",
    incluso: [
      "Equipe com pedreiro mestre e encanador",
      "Descarte e caçamba de entulho",
      "Garantia estrutural de 1 ano",
    ],
    tempoEstimado: "5 a 8 dias úteis",
    preco: 2400,
    tipoPreco: "a_partir",
  },
  {
    id: "srv-012",
    categoria: "alvenaria",
    categoriaNome: "Obras Pesadas & Reformas",
    titulo: "Paredes e Forros em Drywall (Gesso Acartonado) e Divisórias Comerciais",
    descricao:
      "Divisórias acústicas para escritórios, fechamentos de ambientes residenciais ou rebaixamento de forro com tabica para iluminação embutida.",
    incluso: [
      "Estrutura de aço galvanizado FVS",
      "Placas ST ou RU (resistentes à umidade)",
      "Tratamento de juntas com fita e massa",
    ],
    tempoEstimado: "Por m²",
    preco: 75,
    tipoPreco: "m2",
  },
  {
    id: "srv-013",
    categoria: "alvenaria",
    categoriaNome: "Obras Pesadas & Reformas",
    titulo: "Demolição, Quebra-Quebra, Abertura de Vãos e Caçamba de Entulho",
    descricao:
      "Remoção de paredes não-estruturais, retirada de azulejos antigos e abertura de vãos para portas e janelas.",
    incluso: [
      "Isolamento com lona contra poeira",
      "Armazenamento em sacos de ráfia",
      "Equipe experiente com EPI e segurança",
    ],
    tempoEstimado: "Diária de equipe",
    preco: 450,
    tipoPreco: "diaria",
  },

  // PINTURA PROFISSIONAL & TEXTURAS TÉRMICAS
  {
    id: "srv-014",
    categoria: "pintura",
    categoriaNome: "Pintura Profissional",
    titulo: "Pintura Residencial Completa de Cômodo (Teto + Paredes)",
    descricao:
      "Lixamento técnico, correção de imperfeições com massa corrida e aplicação de 2 a 3 demãos de tinta látex acrílica lavável Suvinil/Coral.",
    incluso: [
      "Proteção de pisos e rodapés com fita crepe e lona plástica",
      "Emassamento de furos e fissuras",
      "Limpeza impecável ao finalizar",
    ],
    tempoEstimado: "1 dia útil",
    preco: 380,
    tipoPreco: "fixo",
    popular: true,
  },
  {
    id: "srv-015",
    categoria: "pintura",
    categoriaNome: "Pintura Profissional",
    titulo: "Aplicação de Textura Projetada, Grafiato e Efeito Cimento Queimado",
    descricao:
      "Acabamentos sofisticados para fachadas, muros ou paredes de destaque com produtos impermeabilizantes de alta durabilidade contra sol e chuva de MT.",
    incluso: [
      "Fundo preparador de paredes",
      "Aplicação com desempenadeira de aço",
      "Resistência máxima contra intempéries",
    ],
    tempoEstimado: "Por m²",
    preco: 38,
    tipoPreco: "m2",
  },
  {
    id: "srv-016",
    categoria: "pintura",
    categoriaNome: "Pintura Profissional",
    titulo: "Pintura de Grades, Portões e Esquadrias Metálicas Anti-Ferrugem",
    descricao:
      "Tratamento antiferrugem com lixa de ferro e aplicação de esmalte sintético com pistola ou rolo especial.",
    incluso: [
      "Remoção de tinta descascada",
      "Zarcão ou convertedor de ferrugem",
      "Acabamento brilhante, acetinado ou fosco",
    ],
    tempoEstimado: "1 a 2 dias",
    preco: 290,
    tipoPreco: "a_partir",
  },

  // MONTAGEM & INSTALAÇÕES GERAIS
  {
    id: "srv-017",
    categoria: "montagem",
    categoriaNome: "Montagem & Marcenaria",
    titulo: "Instalação de Suporte de TV em Parede ou Painel (até 85 polegadas)",
    descricao:
      "Fixação nivelada com laser, buchas especiais para alvenaria ou drywall e organização dos cabos de vídeo e energia.",
    incluso: [
      "Nivelamento milimétrico a laser",
      "Buchas Fischer SX ou UX de alta carga",
      "Configuração e teste de estabilidade",
    ],
    tempoEstimado: "45 min",
    preco: 95,
    tipoPreco: "fixo",
    popular: true,
  },
  {
    id: "srv-018",
    categoria: "montagem",
    categoriaNome: "Montagem & Marcenaria",
    titulo: "Montagem e Desmontagem de Guarda-Roupas e Armários Modulados",
    descricao:
      "Montagem de móveis comprados na internet ou desmontagem e remontagem para mudanças residenciais em Tangará da Serra.",
    incluso: [
      "Montador profissional com parafusadeiras",
      "Regulagem de dobradiças e corrediças de gavetas",
      "Fixação anti-tombamento",
    ],
    tempoEstimado: "2h a 4h",
    preco: 180,
    tipoPreco: "a_partir",
  },
  {
    id: "srv-019",
    categoria: "montagem",
    categoriaNome: "Montagem & Marcenaria",
    titulo: "Instalação de Cortinas, Persianas, Quadros e Espelhos Grandes",
    descricao:
      "Instalação de varões simples e duplos, trilhos suíços, persianas horizontais/verticais e espelhos bisotados pesados com segurança.",
    incluso: ["Até 3 itens no mesmo atendimento", "Buchas de ancoragem seguras", "Alinhamento com nível laser"],
    tempoEstimado: "1h",
    preco: 110,
    tipoPreco: "fixo",
  },
  {
    id: "srv-020",
    categoria: "montagem",
    categoriaNome: "Montagem & Marcenaria",
    titulo: "Instalação de Varal de Teto com Manivela ou Parede Reforçado",
    descricao:
      "Fixação de varal em laje ou teto de gesso com estrutura reforçada e passagem de cordas resistentes de polipropileno.",
    incluso: ["Carretilhas e buchas inclusas", "Corda trançada de alta resistência", "Teste com carga de roupas"],
    tempoEstimado: "1h",
    preco: 100,
    tipoPreco: "fixo",
  },

  // DIÁRIAS COMPLETAS DE MARIDO DE ALUGUEL
  {
    id: "srv-026",
    categoria: "diarias",
    categoriaNome: "Diárias de Marido de Aluguel",
    titulo: "Meia Diária Marido de Aluguel (4 Horas de Reparos Ilimitados)",
    descricao:
      "Você faz uma lista de tudo o que precisa ser consertado ou instalado e o profissional realiza sem limite de tarefas no período de 4 horas.",
    incluso: [
      "4 horas corridas de trabalho técnico",
      "Ferramental completo profissional",
      "Elétrica, hidráulica, montagens e pequenos reparos",
      "Garantia 90 dias",
    ],
    tempoEstimado: "4 horas (manhã ou tarde)",
    preco: 220,
    tipoPreco: "diaria",
    destaque: true,
    popular: true,
  },
  {
    id: "srv-027",
    categoria: "diarias",
    categoriaNome: "Diárias de Marido de Aluguel",
    titulo: "Diária Completa Marido de Aluguel (8 Horas de Reparos Ilimitados)",
    descricao:
      "Dia inteiro de manutenção total para colocar sua casa, apartamento ou loja em ordem perfeita com atendimento prioritário em Tangará.",
    incluso: [
      "8 horas de trabalho técnico especializado",
      "Revisão geral do imóvel",
      "Solução da lista completa do cliente",
      "Relatório de conformidade entregue",
    ],
    tempoEstimado: "8 horas (dia inteiro)",
    preco: 380,
    tipoPreco: "diaria",
    destaque: true,
  },
  // SERVIÇO SOB MEDIDA / OUTROS
  {
    id: "srv-outros-medida",
    categoria: "outros",
    categoriaNome: "Outros / Sob Medida",
    titulo: "Outros Serviços Sob Medida (Descreva seu Reparo ou Obra)",
    descricao:
      "Não encontrou exatamente o que procura? Realizamos qualquer tipo de reparo residencial, comercial ou predial em Tangará da Serra. Descreva sua necessidade e receba visita técnica e orçamento detalhado sem compromisso!",
    incluso: [
      "Visita técnica diagnóstica em até 25 minutos em Tangará da Serra",
      "Orçamento discriminado de mão de obra e insumos oficiais",
      "Termo formal de garantia 90 dias com laudo assinado",
      "Emissão de NFS-e Tangará da Serra (LC 116 Subitem 07.05)",
    ],
    tempoEstimado: "Imediato ou Agendado",
    preco: 80,
    tipoPreco: "a_partir",
    destaque: true,
    popular: true,
    ncm: "9999.99.99",
    lc116: "07.05",
    cnae: "4330-4/99",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    origemTipo: "outros",
    tags: [
      "outros",
      "outro",
      "sob medida",
      "qualquer servico",
      "personalizado",
      "reparo geral",
      "marido de aluguel",
      "obra",
      "reforma",
      "conserto",
      "orcamento",
      "visita tecnica",
      "nao encontrei",
      "troca",
      "instalacao",
    ],
  },
];

export const SERVICOS_RESOLVE_PADRAO: ServicoResolve[] = ITENS_RAW.map(
  (s: Record<string, unknown>): ServicoResolve => ({
    ...s,
    lc116:
      s.lc116 ||
      ((s.categoria as string) === "eletrica"
        ? "14.01"
        : (s.categoria as string) === "hidraulica"
          ? "14.02"
          : (s.categoria as string) === "climatizacao"
            ? "14.01"
            : (s.categoria as string) === "poco_bomba"
              ? "14.01"
              : (s.categoria as string) === "pintura"
                ? "07.05"
                : (s.categoria as string) === "alvenaria"
                  ? "07.02"
                  : (s.categoria as string) === "limpeza_pressao"
                    ? "07.10"
                    : (s.categoria as string) === "seguranca"
                      ? "11.02"
                      : "14.01"),
    cnae:
      s.cnae ||
      ((s.categoria as string) === "eletrica"
        ? "4321-5/00"
        : (s.categoria as string) === "hidraulica"
          ? "4322-3/01"
          : (s.categoria as string) === "climatizacao"
            ? "4322-3/02"
            : (s.categoria as string) === "pintura"
              ? "4330-4/04"
              : (s.categoria as string) === "alvenaria"
                ? "4399-1/03"
                : "4330-4/99"),
    cfop: (s.cfop as string) || "5.933",
    issqn: typeof s.issqn === "number" ? s.issqn : 2.0,
    unidade: (s.unidade as string) || "UN",
    garantiaDias: (s.garantiaDias as number) || 90,
    status: (s.status as "ATIVO") || "ATIVO",
  }),
);

// Export alias for backwards-compatibility
export const SERVICOS_RESOLVE = SERVICOS_RESOLVE_PADRAO;

/**
 * Carrega a lista de serviços do LocalStorage ou retorna os 47 padrões
 */
export function carregarServicosCatalogo(): ServicoResolve[] {
  if (typeof window === "undefined") return SERVICOS_RESOLVE_PADRAO;
  try {
    const salvo = localStorage.getItem(CHAVE_STORAGE_SERVICOS);
    if (salvo) {
      const parsed = JSON.parse(salvo);
      if (Array.isArray(parsed) && parsed.length > 0) {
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
  // Sincronização por evento interno entre sistemas conforme diretriz do projeto
  window.dispatchEvent(new CustomEvent("casanova_servicos_alterados", { detail: novos }));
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
 * Altera o valor/preço de um serviço específico
 */
export function alterarValorServico(
  id: string,
  novoPreco: number,
  tipoPreco?: "fixo" | "a_partir" | "hora" | "diaria" | "m2",
): ServicoResolve[] {
  const listaAtual = carregarServicosCatalogo();
  const agoraStr = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const novos = listaAtual.map((s) => {
    if (s.id !== id) return s;
    return {
      ...s,
      preco: Number(novoPreco),
      tipoPreco: tipoPreco || s.tipoPreco,
      atualizadoEm: `Hoje, ${agoraStr}`,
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
 * Aplica reajuste percentual em lote (ex: +10% para cobrir dissídio ou reajuste anual)
 */
export function reajustarPrecosLote(percentual: number, categoria?: string): ServicoResolve[] {
  const listaAtual = carregarServicosCatalogo();
  const agoraStr = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const fator = 1 + percentual / 100;

  const novos = listaAtual.map((s) => {
    if (categoria && categoria !== "TODAS" && s.categoria !== categoria) {
      return s;
    }
    const novoPrecoArredondado = Math.round(s.preco * fator);
    return {
      ...s,
      preco: Math.max(1, novoPrecoArredondado),
      atualizadoEm: `Hoje, ${agoraStr} (Reajuste ${percentual > 0 ? "+" : ""}${percentual}%)`,
    };
  });
  salvarServicosCatalogo(novos);
  return novos;
}

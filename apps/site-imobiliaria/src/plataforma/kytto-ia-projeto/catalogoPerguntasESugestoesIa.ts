import type { PerguntaKyttoIa, SugestaoInovacaoLuxo } from "./tiposKyttoIaPerguntas";

export const PERGUNTAS_PADRAO_KYTTO_IA: PerguntaKyttoIa[] = [
  {
    id: "perg-laje-estrutura",
    categoria: "ESTRUTURAL_LAJE",
    faseNome: "4. Estrutura de Concreto Armado & Cobertura",
    titulo: "Definição de Laje Estrutural vs Sem Laje (Forro de Gesso/PVC)",
    perguntaTexto:
      "A análise das pranchas e arquivos do projeto não identificou com clareza se a edificação será lajeada ou executada diretamente com estrutura de cobertura e forro. A casa terá laje de concreto ou será sem laje?",
    justificativaIa:
      "A presença de laje impacta diretamente na carga das vigas baldrame, volume de concreto usinado fck 25 MPa, armadura de aço CA-50, vigotas treliçadas e impermeabilização, além do conforto térmico essencial no clima quente de Mato Grosso.",
    opcoes: [
      {
        id: "laje-pre-moldada",
        rotulo: "🏠 Com Laje Pré-Moldada Treliçada + Capa de Concreto",
        descricaoDetalhada:
          "Laje pré-moldada treliçada H12 com lajotas cerâmicas/EPS, capa de concreto usinado fck 25 MPa (espessura 5 cm), malha pop soldada e impermeabilização asfáltica. Proporciona excelente isolamento térmico e acústico.",
        impactoCentavos: 1845000,
        impactoTexto: "+ R$ 18.450,00 (Vigotas, concreto fck 25, escoramento e armadura)",
        padrao: "padrao",
        modificaItens: {
          etapaFiltro: "ESTRUTURA",
          adicionarSeComLaje: true,
        },
      },
      {
        id: "sem-laje-forro-gesso",
        rotulo: "🏡 Sem Laje (Forro de Gesso Drywall / PVC Estruturado)",
        descricaoDetalhada:
          "Estrutura de telhado apoiada diretamente nas cintas de amarração superiores, sem laje de concreto. O teto receberá rebaixamento em forro de gesso acartonado estruturado (drywall FVS) com isolamento em lã de vidro.",
        impactoCentavos: -1120000,
        impactoTexto: "Economia de R$ 11.200,00 na fase de estrutura e concreto",
        padrao: "economico",
        modificaItens: {
          etapaFiltro: "ESTRUTURA",
          removerSeSemLaje: true,
        },
      },
      {
        id: "laje-macica-impermeabilizada",
        rotulo: "✨ Laje Maciça Impermeabilizada com Rooftop / Terraço Gourmet",
        descricaoDetalhada:
          "Laje maciça em concreto armado fck 30 MPa com impermeabilização dupla em manta asfáltica 4mm poliéster e proteção mecânica. Projetada para suportar carga viva de terraço gourmet transitável ou futura ampliação.",
        impactoCentavos: 2890000,
        impactoTexto: "+ R$ 28.900,00 (Estrutura reforçada de alta capacidade de carga)",
        padrao: "premium",
        modificaItens: {
          etapaFiltro: "ESTRUTURA",
          adicionarSeComLaje: true,
          padraoAlvo: "premium",
        },
      },
    ],
    respondida: false,
  },
  {
    id: "perg-marcas-hidraulica",
    categoria: "INSTALACOES_HIDRAULICAS",
    faseNome: "7. Instalações Hidrossanitárias & Gás",
    titulo: "Homologação de Marcas de Tubos, Conexões e Registros Hidráulicos",
    perguntaTexto:
      "Para as tubulações embutidas de água fria (PVC soldável), água quente (PPR termofusão) e esgoto sanitário reforçado, qual marca de fabricantes você deseja especificar para a sua obra?",
    justificativaIa:
      "Tubulações embutidas em paredes e contrapisos são itens críticos (Curva ABC). Marcas líderes garantem estanqueidade absoluta e menor risco de patologias pós-obra.",
    opcoes: [
      {
        id: "hidr-tigre",
        rotulo: "💎 Tigre (Linha Premium / Liderança Nacional)",
        marcaPrincipal: "Tigre",
        descricaoDetalhada:
          "Tubos e conexões Tigre linha completa. Tubulação de água quente Aquaterm CPVC/PPR e registros de gaveta e pressão em latão forjado. Garantia de 50 anos do fabricante.",
        impactoCentavos: 384000,
        impactoTexto: "+ R$ 3.840,00 no lote hidráulico (Marca referência máxima de engenharia)",
        padrao: "premium",
        modificaItens: {
          etapaFiltro: "HIDRAULICA",
          marcaAlvo: "Tigre",
        },
      },
      {
        id: "hidr-amanco",
        rotulo: "⭐ Amanco Wavin (Padrão Intermediário de Alto Desempenho)",
        marcaPrincipal: "Amanco Wavin",
        descricaoDetalhada:
          "Tubulações Amanco Wavin com anel de vedação elastomérica nos tubos de esgoto e linha Super CPVC. Excelente custo-benefício e conformidade total com NBR 5626 e NBR 8160.",
        impactoCentavos: 195000,
        impactoTexto: "+ R$ 1.950,00 (Ótima relação custo-benefício e resistência)",
        padrao: "padrao",
        modificaItens: {
          etapaFiltro: "HIDRAULICA",
          marcaAlvo: "Amanco",
        },
      },
      {
        id: "hidr-krona",
        rotulo: "💰 Krona / Plastilit (Linha Econômica Certificada PBQP-H)",
        marcaPrincipal: "Krona",
        descricaoDetalhada:
          "Tubos e conexões de primeira linha econômica com certificação PBQP-H e selo de conformidade ABNT. Ideal para otimização orçamentária rigorosa.",
        impactoCentavos: -240000,
        impactoTexto: "Economia de R$ 2.400,00 no lote total de tubos e conexões",
        padrao: "economico",
        modificaItens: {
          etapaFiltro: "HIDRAULICA",
          marcaAlvo: "Krona",
        },
      },
    ],
    respondida: false,
  },
  {
    id: "perg-eletrica-disjuntores",
    categoria: "INSTALACOES_ELETRICAS",
    faseNome: "8. Instalações Elétricas & Telecom",
    titulo: "Padrão de Disjuntores, Fiação e Proteção Elétrica",
    perguntaTexto:
      "Qual o padrão de especificação desejado para o quadro de distribuição geral, disjuntores termomagnéticos, protetores de surto (DPS), DR (diferencial residual) e cabeamento elétrico?",
    justificativaIa:
      "A proteção contra surtos elétricos e choques atende à norma NR-10 e NBR 5410, protegendo eletrodomésticos sensíveis e sistemas de ar-condicionado comuns em MT.",
    opcoes: [
      {
        id: "elet-schneider",
        rotulo: "⚡ Schneider Electric / Prysmian (Linha Premium Européia)",
        marcaPrincipal: "Schneider Electric",
        descricaoDetalhada:
          "Quadro de distribuição modular Acti9 da Schneider Electric, disjuntores de alta capacidade de interrupção 6kA, DPS classe II e cabos antichama Superastic Prysmian 750V 100% cobre eletrolítico.",
        impactoCentavos: 420000,
        impactoTexto: "+ R$ 4.200,00 (Máxima confiabilidade e proteção elétrica total)",
        padrao: "premium",
        modificaItens: {
          etapaFiltro: "ELETRICA",
          marcaAlvo: "Schneider Electric",
        },
      },
      {
        id: "elet-steck-sil",
        rotulo: "🔌 Steck / Sil Fios (Padrão Construtora Homologado)",
        marcaPrincipal: "Steck",
        descricaoDetalhada:
          "Disjuntores DIN e DR da marca Steck, caixas de passagem e barramentos certificados ABNT, com condutores elétricos de primeira linha Sil Cabos.",
        impactoCentavos: 0,
        impactoTexto: "Sem alteração no orçamento padrão",
        padrao: "padrao",
        modificaItens: {
          etapaFiltro: "ELETRICA",
          marcaAlvo: "Steck",
        },
      },
      {
        id: "elet-automacao-smart",
        rotulo: "💡 Sistema Completo com Infraestrutura para Automação Smart Home",
        marcaPrincipal: "Schneider / Legrand",
        descricaoDetalhada:
          "Quadro ampliado com barramentos para relés Wi-Fi/Zigbee, cabeamento de dados Cat6 blindado para todos os cômodos e tubulação dedicada para sonorização e automação de cortinas.",
        impactoCentavos: 980000,
        impactoTexto: "+ R$ 9.800,00 (Pronta para casa conectada e inteligente)",
        padrao: "premium",
        modificaItens: {
          etapaFiltro: "ELETRICA",
          marcaAlvo: "Schneider Electric",
        },
      },
    ],
    respondida: false,
  },
  {
    id: "perg-loucas-metais",
    categoria: "LOUCAS_METAIS",
    faseNome: "12. Louças, Metais & Acessórios",
    titulo: "Padrão de Louças Sanitárias e Metais para Banheiros e Cozinha",
    perguntaTexto:
      "Para os banheiros, lavabos e área gourmet, qual a linha de design e marcas de cubas, bacias sanitárias e torneiras/misturadores devemos homologar?",
    justificativaIa:
      "Louças e metais são o cartão de visitas dos ambientes molhados e influenciam fortemente a percepção de luxo e sofisticação da entrega da construtora.",
    opcoes: [
      {
        id: "metais-deca-docol-luxo",
        rotulo: "✨ Deca / Docol Linha Luxo (Acabamentos Monobloco e Grafite/Preto Fosco)",
        marcaPrincipal: "Deca / Docol",
        descricaoDetalhada:
          "Misturadores monocomando em latão escovado (preto fosco ou grafite), bacias sanitárias monobloco com assento slow-close, duchas higiênicas com registro cerâmico e cubas de apoio em porcelana vitrificada nobre.",
        impactoCentavos: 790000,
        impactoTexto: "+ R$ 7.900,00 (Design moderno contemporâneo de alto luxo)",
        padrao: "premium",
        modificaItens: {
          etapaFiltro: "LOUCAS_METAIS",
          marcaAlvo: "Deca",
        },
      },
      {
        id: "metais-deca-standard",
        rotulo: "⭐ Deca / Docol Linha Standard (Torneiras 1/4 de Volta Cromadas)",
        marcaPrincipal: "Deca",
        descricaoDetalhada:
          "Torneiras bico arejador 1/4 de volta cromadas, bacias acopladas duplo fluxo 3/6 litros com economia de água e cubas de embutir ovais clássicas.",
        impactoCentavos: 0,
        impactoTexto: "Padrão tradicional da construtora",
        padrao: "padrao",
        modificaItens: {
          etapaFiltro: "LOUCAS_METAIS",
          marcaAlvo: "Docol",
        },
      },
      {
        id: "metais-celite-lorenzetti",
        rotulo: "💰 Celite / Lorenzetti (Linha Custo-Benefício)",
        marcaPrincipal: "Celite",
        descricaoDetalhada:
          "Bacias sanitárias e lavatórios de coluna Celite/Incepa e torneiras de ABS cromado Lorenzetti de alta durabilidade e baixo custo de reposição.",
        impactoCentavos: -260000,
        impactoTexto: "Economia de R$ 2.600,00 no kit de louças e metais",
        padrao: "economico",
        modificaItens: {
          etapaFiltro: "LOUCAS_METAIS",
          marcaAlvo: "Celite",
        },
      },
    ],
    respondida: false,
  },
  {
    id: "perg-pisos-porcelanatos",
    categoria: "PISOS_PORCELANATOS",
    faseNome: "11. Pisos, Porcelanatos & Rodapés",
    titulo: "Formato e Marcas de Porcelanatos para Áreas Sociais e Íntimas",
    perguntaTexto:
      "Qual o padrão dimensional e marcas de revestimento cerâmico / porcelanato você deseja especificar para a sala, cozinha, varanda e quartos?",
    justificativaIa:
      "Porcelanatos em grandes formatos reduzem o número de juntas de assentamento, ampliam visualmente o espaço e aumentam o valor de avaliação bancária e de mercado.",
    opcoes: [
      {
        id: "piso-portobello-grandes-formatos",
        rotulo: "🏆 Portobello / Portinari Grandes Formatos 120x120cm Retificado",
        marcaPrincipal: "Portobello",
        descricaoDetalhada:
          "Porcelanato esmaltado acetinado ou polido 120x120cm retificado, junta mínima de 1.5mm com rejunte epóxi impermeável e rodapé embutido invertido. Estética sofisticada e contínua.",
        impactoCentavos: 1260000,
        impactoTexto: "+ R$ 12.600,00 (Grandes formatos nobres de grife)",
        padrao: "premium",
        modificaItens: {
          etapaFiltro: "PISOS",
          marcaAlvo: "Portobello",
        },
      },
      {
        id: "piso-eliane-biancogres-84",
        rotulo: "⭐ Eliane / Biancogres Padrão Médio 84x84cm Retificado",
        marcaPrincipal: "Eliane",
        descricaoDetalhada:
          "Porcelanatos retificados 84x84cm acetinados de alta resistência a riscos (PEI 4/5), rodapés sobrepostos de 10cm em poliestireno Santa Luzia.",
        impactoCentavos: 0,
        impactoTexto: "Padrão de mercado com excelente acabamento",
        padrao: "padrao",
        modificaItens: {
          etapaFiltro: "PISOS",
          marcaAlvo: "Eliane",
        },
      },
      {
        id: "piso-delta-incefra-60",
        rotulo: "💰 Delta / Incefra Custo-Benefício 60x60cm Retificado",
        marcaPrincipal: "Delta",
        descricaoDetalhada:
          "Pisos retificados 60x60cm de fabricação nacional certificada, excelente durabilidade com custo unitário reduzido por metro quadrado.",
        impactoCentavos: -480000,
        impactoTexto: "Economia de R$ 4.800,00 no piso e revestimento geral",
        padrao: "economico",
        modificaItens: {
          etapaFiltro: "PISOS",
          marcaAlvo: "Delta",
        },
      },
    ],
    respondida: false,
  },
  {
    id: "perg-pintura-acabamento",
    categoria: "PINTURA_FACHADA",
    faseNome: "14. Pintura, Texturas & Efeitos",
    titulo: "Nível de Acabamento e Marca de Tintas para Paredes e Fachada",
    perguntaTexto:
      "Qual o padrão de tintas, texturas decorativas e acabamento de superfícies internas e externas devemos adotar?",
    justificativaIa:
      "A pintura de alta resistência com polímeros acrílicos e proteção anti-mofo resiste à intensa radiação solar e variações térmicas do cerrado mato-grossense.",
    opcoes: [
      {
        id: "tintas-suvinil-luxo",
        rotulo: "🎨 Suvinil Toque de Seda / Efeito Cimento Queimado + Textura Projetada Fachada",
        marcaPrincipal: "Suvinil",
        descricaoDetalhada:
          "Massa corrida acrílica, fundo preparador de paredes, tinta acrílica acetinada Suvinil Toque de Seda nas áreas nobres internas e textura acrílica projetada hidrorrepelente na fachada com 5 anos de garantia.",
        impactoCentavos: 340000,
        impactoTexto: "+ R$ 3.400,00 (Toque aveludado requintado e fachada blindada)",
        padrao: "premium",
        modificaItens: {
          etapaFiltro: "PINTURA",
          marcaAlvo: "Suvinil",
        },
      },
      {
        id: "tintas-coral-standard",
        rotulo: "🖌️ Coral Rende Muito / Acrílico Fosco Lavável",
        marcaPrincipal: "Coral",
        descricaoDetalhada:
          "Tinta acrílica fosca Coral Rende Muito com excelente cobertura, odor suave e facilidade de limpeza em caso de manutenção periódica.",
        impactoCentavos: 0,
        impactoTexto: "Padrão de mercado balanceado",
        padrao: "padrao",
        modificaItens: {
          etapaFiltro: "PINTURA",
          marcaAlvo: "Coral",
        },
      },
      {
        id: "tintas-glasurit-economica",
        rotulo: "💰 Glasurit / Sherwin-Williams Econômica",
        marcaPrincipal: "Glasurit",
        descricaoDetalhada:
          "Linha látex PVA interna e acrílico standard externo, ideal para projetos de entrada que buscam máxima economia com garantia de cobertura.",
        impactoCentavos: -180000,
        impactoTexto: "Economia de R$ 1.800,00 no fornecimento de tintas",
        padrao: "economico",
        modificaItens: {
          etapaFiltro: "PINTURA",
          marcaAlvo: "Glasurit",
        },
      },
    ],
    respondida: false,
  },
];

export const SUGESTOES_INOVACAO_LUXO_KYTTO_IA: SugestaoInovacaoLuxo[] = [
  {
    id: "sug-automacao-iot",
    titulo: "Automação Residencial Smart Home & IoT Integrada",
    categoria: "AUTOMACAO_IOT",
    etapaChave: "ELETRICA",
    etapaNome: "8. Instalações Elétricas & Telecom",
    descricao:
      "Central de automação Zigbee/Wi-Fi com interruptores touch screen em vidro temperado, módulos de dimerização de iluminação, controle de ar-condicionado por infravermelho e integração com comando de voz (Alexa e Google Home).",
    porQueValeAPena:
      "Tendência obrigatória em residências contemporâneas. Permite programar cenários de 'Boas-Vindas', 'Cinema' e 'Festa', além de desligamento geral de luzes e aparelhos ao sair.",
    valorizacaoEstimada: "+12% a +16% no valor percebido de venda do imóvel",
    marcasSugeridas: ["Tuya Smart", "Sonoff Pro", "Legrand Arteor", "Intelbras Izy"],
    materiaisCentavos: 780000,
    servicosCentavos: 350000,
    freteEstimadoCentavos: 18000,
    totalCentavos: 1148000,
    adicionada: false,
    rejeitada: false,
  },
  {
    id: "sug-energia-solar-wallbox",
    titulo: "Usina Solar Fotovoltaica com Inversor Híbrido & Carregador Wallbox Veicular",
    categoria: "ENERGIA_SUSTENTAVEL",
    etapaChave: "ELETRICA",
    etapaNome: "8. Instalações Elétricas & Telecom",
    descricao:
      "Sistema de geração fotovoltaica on-grid com módulos monocristalinos Tier-1 (geração estimada de 850 kWh/mês no sol de Tangará da Serra/MT) e ponto de recarga rápida para veículos elétricos/híbridos (Wallbox 7.4 kW) na garagem.",
    porQueValeAPena:
      "Reduz a conta de energia em até 95%, compensando amplamente o investimento em menos de 3 anos e tornando o imóvel altamente atrativo e ecológico.",
    valorizacaoEstimada: "+18% a +25% de atratividade de compra",
    marcasSugeridas: ["WEG Solar", "Growatt", "BYD", "Canadian Solar"],
    materiaisCentavos: 2150000,
    servicosCentavos: 480000,
    freteEstimadoCentavos: 42000,
    totalCentavos: 2672000,
    adicionada: false,
    rejeitada: false,
  },
  {
    id: "sug-esquadrias-pretas-acusticas",
    titulo: "Esquadrias de Alumínio Linha Gold Preto Fosco com Vidro Laminado Acústico",
    categoria: "ESQUADRIAS_ACUSTICA",
    etapaChave: "ESQUADRIAS",
    etapaNome: "13. Esquadrias, Portas & Vidros",
    descricao:
      "Portas-balcão de 3 e 4 folhas de correr embutidas no piso nivelado, perfis de alumínio anodizado preto fosco acetinado e vidros duplos laminados acústicos refletivos Habitat (bloqueio de 70% do calor e 32 dB de ruído externo).",
    porQueValeAPena:
      "Estética moderna de revista de arquitetura que integra totalmente a sala ao espaço gourmet e piscina, mantendo a casa fresca e silenciosa.",
    valorizacaoEstimada: "+15% no valor de revenda imediata",
    marcasSugeridas: ["Alcoa / Linha Gold", "Suprema", "Cebrace Habitat", "Guardian"],
    materiaisCentavos: 1680000,
    servicosCentavos: 520000,
    freteEstimadoCentavos: 65000,
    totalCentavos: 2265000,
    adicionada: false,
    rejeitada: false,
  },
  {
    id: "sug-fechadura-facial-biometria",
    titulo: "Fechadura Digital Biométrica com Reconhecimento Facial 3D & Câmera",
    categoria: "SEGURANCA_SMART",
    etapaChave: "ESQUADRIAS",
    etapaNome: "13. Esquadrias, Portas & Vidros",
    descricao:
      "Fechadura de embutir com reconhecimento facial por inteligência artificial em infravermelho 3D (não abre com fotos), leitor biométrico ultrasônico, teclado touchscreen, cartão RFID e câmera com intercomunicador no smartphone.",
    porQueValeAPena:
      "Elimina chaves convencionais, permite criar senhas temporárias para diaristas e prestadores de serviço com log de acessos em tempo real.",
    valorizacaoEstimada: "Item de alta tecnologia com apelo visual imediato na porta de entrada",
    marcasSugeridas: ["Intelbras FR 600", "Yale YMC 420", "Samsung Smart Doorlock", "Papiz"],
    materiaisCentavos: 298000,
    servicosCentavos: 85000,
    freteEstimadoCentavos: 12000,
    totalCentavos: 395000,
    adicionada: false,
    rejeitada: false,
  },
  {
    id: "sug-iluminacao-linear-led",
    titulo: "Iluminação Linear LED Indireta & Efeito Wall Washer com Sancas Invertidas",
    categoria: "ACABAMENTO_NOBRE",
    etapaChave: "ELETRICA",
    etapaNome: "8. Instalações Elétricas & Telecom",
    descricao:
      "Perfis de alumínio slim embutidos no gesso com fitas LED COB contínuas 2700K (luz dourada suave e relaxante sem pontilhamento), sancas invertidas flutuantes e efeito wall washer nas paredes de destaque da sala e cabeceiras.",
    porQueValeAPena:
      "Cria uma atmosfera de hotelaria 5 estrelas dentro de casa, com iluminação difusa que não ofusca a visão e valoriza as texturas dos revestimentos.",
    valorizacaoEstimada: "+10% de impacto estético na entrega das chaves",
    marcasSugeridas: ["Stella Iluminação", "Brilia", "Nordecor", "Interlight"],
    materiaisCentavos: 420000,
    servicosCentavos: 240000,
    freteEstimadoCentavos: 15000,
    totalCentavos: 675000,
    adicionada: false,
    rejeitada: false,
  },
  {
    id: "sug-ralos-ocultos-nichos",
    titulo: "Ralos Lineares Invisíveis em Inox & Nichos Esculpidos em Quartzo/Porcelanato",
    categoria: "BANHEIRO_SPA",
    etapaChave: "PISOS",
    etapaNome: "11. Pisos, Porcelanatos & Rodapés",
    descricao:
      "Ralos lineares onde a própria tampa é revestida com o mesmo porcelanato do piso do box, deixando apenas fresta perimetral de escoamento rápido de água, combinado com nichos embutidos esculpidos em meia-esquadria 45°.",
    porQueValeAPena:
      "Substitui os ralos metálicos convencionais antiquados por uma estética limpa, higiênica e minimalista, sem emendas de rejunte aparentes.",
    valorizacaoEstimada: "Padrão de acabamento 'Assinatura Guimarães' altamente elogiado por clientes",
    marcasSugeridas: ["Elleve", "Ralo Linear Oculto", "Tigre Linear", "Portobello"],
    materiaisCentavos: 320000,
    servicosCentavos: 190000,
    freteEstimadoCentavos: 14000,
    totalCentavos: 524000,
    adicionada: false,
    rejeitada: false,
  },
  {
    id: "sug-bancada-ilha-dekton",
    titulo: "Bancada Gourmet em Ilha com Pedra Ultracompacta / Dekton & Cuba Dupla Inox 304",
    categoria: "ACABAMENTO_NOBRE",
    etapaChave: "LOUCAS_METAIS",
    etapaNome: "12. Louças, Metais & Acessórios",
    descricao:
      "Ilha gastronômica central de 2.80x1.00m com bancada em Dekton / Quartzo Calacata resistente a altas temperaturas de panelas quentes e riscos, com cuba dupla em inox 304 escovado, torneira monocomando gourmet com ducha extensível e calha úmida embutida.",
    porQueValeAPena:
      "O coração da casa moderna para confraternizações em família e amigos. Praticidade extrema para cozinhar sem medo de manchar ou riscar a pedra.",
    valorizacaoEstimada: "+14% no valor de avaliação do imóvel",
    marcasSugeridas: ["Dekton Cosentino", "Quartzo Silestone", "Debacco", "Tramontina Design"],
    materiaisCentavos: 1250000,
    servicosCentavos: 380000,
    freteEstimadoCentavos: 45000,
    totalCentavos: 1675000,
    adicionada: false,
    rejeitada: false,
  },
  {
    id: "sug-banheira-freestanding",
    titulo: "Banheira de Imersão Freestanding Contemporânea no Banheiro Master",
    categoria: "BANHEIRO_SPA",
    etapaChave: "LOUCAS_METAIS",
    etapaNome: "12. Louças, Metais & Acessórios",
    descricao:
      "Banheira de imersão de design oval europeu solta no ambiente (freestanding) em acrílico sanitário de dupla camada que retém o calor da água por mais tempo, com misturador monocomando de piso em latão preto fosco e ducha manual.",
    porQueValeAPena:
      "Transforma a suíte principal em um verdadeiro spa privativo, sem a necessidade de alvenarias de embutir difíceis de limpar e sujeitas a infiltração.",
    valorizacaoEstimada: "+12% no desejo de compra do cliente final",
    marcasSugeridas: ["Doka Bath Works", "Roca", "Immerse", "Jacuzzi"],
    materiaisCentavos: 890000,
    servicosCentavos: 260000,
    freteEstimadoCentavos: 38000,
    totalCentavos: 1188000,
    adicionada: false,
    rejeitada: false,
  },
  {
    id: "sug-cisterna-reaproveitamento",
    titulo: "Sistema de Cisterna para Reaproveitamento de Água Pluvial & Irrigação de Jardim",
    categoria: "ENERGIA_SUSTENTAVEL",
    etapaChave: "HIDRAULICA",
    etapaNome: "7. Instalações Hidrossanitárias & Gás",
    descricao:
      "Reservatório subterrâneo de 3.000 litros em polietileno com filtro decantador autolimpante para captação de água de chuva das calhas do telhado, pressurizador e sistema automatizado de irrigação por gotejamento para o paisagismo e lavagem de calçadas.",
    porQueValeAPena:
      "Sustentabilidade hídrica com economia de até 50% no consumo de água da concessionária e proteção do jardim nos meses secos.",
    valorizacaoEstimada: "+8% a +10% de valorização ecológica",
    marcasSugeridas: ["Fortlev", "Amanco Wavin", "Schneider Motobombas", "Rain Bird"],
    materiaisCentavos: 590000,
    servicosCentavos: 280000,
    freteEstimadoCentavos: 32000,
    totalCentavos: 902000,
    adicionada: false,
    rejeitada: false,
  },
];

import type { Projeto } from "./estudio-modelo.ts";

export interface ProjetoOficialInfo {
  id: string;
  slug: string;
  uuid: string;
  aliases?: string[];
  pastaAcervo: "fabiano" | "leopastel" | "patricia" | "sobrado";
  titulo: string;
  videoUrl: string;
  arquivoVideo: string;
  tamanho: number;
  duracao: number;
  voz: "masculina" | "feminina";
  locutor: string;
  chamada: string;
  narracao: string;
  confirmados: string[];
  cenas: {
    id: string;
    legenda: string;
    movimento: "aproximar" | "afastar" | "panorama" | "fixo";
    prompt: string;
  }[];
}

export const PROJETOS_OFICIAIS_ESTUDIO: ProjetoOficialInfo[] = [
  {
    id: "ba781454-1f7f-4bda-b98a-292b6423a11e",
    slug: "casa-para-venda-parque-do-bosque-tangara-da-serra-ca2235",
    uuid: "ba781454-1f7f-4bda-b98a-292b6423a11e",
    aliases: [
      "ba781454",
      "ba781454-1f7f-4bda-b98a-292b6423a11e",
      "CA2235",
      "ca2235",
      "2235-casa-para-venda-parque-do-bosque-tangara-da-serra-ca2235",
      "casa-para-venda-parque-do-bosque-tangara-da-serra-ca2235",
      "estudo2",
      "projeto-176m2",
    ],
    pastaAcervo: "fabiano",
    titulo: "Casa Contemporânea 176,90m² · Projeto Arquitetônico Completo (Estudo 2)",
    videoUrl: "/videos/Guimaraes_176m2_Filme_Realista_Encantar_16x9.mp4",
    arquivoVideo: "Guimaraes_176m2_Filme_Realista_Encantar_16x9.mp4",
    tamanho: 139222000,
    duracao: 66,
    voz: "masculina",
    locutor: "Narrador Comercial Sênior (pt-BR)",
    chamada:
      "Guimarães Imóveis & Construtora · Projeto Arquitetônico Completo 176,90 m² com 3D Fotorrealista e Efeitos Visuais.",
    narracao:
      "Bem-vindo à sua nova história em Tangará da Serra. Apresentamos este projeto contemporâneo com cento e setenta e seis vírgula noventa metros quadrados de pura sofisticação. Uma fachada imponente com iluminação cênica, garagem coberta para dois veículos e acabamento de altíssimo padrão. No interior, um living amplo com pé-direito duplo integrado à cozinha gourmet e churrasqueira, criando o cenário perfeito para receber amigos e celebrar a vida. Na área íntima, o conforto absoluto de uma suíte master com closet espaçoso, além de duas demi-suítes acolhedoras e funcionais. Tudo planejado nos mínimos detalhes com a garantia e solidez da Guimarães Imóveis. Do projeto à chave na mão: seu sonho construído com quem entende de realizar.",
    confirmados: [
      "176,90m2 de area construida",
      "fachada moderna platibanda",
      "suite master com closet",
      "2 demi-suites",
      "living integrado pe-direito duplo",
      "cozinha gourmet com churrasqueira",
      "2 vagas cobertas de garagem",
      "terreno 12x30 360m2",
    ],
    cenas: [
      {
        id: "ba78-c1",
        legenda: "Planta 3D Humanizada · Layout Completo com Cotas",
        movimento: "aproximar",
        prompt: "Planta baixa 3D humanizada mostrando distribuição dos ambientes e cotas",
      },
      {
        id: "ba78-c2",
        legenda: "Fachada Contemporânea · Iluminação Cênica e Ripado",
        movimento: "panorama",
        prompt: "Fachada principal com iluminação e arquitetura moderna",
      },
      {
        id: "ba78-c3",
        legenda: "Living Gourmet Integrado · Pé-Direito Duplo e Amplitude",
        movimento: "afastar",
        prompt: "Cozinha gourmet e churrasqueira integrada ao living",
      },
      {
        id: "ba78-c4",
        legenda: "Suíte Master com Closet · Privacidade e Sofisticação",
        movimento: "aproximar",
        prompt: "Suíte master de casal com closet e ventilação natural",
      },
      {
        id: "ba78-c5",
        legenda: "Prancha de Conformidade Arquitetônica NBR",
        movimento: "fixo",
        prompt: "Validação dimensional e técnica das normas ABNT NBR",
      },
    ],
  },
  {
    id: "09b0b0f3-84cd-4c75-9bbd-c310e3c5cc03",
    slug: "projeto-novo-09b0b0f3",
    uuid: "09b0b0f3-84cd-4c75-9bbd-c310e3c5cc03",
    pastaAcervo: "leopastel",
    titulo: "Residencial Léo Pastel · Arquitetura Linear Minimalista (09b0b0f3)",
    videoUrl: "/videos/Guimaraes_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4",
    arquivoVideo: "Guimaraes_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4",
    tamanho: 3785922,
    duracao: 23,
    voz: "feminina",
    locutor: "Francisca Neural (Voz Feminina Acolhedora)",
    chamada: "Guimarães Imóveis · Do projeto à chave na mão.",
    narracao:
      "Mais do que quatro paredes: um verdadeiro refúgio de paz. Arquitetura linear minimalista com pedra natural e garagem coberta. Ambientes internos amplos em tons suaves e conceito aberto. Varanda gourmet integrada ao jardim e piscina privativa. Construa com a Guimarães Imóveis: do projeto à chave na mão!",
    confirmados: [
      "garagem",
      "varanda",
      "sala de estar",
      "suite",
      "platibanda moderna",
      "gourmet",
      "piscina",
      "churrasqueira",
    ],
    cenas: [
      {
        id: "c5000000-0005-4000-8000-000000000001",
        legenda: "Tangará da Serra - MT · Engenharia & Laser Scan 3D",
        movimento: "aproximar",
        prompt: "Laser scan 3D BIM revelando a fachada linear minimalista a partir do canteiro de obras.",
      },
      {
        id: "c5000000-0005-4000-8000-000000000002",
        legenda: "Fachada Linear Minimalista · Pedra Natural & Garagem",
        movimento: "panorama",
        prompt: "Fachada térrea minimalista em close-up com pedra natural travertino, madeira ripada e garagem.",
      },
      {
        id: "c5000000-0005-4000-8000-000000000003",
        legenda: "Living Integrado · Conceito Aberto & Iluminação LED",
        movimento: "aproximar",
        prompt: "Ambientes internos amplos em tons suaves, pé-direito alto e iluminação em sanca de LED.",
      },
      {
        id: "c5000000-0005-4000-8000-000000000004",
        legenda: "Varanda Gourmet & Piscina Privativa",
        movimento: "afastar",
        prompt: "Espaço gourmet integrado ao jardim tropical e piscina cristalina iluminada.",
      },
      {
        id: "c5000000-0005-4000-8000-000000000005",
        legenda: "Iluminação Noturna Golden Hour · Guimarães Imóveis",
        movimento: "fixo",
        prompt: "Transição dia para noite acendendo os perfis de LED arquitetônicos da fachada.",
      },
    ],
  },
  {
    id: "fab1a000-0001-4000-8000-000000000001",
    slug: "residencial-fabiano",
    uuid: "fab1a000-0001-4000-8000-000000000001",
    pastaAcervo: "fabiano",
    titulo: "Residencial Fabiano · Fachada Nobre & Paisagismo Tropical",
    videoUrl: "/videos/Guimaraes_Projeto1_Residencial_Fabiano_WhatsApp_23s.mp4",
    arquivoVideo: "Guimaraes_Projeto1_Residencial_Fabiano_WhatsApp_23s.mp4",
    tamanho: 3826785,
    duracao: 23,
    voz: "masculina",
    locutor: "Antônio Neural (Voz Masculina Emotiva)",
    chamada: "Guimarães Imóveis · Seu sonho tem endereço.",
    narracao:
      "Do canteiro de obras à realização do seu maior sonho. O Residencial Fabiano une fachada imponente e iluminação em LED. Living integrado com pé-direito alto e acabamento em porcelanato. Área gourmet completa com piscina privativa para sua família. Guimarães Imóveis: segurança e perfeição do terreno à chave!",
    confirmados: ["garagem", "varanda", "gourmet", "piscina", "churrasqueira", "suite", "sala de estar"],
    cenas: [
      {
        id: "c1000000-0001-4000-8000-000000000001",
        legenda: "Tangará da Serra - MT · Engenharia & Laser Scan 3D",
        movimento: "aproximar",
        prompt: "Laser scan holográfico neon sobre o canteiro de obras em Tangará da Serra.",
      },
      {
        id: "c1000000-0001-4000-8000-000000000002",
        legenda: "Residencial Fabiano · Portal Nobre & Paisagismo",
        movimento: "panorama",
        prompt: "Fachada contemporânea em close-up com pedra natural, portal escuro e palmeiras.",
      },
      {
        id: "c1000000-0001-4000-8000-000000000003",
        legenda: "Living Integrado · Pé-Direito Alto & Porcelanato",
        movimento: "aproximar",
        prompt: "Living integrado com pé-direito alto, sancas iluminadas e porcelanato acetinado.",
      },
      {
        id: "c1000000-0001-4000-8000-000000000004",
        legenda: "Área Gourmet Completa & Piscina Cristalina",
        movimento: "afastar",
        prompt: "Varanda gourmet com churrasqueira revestida e piscina privativa ao entardecer.",
      },
      {
        id: "c1000000-0001-4000-8000-000000000005",
        legenda: "Iluminação Noturna Golden Hour · Guimarães Imóveis",
        movimento: "fixo",
        prompt: "Fachada noturna em Golden Hour com iluminação LED quente e destaque arquitetônico.",
      },
    ],
  },
  {
    id: "1e09a57e-0002-4000-8000-000000000002",
    slug: "residencial-leo-pastel",
    uuid: "1e09a57e-0002-4000-8000-000000000002",
    aliases: ["1e0a57e1-0002-4000-8000-000000000002"],
    pastaAcervo: "leopastel",
    titulo: "Residencial Léo Pastel · Arquitetura Linear Minimalista",
    videoUrl: "/videos/Guimaraes_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4",
    arquivoVideo: "Guimaraes_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4",
    tamanho: 3785922,
    duracao: 23,
    voz: "feminina",
    locutor: "Francisca Neural (Voz Feminina Acolhedora)",
    chamada: "Guimarães Imóveis · Do projeto à chave na mão.",
    narracao:
      "Mais do que quatro paredes: um verdadeiro refúgio de paz. Arquitetura linear minimalista com pedra natural e garagem coberta. Ambientes internos amplos em tons suaves e conceito aberto. Varanda gourmet integrada ao jardim e piscina privativa. Construa com a Guimarães Imóveis: do projeto à chave na mão!",
    confirmados: [
      "garagem",
      "varanda",
      "sala de estar",
      "suite",
      "platibanda moderna",
      "gourmet",
      "piscina",
      "churrasqueira",
    ],
    cenas: [
      {
        id: "c2000000-0002-4000-8000-000000000001",
        legenda: "Tangará da Serra - MT · Engenharia & Laser Scan 3D",
        movimento: "aproximar",
        prompt: "Laser scan 3D BIM no canteiro de obras revelando a fachada linear minimalista.",
      },
      {
        id: "c2000000-0002-4000-8000-000000000002",
        legenda: "Fachada Linear Minimalista · Pedra Natural & Garagem",
        movimento: "panorama",
        prompt: "Fachada moderna em close-up com pedra natural travertino, madeira ripada e garagem.",
      },
      {
        id: "c2000000-0002-4000-8000-000000000003",
        legenda: "Living Integrado · Conceito Aberto & Iluminação LED",
        movimento: "aproximar",
        prompt: "Living amplo em tons suaves, pé-direito elevado e integração com a área externa.",
      },
      {
        id: "c2000000-0002-4000-8000-000000000004",
        legenda: "Varanda Gourmet & Piscina Privativa",
        movimento: "afastar",
        prompt: "Varanda gourmet integrada ao jardim tropical e piscina privativa.",
      },
      {
        id: "c2000000-0002-4000-8000-000000000005",
        legenda: "Iluminação Noturna Golden Hour · Guimarães Imóveis",
        movimento: "fixo",
        prompt: "Fachada noturna em Golden Hour com perfis de LED e balizadores no jardim.",
      },
    ],
  },
  {
    id: "9a781c1a-0003-4000-8000-000000000003",
    slug: "residencial-patricia",
    uuid: "9a781c1a-0003-4000-8000-000000000003",
    aliases: ["fa741c1a-0003-4000-8000-000000000003", "9a7b1c1a-0003-4000-8000-000000000003"],
    pastaAcervo: "patricia",
    titulo: "Residencial Patrícia · Alto Padrão com Garagem Dupla",
    videoUrl: "/videos/Guimaraes_Projeto3_Residencial_Patricia_WhatsApp_21s.mp4",
    arquivoVideo: "Guimaraes_Projeto3_Residencial_Patricia_WhatsApp_21s.mp4",
    tamanho: 3792955,
    duracao: 23,
    voz: "feminina",
    locutor: "Francisca Neural (Voz Feminina Sofisticada)",
    chamada: "Guimarães Imóveis · Excelência em Tangará da Serra.",
    narracao:
      "Engenharia de precisão que transforma o terreno em obra-prima. Residencial Patrícia: pórtico monumental, brise e iluminação LED. Sala monumental com pé-direito duplo e iluminação abundante. Piscina revestida em pedra natural e espaço gourmet completo. Guimarães Imóveis: excelência absoluta em Tangará da Serra!",
    confirmados: ["garagem", "varanda", "gourmet", "piscina", "churrasqueira", "suite", "sala de estar"],
    cenas: [
      {
        id: "c3000000-0003-4000-8000-000000000001",
        legenda: "Tangará da Serra - MT · Engenharia & Laser Scan 3D",
        movimento: "aproximar",
        prompt: "Escaneamento a laser 3D BIM na obra estrutural em Tangará da Serra.",
      },
      {
        id: "c3000000-0003-4000-8000-000000000002",
        legenda: "Residencial Patrícia · Pórtico Monumental & Brise",
        movimento: "panorama",
        prompt: "Fachada monumental em close-up com brise amadeirado, pedra natural e garagem dupla.",
      },
      {
        id: "c3000000-0003-4000-8000-000000000003",
        legenda: "Sala Monumental · Pé-Direito Duplo & Lustre Escultural",
        movimento: "aproximar",
        prompt: "Sala de estar com pé-direito duplo, cortina de vidro e iluminação natural abundante.",
      },
      {
        id: "c3000000-0003-4000-8000-000000000004",
        legenda: "Espaço Gourmet & Piscina em Pedra Natural",
        movimento: "afastar",
        prompt: "Piscina revestida em pedra natural esmeralda e área gourmet de alto padrão.",
      },
      {
        id: "c3000000-0003-4000-8000-000000000005",
        legenda: "Iluminação Noturna Golden Hour · Guimarães Imóveis",
        movimento: "fixo",
        prompt: "Iluminação cênica noturna em Golden Hour destacando o pórtico e o brise amadeirado.",
      },
    ],
  },
  {
    id: "0666c51c-d250-45c9-a014-9779da17ac01",
    slug: "sobrado-contemporaneo",
    uuid: "0666c51c-d250-45c9-a014-9779da17ac01",
    aliases: ["f1a10000-0004-4000-8000-000000000004", "f1a10004-0004-4000-8000-000000000004"],
    pastaAcervo: "sobrado",
    titulo: "Sobrado Contemporâneo Final · 2 Pavimentos & Varanda",
    videoUrl: "/videos/Guimaraes_Projeto4_Sobrado_Contemporaneo_WhatsApp_23s.mp4",
    arquivoVideo: "Guimaraes_Projeto4_Sobrado_Contemporaneo_WhatsApp_23s.mp4",
    tamanho: 3856296,
    duracao: 23,
    voz: "masculina",
    locutor: "Antônio Neural (Voz Masculina Inspiradora)",
    chamada: "Guimarães Imóveis · Realize seu projeto de alto padrão.",
    narracao:
      "A evolução de uma grande conquista, planejada em cada detalhe. Sobrado Contemporâneo com brises amadeirados e varanda panorâmica. Living com escada escultural iluminada e pé-direito duplo. Área de lazer com cascata, deck de madeira e espaço gourmet. Guimarães Imóveis: realize seu projeto de alto padrão conosco!",
    confirmados: ["sobrado", "garagem", "varanda", "gourmet", "piscina", "churrasqueira", "suite", "sala de estar"],
    cenas: [
      {
        id: "c4000000-0004-4000-8000-000000000001",
        legenda: "Tangará da Serra - MT · Engenharia & Laser Scan 3D",
        movimento: "aproximar",
        prompt: "Laser scan 3D BIM sobre a estrutura de dois pavimentos do sobrado contemporâneo.",
      },
      {
        id: "c4000000-0004-4000-8000-000000000002",
        legenda: "Sobrado Contemporâneo · Brises & Varanda Panorâmica",
        movimento: "panorama",
        prompt: "Fachada imponente de 2 pavimentos em close-up com brises de madeira e varanda em vidro.",
      },
      {
        id: "c4000000-0004-4000-8000-000000000003",
        legenda: "Living Pé-Direito Duplo & Escada Escultural",
        movimento: "aproximar",
        prompt: "Living integrado com escada escultural iluminada em LED e pé-direito duplo.",
      },
      {
        id: "c4000000-0004-4000-8000-000000000004",
        legenda: "Lazer Completo com Piscina, Cascata & Deck",
        movimento: "afastar",
        prompt: "Área de lazer privativa com cascata, deck de madeira nobre e espaço gourmet.",
      },
      {
        id: "c4000000-0004-4000-8000-000000000005",
        legenda: "Iluminação Noturna Golden Hour · Guimarães Imóveis",
        movimento: "fixo",
        prompt: "Sobrado iluminado ao entardecer com sancas quentes de LED e paisagismo tropical.",
      },
    ],
  },
  {
    id: "79658124-290b-4d26-9dee-2de6f5728514",
    slug: "casa-parque-do-bosque-ca2235",
    uuid: "79658124-290b-4d26-9dee-2de6f5728514",
    aliases: ["ca2235", "565b5ada-cee2-4e21-a4b0-912b07e24810"],
    pastaAcervo: "leopastel",
    titulo: "Casa com 3 quartos e 1 suíte no Parque do Bosque (CA2235)",
    videoUrl: "/videos/Guimaraes_v2_WhatsApp_23s_Oficial.mp4",
    arquivoVideo: "Guimaraes_v2_WhatsApp_23s_Oficial.mp4",
    tamanho: 7240192,
    duracao: 23,
    voz: "feminina",
    locutor: "Francisca Neural (Voz Feminina Acolhedora)",
    chamada: "Guimarães Imóveis · Oportunidade no Parque do Bosque.",
    narracao:
      "Conheça esta linda residência no Parque do Bosque com três quartos, sendo uma suíte espaçosa, sala aconchegante, cozinha com móveis planejados, lavanderia fechada e portão eletrônico. Pronta para morar e apta a financiamento com a Guimarães Imóveis em Tangará da Serra!",
    confirmados: [
      "suite",
      "3 quartos",
      "cozinha com moveis",
      "lavanderia fechada",
      "parque do bosque",
      "portao com motor",
      "cameras",
      "cerca eletrica",
    ],
    cenas: [
      {
        id: "c7960000-0001-4000-8000-000000000001",
        legenda: "Parque do Bosque · Tangará da Serra - MT",
        movimento: "aproximar",
        prompt: "Fachada residencial da casa no Parque do Bosque em Tangará da Serra.",
      },
      {
        id: "c7960000-0002-4000-8000-000000000002",
        legenda: "Living Confortável & Cozinha Planejada",
        movimento: "panorama",
        prompt: "Ambientes internos, sala e cozinha com móveis planejados de qualidade.",
      },
      {
        id: "c7960000-0003-4000-8000-000000000003",
        legenda: "Suíte do Casal & Dormitórios Amplos",
        movimento: "aproximar",
        prompt: "Suíte aconchegante com banheiro privativo e dormitórios bem iluminados.",
      },
      {
        id: "c7960000-0004-4000-8000-000000000004",
        legenda: "Segurança Total · Portão Eletrônico & Câmeras",
        movimento: "afastar",
        prompt: "Área externa segura com cerca elétrica, câmeras e portão de elevação.",
      },
      {
        id: "c7960000-0005-4000-8000-000000000005",
        legenda: "Guimarães Imóveis · Apta a Financiamento",
        movimento: "fixo",
        prompt: "Fachada diurna com selo de apta a financiamento da Guimarães Imóveis.",
      },
    ],
  },
  {
    id: "c2660000-0001-4000-8000-000000002660",
    slug: "casa-reserva-do-parque-ca2660",
    uuid: "c2660000-0001-4000-8000-000000002660",
    aliases: ["CA2660", "ca2660", "reserva-do-parque-ca2660"],
    pastaAcervo: "fabiano",
    titulo: "Casa com 3 quartos e 1 suíte na Reserva do Parque (CA2660)",
    videoUrl: "/videos/tour_ca2660_reserva_do_parque.mp4",
    arquivoVideo: "tour_ca2660_reserva_do_parque.mp4",
    tamanho: 3826785,
    duracao: 23,
    voz: "feminina",
    locutor: "Francisca Neural (Voz Feminina Acolhedora)",
    chamada: "Guimarães Imóveis · O lar que sua família sempre sonhou na Reserva do Parque.",
    narracao:
      "Seja muito bem-vindo à Reserva do Parque em Tangará da Serra. Esta residência impecável conta com cento e trinta metros quadrados de área construída em terreno de duzentos e cinquenta metros. São três dormitórios, sendo uma ampla suíte com closet privativo e banheiro com duas cubas, sala de jantar e estar integradas em conceito aberto, além de cozinha e área gourmet completa para seus momentos de celebração. Agende sua visita com a equipe Guimarães Imóveis!",
    confirmados: [
      "3 quartos",
      "suite com closet",
      "banheiro com 2 cubas",
      "sala de jantar e estar",
      "area gourmet",
      "reserva do parque",
      "garagem",
    ],
    cenas: [
      {
        id: "c2660-c1",
        legenda: "Reserva do Parque · Fachada imponente com garagem",
        movimento: "aproximar",
        prompt: "Fachada contemporânea em condomínio aberto com portão amplo e paisagismo moderno",
      },
      {
        id: "c2660-c2",
        legenda: "Living Integrado · Salas de estar e jantar em conceito aberto",
        movimento: "panorama",
        prompt: "Sala de estar ampla conectada à sala de jantar com iluminação em LED e piso porcelanato",
      },
      {
        id: "c2660-c3",
        legenda: "Suíte Master com Closet · Conforto absoluto e cuba dupla",
        movimento: "aproximar",
        prompt: "Dormitório do casal espaçoso com closet planejado e acabamento refinado",
      },
      {
        id: "c2660-c4",
        legenda: "Espaço Gourmet · Perfeito para receber a família e amigos",
        movimento: "afastar",
        prompt: "Área gourmet com churrasqueira revestida e bancada de granito integrada ao quintal",
      },
      {
        id: "c2660-c5",
        legenda: "Guimarães Imóveis · Agende sua visita na Reserva do Parque",
        movimento: "fixo",
        prompt: "Perspectiva noturna iluminada da fachada pronta para morar",
      },
    ],
  },
  {
    id: "c2648000-0002-4000-8000-000000002648",
    slug: "casa-jardim-italia-ca2648",
    uuid: "c2648000-0002-4000-8000-000000002648",
    aliases: ["CA2648", "ca2648", "jardim-italia-ca2648"],
    pastaAcervo: "sobrado",
    titulo: "Casa de Alto Padrão de 250 m² com Piscina no Jardim Itália (CA2648)",
    videoUrl: "/videos/tour_ca2648_jardim_italia.mp4",
    arquivoVideo: "tour_ca2648_jardim_italia.mp4",
    tamanho: 3856296,
    duracao: 23,
    voz: "masculina",
    locutor: "Antônio Neural (Voz Masculina Elegante)",
    chamada: "Guimarães Imóveis · Exclusividade e sofisticação no Jardim Itália.",
    narracao:
      "Apresentamos uma oportunidade verdadeiramente única no Jardim Itália. Uma magnífica residência com duzentos e cinquenta metros quadrados de construção, complementada por trinta e dois metros de piscina privativa e pergolado climatizado. Fachada marcante com muro de vidro frontal, garagem coberta para quatro veículos e área gourmet sofisticada. O imóvel ideal para quem exige o mais alto padrão em Tangará da Serra. Guimarães Imóveis, seu novo lar está aqui.",
    confirmados: [
      "250 m2 construidos",
      "piscina privativa de 32 m2",
      "pergolado climatizado",
      "muro de vidro frontal",
      "garagem para 4 carros",
      "area gourmet sofisticada",
      "jardim italia",
    ],
    cenas: [
      {
        id: "c2648-c1",
        legenda: "Jardim Itália · Muro de vidro e fachada monumental",
        movimento: "aproximar",
        prompt: "Fachada de alto padrão com muro de vidro temperado e garagem imponente para 4 veículos",
      },
      {
        id: "c2648-c2",
        legenda: "Piscina e Pergolado Climatizado · Lazer de resort em casa",
        movimento: "panorama",
        prompt: "Área de lazer com piscina de alvenaria e pergolado climatizado contemporâneo",
      },
      {
        id: "c2648-c3",
        legenda: "Living Social Amplo · Elegância e pé-direito generoso",
        movimento: "aproximar",
        prompt: "Salas sociais integradas com acabamentos nobres e detalhes em gesso",
      },
      {
        id: "c2648-c4",
        legenda: "Área Gourmet Completa · Churrasqueira e ilha de apoio",
        movimento: "afastar",
        prompt: "Espaço gourmet de alto padrão com vista panorâmica para a piscina",
      },
      {
        id: "c2648-c5",
        legenda: "Guimarães Imóveis · Sua mansão no Jardim Itália",
        movimento: "fixo",
        prompt: "Vista externa crepuscular com iluminação cenográfica elegante",
      },
    ],
  },
  {
    id: "c2644000-0003-4000-8000-000000002644",
    slug: "casa-jardim-tanaka-ca2644",
    uuid: "c2644000-0003-4000-8000-000000002644",
    aliases: ["CA2644", "ca2644", "jardim-tanaka-ca2644"],
    pastaAcervo: "leopastel",
    titulo: "Guimarães com Pé-Direito de 4,5m no Jardim Tanaka (CA2644)",
    videoUrl: "/videos/tour_ca2644_jardim_tanaka.mp4",
    arquivoVideo: "tour_ca2644_jardim_tanaka.mp4",
    tamanho: 3785922,
    duracao: 20,
    voz: "feminina",
    locutor: "Camila Neural (Voz Dinâmica e Jovem)",
    chamada: "Guimarães Imóveis · Conforto moderno a 3 minutos do centro.",
    narracao:
      "Conheça esta casa novinha no Jardim Tanaka, localizada a apenas três minutos do centro de Tangará da Serra. Com cento e setenta e nove metros quadrados de construção, o imóvel impressiona pelo living integrado com pé-direito de quatro metros e meio. São três dormitórios, incluindo uma suíte master exuberante, espaço gourmet para receber amigos e garagem coberta. Um projeto moderno e pronto para financiar. Venha conhecer com a Guimarães!",
    confirmados: [
      "pe-direito de 4,5m",
      "3 quartos",
      "suite master",
      "sala de estar integrada",
      "cozinha gourmet",
      "jardim tanaka",
      "3 minutos do centro",
    ],
    cenas: [
      {
        id: "c2644-c1",
        legenda: "Jardim Tanaka · Arquitetura moderna a 3 min do centro",
        movimento: "aproximar",
        prompt: "Fachada linear com platibanda e acabamento em cimento queimado",
      },
      {
        id: "c2644-c2",
        legenda: "Living com Pé-Direito de 4,5m · Iluminação e amplitude",
        movimento: "panorama",
        prompt: "Sala com pé-direito duplo de 4,5 metros e esquadrias de alta qualidade",
      },
      {
        id: "c2644-c3",
        legenda: "Cozinha Gourmet Integrada · Perfeita funcionalidade",
        movimento: "aproximar",
        prompt: "Cozinha com bancada em ilha conectada à sala principal",
      },
      {
        id: "c2644-c4",
        legenda: "Suíte Master Aconchegante · Privacidade e requinte",
        movimento: "afastar",
        prompt: "Dormitório master com espaço para closet e banheiro refinado",
      },
      {
        id: "c2644-c5",
        legenda: "Guimarães Imóveis · Pronto para morar no Jardim Tanaka",
        movimento: "fixo",
        prompt: "Vista final noturna da residência iluminada",
      },
    ],
  },
  {
    id: "c2623000-0004-4000-8000-000000002623",
    slug: "casa-parque-do-bosque-ca2623",
    uuid: "c2623000-0004-4000-8000-000000002623",
    aliases: ["CA2623", "ca2623", "parque-do-bosque-ca2623"],
    pastaAcervo: "patricia",
    titulo: "Casa com 3 quartos e 1 suíte no Parque do Bosque (CA2623)",
    videoUrl: "/videos/tour_ca2623_parque_do_bosque.mp4",
    arquivoVideo: "tour_ca2623_parque_do_bosque.mp4",
    tamanho: 3792955,
    duracao: 21,
    voz: "masculina",
    locutor: "Ricardo Neural (Voz Masculina Institucional)",
    chamada: "Guimarães Imóveis · Excelente oportunidade no Parque do Bosque.",
    narracao:
      "Excelente oportunidade no Parque do Bosque, com valor vinte por cento abaixo da média da região! Esta casa com cento e sessenta e quatro metros quadrados construídos dispõe de três quartos, sendo uma suíte master com closet privativo, sala integrada à cozinha gourmet, despensa e garagem ampla em terreno de duzentos e cinquenta metros. O equilíbrio perfeito entre espaço, localização e investimento seguro. Fale com a equipe Guimarães Imóveis!",
    confirmados: [
      "3 quartos",
      "suite master com closet",
      "sala integrada",
      "espaco gourmet",
      "despensa",
      "lavabo externo",
      "parque do bosque",
    ],
    cenas: [
      {
        id: "c2623-c1",
        legenda: "Parque do Bosque · 164 m² com preço imperdível",
        movimento: "aproximar",
        prompt: "Fachada clássica com garagem coberta e portão eletrônico",
      },
      {
        id: "c2623-c2",
        legenda: "Sala Integrada ao Espaço Gourmet · Convivência e conforto",
        movimento: "panorama",
        prompt: "Ambiente social amplo com iluminação agradável",
      },
      {
        id: "c2623-c3",
        legenda: "Suíte Master com Closet · Espaço íntimo planejado",
        movimento: "aproximar",
        prompt: "Quarto de casal com closet e ventilação natural",
      },
      {
        id: "c2623-c4",
        legenda: "Área Gourmet e Despensa · Praticidade para o dia a dia",
        movimento: "afastar",
        prompt: "Churrasqueira gourmet integrada à lavanderia e lavabo externo",
      },
      {
        id: "c2623-c5",
        legenda: "Guimarães Imóveis · Agende sua visita no Parque do Bosque",
        movimento: "fixo",
        prompt: "Fachada ao entardecer pronta para receber novos moradores",
      },
    ],
  },
  {
    id: "ba781454-1f7f-4bda-b98a-292b6423a11e",
    slug: "apartamento-jardim-europa-ap2670",
    uuid: "ba781454-1f7f-4bda-b98a-292b6423a11e",
    aliases: ["AP2670", "ap2670", "41cf47c5-b3af-457b-88a3-39d01bc12b0e", "jardim-europa-ap2670"],
    pastaAcervo: "patricia",
    titulo: "Apartamento com 3 quartos no Jardim Europa (AP2670)",
    videoUrl: "/videos/tour_ap2670_jardim_europa.mp4",
    arquivoVideo: "tour_ap2670_jardim_europa.mp4",
    tamanho: 1142288,
    duracao: 23,
    voz: "feminina",
    locutor: "Francisca Neural (Voz Feminina Acolhedora)",
    chamada: "Guimarães Imóveis · Apartamento completo para locação no Jardim Europa.",
    narracao:
      "Apartamento completo no Jardim Europa para locação imediata! Com três quartos amplos, sala arejada, cozinha planejada, banheiro social e vaga coberta de garagem. O condomínio oferece piscina privativa e quiosque com churrasqueira para seus momentos de lazer. Viva com conforto e praticidade a minutos do centro de Tangará da Serra. Alugue sem burocracia com a Guimarães Imóveis!",
    confirmados: [
      "3 quartos",
      "sala arejada",
      "cozinha",
      "banheiro social",
      "garagem coberta",
      "piscina",
      "churrasqueira",
      "jardim europa",
    ],
    cenas: [
      {
        id: "c2670-c1",
        legenda: "Jardim Europa · Apartamento Zurique para Locação",
        movimento: "aproximar",
        prompt: "Fachada com condomínio fechado e garagem coberta",
      },
      {
        id: "c2670-c2",
        legenda: "Sala Ampla com Iluminação Natural",
        movimento: "panorama",
        prompt: "Living integrado com piso cerâmico e ótima ventilação",
      },
      {
        id: "c2670-c3",
        legenda: "Cozinha Funcional",
        movimento: "aproximar",
        prompt: "Cozinha planejada com bancada",
      },
      {
        id: "c2670-c4",
        legenda: "Lazer Completo com Piscina e Quiosque",
        movimento: "afastar",
        prompt: "Piscina e quiosque com churrasqueira",
      },
      {
        id: "c2670-c5",
        legenda: "Guimarães Imóveis · Agende sua visita no Jardim Europa",
        movimento: "fixo",
        prompt: "Fachada e contato Guimarães Imóveis",
      },
    ],
  },
];

export function encontrarProjetoOficial(idOuSlug: string): ProjetoOficialInfo | undefined {
  if (!idOuSlug) return undefined;
  const normalizado = idOuSlug.toLowerCase();
  return PROJETOS_OFICIAIS_ESTUDIO.find(
    (o) =>
      o.uuid.toLowerCase() === normalizado ||
      o.slug.toLowerCase() === normalizado ||
      o.id.toLowerCase() === normalizado ||
      o.aliases?.some((a) => a.toLowerCase() === normalizado),
  );
}

const NOMES_CENAS_ACERVO = [
  "01_Canteiro_de_Obras_Estrutural_9x16.jpg",
  "02_Fachada_Principal_Diurna_3D_9x16.jpg",
  "03_Living_Integrado_Pe_Direito_9x16.jpg",
  "04_Espaco_Gourmet_e_Piscina_9x16.jpg",
  "05_Fachada_Noturna_Golden_Hour_9x16.jpg",
] as const;

export const ARQUIVOS_CENAS_ACERVO: Record<string, string> = {
  "a0000000-0000-4000-8000-000000000001": "cena1_obra.jpg",
  "a0000000-0000-4000-8000-000000000002": "cena2_fachada_dia.jpg",
  "a0000000-0000-4000-8000-000000000003": "cena3_living.jpg",
  "a0000000-0000-4000-8000-000000000004": "cena4_gourmet_piscina.jpg",
  "a0000000-0000-4000-8000-000000000005": "cena5_fachada_noite.jpg",
};

export function converterProjetoOficial(info: ProjetoOficialInfo, empresaId: string, autorId: string): Projeto {
  const agora = new Date().toISOString();
  const ativosImagem = NOMES_CENAS_ACERVO.map((nome, idx) => ({
    id: `a0000000-0000-4000-8000-00000000000${idx + 1}`,
    nome,
    mime: "image/jpeg",
    tamanho: 750000,
    tipo: "imagem" as const,
  }));
  const vozAtivoId = "a0000000-0000-4000-8000-000000000006";
  const musicaAtivoId = "a0000000-0000-4000-8000-000000000007";

  return {
    id: info.uuid,
    empresaId,
    autorId,
    revisao: 1,
    atualizadoEm: agora,
    titulo: info.titulo,
    objetivo: "projeto",
    duracao: info.duracao,
    formato: "vertical",
    chamada: info.chamada,
    narracao: info.narracao,
    trilha: "arquivo",
    musicaId: musicaAtivoId,
    vozId: vozAtivoId,
    volumeMusica: 0.2,
    ilustrativo: true,
    imovelId: null,
    confirmados: info.confirmados,
    cenas: info.cenas.map((c, idx) => ({
      id: c.id,
      ativoId: ativosImagem[idx]?.id ?? "a0000000-0000-4000-8000-000000000001",
      legenda: c.legenda,
      movimento: c.movimento,
      enquadramento: "preencher",
      prompt: c.prompt,
    })),
    edicao: {
      padrao: "whatsapp",
      acabamento: "cinema",
      efeitoVisual: "laser-scan",
      selosInfo: true,
      legendas: true,
      estiloLegenda: "karaoke",
      motor: "nossaguimaraes",
      simularConstrucao: true,
    },
    ativos: [
      ...ativosImagem,
      {
        id: vozAtivoId,
        nome: `Locução Neural Humanizada · ${info.locutor}.mp3`,
        mime: "audio/mpeg",
        tamanho: 120000,
        tipo: "audio",
      },
      {
        id: musicaAtivoId,
        nome: "Trilha Instrumental Cinematográfica Guimarães.mp3",
        mime: "audio/mpeg",
        tamanho: 350000,
        tipo: "audio",
      },
    ],
    comentarios: [],
    geracoes: [],
    aprovado: {
      em: agora,
      autorId,
      autorNome: "Diretoria Guimarães Imóveis",
    },
    render: {
      id: `render-${info.slug}`,
      estado: "pronto",
      legendas: info.narracao,
      iniciadoEm: agora,
      revisao: 1,
      formato: "vertical",
      arquivo: info.arquivoVideo,
      tamanho: info.tamanho,
    },
  };
}

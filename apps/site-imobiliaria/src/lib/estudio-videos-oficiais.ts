import type { Projeto, ResumoEstudio } from "./estudio";

export const PROJETOS_OFICIAIS_MAP: Record<string, { video: string; id: string; nome: string }> = {
  "fab1a000-0001-4000-8000-000000000001": {
    video: "/videos/CasaNova_Projeto1_Residencial_Fabiano_WhatsApp_23s.mp4",
    id: "fab1a000-0001-4000-8000-000000000001",
    nome: "Residencial Fabiano",
  },
  "residencial-fabiano": {
    video: "/videos/CasaNova_Projeto1_Residencial_Fabiano_WhatsApp_23s.mp4",
    id: "fab1a000-0001-4000-8000-000000000001",
    nome: "Residencial Fabiano",
  },
  "1e09a57e-0002-4000-8000-000000000002": {
    video: "/videos/CasaNova_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4",
    id: "1e09a57e-0002-4000-8000-000000000002",
    nome: "Residencial Léo Pastel",
  },
  "1e0a57e1-0002-4000-8000-000000000002": {
    video: "/videos/CasaNova_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4",
    id: "1e09a57e-0002-4000-8000-000000000002",
    nome: "Residencial Léo Pastel",
  },
  "residencial-leo-pastel": {
    video: "/videos/CasaNova_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4",
    id: "1e09a57e-0002-4000-8000-000000000002",
    nome: "Residencial Léo Pastel",
  },
  "9a781c1a-0003-4000-8000-000000000003": {
    video: "/videos/CasaNova_Projeto3_Residencial_Patricia_WhatsApp_21s.mp4",
    id: "9a781c1a-0003-4000-8000-000000000003",
    nome: "Residencial Patrícia",
  },
  "fa741c1a-0003-4000-8000-000000000003": {
    video: "/videos/CasaNova_Projeto3_Residencial_Patricia_WhatsApp_21s.mp4",
    id: "9a781c1a-0003-4000-8000-000000000003",
    nome: "Residencial Patrícia",
  },
  "9a7b1c1a-0003-4000-8000-000000000003": {
    video: "/videos/CasaNova_Projeto3_Residencial_Patricia_WhatsApp_21s.mp4",
    id: "9a781c1a-0003-4000-8000-000000000003",
    nome: "Residencial Patrícia",
  },
  "residencial-patricia": {
    video: "/videos/CasaNova_Projeto3_Residencial_Patricia_WhatsApp_21s.mp4",
    id: "9a781c1a-0003-4000-8000-000000000003",
    nome: "Residencial Patrícia",
  },
  "0666c51c-d250-45c9-a014-9779da17ac01": {
    video: "/videos/CasaNova_Projeto4_Sobrado_Contemporaneo_WhatsApp_23s.mp4",
    id: "0666c51c-d250-45c9-a014-9779da17ac01",
    nome: "Sobrado Contemporâneo Final",
  },
  "f1a10000-0004-4000-8000-000000000004": {
    video: "/videos/CasaNova_Projeto4_Sobrado_Contemporaneo_WhatsApp_23s.mp4",
    id: "0666c51c-d250-45c9-a014-9779da17ac01",
    nome: "Sobrado Contemporâneo Final",
  },
  "f1a10004-0004-4000-8000-000000000004": {
    video: "/videos/CasaNova_Projeto4_Sobrado_Contemporaneo_WhatsApp_23s.mp4",
    id: "0666c51c-d250-45c9-a014-9779da17ac01",
    nome: "Sobrado Contemporâneo Final",
  },
  "sobrado-contemporaneo": {
    video: "/videos/CasaNova_Projeto4_Sobrado_Contemporaneo_WhatsApp_23s.mp4",
    id: "0666c51c-d250-45c9-a014-9779da17ac01",
    nome: "Sobrado Contemporâneo Final",
  },
  "09b0b0f3-84cd-4c75-9bbd-c310e3c5cc03": {
    video: "/videos/CasaNova_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4",
    id: "09b0b0f3-84cd-4c75-9bbd-c310e3c5cc03",
    nome: "Residencial Léo Pastel (09b0b0f3)",
  },
  "79658124-290b-4d26-9dee-2de6f5728514": {
    video: "/videos/CasaNova_v2_WhatsApp_23s_Oficial.mp4",
    id: "79658124-290b-4d26-9dee-2de6f5728514",
    nome: "Casa Parque do Bosque (CA2235)",
  },
  "casa-parque-do-bosque-ca2235": {
    video: "/videos/CasaNova_v2_WhatsApp_23s_Oficial.mp4",
    id: "79658124-290b-4d26-9dee-2de6f5728514",
    nome: "Casa Parque do Bosque (CA2235)",
  },
  ca2235: {
    video: "/videos/CasaNova_v2_WhatsApp_23s_Oficial.mp4",
    id: "79658124-290b-4d26-9dee-2de6f5728514",
    nome: "Casa Parque do Bosque (CA2235)",
  },
  CA2235: {
    video: "/videos/CasaNova_v2_WhatsApp_23s_Oficial.mp4",
    id: "79658124-290b-4d26-9dee-2de6f5728514",
    nome: "Casa Parque do Bosque (CA2235)",
  },
  "c2660000-0001-4000-8000-000000002660": {
    video: "/videos/tour_ca2660_reserva_do_parque.mp4",
    id: "c2660000-0001-4000-8000-000000002660",
    nome: "Casa Reserva do Parque (CA2660)",
  },
  "casa-reserva-do-parque-ca2660": {
    video: "/videos/tour_ca2660_reserva_do_parque.mp4",
    id: "c2660000-0001-4000-8000-000000002660",
    nome: "Casa Reserva do Parque (CA2660)",
  },
  ca2660: {
    video: "/videos/tour_ca2660_reserva_do_parque.mp4",
    id: "c2660000-0001-4000-8000-000000002660",
    nome: "Casa Reserva do Parque (CA2660)",
  },
  CA2660: {
    video: "/videos/tour_ca2660_reserva_do_parque.mp4",
    id: "c2660000-0001-4000-8000-000000002660",
    nome: "Casa Reserva do Parque (CA2660)",
  },
  "c2648000-0002-4000-8000-000000002648": {
    video: "/videos/tour_ca2648_jardim_italia.mp4",
    id: "c2648000-0002-4000-8000-000000002648",
    nome: "Casa Jardim Itália (CA2648)",
  },
  "casa-jardim-italia-ca2648": {
    video: "/videos/tour_ca2648_jardim_italia.mp4",
    id: "c2648000-0002-4000-8000-000000002648",
    nome: "Casa Jardim Itália (CA2648)",
  },
  ca2648: {
    video: "/videos/tour_ca2648_jardim_italia.mp4",
    id: "c2648000-0002-4000-8000-000000002648",
    nome: "Casa Jardim Itália (CA2648)",
  },
  CA2648: {
    video: "/videos/tour_ca2648_jardim_italia.mp4",
    id: "c2648000-0002-4000-8000-000000002648",
    nome: "Casa Jardim Itália (CA2648)",
  },
  "c2644000-0003-4000-8000-000000002644": {
    video: "/videos/tour_ca2644_jardim_tanaka.mp4",
    id: "c2644000-0003-4000-8000-000000002644",
    nome: "Casa Jardim Tanaka (CA2644)",
  },
  "casa-jardim-tanaka-ca2644": {
    video: "/videos/tour_ca2644_jardim_tanaka.mp4",
    id: "c2644000-0003-4000-8000-000000002644",
    nome: "Casa Jardim Tanaka (CA2644)",
  },
  ca2644: {
    video: "/videos/tour_ca2644_jardim_tanaka.mp4",
    id: "c2644000-0003-4000-8000-000000002644",
    nome: "Casa Jardim Tanaka (CA2644)",
  },
  CA2644: {
    video: "/videos/tour_ca2644_jardim_tanaka.mp4",
    id: "c2644000-0003-4000-8000-000000002644",
    nome: "Casa Jardim Tanaka (CA2644)",
  },
  "c2623000-0004-4000-8000-000000002623": {
    video: "/videos/tour_ca2623_parque_do_bosque.mp4",
    id: "c2623000-0004-4000-8000-000000002623",
    nome: "Casa Parque do Bosque (CA2623)",
  },
  "casa-parque-do-bosque-ca2623": {
    video: "/videos/tour_ca2623_parque_do_bosque.mp4",
    id: "c2623000-0004-4000-8000-000000002623",
    nome: "Casa Parque do Bosque (CA2623)",
  },
  ca2623: {
    video: "/videos/tour_ca2623_parque_do_bosque.mp4",
    id: "c2623000-0004-4000-8000-000000002623",
    nome: "Casa Parque do Bosque (CA2623)",
  },
  CA2623: {
    video: "/videos/tour_ca2623_parque_do_bosque.mp4",
    id: "c2623000-0004-4000-8000-000000002623",
    nome: "Casa Parque do Bosque (CA2623)",
  },
};

/** Referência oficial só pode ser associada ao identificador confirmado, nunca ao título. */
export function identificarVideoAutomatico(projeto: Projeto | null, idOuSlug: string | null): string | null {
  if (!idOuSlug) return null;
  const item = PROJETOS_OFICIAIS_MAP[idOuSlug];
  if (!item || (projeto && projeto.id !== item.id && projeto.id !== idOuSlug)) return null;
  if (projeto?.render?.arquivo) {
    const nomeBase = item.video.split("/").pop();
    if (projeto.render.arquivo !== nomeBase && projeto.render.arquivo !== item.video) {
      return null;
    }
  }
  return item.video;
}

export const LISTA_PROJETOS_OFICIAIS_CHIPS = [
  { id: "fab1a000-0001-4000-8000-000000000001", rotulo: "🏡 1. Residencial Fabiano" },
  { id: "1e09a57e-0002-4000-8000-000000000002", rotulo: "🌿 2. Residencial Léo Pastel (20s)" },
  { id: "9a781c1a-0003-4000-8000-000000000003", rotulo: "💎 3. Residencial Patrícia (21s)" },
  { id: "0666c51c-d250-45c9-a014-9779da17ac01", rotulo: "🏰 4. Sobrado Contemporâneo" },
  { id: "79658124-290b-4d26-9dee-2de6f5728514", rotulo: "🌳 5. Casa Parque do Bosque (CA2235)" },
  { id: "c2660000-0001-4000-8000-000000002660", rotulo: "🌲 6. Reserva do Parque (CA2660)" },
  { id: "c2648000-0002-4000-8000-000000002648", rotulo: "🏛️ 7. Jardim Itália Alto Padrão (CA2648)" },
  { id: "c2644000-0003-4000-8000-000000002644", rotulo: "✨ 8. Jardim Tanaka Moderno (CA2644)" },
  { id: "c2623000-0004-4000-8000-000000002623", rotulo: "🏡 9. Parque do Bosque (CA2623)" },
];

export const PROJETOS_FALLBACK_COMPLETOS: Record<string, Projeto> = {
  "c2623000-0004-4000-8000-000000002623": {
    id: "c2623000-0004-4000-8000-000000002623",
    empresaId: "casanova",
    autorId: "sistema",
    revisao: 1,
    atualizadoEm: new Date().toISOString(),
    titulo: "Casa com 3 quartos e 1 suíte no Parque do Bosque (CA2623)",
    objetivo: "imovel",
    duracao: 21,
    formato: "vertical",
    chamada: "Casa Nova Imóveis · Oportunidade imperdível no Parque do Bosque.",
    narracao:
      "Excelente oportunidade no Parque do Bosque, com valor vinte por cento abaixo da média da região! Esta casa com cento e sessenta e quatro metros quadrados construídos dispõe de três quartos, sendo uma suíte master com closet privativo, sala integrada à cozinha gourmet, despensa e garagem ampla em terreno de duzentos e cinquenta metros. O equilíbrio perfeito entre espaço, localização e investimento seguro. Fale com a equipe Casa Nova Imóveis!",
    trilha: "arquivo",
    musicaId: null,
    vozId: null,
    volumeMusica: 0.2,
    ilustrativo: false,
    imovelId: "CA2623",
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
        ativoId: "a0000000-0000-4000-8000-000000000001",
        legenda: "Parque do Bosque · 164 m² com preço imperdível",
        movimento: "aproximar",
        enquadramento: "preencher",
        prompt: "Fachada clássica com garagem coberta e portão eletrônico",
      },
      {
        id: "c2623-c2",
        ativoId: "a0000000-0000-4000-8000-000000000002",
        legenda: "Sala Integrada ao Espaço Gourmet · Convivência e conforto",
        movimento: "panorama",
        enquadramento: "preencher",
        prompt: "Ambiente social amplo com iluminação agradável",
      },
      {
        id: "c2623-c3",
        ativoId: "a0000000-0000-4000-8000-000000000003",
        legenda: "Suíte Master com Closet · Espaço íntimo planejado",
        movimento: "aproximar",
        enquadramento: "preencher",
        prompt: "Quarto de casal com closet e ventilação natural",
      },
      {
        id: "c2623-c4",
        ativoId: "a0000000-0000-4000-8000-000000000004",
        legenda: "Área Gourmet e Despensa · Praticidade para o dia a dia",
        movimento: "afastar",
        enquadramento: "preencher",
        prompt: "Churrasqueira gourmet integrada à lavanderia e lavabo externo",
      },
      {
        id: "c2623-c5",
        ativoId: "a0000000-0000-4000-8000-000000000005",
        legenda: "Casa Nova Imóveis · Agende sua visita no Parque do Bosque",
        movimento: "fixo",
        enquadramento: "preencher",
        prompt: "Fachada ao entardecer pronta para receber novos moradores",
      },
    ],
    ativos: [],
    comentarios: [],
    geracoes: [],
    aprovado: {
      em: new Date().toISOString(),
      autorId: "sistema",
      autorNome: "Diretoria Casa Nova Imóveis",
    },
    render: {
      id: "r2623-0000-4000-8000-000000000001",
      revisao: 1,
      estado: "pronto",
      arquivo: "tour_ca2623_parque_do_bosque.mp4",
      formato: "vertical",
      legendas: "nenhuma",
      tamanho: 3792955,
      iniciadoEm: new Date().toISOString(),
    },
  },
  "c2660000-0001-4000-8000-000000002660": {
    id: "c2660000-0001-4000-8000-000000002660",
    empresaId: "casanova",
    autorId: "sistema",
    revisao: 1,
    atualizadoEm: new Date().toISOString(),
    titulo: "Casa com 3 quartos e 1 suíte na Reserva do Parque (CA2660)",
    objetivo: "imovel",
    duracao: 23,
    formato: "vertical",
    chamada: "Casa Nova Imóveis · O lar dos seus sonhos na Reserva do Parque.",
    narracao:
      "Seja muito bem-vindo à Reserva do Parque em Tangará da Serra. Esta residência impecável conta com cento e trinta metros quadrados de área construída em terreno de duzentos e cinquenta metros. São três dormitórios, sendo uma ampla suíte com closet privativo e banheiro com duas cubas, sala de jantar e estar integradas em conceito aberto, além de cozinha e área gourmet completa para seus momentos de celebração. Agende sua visita com a equipe Casa Nova Imóveis!",
    trilha: "arquivo",
    musicaId: null,
    vozId: null,
    volumeMusica: 0.2,
    ilustrativo: false,
    imovelId: "CA2660",
    confirmados: ["3 quartos", "suite com closet", "banheiro com 2 cubas", "area gourmet", "reserva do parque"],
    cenas: [
      {
        id: "c2660-c1",
        ativoId: "a0000000-0000-4000-8000-000000000001",
        legenda: "Reserva do Parque · Fachada imponente com garagem",
        movimento: "aproximar",
        enquadramento: "preencher",
        prompt: "Fachada contemporânea em condomínio aberto com portão amplo e paisagismo moderno",
      },
      {
        id: "c2660-c2",
        ativoId: "a0000000-0000-4000-8000-000000000002",
        legenda: "Living Integrado · Salas de estar e jantar em conceito aberto",
        movimento: "panorama",
        enquadramento: "preencher",
        prompt: "Sala de estar ampla conectada à sala de jantar com iluminação em LED e piso porcelanato",
      },
      {
        id: "c2660-c3",
        ativoId: "a0000000-0000-4000-8000-000000000003",
        legenda: "Suíte Master com Closet · Conforto absoluto e cuba dupla",
        movimento: "aproximar",
        enquadramento: "preencher",
        prompt: "Dormitório do casal espaçoso com closet planejado e acabamento refinado",
      },
      {
        id: "c2660-c4",
        ativoId: "a0000000-0000-4000-8000-000000000004",
        legenda: "Espaço Gourmet · Perfeito para receber a família e amigos",
        movimento: "afastar",
        enquadramento: "preencher",
        prompt: "Área gourmet com churrasqueira revestida e bancada de granito integrada ao quintal",
      },
      {
        id: "c2660-c5",
        ativoId: "a0000000-0000-4000-8000-000000000005",
        legenda: "Casa Nova Imóveis · Agende sua visita na Reserva do Parque",
        movimento: "fixo",
        enquadramento: "preencher",
        prompt: "Perspectiva noturna iluminada da fachada pronta para morar",
      },
    ],
    ativos: [],
    comentarios: [],
    geracoes: [],
    aprovado: {
      em: new Date().toISOString(),
      autorId: "sistema",
      autorNome: "Diretoria Casa Nova Imóveis",
    },
    render: {
      id: "r2660-0000-4000-8000-000000000001",
      revisao: 1,
      estado: "pronto",
      arquivo: "tour_ca2660_reserva_do_parque.mp4",
      formato: "vertical",
      legendas: "nenhuma",
      tamanho: 3826785,
      iniciadoEm: new Date().toISOString(),
    },
  },
  "c2648000-0002-4000-8000-000000002648": {
    id: "c2648000-0002-4000-8000-000000002648",
    empresaId: "casanova",
    autorId: "sistema",
    revisao: 1,
    atualizadoEm: new Date().toISOString(),
    titulo: "Casa de Alto Padrão de 250 m² com Piscina no Jardim Itália (CA2648)",
    objetivo: "imovel",
    duracao: 23,
    formato: "vertical",
    chamada: "Casa Nova Imóveis · Exclusividade e sofisticação no Jardim Itália.",
    narracao:
      "Apresentamos uma oportunidade verdadeiramente única no Jardim Itália. Uma magnífica residência com duzentos e cinquenta metros quadrados de construção, complementada por trinta e dois metros de piscina privativa e pergolado climatizado. Fachada marcante com muro de vidro frontal, garagem coberta para quatro veículos e área gourmet sofisticada. O imóvel ideal para quem exige o mais alto padrão em Tangará da Serra. Casa Nova Imóveis, seu novo lar está aqui.",
    trilha: "arquivo",
    musicaId: null,
    vozId: null,
    volumeMusica: 0.2,
    ilustrativo: false,
    imovelId: "CA2648",
    confirmados: ["250 m2 construidos", "piscina privativa", "pergolado climatizado", "muro de vidro", "jardim italia"],
    cenas: [
      {
        id: "c2648-c1",
        ativoId: "a0000000-0000-4000-8000-000000000001",
        legenda: "Jardim Itália · Muro de vidro e fachada monumental",
        movimento: "aproximar",
        enquadramento: "preencher",
        prompt: "Fachada de alto padrão com muro de vidro temperado e garagem imponente para 4 veículos",
      },
      {
        id: "c2648-c2",
        ativoId: "a0000000-0000-4000-8000-000000000002",
        legenda: "Piscina e Pergolado Climatizado · Lazer de resort em casa",
        movimento: "panorama",
        enquadramento: "preencher",
        prompt: "Área de lazer com piscina de alvenaria e pergolado climatizado contemporâneo",
      },
      {
        id: "c2648-c3",
        ativoId: "a0000000-0000-4000-8000-000000000003",
        legenda: "Living Social Amplo · Elegância e pé-direito generoso",
        movimento: "aproximar",
        enquadramento: "preencher",
        prompt: "Salas sociais integradas com acabamentos nobres e detalhes em gesso",
      },
      {
        id: "c2648-c4",
        ativoId: "a0000000-0000-4000-8000-000000000004",
        legenda: "Área Gourmet Completa · Churrasqueira e ilha de apoio",
        movimento: "afastar",
        enquadramento: "preencher",
        prompt: "Espaço gourmet de alto padrão com vista panorâmica para a piscina",
      },
      {
        id: "c2648-c5",
        ativoId: "a0000000-0000-4000-8000-000000000005",
        legenda: "Casa Nova Imóveis · Sua mansão no Jardim Itália",
        movimento: "fixo",
        enquadramento: "preencher",
        prompt: "Vista externa crepuscular com iluminação cenográfica elegante",
      },
    ],
    ativos: [],
    comentarios: [],
    geracoes: [],
    aprovado: {
      em: new Date().toISOString(),
      autorId: "sistema",
      autorNome: "Diretoria Casa Nova Imóveis",
    },
    render: {
      id: "r2648-0000-4000-8000-000000000001",
      revisao: 1,
      estado: "pronto",
      arquivo: "tour_ca2648_jardim_italia.mp4",
      formato: "vertical",
      legendas: "nenhuma",
      tamanho: 3856296,
      iniciadoEm: new Date().toISOString(),
    },
  },
  "c2644000-0003-4000-8000-000000002644": {
    id: "c2644000-0003-4000-8000-000000002644",
    empresaId: "casanova",
    autorId: "sistema",
    revisao: 1,
    atualizadoEm: new Date().toISOString(),
    titulo: "Casa Nova com Pé-Direito de 4,5m no Jardim Tanaka (CA2644)",
    objetivo: "imovel",
    duracao: 20,
    formato: "vertical",
    chamada: "Casa Nova Imóveis · Conforto moderno a 3 minutos do centro.",
    narracao:
      "Conheça esta casa novinha no Jardim Tanaka, localizada a apenas três minutos do centro de Tangará da Serra. Com cento e setenta e nove metros quadrados de construção, o imóvel impressiona pelo living integrado com pé-direito de quatro metros e meio. São três dormitórios, incluindo uma suíte master exuberante, espaço gourmet para receber amigos e garagem coberta. Um projeto moderno e pronto para financiar. Venha conhecer com a Casa Nova!",
    trilha: "arquivo",
    musicaId: null,
    vozId: null,
    volumeMusica: 0.2,
    ilustrativo: false,
    imovelId: "CA2644",
    confirmados: ["pe-direito de 4,5m", "3 quartos", "suite master", "jardim tanaka", "3 minutos do centro"],
    cenas: [
      {
        id: "c2644-c1",
        ativoId: "a0000000-0000-4000-8000-000000000001",
        legenda: "Jardim Tanaka · Arquitetura moderna a 3 min do centro",
        movimento: "aproximar",
        enquadramento: "preencher",
        prompt: "Fachada linear com platibanda e acabamento em cimento queimado",
      },
      {
        id: "c2644-c2",
        ativoId: "a0000000-0000-4000-8000-000000000002",
        legenda: "Living com Pé-Direito de 4,5m · Iluminação e amplitude",
        movimento: "panorama",
        enquadramento: "preencher",
        prompt: "Sala com pé-direito duplo de 4,5 metros e esquadrias de alta qualidade",
      },
      {
        id: "c2644-c3",
        ativoId: "a0000000-0000-4000-8000-000000000003",
        legenda: "Cozinha Gourmet Integrada · Perfeita funcionalidade",
        movimento: "aproximar",
        enquadramento: "preencher",
        prompt: "Cozinha com bancada em ilha conectada à sala principal",
      },
      {
        id: "c2644-c4",
        ativoId: "a0000000-0000-4000-8000-000000000004",
        legenda: "Suíte Master Aconchegante · Privacidade e requinte",
        movimento: "afastar",
        enquadramento: "preencher",
        prompt: "Dormitório master com espaço para closet e banheiro refinado",
      },
      {
        id: "c2644-c5",
        ativoId: "a0000000-0000-4000-8000-000000000005",
        legenda: "Casa Nova Imóveis · Pronto para morar no Jardim Tanaka",
        movimento: "fixo",
        enquadramento: "preencher",
        prompt: "Vista final noturna da residência iluminada",
      },
    ],
    ativos: [],
    comentarios: [],
    geracoes: [],
    aprovado: {
      em: new Date().toISOString(),
      autorId: "sistema",
      autorNome: "Diretoria Casa Nova Imóveis",
    },
    render: {
      id: "r2644-0000-4000-8000-000000000001",
      revisao: 1,
      estado: "pronto",
      arquivo: "tour_ca2644_jardim_tanaka.mp4",
      formato: "vertical",
      legendas: "nenhuma",
      tamanho: 3785922,
      iniciadoEm: new Date().toISOString(),
    },
  },
  "79658124-290b-4d26-9dee-2de6f5728514": {
    id: "79658124-290b-4d26-9dee-2de6f5728514",
    empresaId: "casanova",
    autorId: "sistema",
    revisao: 1,
    atualizadoEm: new Date().toISOString(),
    titulo: "Casa com 3 quartos e 1 suíte no Parque do Bosque (CA2235)",
    objetivo: "imovel",
    duracao: 23,
    formato: "vertical",
    chamada: "Casa Nova Imóveis · Oportunidade no Parque do Bosque.",
    narracao:
      "Conheça esta linda residência no Parque do Bosque com três quartos, sendo uma suíte espaçosa, sala aconchegante, cozinha com móveis planejados, lavanderia fechada e portão eletrônico. Pronta para morar e apta a financiamento com a Casa Nova Imóveis!",
    trilha: "arquivo",
    musicaId: null,
    vozId: null,
    volumeMusica: 0.2,
    ilustrativo: false,
    imovelId: "565b5ada-cee2-4e21-a4b0-912b07e24810",
    confirmados: [
      "suite",
      "3 quartos",
      "cozinha planejada",
      "lavanderia",
      "parque do bosque",
      "portao com motor",
      "cameras",
      "cerca eletrica",
    ],
    cenas: [
      {
        id: "c7960000-0001-4000-8000-000000000001",
        ativoId: "a0000000-0000-4000-8000-000000000001",
        legenda: "Parque do Bosque · Tangará da Serra - MT",
        movimento: "aproximar",
        enquadramento: "preencher",
        prompt: "Fachada residencial da casa no Parque do Bosque em Tangará da Serra.",
      },
      {
        id: "c7960000-0002-4000-8000-000000000002",
        ativoId: "a0000000-0000-4000-8000-000000000002",
        legenda: "Living Confortável & Cozinha com Móveis",
        movimento: "panorama",
        enquadramento: "preencher",
        prompt: "Ambientes internos, sala e cozinha com móveis planejados de qualidade.",
      },
      {
        id: "c7960000-0003-4000-8000-000000000003",
        ativoId: "a0000000-0000-4000-8000-000000000003",
        legenda: "Suíte do Casal & Dormitórios Amplos",
        movimento: "aproximar",
        enquadramento: "preencher",
        prompt: "Suíte aconchegante com banheiro privativo e dormitórios bem iluminados.",
      },
      {
        id: "c7960000-0004-4000-8000-000000000004",
        ativoId: "a0000000-0000-4000-8000-000000000004",
        legenda: "Segurança Total · Portão Eletrônico & Câmeras",
        movimento: "afastar",
        enquadramento: "preencher",
        prompt: "Área externa segura com cerca elétrica, câmeras e portão de elevação.",
      },
      {
        id: "c7960000-0005-4000-8000-000000000005",
        ativoId: "a0000000-0000-4000-8000-000000000005",
        legenda: "Casa Nova Imóveis · Apta a Financiamento",
        movimento: "fixo",
        enquadramento: "preencher",
        prompt: "Fachada diurna com selo de apta a financiamento da Casa Nova Imóveis.",
      },
    ],
    ativos: [],
    comentarios: [],
    geracoes: [],
    aprovado: {
      em: new Date().toISOString(),
      autorId: "sistema",
      autorNome: "Diretoria Casa Nova Imóveis",
    },
    render: {
      id: "r7960000-0000-4000-8000-000000000001",
      revisao: 1,
      estado: "pronto",
      arquivo: "CasaNova_v2_WhatsApp_23s_Oficial.mp4",
      formato: "vertical",
      legendas: "nenhuma",
      tamanho: 7240192,
      iniciadoEm: new Date().toISOString(),
    },
  },
};

// Aliases para resolução rápida
const MAPA_ALIAS_FALLBACK: Record<string, string> = {
  ca2623: "c2623000-0004-4000-8000-000000002623",
  CA2623: "c2623000-0004-4000-8000-000000002623",
  "casa-parque-do-bosque-ca2623": "c2623000-0004-4000-8000-000000002623",
  ca2660: "c2660000-0001-4000-8000-000000002660",
  CA2660: "c2660000-0001-4000-8000-000000002660",
  "casa-reserva-do-parque-ca2660": "c2660000-0001-4000-8000-000000002660",
  ca2648: "c2648000-0002-4000-8000-000000002648",
  CA2648: "c2648000-0002-4000-8000-000000002648",
  "casa-jardim-italia-ca2648": "c2648000-0002-4000-8000-000000002648",
  ca2644: "c2644000-0003-4000-8000-000000002644",
  CA2644: "c2644000-0003-4000-8000-000000002644",
  "casa-jardim-tanaka-ca2644": "c2644000-0003-4000-8000-000000002644",
  ca2235: "79658124-290b-4d26-9dee-2de6f5728514",
  CA2235: "79658124-290b-4d26-9dee-2de6f5728514",
  "casa-parque-do-bosque-ca2235": "79658124-290b-4d26-9dee-2de6f5728514",
};

export function obterProjetoOficialFallback(idOuSlug: string | null): Projeto | null {
  if (!idOuSlug) return null;
  const idReal = MAPA_ALIAS_FALLBACK[idOuSlug] ?? PROJETOS_OFICIAIS_MAP[idOuSlug]?.id ?? idOuSlug;
  return PROJETOS_FALLBACK_COMPLETOS[idReal] ?? null;
}

export function combinarComProjetosOficiais(listaServidor: ResumoEstudio[]): ResumoEstudio[] {
  const itensOficiais: ResumoEstudio[] = Object.values(PROJETOS_FALLBACK_COMPLETOS).map((p) => ({
    id: p.id,
    titulo: p.titulo,
    cenas: p.cenas.length,
    temRender: true,
    ehMaisRecente: false,
    aprovado: true,
    aprovadoEm: p.aprovado?.em,
    atualizadoEm: p.atualizadoEm,
    imovelId: p.imovelId,
    duracao: p.duracao,
    revisao: p.revisao,
  }));

  const mapa = new Map<string, ResumoEstudio>();
  for (const item of itensOficiais) {
    mapa.set(item.id, item);
  }
  for (const s of listaServidor) {
    mapa.set(s.id, {
      ...mapa.get(s.id),
      ...s,
    });
  }
  return Array.from(mapa.values());
}

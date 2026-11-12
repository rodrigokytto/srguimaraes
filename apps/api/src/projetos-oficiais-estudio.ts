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
    id: "09b0b0f3-84cd-4c75-9bbd-c310e3c5cc03",
    slug: "projeto-novo-09b0b0f3",
    uuid: "09b0b0f3-84cd-4c75-9bbd-c310e3c5cc03",
    pastaAcervo: "leopastel",
    titulo: "Residencial Léo Pastel · Arquitetura Linear Minimalista (09b0b0f3)",
    videoUrl: "/videos/CasaNova_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4",
    arquivoVideo: "CasaNova_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4",
    tamanho: 3785922,
    duracao: 23,
    voz: "feminina",
    locutor: "Francisca Neural (Voz Feminina Acolhedora)",
    chamada: "Casa Nova Imóveis · Do projeto à chave na mão.",
    narracao:
      "Mais do que quatro paredes: um verdadeiro refúgio de paz. Arquitetura linear minimalista com pedra natural e garagem coberta. Ambientes internos amplos em tons suaves e conceito aberto. Varanda gourmet integrada ao jardim e piscina privativa. Construa com a Casa Nova Imóveis: do projeto à chave na mão!",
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
        legenda: "Iluminação Noturna Golden Hour · Casa Nova Imóveis",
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
    videoUrl: "/videos/CasaNova_Projeto1_Residencial_Fabiano_WhatsApp_23s.mp4",
    arquivoVideo: "CasaNova_Projeto1_Residencial_Fabiano_WhatsApp_23s.mp4",
    tamanho: 3826785,
    duracao: 23,
    voz: "masculina",
    locutor: "Antônio Neural (Voz Masculina Emotiva)",
    chamada: "Casa Nova Imóveis · Seu sonho tem endereço.",
    narracao:
      "Do canteiro de obras à realização do seu maior sonho. O Residencial Fabiano une fachada imponente e iluminação em LED. Living integrado com pé-direito alto e acabamento em porcelanato. Área gourmet completa com piscina privativa para sua família. Casa Nova Imóveis: segurança e perfeição do terreno à chave!",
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
        legenda: "Iluminação Noturna Golden Hour · Casa Nova Imóveis",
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
    videoUrl: "/videos/CasaNova_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4",
    arquivoVideo: "CasaNova_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4",
    tamanho: 3785922,
    duracao: 23,
    voz: "feminina",
    locutor: "Francisca Neural (Voz Feminina Acolhedora)",
    chamada: "Casa Nova Imóveis · Do projeto à chave na mão.",
    narracao:
      "Mais do que quatro paredes: um verdadeiro refúgio de paz. Arquitetura linear minimalista com pedra natural e garagem coberta. Ambientes internos amplos em tons suaves e conceito aberto. Varanda gourmet integrada ao jardim e piscina privativa. Construa com a Casa Nova Imóveis: do projeto à chave na mão!",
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
        legenda: "Iluminação Noturna Golden Hour · Casa Nova Imóveis",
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
    videoUrl: "/videos/CasaNova_Projeto3_Residencial_Patricia_WhatsApp_21s.mp4",
    arquivoVideo: "CasaNova_Projeto3_Residencial_Patricia_WhatsApp_21s.mp4",
    tamanho: 3792955,
    duracao: 23,
    voz: "feminina",
    locutor: "Francisca Neural (Voz Feminina Sofisticada)",
    chamada: "Casa Nova Imóveis · Excelência em Tangará da Serra.",
    narracao:
      "Engenharia de precisão que transforma o terreno em obra-prima. Residencial Patrícia: pórtico monumental, brise e iluminação LED. Sala monumental com pé-direito duplo e iluminação abundante. Piscina revestida em pedra natural e espaço gourmet completo. Casa Nova Imóveis: excelência absoluta em Tangará da Serra!",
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
        legenda: "Iluminação Noturna Golden Hour · Casa Nova Imóveis",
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
    videoUrl: "/videos/CasaNova_Projeto4_Sobrado_Contemporaneo_WhatsApp_23s.mp4",
    arquivoVideo: "CasaNova_Projeto4_Sobrado_Contemporaneo_WhatsApp_23s.mp4",
    tamanho: 3856296,
    duracao: 23,
    voz: "masculina",
    locutor: "Antônio Neural (Voz Masculina Inspiradora)",
    chamada: "Casa Nova Imóveis · Realize seu projeto de alto padrão.",
    narracao:
      "A evolução de uma grande conquista, planejada em cada detalhe. Sobrado Contemporâneo com brises amadeirados e varanda panorâmica. Living com escada escultural iluminada e pé-direito duplo. Área de lazer com cascata, deck de madeira e espaço gourmet. Casa Nova Imóveis: realize seu projeto de alto padrão conosco!",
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
        legenda: "Iluminação Noturna Golden Hour · Casa Nova Imóveis",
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
    videoUrl: "/videos/CasaNova_v2_WhatsApp_23s_Oficial.mp4",
    arquivoVideo: "CasaNova_v2_WhatsApp_23s_Oficial.mp4",
    tamanho: 7240192,
    duracao: 23,
    voz: "feminina",
    locutor: "Francisca Neural (Voz Feminina Acolhedora)",
    chamada: "Casa Nova Imóveis · Oportunidade no Parque do Bosque.",
    narracao:
      "Conheça esta linda residência no Parque do Bosque com três quartos, sendo uma suíte espaçosa, sala aconchegante, cozinha com móveis planejados, lavanderia fechada e portão eletrônico. Pronta para morar e apta a financiamento com a Casa Nova Imóveis em Tangará da Serra!",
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
        legenda: "Casa Nova Imóveis · Apta a Financiamento",
        movimento: "fixo",
        prompt: "Fachada diurna com selo de apta a financiamento da Casa Nova Imóveis.",
      },
    ],
  },
];

export function encontrarProjetoOficial(idOuSlug: string): ProjetoOficialInfo | undefined {
  return PROJETOS_OFICIAIS_ESTUDIO.find(
    (o) => o.uuid === idOuSlug || o.slug === idOuSlug || o.id === idOuSlug || o.aliases?.includes(idOuSlug),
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
      motor: "nossacasa",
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
        nome: "Trilha Instrumental Cinematográfica Casa Nova.mp3",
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
      autorNome: "Diretoria Casa Nova Imóveis",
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

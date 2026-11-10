import type { Projeto } from "./estudio-modelo.ts";

export interface ProjetoOficialInfo {
  id: string;
  slug: string;
  uuid: string;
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
    titulo: "Residencial Léo Pastel · Arquitetura Linear Minimalista (09b0b0f3)",
    videoUrl: "/videos/CasaNova_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4",
    arquivoVideo: "CasaNova_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4",
    tamanho: 5100000,
    duracao: 20,
    voz: "feminina",
    locutor: "Francisca Neural (Voz Feminina Acolhedora)",
    chamada: "Casa Nova Imóveis · Do projeto à chave na mão.",
    narracao:
      "Mais do que quatro paredes... um verdadeiro refúgio de paz. Arquitetura linear contemporânea, garagem coberta e espaços integrados para viver cada instante com leveza e segurança. Construa com quem cuida de cada detalhe. Casa Nova Imóveis... do projeto à chave na mão.",
    confirmados: ["garagem", "varanda", "sala de estar", "suite", "platibanda moderna"],
    cenas: [
      {
        id: "c5000000-0005-4000-8000-000000000001",
        legenda: "Tangará da Serra - MT · Implantação do Lote",
        movimento: "aproximar",
        prompt: "Laser scan no terreno com enquadramento das divisas.",
      },
      {
        id: "c5000000-0005-4000-8000-000000000002",
        legenda: "Projeto Linear Moderno · Platibanda & Traços Puros",
        movimento: "panorama",
        prompt: "Geometria minimalista e cobertura embutida com platibanda.",
      },
      {
        id: "c5000000-0005-4000-8000-000000000003",
        legenda: "Residencial Léo Pastel · Refúgio de Paz & Design",
        movimento: "aproximar",
        prompt: "Fachada moderna com pilar em pedra e jardim frontal.",
      },
      {
        id: "c5000000-0005-4000-8000-000000000004",
        legenda: "Garagem Coberta & Espaços para Toda a Família",
        movimento: "afastar",
        prompt: "Garagem funcional com acesso direto aos ambientes sociais.",
      },
      {
        id: "c5000000-0005-4000-8000-000000000005",
        legenda: "Casa Nova Imóveis · Seu Sonho tem Endereço",
        movimento: "fixo",
        prompt: "Encerramento oficial com logotipo Casa Nova e WhatsApp (65) 99902-5800.",
      },
    ],
  },

  {
    id: "fab1a000-0001-4000-8000-000000000001",
    slug: "residencial-fabiano",
    uuid: "fab1a000-0001-4000-8000-000000000001",
    titulo: "Residencial Fabiano · Fachada Nobre & Paisagismo Tropical",
    videoUrl: "/videos/CasaNova_Projeto1_Residencial_Fabiano_WhatsApp_23s.mp4",
    arquivoVideo: "CasaNova_Projeto1_Residencial_Fabiano_WhatsApp_23s.mp4",
    tamanho: 6500000,
    duracao: 22,
    voz: "masculina",
    locutor: "Antônio Neural (Voz Masculina Emotiva)",
    chamada: "Casa Nova Imóveis · Seu sonho tem endereço.",
    narracao:
      "Olhe para este terreno. É aqui... que a sua nova vida começa. Um projeto moderno, com imponente portal de entrada, paisagismo tropical e ambientes pensados para acolher quem você mais ama. Do primeiro traço à entrega das chaves. Casa Nova Imóveis... seu sonho tem endereço.",
    confirmados: ["garagem", "varanda", "gourmet", "suite", "sala de estar"],
    cenas: [
      {
        id: "c1000000-0001-4000-8000-000000000001",
        legenda: "Tangará da Serra - MT · Terreno & Início da Obra",
        movimento: "aproximar",
        prompt: "Laser scan holográfico neon sobre o terreno em Tangará da Serra.",
      },
      {
        id: "c1000000-0001-4000-8000-000000000002",
        legenda: "Construção Personalizada · Engenharia & Estrutura 3D",
        movimento: "panorama",
        prompt: "Transição holográfica 3D revelando a fundação e a estrutura.",
      },
      {
        id: "c1000000-0001-4000-8000-000000000003",
        legenda: "Fachada Nobre · Portal de Entrada & Paisagismo Tropical",
        movimento: "aproximar",
        prompt: "Fachada contemporânea com pedra natural, vidro e palmeiras.",
      },
      {
        id: "c1000000-0001-4000-8000-000000000004",
        legenda: "Ambientes Integrados & Acabamento de Alto Padrão",
        movimento: "afastar",
        prompt: "Espaços amplos integrados para convivência familiar com conforto.",
      },
      {
        id: "c1000000-0001-4000-8000-000000000005",
        legenda: "Casa Nova Imóveis · Do Projeto à Chave na Mão",
        movimento: "fixo",
        prompt: "Encerramento oficial com logotipo Casa Nova e WhatsApp (65) 99902-5800.",
      },
    ],
  },
  {
    id: "1e09a57e-0002-4000-8000-000000000002",
    slug: "residencial-leo-pastel",
    uuid: "1e09a57e-0002-4000-8000-000000000002",
    titulo: "Residencial Léo Pastel · Arquitetura Linear Minimalista",
    videoUrl: "/videos/CasaNova_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4",
    arquivoVideo: "CasaNova_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4",
    tamanho: 5100000,
    duracao: 20,
    voz: "feminina",
    locutor: "Francisca Neural (Voz Feminina Acolhedora)",
    chamada: "Casa Nova Imóveis · Do projeto à chave na mão.",
    narracao:
      "Mais do que quatro paredes... um verdadeiro refúgio de paz. Arquitetura linear contemporânea, garagem coberta e espaços integrados para viver cada instante com leveza e segurança. Construa com quem cuida de cada detalhe. Casa Nova Imóveis... do projeto à chave na mão.",
    confirmados: ["garagem", "varanda", "sala de estar", "suite"],
    cenas: [
      {
        id: "c2000000-0002-4000-8000-000000000001",
        legenda: "Tangará da Serra - MT · Implantação do Lote",
        movimento: "aproximar",
        prompt: "Laser scan no terreno com enquadramento das divisas.",
      },
      {
        id: "c2000000-0002-4000-8000-000000000002",
        legenda: "Projeto Linear Moderno · Platibanda & Traços Puros",
        movimento: "panorama",
        prompt: "Geometria minimalista e cobertura embutida com platibanda.",
      },
      {
        id: "c2000000-0002-4000-8000-000000000003",
        legenda: "Residencial Léo Pastel · Refúgio de Paz & Design",
        movimento: "aproximar",
        prompt: "Fachada moderna com pilar em pedra e jardim frontal.",
      },
      {
        id: "c2000000-0002-4000-8000-000000000004",
        legenda: "Garagem Coberta & Espaços para Toda a Família",
        movimento: "afastar",
        prompt: "Garagem funcional com acesso direto aos ambientes sociais.",
      },
      {
        id: "c2000000-0002-4000-8000-000000000005",
        legenda: "Casa Nova Imóveis · Seu Sonho tem Endereço",
        movimento: "fixo",
        prompt: "Encerramento oficial com logotipo Casa Nova e WhatsApp (65) 99902-5800.",
      },
    ],
  },
  {
    id: "9a781c1a-0003-4000-8000-000000000003",
    slug: "residencial-patricia",
    uuid: "9a781c1a-0003-4000-8000-000000000003",
    titulo: "Residencial Patrícia · Alto Padrão com Garagem Dupla",
    videoUrl: "/videos/CasaNova_Projeto3_Residencial_Patricia_WhatsApp_21s.mp4",
    arquivoVideo: "CasaNova_Projeto3_Residencial_Patricia_WhatsApp_21s.mp4",
    tamanho: 6800000,
    duracao: 21,
    voz: "feminina",
    locutor: "Francisca Neural (Voz Feminina Sofisticada)",
    chamada: "Casa Nova Imóveis · Seu sonho tem endereço.",
    narracao:
      "Você já imaginou acordar todos os dias... exatamente onde sempre sonhou? Uma residência imponente, com garagem ampla, acabamentos nobres e total privacidade para sua família. Nós cuidamos da engenharia, do financiamento e de toda a execução. Casa Nova Imóveis... seu sonho tem endereço.",
    confirmados: ["garagem", "varanda", "gourmet", "suite", "sala de estar"],
    cenas: [
      {
        id: "c3000000-0003-4000-8000-000000000001",
        legenda: "Tangará da Serra - MT · Obra em Andamento",
        movimento: "aproximar",
        prompt: "Escaneamento a laser na obra estrutural em Tangará da Serra.",
      },
      {
        id: "c3000000-0003-4000-8000-000000000002",
        legenda: "Engenharia de Precisão · Planta & Estrutura Robusta",
        movimento: "panorama",
        prompt: "Holograma 3D da planta baixa e das suítes integradas.",
      },
      {
        id: "c3000000-0003-4000-8000-000000000003",
        legenda: "Residencial Patrícia · Garagem Dupla & Platibanda Nobre",
        movimento: "aproximar",
        prompt: "Vista isométrica 3D detalhada com carros na garagem e portões.",
      },
      {
        id: "c3000000-0003-4000-8000-000000000004",
        legenda: "Suítes Confortáveis & Área de Convivência Exclusiva",
        movimento: "afastar",
        prompt: "Ambientes íntimos com ventilação cruzada e luz natural.",
      },
      {
        id: "c3000000-0003-4000-8000-000000000005",
        legenda: "Casa Nova Imóveis · Engenharia & Financiamento Completo",
        movimento: "fixo",
        prompt: "Encerramento oficial com logotipo Casa Nova e WhatsApp (65) 99902-5800.",
      },
    ],
  },
  {
    id: "0666c51c-d250-45c9-a014-9779da17ac01",
    slug: "sobrado-contemporaneo",
    uuid: "0666c51c-d250-45c9-a014-9779da17ac01",
    titulo: "Sobrado Contemporâneo Final · 2 Pavimentos & Varanda",
    videoUrl: "/videos/CasaNova_Projeto4_Sobrado_Contemporaneo_WhatsApp_23s.mp4",
    arquivoVideo: "CasaNova_Projeto4_Sobrado_Contemporaneo_WhatsApp_23s.mp4",
    tamanho: 5800000,
    duracao: 22,
    voz: "masculina",
    locutor: "Antônio Neural (Voz Masculina Inspiradora)",
    chamada: "Casa Nova Imóveis · Seu sonho tem endereço.",
    narracao:
      "Cada grande conquista... merece um endereço inesquecível. Dois pavimentos de pura sofisticação, vista panorâmica, pé-direito duplo e um projeto arquitetônico extraordinário em Tangará da Serra. A realização da sua família com segurança e garantia total. Casa Nova Imóveis... seu sonho tem endereço.",
    confirmados: ["sobrado", "garagem", "varanda", "gourmet", "suite", "sala de estar"],
    cenas: [
      {
        id: "c4000000-0004-4000-8000-000000000001",
        legenda: "Tangará da Serra - MT · Implantação da Mansão",
        movimento: "aproximar",
        prompt: "Laser scan neon no terreno amplo com topografia privilegiada.",
      },
      {
        id: "c4000000-0004-4000-8000-000000000002",
        legenda: "Sobrado Arquitetônico · Dois Pavimentos de Conquista",
        movimento: "panorama",
        prompt: "Transição 3D da estrutura com pé-direito duplo e mezanino.",
      },
      {
        id: "c4000000-0004-4000-8000-000000000003",
        legenda: "Sobrado Contemporâneo · Varanda Panorâmica & Jardim",
        movimento: "aproximar",
        prompt: "Fachada imponente de 2 pavimentos com árvores e calçada nobre.",
      },
      {
        id: "c4000000-0004-4000-8000-000000000004",
        legenda: "Pé-Direito Duplo & Ambientes Nobres em Tangará",
        movimento: "afastar",
        prompt: "Living integrado com luz natural e vista para o jardim.",
      },
      {
        id: "c4000000-0004-4000-8000-000000000005",
        legenda: "Casa Nova Imóveis · Realização com Garantia Total",
        movimento: "fixo",
        prompt: "Encerramento oficial com logotipo Casa Nova e WhatsApp (65) 99902-5800.",
      },
    ],
  },
];

export function converterProjetoOficial(info: ProjetoOficialInfo, empresaId: string, autorId: string): Projeto {
  const agora = new Date().toISOString();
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
    trilha: "original",
    musicaId: null,
    vozId: null,
    volumeMusica: 0.18,
    ilustrativo: true,
    imovelId: null,
    confirmados: info.confirmados,
    cenas: info.cenas.map((c) => ({
      id: c.id,
      ativoId: "a0000000-0000-4000-8000-000000000001",
      legenda: c.legenda,
      movimento: c.movimento,
      enquadramento: "inteiro",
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
    },
    ativos: [
      {
        id: "a0000000-0000-4000-8000-000000000001",
        nome: "Fachada_Oficial_3D.jpg",
        mime: "image/jpeg",
        tamanho: 250000,
        tipo: "imagem",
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

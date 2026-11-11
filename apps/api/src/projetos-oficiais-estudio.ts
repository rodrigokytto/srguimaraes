import type { Projeto } from "./estudio-modelo.ts";

export interface ProjetoOficialInfo {
  id: string;
  slug: string;
  pastaAcervo: "fabiano" | "leopastel" | "patricia" | "sobrado";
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
    ativoId: string;
    nomeArquivo: string;
    arquivoAcervo: string;
    legenda: string;
    movimento: "aproximar" | "afastar" | "panorama" | "fixo";
    prompt: string;
  }[];
}

export const ATIVO_VOZ_OFICIAL_ID = "a0000000-0000-4000-8000-000000000006";
export const ATIVO_MUSICA_OFICIAL_ID = "a0000000-0000-4000-8000-000000000007";

function criarCenasAcervo(
  prefixoCena: string,
  legendas: [string, string, string, string, string],
): ProjetoOficialInfo["cenas"] {
  return [
    {
      id: `${prefixoCena}-4000-8000-000000000001`,
      ativoId: "a0000000-0000-4000-8000-000000000001",
      nomeArquivo: "01_Canteiro_de_Obras_Estrutural_9x16.jpg",
      arquivoAcervo: "c1_obra.jpg",
      legenda: legendas[0],
      movimento: "aproximar",
      prompt: "Transição Laser Scan Holográfico do canteiro de obras para a fachada finalizada no mesmo ângulo.",
    },
    {
      id: `${prefixoCena}-4000-8000-000000000002`,
      ativoId: "a0000000-0000-4000-8000-000000000002",
      nomeArquivo: "02_Fachada_Principal_Diurna_3D_9x16.jpg",
      arquivoAcervo: "c2_fachada_dia.jpg",
      legenda: legendas[1],
      movimento: "aproximar",
      prompt: "Fotografia arquitetônica editorial diurna da fachada principal com paisagismo.",
    },
    {
      id: `${prefixoCena}-4000-8000-000000000003`,
      ativoId: "a0000000-0000-4000-8000-000000000003",
      nomeArquivo: "03_Living_Integrado_Pe_Direito_9x16.jpg",
      arquivoAcervo: "c3_living.jpg",
      legenda: legendas[2],
      movimento: "panorama",
      prompt: "Ambiente interno de living integrado com iluminação em LED quente e esquadrias amplas.",
    },
    {
      id: `${prefixoCena}-4000-8000-000000000004`,
      ativoId: "a0000000-0000-4000-8000-000000000004",
      nomeArquivo: "04_Espaco_Gourmet_e_Piscina_9x16.jpg",
      arquivoAcervo: "c4_gourmet.jpg",
      legenda: legendas[3],
      movimento: "aproximar",
      prompt: "Área gourmet integrada à piscina privativa com cascata e deck amadeirado.",
    },
    {
      id: `${prefixoCena}-4000-8000-800000000005`,
      ativoId: "a0000000-0000-4000-8000-000000000005",
      nomeArquivo: "05_Fachada_Noturna_Golden_Hour_9x16.jpg",
      arquivoAcervo: "c5_fachada_noite.jpg",
      legenda: legendas[4],
      movimento: "afastar",
      prompt: "Transição Golden Hour ao entardecer com iluminação cênica arquitetônica em LED.",
    },
  ];
}

export const PROJETOS_OFICIAIS_ESTUDIO: ProjetoOficialInfo[] = [
  {
    id: "09b0b0f3-84cd-4c75-9bbd-c310e3c5cc03",
    slug: "projeto-novo-09b0b0f3",
    pastaAcervo: "leopastel",
    uuid: "09b0b0f3-84cd-4c75-9bbd-c310e3c5cc03",
    titulo: "Residencial Léo Pastel · Arquitetura Linear Minimalista (09b0b0f3)",
    videoUrl: "/videos/CasaNova_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4",
    arquivoVideo: "CasaNova_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4",
    tamanho: 6188810,
    duracao: 21,
    voz: "feminina",
    locutor: "Francisca Neural (Voz Feminina Acolhedora)",
    chamada: "Casa Nova Imóveis · Do projeto à chave na mão.",
    narracao:
      "Mais do que quatro paredes... um verdadeiro refúgio de paz. Arquitetura linear contemporânea, garagem coberta e espaços integrados para viver cada instante com leveza e segurança. Construa com quem cuida de cada detalhe. Casa Nova Imóveis... do projeto à chave na mão.",
    confirmados: [
      "garagem",
      "varanda",
      "sala de estar",
      "suite",
      "gourmet",
      "piscina",
      "churrasqueira",
      "platibanda moderna",
    ],
    cenas: criarCenasAcervo("c5000000-0005", [
      "Mais do que quatro paredes, um verdadeiro refúgio de paz em Tangará da Serra.",
      "Arquitetura linear contemporânea com platibanda e garagem coberta.",
      "Espaços integrados para viver cada instante com leveza e conforto.",
      "Área gourmet privativa com piscina e lazer completo para sua família.",
      "Construa com quem cuida de cada detalhe: Casa Nova Imóveis.",
    ]),
  },
  {
    id: "fab1a000-0001-4000-8000-000000000001",
    slug: "residencial-fabiano",
    pastaAcervo: "fabiano",
    uuid: "fab1a000-0001-4000-8000-000000000001",
    titulo: "Residencial Fabiano · Fachada Nobre & Paisagismo Tropical",
    videoUrl: "/videos/CasaNova_Projeto1_Residencial_Fabiano_WhatsApp_23s.mp4",
    arquivoVideo: "CasaNova_Projeto1_Residencial_Fabiano_WhatsApp_23s.mp4",
    tamanho: 8018310,
    duracao: 23,
    voz: "masculina",
    locutor: "Antônio Neural (Voz Masculina Emotiva)",
    chamada: "Casa Nova Imóveis · Seu sonho tem endereço.",
    narracao:
      "Olhe para este terreno. É aqui... que a sua nova vida começa. Um projeto moderno, com imponente portal de entrada, paisagismo tropical e ambientes pensados para acolher quem você mais ama. Do primeiro traço à entrega das chaves. Casa Nova Imóveis... seu sonho tem endereço.",
    confirmados: ["garagem", "varanda", "gourmet", "piscina", "churrasqueira", "suite", "sala de estar"],
    cenas: criarCenasAcervo("c1000000-0001", [
      "Olhe para este terreno: é aqui que a sua nova vida começa em Tangará da Serra.",
      "Projeto moderno com imponente portal em pedra natural e paisagismo tropical.",
      "Living integrado com pé-direito duplo e iluminação em sanca de LED.",
      "Espaço gourmet completo com piscina privativa para acolher quem você ama.",
      "Do primeiro traço à entrega das chaves: Casa Nova Imóveis.",
    ]),
  },
  {
    id: "1e09a57e-0002-4000-8000-000000000002",
    slug: "residencial-leo-pastel",
    pastaAcervo: "leopastel",
    uuid: "1e09a57e-0002-4000-8000-000000000002",
    titulo: "Residencial Léo Pastel · Arquitetura Linear Minimalista",
    videoUrl: "/videos/CasaNova_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4",
    arquivoVideo: "CasaNova_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4",
    tamanho: 6188810,
    duracao: 21,
    voz: "feminina",
    locutor: "Francisca Neural (Voz Feminina Acolhedora)",
    chamada: "Casa Nova Imóveis · Do projeto à chave na mão.",
    narracao:
      "Mais do que quatro paredes... um verdadeiro refúgio de paz. Arquitetura linear contemporânea, garagem coberta e espaços integrados para viver cada instante com leveza e segurança. Construa com quem cuida de cada detalhe. Casa Nova Imóveis... do projeto à chave na mão.",
    confirmados: ["garagem", "varanda", "sala de estar", "suite", "gourmet", "piscina", "churrasqueira"],
    cenas: criarCenasAcervo("c2000000-0002", [
      "Mais do que quatro paredes, um verdadeiro refúgio de paz em Tangará da Serra.",
      "Arquitetura linear contemporânea com platibanda e garagem coberta.",
      "Espaços integrados para viver cada instante com leveza e conforto.",
      "Área gourmet privativa com piscina e lazer completo para sua família.",
      "Construa com quem cuida de cada detalhe: Casa Nova Imóveis.",
    ]),
  },
  {
    id: "9a781c1a-0003-4000-8000-000000000003",
    slug: "residencial-patricia",
    pastaAcervo: "patricia",
    uuid: "9a781c1a-0003-4000-8000-000000000003",
    titulo: "Residencial Patrícia · Alto Padrão com Garagem Dupla",
    videoUrl: "/videos/CasaNova_Projeto3_Residencial_Patricia_WhatsApp_21s.mp4",
    arquivoVideo: "CasaNova_Projeto3_Residencial_Patricia_WhatsApp_21s.mp4",
    tamanho: 6884647,
    duracao: 22,
    voz: "feminina",
    locutor: "Francisca Neural (Voz Feminina Sofisticada)",
    chamada: "Casa Nova Imóveis · Seu sonho tem endereço.",
    narracao:
      "Você já imaginou acordar todos os dias... exatamente onde sempre sonhou? Uma residência imponente, com garagem ampla, acabamentos nobres e total privacidade para sua família. Nós cuidamos da engenharia, do financiamento e de toda a execução. Casa Nova Imóveis... seu sonho tem endereço.",
    confirmados: ["garagem", "varanda", "gourmet", "piscina", "churrasqueira", "suite", "sala de estar"],
    cenas: criarCenasAcervo("c3000000-0003", [
      "Você já imaginou acordar todos os dias exatamente onde sempre sonhou?",
      "Residência imponente com garagem dupla, brises de madeira e acabamentos nobres.",
      "Living amplo com luz natural, porcelanato acetinado e integração total.",
      "Área de lazer privativa com churrasqueira gourmet e piscina iluminada.",
      "Nós cuidamos da engenharia, do financiamento e de toda a execução.",
    ]),
  },
  {
    id: "0666c51c-d250-45c9-a014-9779da17ac01",
    slug: "sobrado-contemporaneo",
    pastaAcervo: "sobrado",
    uuid: "0666c51c-d250-45c9-a014-9779da17ac01",
    titulo: "Sobrado Contemporâneo Final · 2 Pavimentos & Varanda",
    videoUrl: "/videos/CasaNova_Projeto4_Sobrado_Contemporaneo_WhatsApp_23s.mp4",
    arquivoVideo: "CasaNova_Projeto4_Sobrado_Contemporaneo_WhatsApp_23s.mp4",
    tamanho: 7076306,
    duracao: 23,
    voz: "masculina",
    locutor: "Antônio Neural (Voz Masculina Inspiradora)",
    chamada: "Casa Nova Imóveis · Seu sonho tem endereço.",
    narracao:
      "Cada grande conquista... merece um endereço inesquecível. Dois pavimentos de pura sofisticação, vista panorâmica, pé-direito duplo e um projeto arquitetônico extraordinário em Tangará da Serra. A realização da sua família com segurança e garantia total. Casa Nova Imóveis... seu sonho tem endereço.",
    confirmados: ["sobrado", "garagem", "varanda", "gourmet", "piscina", "churrasqueira", "suite", "sala de estar"],
    cenas: criarCenasAcervo("c4000000-0004", [
      "Cada grande conquista merece um endereço inesquecível em Tangará da Serra.",
      "Dois pavimentos de pura sofisticação com varanda panorâmica e guarda-corpo em vidro.",
      "Pé-direito duplo imponente com escada escultural iluminada e lustre pendente.",
      "Lazer de resort com piscina de borda infinita, deck e espaço gourmet.",
      "A realização da sua família com segurança e garantia total: Casa Nova Imóveis.",
    ]),
  },
];

export function identificarPastaAcervoPorNome(nomeArquivo: string, tamanhoBytes?: number): ProjetoOficialInfo {
  const n = nomeArquivo.toLowerCase();
  if (n.includes("fabiano") || (tamanhoBytes && Math.abs(tamanhoBytes - 15457249) < 500000)) {
    return PROJETOS_OFICIAIS_ESTUDIO.find((p) => p.pastaAcervo === "fabiano")!;
  }
  if (n.includes("leo") || n.includes("pastel") || (tamanhoBytes && Math.abs(tamanhoBytes - 26000000) < 1500000)) {
    return PROJETOS_OFICIAIS_ESTUDIO.find((p) => p.pastaAcervo === "leopastel")!;
  }
  if (n.includes("patricia") || (tamanhoBytes && Math.abs(tamanhoBytes - 22700000) < 1500000)) {
    return PROJETOS_OFICIAIS_ESTUDIO.find((p) => p.pastaAcervo === "patricia")!;
  }
  return PROJETOS_OFICIAIS_ESTUDIO.find((p) => p.pastaAcervo === "sobrado")!;
}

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
    trilha: "arquivo",
    musicaId: ATIVO_MUSICA_OFICIAL_ID,
    vozId: ATIVO_VOZ_OFICIAL_ID,
    volumeMusica: 0.18,
    ilustrativo: true,
    imovelId: null,
    confirmados: info.confirmados,
    cenas: info.cenas.map((c) => ({
      id: c.id,
      ativoId: c.ativoId,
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
      gerarAoImportar: true,
    },
    ativos: [
      ...info.cenas.map((c) => ({
        id: c.ativoId,
        nome: c.nomeArquivo,
        mime: "image/jpeg",
        tamanho: 480000,
        tipo: "imagem" as const,
      })),
      {
        id: ATIVO_VOZ_OFICIAL_ID,
        nome: `Locução Neural Humanizada · ${info.locutor}.mp3`,
        mime: "audio/mpeg",
        tamanho: 120000,
        tipo: "audio",
      },
      {
        id: ATIVO_MUSICA_OFICIAL_ID,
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

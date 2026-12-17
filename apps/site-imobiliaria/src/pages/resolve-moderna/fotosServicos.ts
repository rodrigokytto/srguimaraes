/**
 * Mapeamento de fotos curadas em alta resolução para os serviços da Resolve Guimarães.
 * Estilo visual: QuintoAndar / Airbnb (iluminação natural, ambiente limpo, foco na execução e no espaço).
 */

export interface FotoServicoInfo {
  url: string;
  alt: string;
  credito?: string;
}

// Imagens fotográficas otimizadas por categoria (alta definição, proporção limpa e carregamento rápido)
export const FOTOS_POR_CATEGORIA: Record<string, FotoServicoInfo> = {
  climatizacao: {
    url: "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=800&q=80",
    alt: "Instalação e manutenção de ar-condicionado split residencial",
  },
  eletrica: {
    url: "https://images.unsplash.com/photo-1621905252507-b35492cc74b4?auto=format&fit=crop&w=800&q=80",
    alt: "Instalação e reparo elétrico residencial profissional",
  },
  hidraulica: {
    url: "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=800&q=80",
    alt: "Reparo hidráulico e instalação de torneiras e encanamentos",
  },
  poco_bomba: {
    url: "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=800&q=80",
    alt: "Bomba d'água e pressurizador para poço artesiano",
  },
  decks_madeira: {
    url: "/videos/acervo/fabiano/cena4_gourmet_piscina.jpg",
    alt: "Deck de madeira nobre para piscina e área gourmet",
  },
  marcenaria: {
    url: "https://images.unsplash.com/photo-1538688525198-9b88f6f53126?auto=format&fit=crop&w=800&q=80",
    alt: "Marcenaria fina e móveis planejados",
  },
  materiais_madeira: {
    url: "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80",
    alt: "Madeiras nobres e insumos para acabamento",
  },
  telhados_calhas: {
    url: "https://images.unsplash.com/photo-1632759145351-1d592919f522?auto=format&fit=crop&w=800&q=80",
    alt: "Manutenção de telhados, calhas e rufos residenciais",
  },
  pintura: {
    url: "https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=800&q=80",
    alt: "Pintura residencial e textura térmica moderna",
  },
  limpeza_pressao: {
    url: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=800&q=80",
    alt: "Lavagem com pressão VAP e limpeza de caixas d'água",
  },
  seguranca: {
    url: "https://images.unsplash.com/photo-1557597774-9d273605dfa9?auto=format&fit=crop&w=800&q=80",
    alt: "Instalação de câmeras CFTV e cerca elétrica",
  },
  montagem: {
    url: "https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=800&q=80",
    alt: "Montagem de móveis e instalação de fechaduras digitais",
  },
  diarias: {
    url: "https://images.unsplash.com/photo-1581244277943-fe4a9c777189?auto=format&fit=crop&w=800&q=80",
    alt: "Marido de aluguel para pequenos reparos concentrados",
  },
  alvenaria: {
    url: "/fotos-imoveis/ca2660/cena_1.jpg",
    alt: "Reformas prediais, alvenaria e acabamentos",
  },
  sinapi_obras: {
    url: "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=800&q=80",
    alt: "Obras civis e engenharia padrão SINAPI Mato Grosso",
  },
  sinapi_materiais: {
    url: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80",
    alt: "Materiais e insumos de construção homologados",
  },
  outros: {
    url: "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=80",
    alt: "Serviços sob medida para residências e empresas",
  },
};

// Fotos específicas para serviços de grande saída (chave = id do serviço)
export const FOTOS_ESPECIFICAS_SERVICOS: Record<string, FotoServicoInfo> = {
  "srv-002": {
    url: "https://images.unsplash.com/photo-1584622781564-1d987f7333c1?auto=format&fit=crop&w=800&q=80",
    alt: "Instalação de chuveiro elétrico 220V com aterramento",
  },
  "srv-003": {
    url: "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=800&q=80",
    alt: "Substituição e manutenção de resistência de chuveiro",
  },
  "srv-006": {
    url: "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=800&q=80",
    alt: "Instalação de torneira monocomando ou gourmet",
  },
  "srv-024": {
    url: "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=800&q=80",
    alt: "Higienização completa e desinfecção anti-fungo de Ar Split",
  },
  "srv-025": {
    url: "https://images.unsplash.com/photo-1621905252507-b35492cc74b4?auto=format&fit=crop&w=800&q=80",
    alt: "Instalação completa de ar condicionado Split Hi-Wall",
  },
  "srv-001": {
    url: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=800&q=80",
    alt: "Montagem e identificação de quadro de distribuição de energia (QDC)",
  },
  "srv-013": {
    url: "/videos/acervo/fabiano/cena4_gourmet_piscina.jpg",
    alt: "Construção e reforma de deck de madeira para piscina",
  },
  "srv-016": {
    url: "https://images.unsplash.com/photo-1538688525198-9b88f6f53126?auto=format&fit=crop&w=800&q=80",
    alt: "Ajuste de portas e móveis planejados",
  },
  "srv-029": {
    url: "https://images.unsplash.com/photo-1632759145351-1d592919f522?auto=format&fit=crop&w=800&q=80",
    alt: "Reparo emergencial de goteiras e telhas quebradas pós-temporal",
  },
  "srv-030": {
    url: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=800&q=80",
    alt: "Limpeza, desobstrução e vedação de calhas e rufos",
  },
};

/** Retorna a foto curada mais apropriada para o serviço ou sua categoria */
export function obterFotoServico(id: string, categoria: string): FotoServicoInfo {
  if (FOTOS_ESPECIFICAS_SERVICOS[id]) {
    return FOTOS_ESPECIFICAS_SERVICOS[id];
  }
  if (FOTOS_POR_CATEGORIA[categoria]) {
    return FOTOS_POR_CATEGORIA[categoria];
  }
  return {
    url: "https://images.unsplash.com/photo-1581244277943-fe4a9c777189?auto=format&fit=crop&w=800&q=80",
    alt: "Serviço residencial Resolve Guimarães Tangará da Serra",
  };
}

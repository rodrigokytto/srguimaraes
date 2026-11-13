export type MidiaVideo = { url: string; titulo: string; descricao?: string; categoria?: string; ordem: number };

export const VIDEOS_DESTAQUES_CATALOGO: Record<string, { url: string; titulo: string; descricao: string }> = {
  AP2670: {
    url: "/videos/tour_ap2670_jardim_europa.mp4",
    titulo: "Tour Virtual com IA · Apartamento no Jardim Europa",
    descricao: "Apresentação completa com 3 quartos, sala integrada, cozinha e área de lazer com piscina.",
  },
  CA2660: {
    url: "/videos/tour_ca2660_reserva_do_parque.mp4",
    titulo: "Tour Virtual com IA · Casa na Reserva do Parque",
    descricao: "Tour cinematográfico em alta definição com narração imobiliária e detalhes da suíte com closet.",
  },
  CA2648: {
    url: "/videos/tour_ca2648_jardim_italia.mp4",
    titulo: "Tour Virtual com IA · Casa de Alto Padrão no Jardim Itália",
    descricao: "Apresentação cinematográfica com piscina, pergolado climatizado e 250 m² de área construída.",
  },
  CA2644: {
    url: "/videos/tour_ca2644_jardim_tanaka.mp4",
    titulo: "Tour Virtual com IA · Casa Nova no Jardim Tanaka",
    descricao: "Living integrado com pé-direito de 4,5m, suíte master e acabamentos premium a 3 minutos do centro.",
  },
  CA2623: {
    url: "/videos/tour_ca2623_parque_do_bosque.mp4",
    titulo: "Tour Virtual com IA · Casa no Parque do Bosque",
    descricao: "Apresentação em vídeo com 3 quartos, suíte master com closet, espaço gourmet e área de lazer.",
  },
  CA2235: {
    url: "/videos/CasaNova_v2_WhatsApp_23s_Oficial.mp4",
    titulo: "Tour Virtual com IA · Casa com 3 quartos no Parque do Bosque",
    descricao:
      "Apresentação cinematográfica com inteligência artificial, narração humanizada e detalhes de engenharia.",
  },
  "565b5ada-cee2-4e21-a4b0-912b07e24810": {
    url: "/videos/CasaNova_v2_WhatsApp_23s_Oficial.mp4",
    titulo: "Tour Virtual com IA · Casa com 3 quartos no Parque do Bosque",
    descricao:
      "Apresentação cinematográfica com inteligência artificial, narração humanizada e detalhes de engenharia.",
  },
};

export function videosDoImovel(i: {
  videos?: MidiaVideo[];
  videoUrl?: string;
  codigo?: string;
  id?: string;
}): MidiaVideo[] {
  const lista = [...(i.videos ?? [])];
  if (i.videoUrl && !lista.some((v) => v.url === i.videoUrl))
    lista.push({ url: i.videoUrl, titulo: "Conheça o imóvel em vídeo", ordem: lista.length });

  const cod = i.codigo ?? "";
  const id = i.id ?? "";
  const codUpper = cod.toUpperCase();
  const idUpper = id.toUpperCase();
  const destaque =
    VIDEOS_DESTAQUES_CATALOGO[codUpper] ??
    VIDEOS_DESTAQUES_CATALOGO[cod] ??
    VIDEOS_DESTAQUES_CATALOGO[idUpper] ??
    VIDEOS_DESTAQUES_CATALOGO[id] ??
    null;
  if (destaque && !lista.some((v) => v.url === destaque.url)) {
    lista.unshift({
      url: destaque.url,
      titulo: destaque.titulo,
      descricao: destaque.descricao,
      categoria: "visita_completa",
      ordem: 0,
    });
  }

  // Se houver vídeo publicado no estúdio armazenado localmente
  if (typeof window !== "undefined") {
    try {
      const publicados = JSON.parse(localStorage.getItem("cn-imoveis-videos-publicados") || "{}");
      const pub = i.id ? publicados[i.id] : i.codigo ? publicados[i.codigo] : null;
      if (pub?.url && !lista.some((v) => v.url === pub.url)) {
        lista.unshift({
          url: pub.url,
          titulo: pub.titulo || "Tour Virtual com IA · Casa Nova Imóveis",
          descricao: "Apresentação em vídeo aprovada e publicada no anúncio e no QR Code.",
          categoria: "visita_completa",
          ordem: 0,
        });
      }
    } catch {}
  }

  return lista.filter((v) => enderecoVideo(v.url) !== null).sort((a, b) => a.ordem - b.ordem);
}

/** Somente provedores conhecidos recebem iframe; outros HTTPS abrem como link. */
export function enderecoVideo(valor: string): { tipo: "arquivo" | "incorporado" | "link"; url: string } | null {
  try {
    if (valor.startsWith("/api/imoveis-midia/") || valor.startsWith("/videos/") || valor.startsWith("/api/estudio/")) {
      return { tipo: "arquivo", url: valor };
    }
    const u = new URL(valor);
    if (u.protocol !== "https:" || u.username || u.password) return null;
    if (["www.youtube.com", "youtube.com", "m.youtube.com", "youtu.be"].includes(u.hostname)) {
      const id =
        u.hostname === "youtu.be"
          ? u.pathname.slice(1)
          : u.pathname.startsWith("/shorts/") || u.pathname.startsWith("/embed/")
            ? u.pathname.split("/")[2]
            : u.searchParams.get("v");
      if (id && /^[A-Za-z0-9_-]{11}$/.test(id))
        return { tipo: "incorporado", url: `https://www.youtube-nocookie.com/embed/${id}` };
    }
    if (["vimeo.com", "www.vimeo.com", "player.vimeo.com"].includes(u.hostname)) {
      const id = u.pathname.split("/").filter(Boolean).at(-1);
      if (id && /^\d+$/.test(id)) return { tipo: "incorporado", url: `https://player.vimeo.com/video/${id}` };
    }
    return { tipo: /\.(mp4|webm|mov)$/i.test(u.pathname) ? "arquivo" : "link", url: u.href };
  } catch {
    return null;
  }
}

export type MidiaVideo = { url: string; titulo: string; descricao?: string; categoria?: string; ordem: number };

export function videosDoImovel(i: {
  videos?: MidiaVideo[];
  videoUrl?: string;
  codigo?: string;
  id?: string;
}): MidiaVideo[] {
  const lista = [...(i.videos ?? [])];
  if (i.videoUrl && !lista.some((v) => v.url === i.videoUrl))
    lista.push({ url: i.videoUrl, titulo: "Conheça o imóvel em vídeo", ordem: lista.length });

  // Se for o imóvel CA2235 / Parque do Bosque (ou id 565b5ada-cee2-4e21-a4b0-912b07e24810)
  if (
    (i.codigo === "CA2235" || i.id === "565b5ada-cee2-4e21-a4b0-912b07e24810") &&
    !lista.some((v) => v.url.includes("CasaNova_v2_WhatsApp_23s_Oficial.mp4"))
  ) {
    lista.unshift({
      url: "/videos/CasaNova_v2_WhatsApp_23s_Oficial.mp4",
      titulo: "Tour Virtual com IA · Casa com 3 quartos no Parque do Bosque",
      descricao:
        "Apresentação cinematográfica com inteligência artificial, narração humanizada e detalhes de engenharia.",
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

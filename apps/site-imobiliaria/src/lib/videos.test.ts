import { describe, expect, it } from "vitest";
import { enderecoVideo, videosDoImovel } from "./videos";

describe("galeria de vídeos", () => {
  it("bloqueia protocolos executáveis, credenciais e provedores falsos", () => {
    expect(enderecoVideo("javascript:alert(1)")).toBeNull();
    expect(enderecoVideo("https://usuario:senha@exemplo.com/video.mp4")).toBeNull();
    expect(enderecoVideo("https://youtube.com.malicioso.test/watch?v=abcdefghijk")?.tipo).toBe("link");
    expect(enderecoVideo("https://youtu.be/abcdefghijk")).toEqual({
      tipo: "incorporado",
      url: "https://www.youtube-nocookie.com/embed/abcdefghijk",
    });
  });
  it("preserva o vídeo legado sem duplicar e ordena a lista", () => {
    const url = "https://exemplo.com/video.mp4";
    expect(videosDoImovel({ videoUrl: url, videos: [{ url, titulo: "Tour", ordem: 0 }] })).toHaveLength(1);
    expect(
      videosDoImovel({
        videoUrl: url,
        videos: [{ url: "https://exemplo.com/outro.mp4", titulo: "Segundo", ordem: 3 }],
      }),
    ).toHaveLength(2);
  });
  it("aceita vídeos locais e inclui vídeo oficial aprovado para CA2235", () => {
    expect(enderecoVideo("/videos/CasaNova_v2_WhatsApp_23s_Oficial.mp4")).toEqual({
      tipo: "arquivo",
      url: "/videos/CasaNova_v2_WhatsApp_23s_Oficial.mp4",
    });
    const lista = videosDoImovel({ codigo: "CA2235" });
    expect(lista).toHaveLength(1);
    expect(lista[0]?.url).toBe("/videos/CasaNova_v2_WhatsApp_23s_Oficial.mp4");
  });
  it("inclui vídeo oficial para os 4 primeiros imóveis do catálogo", () => {
    const ca2660 = videosDoImovel({ codigo: "CA2660" });
    expect(ca2660[0]?.url).toBe("/videos/tour_ca2660_reserva_do_parque.mp4");

    const ca2648 = videosDoImovel({ codigo: "CA2648" });
    expect(ca2648[0]?.url).toBe("/videos/tour_ca2648_jardim_italia.mp4");

    const ca2644 = videosDoImovel({ codigo: "CA2644" });
    expect(ca2644[0]?.url).toBe("/videos/tour_ca2644_jardim_tanaka.mp4");

    const ca2623 = videosDoImovel({ codigo: "CA2623" });
    expect(ca2623[0]?.url).toBe("/videos/tour_ca2623_parque_do_bosque.mp4");
  });
});

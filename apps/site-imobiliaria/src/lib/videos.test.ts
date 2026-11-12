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
});

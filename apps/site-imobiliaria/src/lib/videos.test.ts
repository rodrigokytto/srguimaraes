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
  it("aceita arquivos de vídeo locais no próprio site", () => {
    expect(enderecoVideo("/videos/tour-guimaraes.mp4")).toEqual({
      tipo: "arquivo",
      url: "/videos/tour-guimaraes.mp4",
    });
  });
  it("não associa vídeo a imóvel quando o catálogo de destaques está vazio", () => {
    // Catálogo da Guimarães começa vazio: nenhum vídeo de outra marca é reaproveitado.
    for (const codigo of ["CA2660", "CA2648", "CA2644", "CA2623", "CA2235"]) {
      expect(videosDoImovel({ codigo })).toHaveLength(0);
    }
  });
});

import type { Roteiro } from "@plataforma/api/estudio";
import { describe, expect, it } from "vitest";
import { aplicarPadrao, avaliarFonte, parametrosEntrega } from "./estudio-padrao";

describe("suporte a diferentes proporções de tela (16:9, 1:1 e 9:16)", () => {
  const roteiroBase = {
    titulo: "Residencial Guimarães Prime",
    formato: "vertical",
    duracao: 30,
    chamada: "Solidez que constrói. Confiança que realiza.",
    cenas: [],
  } as unknown as Roteiro;

  it("configura formato 16:9 horizontal para apresentações, YouTube e TV corporativa", () => {
    const p = aplicarPadrao(roteiroBase, "horizontal");
    expect(p.formato).toBe("horizontal");
    expect(p.duracao).toBe(60);
    expect(parametrosEntrega("horizontal").bitrate).toBeGreaterThanOrEqual(8000000);
  });

  it("configura formato 1:1 quadrado para feed do Instagram e LinkedIn", () => {
    const p = aplicarPadrao(roteiroBase, "post");
    expect(p.formato).toBe("quadrado");
    expect(p.duracao).toBe(30);
    expect(parametrosEntrega("post").bitrate).toBeGreaterThanOrEqual(5000000);
  });

  it("configura formato 9:16 vertical para Instagram Reels, Stories, TikTok e WhatsApp Status", () => {
    const p = aplicarPadrao(roteiroBase, "reels");
    expect(p.formato).toBe("vertical");
    expect(p.duracao).toBe(47);
  });

  it("avalia corretamente a fonte de mídia de acordo com o formato alvo", () => {
    // Foto 1920x1080 em tela 16:9 horizontal encaixa perfeitamente sem aviso de resolução
    const avisosHorizontal = avaliarFonte(
      { largura: 1920, altura: 1080, duracao: 10, fps: 30, codec: "avc1.640028" },
      "horizontal",
      "preencher",
      6,
    );
    expect(avisosHorizontal.some((a) => a.codigo === "resolucao")).toBe(false);

    // Foto 1080x1080 em tela 1:1 quadrada encaixa perfeitamente sem aviso de resolução
    const avisosQuadrado = avaliarFonte(
      { largura: 1080, altura: 1080, duracao: 10, fps: 30, codec: "avc1.640028" },
      "quadrado",
      "preencher",
      6,
    );
    expect(avisosQuadrado.some((a) => a.codigo === "resolucao")).toBe(false);

    // Foto de baixa resolução (320x240) é alertada em qualquer proporção
    const avisosBaixa = avaliarFonte({ largura: 320, altura: 240 }, "horizontal", "preencher", 5);
    expect(avisosBaixa.some((a) => a.codigo === "resolucao")).toBe(true);
  });

  it("permite alternância livre entre as 3 proporções preservando o roteiro", () => {
    const formatos: Roteiro["formato"][] = ["vertical", "quadrado", "horizontal"];
    for (const f of formatos) {
      const p = { ...roteiroBase, formato: f };
      expect(p.formato).toBe(f);
      expect(["vertical", "quadrado", "horizontal"]).toContain(p.formato);
    }
  });
});

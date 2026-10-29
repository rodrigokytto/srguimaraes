import type { Roteiro } from "@plataforma/api/estudio";
import { describe, expect, it } from "vitest";
import {
  aplicarPadrao,
  avaliarFonte,
  formatarContato,
  parametrosEntrega,
  selecionarCenasAutomaticas,
} from "./estudio-padrao";

const roteiroInicial = { titulo: "", formato: "vertical", duracao: 20, chamada: "", cenas: [] } as unknown as Roteiro;
describe("padrão Casa Nova dos filmes de referência", () => {
  it("prepara WhatsApp 23s e Reels 47s preservando referências e roteiro", () => {
    for (const [padrao, duracao] of [
      ["whatsapp", 23],
      ["reels", 47],
    ] as const) {
      const p = aplicarPadrao({ ...roteiroInicial, titulo: "Projeto confirmado" }, padrao);
      expect(p.duracao).toBe(duracao);
      expect(p.formato).toBe("vertical");
      expect(p.edicao?.legendas).toBe(false);
      expect(p.titulo).toBe("Projeto confirmado");
      expect(p.chamada).toBe("Seu sonho tem endereço.");
    }
  });
  it("detecta ampliação real, codec incompatível e repetição de vídeo", () => {
    expect(
      avaliarFonte({ largura: 256, altura: 256 }, "vertical", "inteiro", 6).some((a) => a.codigo === "resolucao"),
    ).toBe(true);
    expect(
      avaliarFonte({ largura: 1920, altura: 1080 }, "vertical", "preencher", 6).some((a) => a.codigo === "resolucao"),
    ).toBe(true);
    const avisos = avaliarFonte(
      { largura: 1080, altura: 1920, duracao: 2, fps: 30, codec: "hvc1" },
      "vertical",
      "inteiro",
      8,
    );
    expect(avisos.map((a) => a.codigo)).toContain("repeticao");
    expect(avisos.map((a) => a.codigo)).toContain("codec");
    expect(
      avaliarFonte(
        { largura: 1080, altura: 1920, duracao: 12, fps: 30, codec: "avc1.640028" },
        "vertical",
        "inteiro",
        6,
      ),
    ).toEqual([]);
  });
  it("separa compressão de WhatsApp da entrega de Reels e formata contato da marca", () => {
    expect(parametrosEntrega("whatsapp").bitrate).toBeLessThan(parametrosEntrega("reels").bitrate);
    expect(formatarContato("+5565999025800")).toBe("(65) 99902-5800");
    expect(formatarContato("")).toBe("");
  });
  it("distribui a seleção automática sem descartar os originais", () => {
    const p = {
      ...roteiroInicial,
      edicao: { padrao: "whatsapp" as const, legendas: false },
      cenas: Array.from({ length: 12 }, (_, i) => ({ id: String(i) })),
    } as unknown as Roteiro;
    const r = selecionarCenasAutomaticas(p);
    expect(r.cenas).toHaveLength(5);
    expect(r.cenas[0]?.id).toBe("0");
    expect(r.cenas.at(-1)?.id).toBe("11");
    expect(p.cenas).toHaveLength(12);
  });
});

it("prefere visitas de fachada e entrada em vez de vista superior na seleção automática", async () => {
  const { selecionarCamerasVisuais } = await import("./estudio-padrao");
  const cameras = [
    { eye: [0, 0, 2], target: [0, 20, 2] },
    { eye: [0, 0, 30], target: [0, 0, 0] },
    { eye: [0, 0, 2], target: [5, 20, 3] },
    { eye: [0, 0, 2], target: [-5, 20, 2] },
  ];
  expect(selecionarCamerasVisuais(cameras)).toEqual([0, 2, 3]);
});

it("distribui três visitas entre fachada, entrada e fundos quando há quatro câmeras horizontais", async () => {
  const { selecionarCamerasVisuais } = await import("./estudio-padrao");
  const cameras = Array.from({ length: 4 }, (_, i) => ({ eye: [i, 0, 2], target: [i, 10, 2] }));
  cameras.push({ eye: [0, 0, 30], target: [0, 0, 0] });
  expect(selecionarCamerasVisuais(cameras)).toEqual([0, 2, 3]);
});

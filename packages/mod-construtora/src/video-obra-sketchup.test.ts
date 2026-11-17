import { describe, expect, it } from "vitest";
import { gerarRoteiroVideoObraSkp } from "./video-obra-sketchup.ts";

describe("Módulo de Pipeline de Vídeo 3D de Obra a partir de SketchUp e BIM", () => {
  it("deve gerar roteiro cinematográfico estruturado em 4 fases sequenciais de engenharia", () => {
    const roteiro = gerarRoteiroVideoObraSkp({
      projetoId: "proj-res-taruma",
      nomeObra: "Residencial Tarumã Garden",
      arquivoOrigemSkp: "MODELO_RESIDENCIAL_TARUMA_FINAL_REV05.skp",
      duracaoAlvoSegundos: 60,
      resolucao: "1080p_full_hd",
    });

    expect(roteiro.cenas.length).toBe(4);
    expect(roteiro.duracaoTotalSegundos).toBe(60);
    expect(roteiro.resolucao).toBe("1080p_full_hd");
    expect(roteiro.taxaQuadrosFps).toBe(60);

    // Confere fases de engenharia
    expect(roteiro.cenas[0]!.faseNome).toContain("Fundação");
    expect(roteiro.cenas[1]!.faseNome).toContain("Superestrutura");
    expect(roteiro.cenas[2]!.faseNome).toContain("Alvenaria");
    expect(roteiro.cenas[3]!.faseNome).toContain("Acabamentos");

    // Confere avanço físico 0 -> 100%
    expect(roteiro.cenas[0]!.avancoFisicoPercentualInicio).toBe(0);
    expect(roteiro.cenas[3]!.avancoFisicoPercentualFim).toBe(100);

    // Confere coordenadas solares de Tangará da Serra/MT
    expect(roteiro.configuracaoSolarMatoGrosso.latitude).toBeCloseTo(-14.62, 1);
    expect(roteiro.configuracaoSolarMatoGrosso.longitude).toBeCloseTo(-57.49, 1);

    // Narração TTS completa presente
    expect(roteiro.narracaoCompletaTexto.length).toBeGreaterThan(150);
  });
});

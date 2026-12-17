import { describe, expect, it } from "vitest";
import { sintetizarLocucaoNavegador, VOZES_DISPONIVEIS } from "./estudio-voz";

describe("geração de locução neural e vozes feminina e masculina", () => {
  it("disponibiliza opções de voz masculina e feminina pt-BR", () => {
    const masc = VOZES_DISPONIVEIS.filter((v) => v.genero === "masculino");
    const fem = VOZES_DISPONIVEIS.filter((v) => v.genero === "feminino");

    expect(masc.length).toBeGreaterThan(0);
    expect(fem.length).toBeGreaterThan(0);
    expect(masc[0]?.codigoVoz).toContain("Antonio");
    expect(fem[0]?.codigoVoz).toContain("Francisca");
  });

  it("sintetiza áudio WAV válido no navegador", async () => {
    // Simular AudioContext em ambiente Node se não estiver presente
    if (typeof window === "undefined" || !window.AudioContext) {
      class MockAudioContext {
        createBuffer(_channels: number, length: number, sampleRate: number) {
          return {
            getChannelData: () => new Float32Array(length),
            duration: length / sampleRate,
          };
        }
      }
      (globalThis as unknown as { AudioContext: unknown; window: unknown }).AudioContext = MockAudioContext;
      (globalThis as unknown as { window: { AudioContext: unknown } }).window = { AudioContext: MockAudioContext };
    }

    const blobMasc = await sintetizarLocucaoNavegador("Guimarães Construtora Tangará da Serra", "masculino");
    expect(blobMasc.type).toBe("audio/wav");
    expect(blobMasc.size).toBeGreaterThan(1000);

    const blobFem = await sintetizarLocucaoNavegador("Guimarães Construtora Tangará da Serra", "feminino");
    expect(blobFem.type).toBe("audio/wav");
    expect(blobFem.size).toBeGreaterThan(1000);
  });
});

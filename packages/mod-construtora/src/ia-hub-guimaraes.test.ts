import { describe, expect, it } from "vitest";
import { OrquestradorLlmMultimodal } from "./orquestrador-llm-multimodal.ts";

describe("Hub de IA & Copiloto Guimarães Construtora", () => {
  it("deve listar os modelos do catálogo GCP incluindo Gemini 2.5 Flash e DeepSeek-R1", () => {
    const modelos = OrquestradorLlmMultimodal.listarModelos();
    expect(modelos.length).toBeGreaterThanOrEqual(6);

    const gemini = modelos.find((m) => m.id === "gemini-2.5-flash");
    expect(gemini).toBeDefined();
    expect(gemini?.provedor).toBe("google_gemini");
    expect(gemini?.contextoMaximoTokens).toBe(1000000);

    const deepseek = modelos.find((m) => m.id === "deepseek-r1-open");
    expect(deepseek).toBeDefined();
    expect(deepseek?.suportaRaciocinioPassoAPasso).toBe(true);
    expect(deepseek?.licenca).toContain("MIT");
  });

  it("deve filtrar modelos abertos e free tier com custo R$ 0,00", () => {
    const modelosOpen = OrquestradorLlmMultimodal.listarModelosOpenEFree();
    expect(modelosOpen.length).toBeGreaterThanOrEqual(4);
    for (const m of modelosOpen) {
      expect(["open_weights", "free_tier_gcp"]).toContain(m.categoria);
      expect(m.precoEstimadoPorMilhaoTokensEntrada).toBe(0);
    }
  });

  it("deve executar inferência de engenharia com DeepSeek-R1 e retornar pensamento <think>", async () => {
    const resp = await OrquestradorLlmMultimodal.executar({
      prompt: "Auditar compra de 1.000 sacos de cimento CP-II em Tangará da Serra com DIFAL 10% SEFAZ-MT.",
      modeloId: "deepseek-r1-open",
    });

    expect(resp.sucesso).toBe(true);
    expect(resp.texto.length).toBeGreaterThan(20);
    expect(resp.raciocinioPensamento).toBeDefined();
    expect(resp.raciocinioPensamento!.length).toBeGreaterThan(10);
    expect(resp.tokensSaida).toBeGreaterThan(0);
  }, 30000);

  it("deve gerar roteiro cinematográfico de obra para vídeo 3D em 4 cenas", async () => {
    const roteiro = await OrquestradorLlmMultimodal.gerarRoteiroVideoObra(
      "Residencial Belvedere Tangará",
      "Estrutura e Alvenaria",
      ["Concreto Fck 30 MPa", "Aço CA-50", "Formas Resinadas"],
      "16:9_landscape",
    );

    expect(roteiro.titulo).toContain("Residencial Belvedere Tangará");
    expect(roteiro.cenas.length).toBe(4);
    expect(roteiro.duracaoTotalSegundos).toBeGreaterThan(0);
    expect(roteiro.cenas[0]!.promptVisualIa).toBeDefined();
    expect(roteiro.cenas[0]!.locucaoVozIa).toBeDefined();
  }, 30000);
});

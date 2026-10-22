import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it } from "vitest";
import { criarLeitorImagem, lerConfigLeitorImagem } from "./leitor-imagem.ts";

describe("leitor de imagem", () => {
  it("lê a configuração de Vertex e de servidor compatível", () => {
    expect(lerConfigLeitorImagem("vertex:projeto-x/us-central1:gemini-2.5-flash")).toEqual({
      tipo: "vertex",
      destino: "projeto-x/us-central1",
      modelo: "gemini-2.5-flash",
    });
    expect(lerConfigLeitorImagem("compativel:https://vlm.interno:8000/v1:Qwen/Qwen3-VL-8B-Instruct", "k")).toEqual({
      tipo: "compativel",
      destino: "https://vlm.interno:8000/v1",
      modelo: "Qwen/Qwen3-VL-8B-Instruct",
      chave: "k",
    });
    expect(lerConfigLeitorImagem("")).toBeNull();
    expect(() => lerConfigLeitorImagem("anthropic:x:y")).toThrow("mal configurado");
    expect(() => lerConfigLeitorImagem("compativel:vlm:modelo")).toThrow("http");
  });

  it("manda instrução e imagem ao modelo e devolve o texto", async () => {
    let recebido: unknown;
    const modelo = new MockLanguageModelV4({
      doGenerate: async (opcoes) => {
        recebido = opcoes.prompt;
        return {
          content: [{ type: "text", text: '{"legivel":true}' }],
          finishReason: { unified: "stop", raw: "stop" },
          usage: {
            inputTokens: { total: 10, noCache: 10, cacheRead: 0, cacheWrite: 0 },
            outputTokens: { total: 5, text: 5, reasoning: 0 },
          },
          warnings: [],
        } as never;
      },
    });
    const leitor = criarLeitorImagem({ tipo: "compativel", destino: "https://x/v1", modelo: "m" }, async () => modelo);
    expect(leitor.descricao).toBe("m (servidor próprio)");
    expect(await leitor.ler("Transcreva", new Uint8Array([1, 2, 3]), "image/jpeg")).toBe('{"legivel":true}');
    expect(JSON.stringify(recebido)).toContain("Transcreva");
  });
});

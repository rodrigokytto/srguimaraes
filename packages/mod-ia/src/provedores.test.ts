import { generateText } from "ai";
import { describe, expect, it } from "vitest";
import { criarModelo, fetchSseDeJson } from "./provedores.ts";

const corpoChat = (texto: string) =>
  JSON.stringify({
    id: "chatcmpl-teste",
    created: 1_700_000_000,
    model: "meta/Llama-3.3-70B-Instruct",
    choices: [{ message: { role: "assistant", content: texto }, finish_reason: "stop" }],
    usage: { prompt_tokens: 3, completion_tokens: 1, total_tokens: 4 },
  });

describe("fetchSseDeJson (GitHub Models responde texto puro ao streaming)", () => {
  it("reempacota a resposta sem streaming como um evento SSE compatível", async () => {
    const pedidos: string[] = [];
    const base: typeof fetch = async (_entrada, init) => {
      pedidos.push(String(init?.body));
      return new Response(corpoChat("OK"), { status: 200, headers: { "content-type": "application/json" } });
    };
    const resposta = await fetchSseDeJson(base)("https://models.github.ai/inference/chat/completions", {
      method: "POST",
      body: JSON.stringify({ stream: true, model: "meta/Llama-3.3-70B-Instruct" }),
    });
    expect(resposta.headers.get("content-type")).toBe("text/event-stream");
    expect(pedidos[0]).toContain('"stream":false');
    const texto = await resposta.text();
    expect(texto).toContain('"content":"OK"');
    expect(texto.trim().endsWith("data: [DONE]")).toBe(true);
  });

  it("deixa passar respostas que não pediram streaming", async () => {
    const base: typeof fetch = async () =>
      new Response(corpoChat("OK"), { status: 200, headers: { "content-type": "application/json" } });
    const resposta = await fetchSseDeJson(base)("https://exemplo/api", {
      method: "POST",
      body: JSON.stringify({ stream: false }),
    });
    expect(resposta.headers.get("content-type")).toBe("application/json");
  });

  it("funciona de ponta a ponta com o AI SDK usando um servidor simulado", async () => {
    const pedidoReal = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response(corpoChat("Bom dia"), {
        status: 200,
        headers: { "content-type": "application/json" },
      })) as typeof fetch;
    try {
      const modelo = await criarModelo(
        {
          id: "github",
          tipo: "compativel",
          nome: "GitHub Models",
          segredoRef: "x",
          baseURL: "https://models.github.ai/inference",
          ativo: true,
        },
        "meta/Llama-3.3-70B-Instruct",
        async () => "chave-ficticia",
      );
      const r = await generateText({ model: modelo, prompt: "Diga bom dia" });
      expect(r.text).toBe("Bom dia");
    } finally {
      globalThis.fetch = pedidoReal;
    }
  });
});

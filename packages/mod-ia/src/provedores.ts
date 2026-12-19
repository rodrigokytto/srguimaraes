/**
 * Provedores de IA de mercado, ligados por chave de API.
 *
 * Todos passam pela mesma interface (AI SDK, Apache-2.0), então trocar Claude por Gemini,
 * GPT ou um modelo próprio é só mudar a configuração — o resto do sistema não muda.
 */
import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createVertex } from "@ai-sdk/google-vertex";
import { createOpenAI } from "@ai-sdk/openai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { LanguageModel } from "ai";

export type TipoProvedor =
  | "anthropic" // Claude
  | "google" // Gemini pela API do AI Studio (chave)
  | "vertex" // Gemini e modelos abertos pela Vertex AI do GCP: conta de serviço, sem chave
  | "openai" // GPT
  | "compativel"; // qualquer API compatível com a da OpenAI, inclusive modelo próprio no servidor do cliente

export interface ConfigProvedor {
  id: string;
  tipo: TipoProvedor;
  nome: string;
  /** Referência ao segredo no cofre (ex.: "projects/x/secrets/claude-key"). A chave nunca fica no banco. */
  segredoRef: string;
  /** Obrigatório para "compativel"; opcional para os demais (proxy, região). */
  baseURL?: string;
  ativo: boolean;
  /** Teto de gasto no mês, em centavos de real. */
  limiteMensalCentavos?: number;
}

/** Busca a chave no cofre de segredos (Secret Manager na nuvem, Vault ou variável na instalação local). */
export type LerSegredo = (ref: string) => Promise<string>;

interface CorpoPedido {
  stream?: boolean;
  model?: string;
}

interface RespostaChat {
  id?: string;
  created?: number;
  model?: string;
  choices?: { message?: { content?: unknown }; finish_reason?: string }[];
  usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
}

/**
 * O GitHub Models devolve, com frequência, só o texto da resposta como `text/plain`
 * (com ou sem `stream`). O AI SDK espera JSON ou SSE; aqui reempacotamos no formato pedido.
 */
export function fetchAdaptadoGitHubModels(base: typeof fetch): typeof fetch {
  return async (input, init) => {
    const bruto = init?.body;
    if (!bruto || typeof bruto !== "string") return base(input, init);
    let pedido: CorpoPedido;
    try {
      pedido = JSON.parse(bruto) as CorpoPedido;
    } catch {
      return base(input, init);
    }
    const resposta = await base(input, { ...init, body: JSON.stringify({ ...pedido, stream: false }) });
    if (!resposta.ok) return resposta;
    const tipo = resposta.headers.get("content-type") ?? "";
    if (tipo.includes("event-stream")) return resposta;
    const cru = await resposta.text();
    let dados: RespostaChat | null = null;
    if (tipo.includes("json") || cru.trimStart().startsWith("{")) {
      try {
        dados = JSON.parse(cru) as RespostaChat;
      } catch {
        dados = null;
      }
    }
    if (!dados) dados = { choices: [{ message: { content: cru }, finish_reason: "stop" }] };
    const texto = String(dados?.choices?.[0]?.message?.content ?? "");
    if (!pedido.stream) {
      const corpo = JSON.stringify({
        id: dados?.id ?? "chatcmpl",
        object: "chat.completion",
        created: dados?.created ?? Math.floor(Date.now() / 1000),
        model: dados?.model ?? pedido.model ?? "",
        choices: [{ index: 0, message: { role: "assistant", content: texto }, finish_reason: "stop" }],
        ...(dados?.usage ? { usage: dados.usage } : {}),
      });
      return new Response(corpo, { status: 200, headers: { "content-type": "application/json" } });
    }
    const cabecalho = {
      id: dados?.id ?? "chatcmpl",
      object: "chat.completion.chunk",
      created: dados?.created ?? Math.floor(Date.now() / 1000),
      model: dados?.model ?? pedido.model ?? "",
    };
    const uso = dados?.usage
      ? {
          usage: {
            prompt_tokens: dados.usage.prompt_tokens,
            completion_tokens: dados.usage.completion_tokens,
            total_tokens: dados.usage.total_tokens,
          },
        }
      : {};
    const eventos = [
      { ...cabecalho, choices: [{ index: 0, delta: { role: "assistant", content: texto }, finish_reason: null }] },
      {
        ...cabecalho,
        choices: [{ index: 0, delta: {}, finish_reason: dados?.choices?.[0]?.finish_reason ?? "stop" }],
        ...uso,
      },
    ];
    const corpo = `${eventos.map((e) => `data: ${JSON.stringify(e)}`).join("\n\n")}\n\ndata: [DONE]\n\n`;
    return new Response(corpo, { status: 200, headers: { "content-type": "text/event-stream" } });
  };
}

export async function criarModelo(
  config: ConfigProvedor,
  modeloId: string,
  lerSegredo: LerSegredo,
): Promise<LanguageModel> {
  if (config.tipo === "vertex") {
    // Credencial da própria conta de serviço (Cloud Run); segredoRef guarda "projeto/região".
    const [project, location] = config.segredoRef.split("/");
    return createVertex({ project, location: location || "global" })(modeloId);
  }
  const apiKey = await lerSegredo(config.segredoRef);
  switch (config.tipo) {
    case "anthropic":
      return createAnthropic({ apiKey, baseURL: config.baseURL })(modeloId);
    case "google":
      return createGoogleGenerativeAI({ apiKey, baseURL: config.baseURL })(modeloId);
    case "openai":
      return createOpenAI({ apiKey, baseURL: config.baseURL })(modeloId);
    case "compativel": {
      if (!config.baseURL) throw new Error(`Provedor ${config.nome}: informe o endereço da API compatível.`);
      const fetch = config.baseURL.includes("models.github.ai")
        ? fetchAdaptadoGitHubModels(globalThis.fetch)
        : undefined;
      return createOpenAICompatible({ name: config.id, apiKey, baseURL: config.baseURL, fetch })(modeloId);
    }
  }
}

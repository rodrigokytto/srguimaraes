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

export async function criarModelo(config: ConfigProvedor, modeloId: string, lerSegredo: LerSegredo): Promise<LanguageModel> {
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
      return createOpenAICompatible({ name: config.id, apiKey, baseURL: config.baseURL })(modeloId);
    }
  }
}

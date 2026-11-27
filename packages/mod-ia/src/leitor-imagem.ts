/**
 * Leitor de imagem por modelo de visão, para módulos que precisam transcrever um documento sem passar
 * pelo Cérebro (ex.: receita da ótica, dado de saúde que não pode entrar em rastros, memória ou avaliações).
 * A imagem vai só ao modelo configurado; nada é guardado aqui.
 *
 * Configuração em texto (variável de ambiente):
 *   "vertex:<projeto>/<região>:<modelo>"            → Vertex AI do próprio GCP (conta de serviço, sem chave)
 *   "compativel:<https://servidor/v1>:<modelo>"      → servidor compatível com a API da OpenAI (ex.: vLLM com Qwen3-VL)
 */
import { generateText, type LanguageModel } from "ai";
import { criarModelo } from "./provedores.ts";

export interface ConfigLeitorImagem {
  tipo: "vertex" | "compativel" | "google";
  /** vertex: "projeto/região"; compativel: endereço base da API. */
  destino: string;
  modelo: string;
  /** Chave do servidor compatível, quando houver (vem do Secret Manager). */
  chave?: string;
}

export function lerConfigLeitorImagem(texto: string | undefined, chave?: string): ConfigLeitorImagem | null {
  if (!texto?.trim()) return null;
  const t = texto.trim();
  const i = t.indexOf(":");
  const j = t.lastIndexOf(":");
  const tipo = t.slice(0, i);
  if (tipo === "google") {
    const modelo = t.slice(i + 1);
    if (!modelo) throw new Error("Leitor de imagem Google sem modelo.");
    return { tipo: "google", destino: "google", modelo, ...(chave ? { chave } : {}) };
  }
  if ((tipo !== "vertex" && tipo !== "compativel") || j <= i)
    throw new Error(
      `Leitor de imagem mal configurado: use "vertex:projeto/região:modelo" ou "compativel:https://servidor/v1:modelo".`,
    );
  const destino = t.slice(i + 1, j);
  const modelo = t.slice(j + 1);
  if (!destino || !modelo) throw new Error("Leitor de imagem sem destino ou sem modelo.");
  if (tipo === "compativel" && !/^https?:\/\//.test(destino))
    throw new Error("Leitor compatível precisa do endereço http(s) da API.");
  return { tipo, destino, modelo, ...(chave ? { chave } : {}) };
}

export interface LeitorImagem {
  readonly descricao: string;
  /** PDF vai como arquivo; foto, como imagem. `maxTokens` aumenta a resposta (documentos longos). */
  lerComUso(
    instrucao: string,
    dados: Uint8Array,
    mime: string,
    opcoes?: { maxTokens?: number },
  ): Promise<{ texto: string; tokensEntrada: number; tokensSaida: number }>;
  ler(instrucao: string, dados: Uint8Array, mime: string, opcoes?: { maxTokens?: number }): Promise<string>;
}

export function criarLeitorImagem(
  cfg: ConfigLeitorImagem,
  resolver: (cfg: ConfigLeitorImagem) => Promise<LanguageModel> = (c) =>
    criarModelo(
      {
        id: "leitor-imagem",
        tipo: c.tipo,
        nome: "Leitor de imagem",
        segredoRef: c.tipo === "vertex" ? c.destino : "chave",
        ativo: true,
        ...(c.tipo === "compativel" ? { baseURL: c.destino } : {}),
      },
      c.modelo,
      async () => c.chave ?? process.env.GEMINI_API_KEY ?? process.env.GOOGLE_GENERATIVE_AI_API_KEY ?? "sem-chave",
    ),
): LeitorImagem {
  let modelo: Promise<LanguageModel> | null = null;
  return {
    descricao: `${cfg.modelo} (${cfg.tipo === "vertex" ? "Vertex AI do GCP" : "servidor próprio"})`,
    async ler(instrucao, dados, mime, opcoes) {
      return (await this.lerComUso(instrucao, dados, mime, opcoes)).texto;
    },
    async lerComUso(instrucao, dados, mime, opcoes) {
      modelo ??= resolver(cfg);
      const r = await generateText({
        model: await modelo,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: instrucao },
              mime === "application/pdf"
                ? { type: "file" as const, data: dados, mediaType: mime }
                : { type: "image" as const, image: dados, mediaType: mime },
            ],
          },
        ],
        temperature: 0,
        maxOutputTokens: opcoes?.maxTokens ?? 1200,
        maxRetries: 1,
        abortSignal: AbortSignal.timeout(opcoes?.maxTokens ? 180_000 : 90_000),
      });
      const tokensEntrada = r.totalUsage.inputTokens,
        tokensSaida = r.totalUsage.outputTokens;
      if (tokensEntrada === undefined || tokensSaida === undefined)
        throw new Error("O provedor não informou o uso da leitura privada.");
      return { texto: r.text, tokensEntrada, tokensSaida };
    },
  };
}

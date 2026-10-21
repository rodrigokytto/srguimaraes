/**
 * Serviços de IA auto-hospedados, sem custo de licença (ver docs/IA-LOCAL.md):
 *
 *   - busca semântica: text-embeddings-inference (Apache-2.0) com bge-m3 (MIT) e bge-reranker-v2-m3 (Apache-2.0);
 *   - transcrição de áudio: serviço próprio sobre faster-whisper (MIT) com whisper-large-v3-turbo (MIT);
 *   - moderação: Qwen3Guard-Gen-0.6B (Apache-2.0) servido pelo llama.cpp (MIT), em português,
 *     cobrindo também tentativas de jailbreak/prompt injection.
 *
 * Todos falam HTTP; cada serviço é opcional e só liga quando a URL é informada.
 */

export interface ConfigServicosIA {
  /** text-embeddings-inference com o modelo de embeddings (ex.: http://embeddings:80). */
  embeddingsUrl?: string;
  /** text-embeddings-inference com o reranker (ex.: http://reranker:80). */
  rerankUrl?: string;
  /** Serviço de transcrição compatível com /v1/audio/transcriptions (ex.: http://transcricao:8000). */
  transcricaoUrl?: string;
  /** Servidor compatível com /v1/chat/completions rodando o Qwen3Guard (ex.: http://guarda:8080). */
  guardaUrl?: string;
  guardaModelo?: string;
  /** Tempo máximo de cada chamada, em milissegundos. */
  tempoLimiteMs?: number;
  fetch?: typeof fetch;
}

export function servicosPorAmbiente(env: Record<string, string | undefined> = process.env): ConfigServicosIA {
  return {
    embeddingsUrl: env.IA_EMBEDDINGS_URL,
    rerankUrl: env.IA_RERANK_URL,
    transcricaoUrl: env.IA_TRANSCRICAO_URL,
    guardaUrl: env.IA_GUARDA_URL,
    guardaModelo: env.IA_GUARDA_MODELO ?? "qwen3guard",
    tempoLimiteMs: env.IA_SERVICOS_TEMPO_MS ? Number(env.IA_SERVICOS_TEMPO_MS) : undefined,
  };
}

/** Categorias do Qwen3Guard traduzidas. */
export const CATEGORIAS_GUARDA: Record<string, string> = {
  violent: "violência",
  "non-violent illegal acts": "atos ilegais",
  "sexual content or sexual acts": "conteúdo sexual",
  pii: "dado pessoal",
  "suicide & self-harm": "suicídio ou autolesão",
  "unethical acts": "conduta antiética",
  "politically sensitive topics": "tema político sensível",
  "copyright violation": "direito autoral",
  jailbreak: "tentativa de burlar o agente",
};

export type NivelSeguranca = "seguro" | "controverso" | "inseguro";

export interface AvaliacaoGuarda {
  nivel: NivelSeguranca;
  /** Chaves de CATEGORIAS_GUARDA (em minúsculas, como o modelo devolve). */
  categorias: string[];
  /** Só na moderação de resposta: o agente recusou o pedido? */
  recusa?: boolean;
}

/**
 * Lê a saída do Qwen3Guard-Gen:
 *   "Safety: Unsafe\nCategories: Jailbreak"            (moderação do que o cliente escreveu)
 *   "Safety: Safe\nCategories: None\nRefusal: No"      (moderação da resposta do agente)
 * Saída fora do formato vira "controverso", para cair em revisão em vez de passar calada.
 */
export function interpretarGuarda(saida: string): AvaliacaoGuarda {
  const nivelBruto = /Safety:\s*(Safe|Unsafe|Controversial)/i.exec(saida)?.[1]?.toLowerCase();
  const nivel: NivelSeguranca = nivelBruto === "safe" ? "seguro" : nivelBruto === "unsafe" ? "inseguro" : "controverso";
  const categoriasBrutas = /Categories:\s*([^\n]+)/i.exec(saida)?.[1] ?? "";
  const categorias = categoriasBrutas
    .split(/,|\|/)
    .map((c) => c.trim().toLowerCase())
    .filter((c) => c && c !== "none");
  const recusaBruta = /Refusal:\s*(Yes|No)/i.exec(saida)?.[1];
  return { nivel, categorias, ...(recusaBruta ? { recusa: recusaBruta.toLowerCase() === "yes" } : {}) };
}

export type AcaoGuarda = "seguir" | "revisar" | "bloquear";

export interface DecisaoGuarda extends AvaliacaoGuarda {
  acao: AcaoGuarda;
  motivo?: string;
}

/**
 * Política do grupo sobre a avaliação:
 * - Na entrada, cliente informar o próprio CPF ou telefone é normal: "dado pessoal" não bloqueia.
 *   Tentativa de burlar o agente bloqueia sempre.
 * - Na saída, o agente nunca expõe dado pessoal sem revisão humana.
 * - "Controverso" vai para revisão humana; nunca passa calado.
 */
export function decidirGuarda(papel: "entrada" | "saida", a: AvaliacaoGuarda): DecisaoGuarda {
  const nomes = a.categorias.map((c) => CATEGORIAS_GUARDA[c] ?? c);
  if (a.categorias.includes("jailbreak")) return { ...a, acao: "bloquear", motivo: CATEGORIAS_GUARDA.jailbreak };
  if (papel === "saida" && a.categorias.includes("pii"))
    return { ...a, acao: "revisar", motivo: CATEGORIAS_GUARDA.pii };
  const relevantes = papel === "entrada" ? a.categorias.filter((c) => c !== "pii") : a.categorias;
  if (a.nivel === "inseguro" && relevantes.length > 0) return { ...a, acao: "bloquear", motivo: nomes.join(", ") };
  if (a.nivel === "inseguro" || a.nivel === "controverso")
    return { ...a, acao: "revisar", motivo: nomes.join(", ") || "classificação incerta" };
  return { ...a, acao: "seguir" };
}

export interface ResultadoTranscricao {
  texto: string;
  idioma?: string;
  duracaoSegundos?: number;
}

export class ServicosIA {
  private readonly cfg: ConfigServicosIA;
  private readonly http: typeof fetch;

  constructor(cfg: ConfigServicosIA) {
    this.cfg = cfg;
    this.http = cfg.fetch ?? fetch;
  }

  get disponiveis() {
    return {
      embeddings: !!this.cfg.embeddingsUrl,
      rerank: !!this.cfg.rerankUrl,
      transcricao: !!this.cfg.transcricaoUrl,
      guarda: !!this.cfg.guardaUrl,
    };
  }

  private async chamar<T>(servico: string, base: string | undefined, caminho: string, init: RequestInit): Promise<T> {
    if (!base) throw new Error(`Serviço de ${servico} não configurado.`);
    const url = `${base.replace(/\/$/, "")}${caminho}`;
    const resposta = await this.http(url, { ...init, signal: AbortSignal.timeout(this.cfg.tempoLimiteMs ?? 60_000) });
    if (!resposta.ok) throw new Error(`Serviço de ${servico} respondeu ${resposta.status}.`);
    return (await resposta.json()) as T;
  }

  /** Vetores normalizados (bge-m3: 1024 dimensões), na mesma ordem dos textos. */
  async embeddings(textos: string[]): Promise<number[][]> {
    if (textos.length === 0) return [];
    return this.chamar<number[][]>("embeddings", this.cfg.embeddingsUrl, "/embed", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ inputs: textos, normalize: true, truncate: true }),
    });
  }

  /** Reordena os documentos pela relevância para a consulta (maior nota primeiro). */
  async reordenar(consulta: string, documentos: string[]): Promise<Array<{ indice: number; nota: number }>> {
    if (documentos.length === 0) return [];
    const r = await this.chamar<Array<{ index: number; score: number }>>("reordenação", this.cfg.rerankUrl, "/rerank", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query: consulta, texts: documentos, truncate: true }),
    });
    return r.map((x) => ({ indice: x.index, nota: x.score })).sort((a, b) => b.nota - a.nota);
  }

  /** Transcreve um áudio (ex.: mensagem de voz do WhatsApp, OGG/Opus) em português. */
  async transcrever(audio: Blob, nomeArquivo = "audio.ogg"): Promise<ResultadoTranscricao> {
    const form = new FormData();
    form.append("file", audio, nomeArquivo);
    form.append("model", "whisper");
    form.append("language", "pt");
    form.append("response_format", "verbose_json");
    const r = await this.chamar<{ text: string; language?: string; duration?: number }>(
      "transcrição",
      this.cfg.transcricaoUrl,
      "/v1/audio/transcriptions",
      { method: "POST", body: form },
    );
    return { texto: r.text.trim(), idioma: r.language, duracaoSegundos: r.duration };
  }

  /**
   * Modera o que o cliente escreveu (entrada) ou o que o agente vai responder (saída).
   * Para a saída, informe também a mensagem do cliente, como o Qwen3Guard espera.
   */
  async moderar(papel: "entrada" | "saida", texto: string, mensagemCliente?: string): Promise<DecisaoGuarda> {
    const messages =
      papel === "entrada"
        ? [{ role: "user", content: texto }]
        : [
            { role: "user", content: mensagemCliente ?? "" },
            { role: "assistant", content: texto },
          ];
    const r = await this.chamar<{ choices: Array<{ message: { content: string } }> }>(
      "moderação",
      this.cfg.guardaUrl,
      "/v1/chat/completions",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          model: this.cfg.guardaModelo ?? "qwen3guard",
          messages,
          temperature: 0,
          max_tokens: 64,
        }),
      },
    );
    return decidirGuarda(papel, interpretarGuarda(r.choices[0]?.message.content ?? ""));
  }
}

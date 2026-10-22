/**
 * Tabela de preços e catálogo de modelos embutidos (ideia do genai-prices e do models.dev:
 * dados versionados com data de referência, em vez de preço solto no código de cada chamada).
 *
 * Valores em centavos de real por milhão de tokens. Modelo próprio custa zero por token:
 * o custo dele é a infraestrutura (Cloud Run/GPU), que aparece na fatura do GCP.
 * Preço "conferido: false" é estimativa; confira na página de preços do provedor e na fatura.
 */
import type { PrecoModelo } from "./cerebro.ts";

export interface PrecoTabela extends PrecoModelo {
  conferido: boolean;
  observacao: string;
}

export const TABELA_PRECOS: {
  referencia: string;
  unidade: string;
  cambioUsd: number;
  modelos: Record<string, PrecoTabela>;
} = {
  referencia: "2026-10-21",
  unidade: "centavos de real por milhão de tokens",
  cambioUsd: 5.4,
  modelos: {
    "qwen3.5": { entradaPorMilhao: 0, saidaPorMilhao: 0, conferido: true, observacao: "Modelo próprio (llama.cpp)" },
    "qwen3.5-fundo": {
      entradaPorMilhao: 0,
      saidaPorMilhao: 0,
      conferido: true,
      observacao: "Modelo próprio dos agentes de fundo",
    },
    qwen3guard: { entradaPorMilhao: 0, saidaPorMilhao: 0, conferido: true, observacao: "Moderação própria" },
    "gemini-3.5-flash": {
      entradaPorMilhao: 162,
      saidaPorMilhao: 1350,
      conferido: false,
      observacao: "Estimativa: US$ 0,30 / 2,50 por milhão × câmbio 5,40. Conferir na Vertex AI",
    },
  },
};

/** Preços da tabela no formato do CerebroIA; os cadastrados na configuração têm prioridade. */
export function precosEfetivos(cadastrados: Record<string, PrecoModelo> = {}): Record<string, PrecoModelo> {
  const daTabela = Object.fromEntries(
    Object.entries(TABELA_PRECOS.modelos).map(([id, p]) => [
      id,
      { entradaPorMilhao: p.entradaPorMilhao, saidaPorMilhao: p.saidaPorMilhao },
    ]),
  );
  return { ...daTabela, ...cadastrados };
}

/** Custo exato (com fração de centavo). Modelo sem preço custa 0 e aparece como "sem preço" na tela. */
export function custoExato(precos: Record<string, PrecoModelo>, modeloId: string, entrada: number, saida: number) {
  const p = precos[modeloId];
  if (!p) return 0;
  return (entrada * p.entradaPorMilhao + saida * p.saidaPorMilhao) / 1_000_000;
}

export interface ModeloCatalogo {
  id: string;
  nome: string;
  uso: string;
  licencaPesos: string;
  contexto: string;
  quantizacao: string;
  ondeRoda: string;
}

/** Catálogo da tela "Modelos e saúde"; a fonte da licença é vendor/modelos.tsv. */
export const CATALOGO_MODELOS: ModeloCatalogo[] = [
  {
    id: "qwen3.5",
    nome: "Qwen3.5-4B (CPU) ou Qwen3.5-9B (GPU)",
    uso: "Todas as rotas do Cérebro",
    licencaPesos: "Apache-2.0",
    contexto: "16.384 tokens configurados (-c do llama.cpp)",
    quantizacao: "GGUF Q4_K_M",
    ondeRoda: "llama.cpp no Cloud Run (CPU ou NVIDIA L4)",
  },
  {
    id: "qwen3.5-fundo",
    nome: "Qwen3.5-35B-A3B",
    uso: "Agentes de fundo (crédito, documentos)",
    licencaPesos: "Apache-2.0",
    contexto: "Definido no servidor de fundo",
    quantizacao: "Q4 (24 GB) ou FP8 (48 GB)",
    ondeRoda: "GPU dedicada; opcional",
  },
  {
    id: "qwen3guard",
    nome: "Qwen3Guard-Gen-0.6B",
    uso: "Moderação do atendimento e do copiloto",
    licencaPesos: "Apache-2.0",
    contexto: "4.096 tokens configurados",
    quantizacao: "GGUF Q8_0",
    ondeRoda: "llama.cpp no Cloud Run (CPU)",
  },
  {
    id: "bge-m3",
    nome: "BAAI/bge-m3",
    uso: "Busca semântica",
    licencaPesos: "MIT",
    contexto: "Entrada truncada pelo TEI",
    quantizacao: "FP32 (TEI)",
    ondeRoda: "text-embeddings-inference (CPU)",
  },
  {
    id: "bge-reranker-v2-m3",
    nome: "BAAI/bge-reranker-v2-m3",
    uso: "Reordenação",
    licencaPesos: "Apache-2.0",
    contexto: "Entrada truncada pelo TEI",
    quantizacao: "FP32 (TEI)",
    ondeRoda: "text-embeddings-inference (CPU)",
  },
  {
    id: "whisper-large-v3-turbo",
    nome: "whisper-large-v3-turbo",
    uso: "Transcrição dos áudios",
    licencaPesos: "MIT",
    contexto: "Áudio curto",
    quantizacao: "CTranslate2",
    ondeRoda: "faster-whisper (CPU)",
  },
  {
    id: "gemini-3.5-flash",
    nome: "Gemini 3.5 Flash (Vertex AI)",
    uso: "Reserva das rotas",
    licencaPesos: "Proprietário (serviço do GCP, sem pesos)",
    contexto: "Conforme a Vertex AI",
    quantizacao: "—",
    ondeRoda: "Vertex AI, região global",
  },
];

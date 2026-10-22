/**
 * Saúde dos servidores de IA auto-hospedados (llama.cpp, TEI, transcrição, guarda) por um
 * adaptador HTTP (GET /health). Métricas de GPU (dcgm-exporter) e troca de modelo (llama-swap)
 * ficam documentadas em docs/CEREBRO-IA.md; aqui só o estado e o tempo de resposta.
 */
import type { RepositorioRegistros } from "@plataforma/db";
import { auditar, idOrdenado } from "./governanca.ts";

export interface ServidorIA {
  id: string;
  nome: string;
  tipo: "llama.cpp" | "tei" | "whisper" | "guarda";
  url?: string;
  caminho: string;
}

export interface EstadoServidor {
  id: string;
  nome: string;
  tipo: ServidorIA["tipo"];
  estado: "ok" | "carregando" | "falha" | "nao_configurado";
  ms?: number;
  detalhe: string;
  /** Só esquema, host e porta: nunca usuário, senha ou caminho com token. */
  endereco?: string;
}

/** Servidores a partir das variáveis IA_* (mesmas do configPorAmbiente). */
export function servidoresPorAmbiente(env: Record<string, string | undefined> = process.env): ServidorIA[] {
  const caminho = env.IA_SAUDE_CAMINHO ?? "/health";
  const semV1 = (u?: string) => u?.replace(/\/v1\/?$/, "");
  return [
    { id: "llm", nome: "Modelo principal (llama.cpp)", tipo: "llama.cpp", url: semV1(env.IA_COMPATIVEL_URL), caminho },
    {
      id: "llm-fundo",
      nome: "Modelo de fundo (llama.cpp)",
      tipo: "llama.cpp",
      url: semV1(env.IA_COMPATIVEL_URL_FUNDO),
      caminho,
    },
    { id: "guarda", nome: "Moderação (Qwen3Guard)", tipo: "guarda", url: env.IA_GUARDA_URL, caminho },
    { id: "embeddings", nome: "Embeddings (TEI)", tipo: "tei", url: env.IA_EMBEDDINGS_URL, caminho },
    { id: "reranker", nome: "Reordenação (TEI)", tipo: "tei", url: env.IA_RERANK_URL, caminho },
    { id: "transcricao", nome: "Transcrição (faster-whisper)", tipo: "whisper", url: env.IA_TRANSCRICAO_URL, caminho },
  ];
}

const endereco = (url: string) => {
  try {
    const u = new URL(url);
    return `${u.protocol}//${u.host}`;
  } catch {
    return undefined;
  }
};

export async function verificarSaude(
  servidores: ServidorIA[],
  opcoes: { fetch?: typeof fetch; tempoLimiteMs?: number; agora?: () => number } = {},
): Promise<EstadoServidor[]> {
  const http = opcoes.fetch ?? fetch;
  const agora = opcoes.agora ?? Date.now;
  return Promise.all(
    servidores.map(async (s): Promise<EstadoServidor> => {
      const base = { id: s.id, nome: s.nome, tipo: s.tipo };
      if (!s.url) return { ...base, estado: "nao_configurado", detalhe: "Sem URL configurada" };
      const inicio = agora();
      try {
        const r = await http(`${s.url.replace(/\/$/, "")}${s.caminho}`, {
          signal: AbortSignal.timeout(opcoes.tempoLimiteMs ?? 3000),
        });
        const ms = agora() - inicio;
        const ep = endereco(s.url);
        // llama.cpp responde 503 enquanto carrega o modelo.
        if (r.status === 503)
          return { ...base, estado: "carregando", ms, detalhe: "Carregando o modelo", ...(ep ? { endereco: ep } : {}) };
        return {
          ...base,
          estado: r.ok ? "ok" : "falha",
          ms,
          detalhe: r.ok ? "Respondeu /health" : `Respondeu ${r.status}`,
          ...(ep ? { endereco: ep } : {}),
        };
      } catch (e) {
        const ep = endereco(s.url);
        return {
          ...base,
          estado: "falha",
          ms: agora() - inicio,
          detalhe: (e as Error).name === "TimeoutError" ? "Sem resposta no tempo limite" : "Não foi possível conectar",
          ...(ep ? { endereco: ep } : {}),
        };
      }
    }),
  );
}

export interface ResultadoBenchmark {
  id: string;
  em: string;
  modelo: string;
  ferramenta: "lm-eval" | "lighteval" | "garak" | "outra";
  tarefa: string;
  metrica: string;
  valor: number;
  amostras?: number;
  observacao?: string;
  registradoPor: string;
}

export async function registrarBenchmark(
  repo: RepositorioRegistros,
  tenantId: string,
  b: Omit<ResultadoBenchmark, "id" | "em">,
  agora: () => number = Date.now,
) {
  if (!Number.isFinite(b.valor)) throw new Error("Valor inválido.");
  const novo: ResultadoBenchmark = { ...b, id: idOrdenado(agora()), em: new Date(agora()).toISOString() };
  await repo.transacao(tenantId, async (tx) => {
    await tx.salvar("benchmark", novo.id, null, novo);
    await auditar(tx, b.registradoPor, "ia.benchmark.registrado", novo.id);
  });
  return novo;
}

export async function listarBenchmarks(repo: RepositorioRegistros, tenantId: string) {
  return (await repo.transacao(tenantId, (tx) => tx.listar<ResultadoBenchmark>("benchmark"))).sort((a, b) =>
    b.em.localeCompare(a.em),
  );
}

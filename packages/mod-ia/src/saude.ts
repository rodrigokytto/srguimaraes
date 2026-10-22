/**
 * Modelos e saúde: catálogo de modelos com a licença dos pesos (vendor/modelos.tsv, lido pelo app),
 * estado dos servidores próprios, métricas do vLLM e do dcgm-exporter (formato Prometheus),
 * modelos carregados no llama-swap e resultados de benchmark registrados (lm-evaluation-harness
 * e lighteval rodam fora, ao trocar modelo ou quantização).
 *
 * As URLs vêm só das variáveis de ambiente — a tela não informa endereço para sondar.
 */
import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { lerPrometheus, quantilHistograma, somar } from "./prometheus.ts";

export interface ModeloCatalogo {
  uso: string;
  modelo: string;
  revisao: string;
  licencaPesos: string;
  papel: string;
  tratamento: string;
}

/** Lê o TSV de modelos aprovados (comentários com "#", colunas uso, modelo, revisão, licença, papel, tratamento). */
export function lerCatalogoModelos(tsv: string): ModeloCatalogo[] {
  return tsv
    .split("\n")
    .filter((l) => l.trim() && !l.startsWith("#"))
    .map((l) => l.split("\t"))
    .filter((c) => c.length >= 4)
    .map(([uso, modelo, revisao, licencaPesos, papel, tratamento]) => ({
      uso: uso!.trim(),
      modelo: modelo!.trim(),
      revisao: revisao!.trim(),
      licencaPesos: licencaPesos!.trim(),
      papel: (papel ?? "").trim(),
      tratamento: (tratamento ?? "").trim() === "-" ? "" : (tratamento ?? "").trim(),
    }));
}

export interface ServidorModelo {
  id: string;
  nome: string;
  /** Endereço base (sem /v1); a sondagem usa /health. */
  url: string;
}

export interface ConfigSaude {
  servidores: ServidorModelo[];
  metricasVllm: string[];
  metricasDcgm: string[];
  llamaSwapUrl?: string;
  tempoLimiteMs?: number;
  fetch?: typeof fetch;
}

const semV1 = (u: string) => u.replace(/\/+$/, "").replace(/\/v1$/, "");
const lista = (v: string | undefined) =>
  (v ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

export function configSaudePorAmbiente(env: Record<string, string | undefined> = process.env): ConfigSaude {
  const servidores: ServidorModelo[] = [];
  const add = (id: string, nome: string, url: string | undefined) => {
    if (url && !servidores.some((s) => semV1(s.url) === semV1(url))) servidores.push({ id, nome, url: semV1(url) });
  };
  add("proprio", "Modelo próprio", env.IA_COMPATIVEL_URL);
  add("proprio-fundo", "Modelo próprio (agentes de fundo)", env.IA_COMPATIVEL_URL_FUNDO);
  add("guarda", "Moderação (Qwen3Guard)", env.IA_GUARDA_URL);
  add("embeddings", "Embeddings", env.IA_EMBEDDINGS_URL);
  add("rerank", "Reordenação", env.IA_RERANK_URL);
  add("transcricao", "Transcrição", env.IA_TRANSCRICAO_URL);
  return {
    servidores,
    metricasVllm: lista(env.IA_METRICAS_VLLM),
    metricasDcgm: lista(env.IA_METRICAS_DCGM),
    llamaSwapUrl: env.IA_LLAMA_SWAP_URL ? semV1(env.IA_LLAMA_SWAP_URL) : undefined,
  };
}

export interface FotoSaude {
  em: string;
  servidores: Array<{ id: string; nome: string; ok: boolean; status: number | null; ms: number | null; erro?: string }>;
  vllm: Array<{
    url: string;
    ok: boolean;
    erro?: string;
    fila: number | null;
    executando: number | null;
    tokensPorSegundo: number | null;
    ttftP50Ms: number | null;
    ttftP95Ms: number | null;
    cacheKvPct: number | null;
  }>;
  gpus: Array<{
    url: string;
    gpu: string;
    modelo: string;
    usoPct: number | null;
    memoriaUsadaMb: number | null;
    memoriaLivreMb: number | null;
    temperaturaC: number | null;
  }>;
  errosGpu: Array<{ url: string; erro: string }>;
  llamaSwap: { ok: boolean; erro?: string; modelos: Array<{ modelo: string; estado: string }> } | null;
  configurado: boolean;
}

export class MonitorSaude {
  private readonly cfg: ConfigSaude;
  private readonly http: typeof fetch;
  private cache: { em: number; foto: FotoSaude } | null = null;
  /** Último contador de tokens gerados por URL do vLLM, para calcular tokens/s. */
  private readonly anteriores = new Map<string, { em: number; tokens: number }>();

  constructor(cfg: ConfigSaude) {
    this.cfg = cfg;
    this.http = cfg.fetch ?? fetch;
  }

  get configurado() {
    return (
      this.cfg.servidores.length > 0 ||
      this.cfg.metricasVllm.length > 0 ||
      this.cfg.metricasDcgm.length > 0 ||
      !!this.cfg.llamaSwapUrl
    );
  }

  private async buscar(url: string): Promise<Response> {
    return this.http(url, { signal: AbortSignal.timeout(this.cfg.tempoLimiteMs ?? 5000) });
  }

  async sondar(forcar = false): Promise<FotoSaude> {
    const agora = Date.now();
    if (!forcar && this.cache && agora - this.cache.em < 15_000) return this.cache.foto;

    const servidores = await Promise.all(
      this.cfg.servidores.map(async (s) => {
        const inicio = Date.now();
        try {
          const r = await this.buscar(`${s.url}/health`);
          return { id: s.id, nome: s.nome, ok: r.ok, status: r.status, ms: Date.now() - inicio };
        } catch (e) {
          return {
            id: s.id,
            nome: s.nome,
            ok: false,
            status: null,
            ms: null,
            erro: e instanceof Error ? e.message : String(e),
          };
        }
      }),
    );

    const vllm = await Promise.all(
      this.cfg.metricasVllm.map(async (url) => {
        try {
          const r = await this.buscar(url);
          if (!r.ok) throw new Error(`respondeu ${r.status}`);
          const a = lerPrometheus(await r.text());
          const tokens = somar(a, "vllm:generation_tokens_total");
          const ant = this.anteriores.get(url);
          const t = Date.now();
          const tokensPorSegundo =
            tokens !== null && ant && t > ant.em ? Math.max(0, ((tokens - ant.tokens) * 1000) / (t - ant.em)) : null;
          if (tokens !== null) this.anteriores.set(url, { em: t, tokens });
          const p50 = quantilHistograma(a, "vllm:time_to_first_token_seconds", 0.5);
          const p95 = quantilHistograma(a, "vllm:time_to_first_token_seconds", 0.95);
          const kv = somar(a, "vllm:kv_cache_usage_perc") ?? somar(a, "vllm:gpu_cache_usage_perc");
          return {
            url,
            ok: true,
            fila: somar(a, "vllm:num_requests_waiting"),
            executando: somar(a, "vllm:num_requests_running"),
            tokensPorSegundo: tokensPorSegundo === null ? null : Math.round(tokensPorSegundo * 10) / 10,
            ttftP50Ms: p50 === null ? null : Math.round(p50 * 1000),
            ttftP95Ms: p95 === null ? null : Math.round(p95 * 1000),
            cacheKvPct: kv === null ? null : Math.round(kv * 1000) / 10,
          };
        } catch (e) {
          return {
            url,
            ok: false,
            erro: e instanceof Error ? e.message : String(e),
            fila: null,
            executando: null,
            tokensPorSegundo: null,
            ttftP50Ms: null,
            ttftP95Ms: null,
            cacheKvPct: null,
          };
        }
      }),
    );

    const gpus: FotoSaude["gpus"] = [];
    const errosGpu: FotoSaude["errosGpu"] = [];
    for (const url of this.cfg.metricasDcgm) {
      try {
        const r = await this.buscar(url);
        if (!r.ok) throw new Error(`respondeu ${r.status}`);
        const a = lerPrometheus(await r.text());
        const ids = [...new Set(a.filter((x) => x.nome.startsWith("DCGM_FI_DEV_")).map((x) => x.rotulos.gpu ?? "0"))];
        const valor = (nome: string, gpu: string) =>
          a.find((x) => x.nome === nome && (x.rotulos.gpu ?? "0") === gpu)?.valor ?? null;
        for (const gpu of ids)
          gpus.push({
            url,
            gpu,
            modelo: a.find((x) => (x.rotulos.gpu ?? "0") === gpu && x.rotulos.modelName)?.rotulos.modelName ?? "GPU",
            usoPct: valor("DCGM_FI_DEV_GPU_UTIL", gpu),
            memoriaUsadaMb: valor("DCGM_FI_DEV_FB_USED", gpu),
            memoriaLivreMb: valor("DCGM_FI_DEV_FB_FREE", gpu),
            temperaturaC: valor("DCGM_FI_DEV_GPU_TEMP", gpu),
          });
      } catch (e) {
        errosGpu.push({ url, erro: e instanceof Error ? e.message : String(e) });
      }
    }

    let llamaSwap: FotoSaude["llamaSwap"] = null;
    if (this.cfg.llamaSwapUrl) {
      try {
        const r = await this.buscar(`${this.cfg.llamaSwapUrl}/running`);
        if (!r.ok) throw new Error(`respondeu ${r.status}`);
        const j = (await r.json()) as { running?: Array<{ model?: string; state?: string }> };
        llamaSwap = {
          ok: true,
          modelos: (j.running ?? []).map((m) => ({ modelo: m.model ?? "?", estado: m.state ?? "?" })),
        };
      } catch (e) {
        llamaSwap = { ok: false, erro: e instanceof Error ? e.message : String(e), modelos: [] };
      }
    }

    const foto: FotoSaude = {
      em: new Date().toISOString(),
      servidores,
      vllm,
      gpus,
      errosGpu,
      llamaSwap,
      configurado: this.configurado,
    };
    this.cache = { em: agora, foto };
    return foto;
  }
}

export interface Benchmark {
  id: string;
  modelo: string;
  quantizacao?: string;
  ferramenta: "lm-evaluation-harness" | "lighteval" | "outro";
  tarefa: string;
  metrica: string;
  valor: number;
  observacao?: string;
  em: string;
  por: string;
}

export class RegistroBenchmarks {
  private readonly repo: RepositorioRegistros;
  private readonly agora: () => Date;
  constructor(repo: RepositorioRegistros, agora: () => Date = () => new Date()) {
    this.repo = repo;
    this.agora = agora;
  }
  async listar(tenantId: string): Promise<Benchmark[]> {
    const l = await this.repo.transacao(tenantId, (tx) => tx.listar<Benchmark>("benchmark"));
    return l.sort((a, b) => b.em.localeCompare(a.em));
  }
  async registrar(tenantId: string, b: Omit<Benchmark, "id" | "em" | "por">, por: string): Promise<Benchmark> {
    if (!Number.isFinite(b.valor)) throw new Error("Valor do benchmark inválido.");
    const novo: Benchmark = { ...b, id: randomUUID(), em: this.agora().toISOString(), por };
    await this.repo.transacao(tenantId, (tx) => tx.salvar("benchmark", novo.id, null, novo));
    return novo;
  }
}

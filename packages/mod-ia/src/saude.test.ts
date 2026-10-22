import { describe, expect, it } from "vitest";
import { configSaudePorAmbiente, MonitorSaude } from "./saude.ts";

describe("saúde dos modelos", () => {
  it("monta a configuração só a partir das variáveis de ambiente", () => {
    const c = configSaudePorAmbiente({
      IA_COMPATIVEL_URL: "http://llm:8080/v1",
      IA_GUARDA_URL: "http://guarda:8080",
      IA_METRICAS_VLLM: "http://llm:8000/metrics, http://fundo:8000/metrics",
      IA_LLAMA_SWAP_URL: "http://swap:8080/",
    });
    expect(c.servidores.map((s) => s.url)).toEqual(["http://llm:8080", "http://guarda:8080"]);
    expect(c.metricasVllm).toHaveLength(2);
    expect(c.llamaSwapUrl).toBe("http://swap:8080");
  });

  it("lê health, vLLM (fila, tokens/s, TTFT), GPU do dcgm-exporter e llama-swap", async () => {
    let tokens = 1000;
    const respostas: Record<string, () => Response> = {
      "http://llm:8080/health": () => new Response("ok"),
      "http://guarda:8080/health": () => new Response("erro", { status: 503 }),
      "http://llm:8000/metrics": () => {
        tokens += 500;
        return new Response(
          [
            "vllm:num_requests_waiting 4",
            "vllm:num_requests_running 2",
            `vllm:generation_tokens_total ${tokens}`,
            'vllm:time_to_first_token_seconds_bucket{le="0.2"} 10',
            'vllm:time_to_first_token_seconds_bucket{le="+Inf"} 10',
            "vllm:kv_cache_usage_perc 0.42",
          ].join("\n"),
        );
      },
      "http://dcgm:9400/metrics": () =>
        new Response(
          [
            'DCGM_FI_DEV_GPU_UTIL{gpu="0",modelName="NVIDIA L4"} 87',
            'DCGM_FI_DEV_FB_USED{gpu="0",modelName="NVIDIA L4"} 18000',
            'DCGM_FI_DEV_FB_FREE{gpu="0",modelName="NVIDIA L4"} 4500',
            'DCGM_FI_DEV_GPU_TEMP{gpu="0",modelName="NVIDIA L4"} 66',
          ].join("\n"),
        ),
      "http://swap:8080/running": () => Response.json({ running: [{ model: "qwen3.5-9b", state: "ready" }] }),
    };
    const fetchFalso: typeof fetch = async (url) => {
      const r = respostas[String(url)];
      if (!r) throw new Error("conexão recusada");
      return r();
    };
    const m = new MonitorSaude({
      servidores: [
        { id: "proprio", nome: "Modelo próprio", url: "http://llm:8080" },
        { id: "guarda", nome: "Moderação", url: "http://guarda:8080" },
      ],
      metricasVllm: ["http://llm:8000/metrics"],
      metricasDcgm: ["http://dcgm:9400/metrics", "http://fora:9400/metrics"],
      llamaSwapUrl: "http://swap:8080",
      fetch: fetchFalso,
    });
    const primeira = await m.sondar(true);
    expect(primeira.servidores.map((s) => [s.id, s.ok])).toEqual([
      ["proprio", true],
      ["guarda", false],
    ]);
    expect(primeira.vllm[0]).toMatchObject({
      fila: 4,
      executando: 2,
      tokensPorSegundo: null,
      ttftP50Ms: 100,
      cacheKvPct: 42,
    });
    expect(primeira.gpus[0]).toMatchObject({
      modelo: "NVIDIA L4",
      usoPct: 87,
      memoriaUsadaMb: 18000,
      temperaturaC: 66,
    });
    expect(primeira.errosGpu).toEqual([{ url: "http://fora:9400/metrics", erro: "conexão recusada" }]);
    expect(primeira.llamaSwap?.modelos).toEqual([{ modelo: "qwen3.5-9b", estado: "ready" }]);
    await new Promise((r) => setTimeout(r, 20));
    const segunda = await m.sondar(true);
    expect(segunda.vllm[0]!.tokensPorSegundo).toBeGreaterThan(0);
    // Sem forçar, devolve a foto em cache (não martela os servidores).
    expect(await m.sondar()).toBe(segunda);
  });
});

import { describe, expect, it } from "vitest";
import {
  armazemMemoria,
  enderecoInvalido,
  ORDEM_MOTORES,
  ordenarPorVelocidade,
  RoteadorMotores,
  resumirErro,
} from "./roteador-motores.ts";

const TENANT = "11111111-1111-1111-1111-111111111111";
const SEGREDO = "segredo-de-teste-com-32-caracteres-ok";

type Chamada = { modelo: unknown; system: string; prompt: string };

function criar(env: Record<string, string | undefined>, resposta: (c: Chamada) => Promise<{ text: string }>) {
  const chamadas: Chamada[] = [];
  const gerar = (async (args: { model: unknown; system: string; prompt: string }) => {
    chamadas.push({ modelo: args.model, system: args.system, prompt: args.prompt });
    const r = await resposta(chamadas[chamadas.length - 1]!);
    return { text: r.text, usage: { inputTokens: 10, outputTokens: 5 } };
  }) as never;
  let t = Date.parse("2026-12-16T15:00:00Z");
  const roteador = new RoteadorMotores({
    armazem: armazemMemoria(),
    env,
    segredo: SEGREDO,
    gerar,
    agora: () => (t += 50),
  });
  return { roteador, chamadas };
}

describe("ordem dinâmica por velocidade", () => {
  const mk = (id: string, ativo: boolean, configurado: boolean, ms?: number, ok?: boolean) =>
    ({
      id,
      nome: id,
      tipo: "compativel",
      modelo: "m",
      ativo,
      configurado,
      politica: "externo",
      ondeObter: "x",
      ...(ms !== undefined
        ? { ultimoTeste: { motorId: id, em: "2026-01-01T00:00:00Z", ok: ok ?? true, ms, modelo: "m" } }
        : {}),
    }) as unknown as Parameters<typeof ordenarPorVelocidade>[0][number];

  it("coloca os motores que responderam mais rápido primeiro e o servidor próprio por último", () => {
    const lista = [
      mk("gemini", true, true, 600),
      mk("groq", true, true, 200),
      mk("claude", true, false),
      mk("openrouter", true, true, 900),
      mk("together", true, false),
      mk("proprio", true, true, 100),
    ];
    const o = ordenarPorVelocidade(lista).map((m) => m.id);
    expect(o[0]).toBe("groq");
    expect(o.indexOf("gemini")).toBeLessThan(o.indexOf("openrouter"));
    expect(o.indexOf("openrouter")).toBeLessThan(o.indexOf("claude"));
    expect(o[o.length - 1]).toBe("proprio");
  });

  it("motor que falhou no último teste vai depois dos que não foram testados; ordem original preservada em empate", () => {
    const lista = [
      mk("gemini", true, true, 0, false),
      mk("groq", true, true),
      mk("cerebras", true, true),
      mk("claude", true, false),
    ];
    const o = ordenarPorVelocidade(lista).map((m) => m.id);
    expect(o).toEqual(["groq", "cerebras", "gemini", "claude"]);
  });
});

describe("roteador de motores", () => {
  it("mantém a ordem com os 15 motores (gratuitos e abertos antes do servidor próprio)", () => {
    expect(ORDEM_MOTORES.map((m) => m.id)).toEqual([
      "gemini",
      "claude",
      "gpt",
      "groq",
      "cerebras",
      "together",
      "sambanova",
      "openrouter",
      "nvidia",
      "mistral",
      "huggingface",
      "cloudflare",
      "github",
      "pollinations",
      "proprio",
    ]);
  });

  it("sem chave, os motores ficam sem credencial; só o Pollinations (sem chave) responde, por último", async () => {
    const { roteador, chamadas } = criar({}, async () => ({ text: "resposta sem chave" }));
    const lista = await roteador.motores(TENANT);
    const poll = lista.find((m) => m.id === "pollinations")!;
    expect(poll.configurado).toBe(true);
    expect(poll.semChave).toBe(true);
    const o = ordenarPorVelocidade(lista).map((m) => m.id);
    expect(o[o.length - 1]).toBe("proprio");
    expect(o[o.length - 2]).toBe("pollinations");
    const r = await roteador.executar(TENANT, { prompt: "Olá", autor: "teste" });
    expect(r.ok).toBe(true);
    expect(r.motorRespondido).toBe("pollinations");
    expect(chamadas).toHaveLength(1);
    const pulados = r.tentativas.filter((t) => t.pulado === "sem credencial").map((t) => t.motorId);
    expect(pulados).toContain("gemini");
    expect(pulados).not.toContain("pollinations");
  });

  it("quando o modelo principal falha, tenta o modelo de reserva do mesmo motor", async () => {
    const modelos: string[] = [];
    const { roteador } = criar({ GROQ_API_KEY: "chave-groq-123" }, async (c) => {
      const id = String((c.modelo as { modelId?: string }).modelId ?? "");
      modelos.push(id);
      if (id === "openai/gpt-oss-120b") throw new Error("model_decommissioned");
      return { text: "ok pela reserva" };
    });
    const r = await roteador.executar(TENANT, { prompt: "p", autor: "teste" });
    expect(r.motorRespondido).toBe("groq");
    expect(modelos).toEqual(["openai/gpt-oss-120b", "openai/gpt-oss-20b"]);
    expect(r.modeloRespondido).toBe("openai/gpt-oss-20b");
  });

  it("chave recusada (401) não gasta tentativas em modelos de reserva", async () => {
    let n = 0;
    const { roteador } = criar({ GROQ_API_KEY: "chave-groq-123" }, async () => {
      n++;
      throw new Error("401 invalid api key");
    });
    await roteador.executar(TENANT, { prompt: "p", autor: "teste" });
    // 1 tentativa no Groq (sem reservas após 401) + 1 no Pollinations (reserva única)
    expect(n).toBe(2);
  });

  it("cai para o próximo motor quando o primeiro falha e grava o motor em cada mensagem", async () => {
    const { roteador, chamadas } = criar(
      { GEMINI_API_KEY: "chave-gemini-123", GROQ_API_KEY: "chave-groq-123" },
      async () => {
        throw new Error("429 quota excedida");
      },
    );
    const falha = await roteador.executar(TENANT, { prompt: "Quanto de aço?", autor: "teste" });
    expect(falha.motorRespondido).toBeNull();
    const hist1 = await roteador.historico(TENANT);
    expect(hist1[0]!.motorRespondido).toBeNull();

    const ok = criar({ GEMINI_API_KEY: "chave-gemini-123", GROQ_API_KEY: "chave-groq-123" }, async (c) =>
      String((c.modelo as { modelId?: string }).modelId ?? "").includes("gemini")
        ? Promise.reject(new Error("503"))
        : Promise.resolve({ text: "Resposta do Groq" }),
    );
    const r = await ok.roteador.executar(TENANT, { prompt: "Quanto de aço?", autor: "teste" });
    expect(r.ok).toBe(true);
    expect(r.motorRespondido).toBe("groq");
    const tentGemini = r.tentativas.find((t) => t.motorId === "gemini");
    expect(tentGemini?.ok).toBe(false);
    const hist = await ok.roteador.historico(TENANT);
    expect(hist[0]!.motorRespondido).toBe("groq");
    expect(chamadas.length).toBeGreaterThan(0);
  });

  it("guardião mascara CPF antes de enviar a motor externo e na saída", async () => {
    const { roteador, chamadas } = criar({ GEMINI_API_KEY: "chave-gemini-123" }, async () => ({
      text: "Cliente 028.941.871-00 aprovado.",
    }));
    const r = await roteador.executar(TENANT, { prompt: "Analise o CPF 028.941.871-00 do cliente", autor: "teste" });
    expect(chamadas[0]!.prompt).not.toContain("028.941.871-00");
    expect(chamadas[0]!.prompt).toContain("[CPF]");
    expect(r.texto).not.toContain("028.941.871-00");
    expect(r.guardiao.piiEntrada).toBe(1);
    expect(r.guardiao.piiSaida).toBe(1);
  });

  it("todos os motores recebem as mesmas instruções do sistema", async () => {
    const { roteador, chamadas } = criar({ GEMINI_API_KEY: "chave-gemini-123" }, async () => ({ text: "ok" }));
    await roteador.executar(TENANT, { prompt: "p", instrucoes: "Instrução do grupo", autor: "teste" });
    expect(chamadas.every((c) => c.system === "Instrução do grupo")).toBe(true);
  });

  it("chave gravada pelo painel fica cifrada e é usada no teste real", async () => {
    const { roteador } = criar({}, async () => ({ text: "OK" }));
    const m = await roteador.configurar(TENANT, "claude", { chave: "sk-ant-chave-secreta-999" }, "thiago");
    expect(m.configurado).toBe(true);
    expect(m.origemChave).toBe("painel");
    expect(m.chaveMascara).toBe("sk-a••••-999");
    expect(JSON.stringify(m)).not.toContain("secreta");
    const t = await roteador.testar(TENANT, "claude");
    expect(t.ok).toBe(true);
  });

  it("validação real informa aprovados, reprovados e sem credencial, sem 100% fixo", async () => {
    const { roteador } = criar({ GEMINI_API_KEY: "chave-gemini-123" }, async () => ({ text: "OK" }));
    const v = await roteador.validarTodos(TENANT);
    expect(v.total).toBe(15);
    expect(v.aprovados).toBe(2); // Gemini (chave) + Pollinations (sem chave)
    expect(v.semCredencial).toBe(13); // 12 sem chave + servidor próprio sem endereço
  });

  it("recusa endereço de rede interna no servidor próprio", () => {
    expect(enderecoInvalido("http://10.0.4.12:8000/v1")).toMatch(/rede interna/);
    expect(enderecoInvalido("https://ia.exemplo.com/v1")).toBeNull();
  });
});

describe("resumirErro", () => {
  it("explica erro do fornecedor sem detalhe", () => {
    expect(resumirErro(new Error(""))).toMatch(/sem detalhe/);
  });
  it("aponta falta de credito ou cota", () => {
    expect(resumirErro(new Error("Purchase pre-paid credits to continue"))).toMatch(/sem crédito ou cota/);
  });
});

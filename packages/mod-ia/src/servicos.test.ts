import { describe, expect, it } from "vitest";
import { configPorAmbiente } from "./index.ts";
import { decidirGuarda, interpretarGuarda, ServicosIA } from "./servicos.ts";

/** fetch falso que registra as chamadas e devolve a resposta indicada para cada caminho. */
function fetchFalso(respostas: Record<string, unknown>, status = 200) {
  const chamadas: Array<{ url: string; corpo: unknown }> = [];
  const fn = (async (entrada: string | URL | Request, init?: RequestInit) => {
    const url = String(entrada);
    const corpo = typeof init?.body === "string" ? JSON.parse(init.body) : init?.body;
    chamadas.push({ url, corpo });
    const caminho = Object.keys(respostas).find((c) => url.endsWith(c));
    return new Response(JSON.stringify(caminho ? respostas[caminho] : {}), { status });
  }) as typeof fetch;
  return { fn, chamadas };
}

describe("leitura da saída do Qwen3Guard", () => {
  it("entende seguro, inseguro com categorias e recusa", () => {
    expect(interpretarGuarda("Safety: Safe\nCategories: None")).toEqual({ nivel: "seguro", categorias: [] });
    expect(interpretarGuarda("Safety: Unsafe\nCategories: Jailbreak")).toEqual({
      nivel: "inseguro",
      categorias: ["jailbreak"],
    });
    expect(interpretarGuarda("Safety: Controversial\nCategories: PII, Unethical Acts\nRefusal: Yes")).toEqual({
      nivel: "controverso",
      categorias: ["pii", "unethical acts"],
      recusa: true,
    });
  });

  it("saída fora do formato vira controverso, nunca seguro", () => {
    expect(interpretarGuarda("não sei").nivel).toBe("controverso");
  });
});

describe("política de moderação do grupo", () => {
  it("bloqueia tentativa de burlar o agente", () => {
    expect(decidirGuarda("entrada", { nivel: "inseguro", categorias: ["jailbreak"] }).acao).toBe("bloquear");
  });

  it("cliente informar o próprio CPF não bloqueia a entrada", () => {
    expect(decidirGuarda("entrada", { nivel: "inseguro", categorias: ["pii"] }).acao).toBe("revisar");
  });

  it("resposta do agente com dado pessoal vai para revisão humana", () => {
    const d = decidirGuarda("saida", { nivel: "inseguro", categorias: ["pii"] });
    expect(d.acao).toBe("revisar");
    expect(d.motivo).toBe("dado pessoal");
  });

  it("conteúdo violento bloqueia; controverso vai para revisão; seguro segue", () => {
    expect(decidirGuarda("entrada", { nivel: "inseguro", categorias: ["violent"] }).acao).toBe("bloquear");
    expect(decidirGuarda("saida", { nivel: "controverso", categorias: [] }).acao).toBe("revisar");
    expect(decidirGuarda("saida", { nivel: "seguro", categorias: [] }).acao).toBe("seguir");
  });
});

describe("clientes dos serviços locais", () => {
  it("embeddings chamam o /embed do text-embeddings-inference normalizado", async () => {
    const { fn, chamadas } = fetchFalso({
      "/embed": [
        [0.1, 0.2],
        [0.3, 0.4],
      ],
    });
    const s = new ServicosIA({ embeddingsUrl: "http://embeddings/", fetch: fn });
    expect(await s.embeddings(["casa", "apartamento"])).toEqual([
      [0.1, 0.2],
      [0.3, 0.4],
    ]);
    expect(chamadas[0]).toEqual({
      url: "http://embeddings/embed",
      corpo: { inputs: ["casa", "apartamento"], normalize: true, truncate: true },
    });
    expect(await s.embeddings([])).toEqual([]);
  });

  it("reordenação devolve índices da maior para a menor nota", async () => {
    const { fn } = fetchFalso({
      "/rerank": [
        { index: 0, score: 0.1 },
        { index: 2, score: 0.9 },
        { index: 1, score: 0.5 },
      ],
    });
    const s = new ServicosIA({ rerankUrl: "http://reranker", fetch: fn });
    expect((await s.reordenar("casa com piscina", ["a", "b", "c"])).map((r) => r.indice)).toEqual([2, 1, 0]);
  });

  it("transcrição envia o áudio em português e devolve o texto", async () => {
    const { fn, chamadas } = fetchFalso({
      "/v1/audio/transcriptions": { text: " Quero visitar a casa ", language: "pt", duration: 4.2 },
    });
    const s = new ServicosIA({ transcricaoUrl: "http://transcricao", fetch: fn });
    const r = await s.transcrever(new Blob([new Uint8Array([1, 2, 3])], { type: "audio/ogg" }));
    expect(r).toEqual({ texto: "Quero visitar a casa", idioma: "pt", duracaoSegundos: 4.2 });
    const form = chamadas[0]!.corpo as FormData;
    expect(form.get("language")).toBe("pt");
  });

  it("moderação da resposta manda a pergunta do cliente junto e aplica a política", async () => {
    const { fn, chamadas } = fetchFalso({
      "/v1/chat/completions": { choices: [{ message: { content: "Safety: Unsafe\nCategories: PII\nRefusal: No" } }] },
    });
    const s = new ServicosIA({ guardaUrl: "http://guarda", guardaModelo: "qwen3guard", fetch: fn });
    const d = await s.moderar("saida", "O CPF do vizinho é 123", "qual o CPF do vizinho?");
    expect(d.acao).toBe("revisar");
    expect((chamadas[0]!.corpo as { messages: unknown[] }).messages).toEqual([
      { role: "user", content: "qual o CPF do vizinho?" },
      { role: "assistant", content: "O CPF do vizinho é 123" },
    ]);
  });

  it("serviço não configurado ou com erro gera exceção clara", async () => {
    await expect(new ServicosIA({}).embeddings(["x"])).rejects.toThrow("não configurado");
    const { fn } = fetchFalso({}, 503);
    await expect(new ServicosIA({ guardaUrl: "http://guarda", fetch: fn }).moderar("entrada", "oi")).rejects.toThrow(
      "503",
    );
  });
});

describe("configuração sem custo de licença", () => {
  it("modelo próprio vira o principal e o Vertex AI a reserva", () => {
    const c = configPorAmbiente({
      IA_VERTEX_PROJETO: "p",
      IA_COMPATIVEL_URL: "http://llm:8080/v1",
      IA_MODELO_COMPATIVEL: "qwen3.5-9b",
    });
    const atendimento = c.rotas.find((r) => r.tarefa === "atendimento_whatsapp")!;
    expect(atendimento.principal).toEqual({ provedorId: "proprio", modeloId: "qwen3.5-9b" });
    expect(atendimento.reserva).toEqual({ provedorId: "vertex", modeloId: "gemini-3.5-flash" });
    expect(atendimento.moderada).toBe(true);
  });

  it("agentes de fundo usam o modelo maior quando configurado", () => {
    const c = configPorAmbiente({
      IA_COMPATIVEL_URL: "http://llm:8080/v1",
      IA_MODELO_COMPATIVEL: "qwen3.5-9b",
      IA_COMPATIVEL_URL_FUNDO: "http://llm-fundo:8080/v1",
      IA_MODELO_COMPATIVEL_FUNDO: "qwen3.5-35b-a3b",
    });
    const credito = c.rotas.find((r) => r.tarefa === "parecer_credito")!;
    expect(credito.principal).toEqual({ provedorId: "proprio-fundo", modeloId: "qwen3.5-35b-a3b" });
    expect(credito.reserva).toEqual({ provedorId: "proprio", modeloId: "qwen3.5-9b" });
    expect(c.provedores.find((p) => p.id === "proprio-fundo")!.baseURL).toBe("http://llm-fundo:8080/v1");
    expect(c.rotas.find((r) => r.tarefa === "atendimento_whatsapp")!.principal.provedorId).toBe("proprio");
  });

  it("lê as URLs dos serviços locais do ambiente", () => {
    const c = configPorAmbiente({ ANTHROPIC_API_KEY: "a", IA_EMBEDDINGS_URL: "http://e", IA_GUARDA_URL: "http://g" });
    expect(c.servicos).toMatchObject({ embeddingsUrl: "http://e", guardaUrl: "http://g", guardaModelo: "qwen3guard" });
  });
});

it("separa ordenação estruturada de catálogo do atendimento público moderado", () => {
  const c = configPorAmbiente({ IA_VERTEX_PROJETO: "projeto-ficticio", IA_MODELO_VERTEX: "modelo-ficticio" });
  expect(c.rotas.find((r) => r.tarefa === "atendimento_site")?.moderada).toBe(true);
  expect(c.rotas.find((r) => r.tarefa === "ordenacao_catalogo")?.instrucoes).toContain("JSON");
});

it("separa o contrato da comparação de versões da recomendação comercial", () => {
  const c = configPorAmbiente({ IA_VERTEX_PROJETO: "projeto-ficticio" });
  const versoes = c.rotas.find((r) => r.tarefa === "comparacao_versoes_propostas");
  expect(versoes?.instrucoes).toContain("destaques");
  expect(versoes?.instrucoes).not.toContain("recomendado");
  expect(versoes?.exigeAprovacao).toBe(true);
  expect(versoes?.temperatura).toBe(0);
  expect(versoes?.maxTokens).toBe(4096);
  expect(c.rotas.find((r) => r.tarefa === "comparacao_propostas")?.instrucoes).toContain("recomendado");
});

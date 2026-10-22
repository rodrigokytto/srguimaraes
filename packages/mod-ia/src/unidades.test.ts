import { describe, expect, it } from "vitest";
import { avaliar, esperadoElo, lerNotaJuiz, rankingElo, validarEsquema } from "./avaliacoes.ts";
import { diffLinhas, resumoDiff } from "./diff.ts";
import { lerDotprompt } from "./dotprompt.ts";
import { montarArvore, type Span } from "./governanca.ts";
import { mascarar, temDadoPessoal } from "./mascara.ts";
import { percentil, situacaoLimite } from "./metricas.ts";
import { custoExato, precosEfetivos, TABELA_PRECOS } from "./precos.ts";

const digitos = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join("");

describe("tabela de preços", () => {
  it("calcula o custo exato pela tabela, em centavos", () => {
    // Gemini 3.5 Flash na tabela: 162 e 1350 centavos por milhão → 1000×162 + 200×1350 = 432.000 / 1.000.000
    expect(custoExato(precosEfetivos(), "gemini-3.5-flash", 1000, 200)).toBeCloseTo(0.432, 6);
    expect(custoExato(precosEfetivos(), "qwen3.5", 50_000, 10_000)).toBe(0);
    expect(custoExato(precosEfetivos(), "desconhecido", 1000, 1000)).toBe(0);
  });

  it("preço cadastrado na configuração vence o da tabela", () => {
    const precos = precosEfetivos({ "gemini-3.5-flash": { entradaPorMilhao: 1000, saidaPorMilhao: 0 } });
    expect(custoExato(precos, "gemini-3.5-flash", 2_000_000, 5)).toBe(2000);
    expect(TABELA_PRECOS.referencia).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("métricas", () => {
  it("p50 e p95 pelo posto mais próximo", () => {
    const dez = [3, 1, 2, 4, 5, 6, 7, 8, 9, 10];
    expect(percentil(dez, 50)).toBe(5);
    expect(percentil(dez, 95)).toBe(10);
    const vinte = Array.from({ length: 20 }, (_, i) => (i + 1) * 100);
    expect(percentil(vinte, 50)).toBe(1000);
    expect(percentil(vinte, 95)).toBe(1900);
    expect(percentil([], 95)).toBe(0);
  });

  it("alerta a partir de 80% do limite", () => {
    expect(situacaoLimite(79, 100).nivel).toBe("normal");
    expect(situacaoLimite(80, 100)).toMatchObject({ nivel: "alerta", percentual: 0.8 });
    expect(situacaoLimite(100, 100).nivel).toBe("estourado");
    expect(situacaoLimite(500, null).nivel).toBe("sem_limite");
  });
});

describe("diff de instruções", () => {
  it("marca linhas incluídas e removidas", () => {
    const d = diffLinhas("a\nb\nc", "a\nx\nc\nd");
    expect(d).toEqual([
      { tipo: "igual", texto: "a" },
      { tipo: "removida", texto: "b" },
      { tipo: "incluida", texto: "x" },
      { tipo: "igual", texto: "c" },
      { tipo: "incluida", texto: "d" },
    ]);
    expect(resumoDiff(d)).toEqual({ incluidas: 2, removidas: 1 });
  });
});

describe("parser dotprompt", () => {
  it("lê modelo, parâmetros, esquema e corpo", () => {
    const p = lerDotprompt(
      [
        "---",
        "model: proprio/qwen3.5",
        "config:",
        "  temperature: 0.2",
        "  maxOutputTokens: 400",
        "output:",
        "  format: json",
        '  schema: {"type":"object","required":["resposta"]}',
        "tags:",
        "  - atendimento",
        "  - whatsapp",
        "---",
        "Você atende clientes em português do Brasil.",
      ].join("\n"),
    );
    expect(p).toMatchObject({
      modelo: "proprio/qwen3.5",
      temperatura: 0.2,
      maxTokens: 400,
      formatoSaida: "json",
      esquemaSaida: { type: "object", required: ["resposta"] },
      corpo: "Você atende clientes em português do Brasil.",
    });
    expect(p.frontMatter.tags).toEqual(["atendimento", "whatsapp"]);
  });

  it("aceita instrução sem front-matter e recusa formato quebrado", () => {
    expect(lerDotprompt("Só o texto da instrução, sem cabeçalho.").corpo).toContain("Só o texto");
    expect(() => lerDotprompt("---\nmodel: x\nSem fechamento e sem texto")).toThrow(/fechamento/);
    expect(() => lerDotprompt("---\nconfig:\n   temperature: 1\n---\nTexto da instrução.")).toThrow(/2 espaços/);
    expect(() => lerDotprompt("---\nconfig:\n  temperature: 3\n---\nTexto da instrução.")).toThrow(/entre 0 e 2/);
  });
});

describe("mascaramento", () => {
  it("esconde CPF, telefone e e-mail", () => {
    const cpf = `${digitos(3)}.${digitos(3)}.${digitos(3)}-${digitos(2)}`;
    const tel = `(65) 9${digitos(4)}-${digitos(4)}`;
    const email = `cliente${digitos(4)}@exemplo.com.br`;
    const texto = `Meu CPF é ${cpf}, telefone ${tel} e e-mail ${email}.`;
    const m = mascarar(texto);
    expect(m).toBe("Meu CPF é [CPF], telefone [telefone] e e-mail [e-mail].");
    expect(m).not.toContain(cpf);
    expect(temDadoPessoal(texto)).toBe(true);
    expect(temDadoPessoal("Casa com 3 quartos e 120 m² por R$ 450.000")).toBe(false);
  });
});

describe("avaliadores", () => {
  it("correspondência exata, contém e JSON por esquema", async () => {
    expect((await avaliar({ tipo: "exata", esperado: "sim" }, "p", "  Sim ")).nota).toBe(1);
    const c = await avaliar({ tipo: "contem", termos: ["visita", "sábado"] }, "p", "Podemos agendar a visita.");
    expect(c).toMatchObject({ nota: 0.5, motivo: "faltou: sábado" });
    const esquema = { type: "object", required: ["quartos"], properties: { quartos: { type: "integer" } } };
    expect((await avaliar({ tipo: "json_esquema", esquema }, "p", '```json\n{"quartos": 3}\n```')).nota).toBe(1);
    expect((await avaliar({ tipo: "json_esquema", esquema }, "p", '{"quartos": "três"}')).nota).toBe(0);
    expect((await avaliar({ tipo: "json_esquema", esquema }, "p", "não é json")).motivo).toBe("não é JSON válido");
    expect(validarEsquema({}, esquema)).toEqual(["$.quartos: obrigatório"]);
  });

  it("LLM-juiz por adaptador e leitura da nota", async () => {
    const r = await avaliar({ tipo: "llm_juiz", criterio: "É cordial" }, "p", "Olá!", async () => ({
      nota: 0.8,
      justificativa: "cordial",
    }));
    expect(r).toMatchObject({ tipo: "llm_juiz", nota: 0.8 });
    expect((await avaliar({ tipo: "llm_juiz", criterio: "É cordial" }, "p", "Olá!")).motivo).toBe(
      "juiz não configurado",
    );
    expect(lerNotaJuiz("NOTA: 8/10\nboa resposta").nota).toBe(0.8);
    expect(lerNotaJuiz("NOTA: 0,7 — faltou o preço").nota).toBeCloseTo(0.7);
    expect(lerNotaJuiz("sem nota").nota).toBe(0);
  });
});

describe("ranking Elo", () => {
  it("confere os números com K=32 e início 1000", () => {
    expect(esperadoElo(1000, 1000)).toBe(0.5);
    const um = rankingElo([{ a: "proprio", b: "vertex", voto: "a" }]);
    expect(um).toEqual([
      { modelo: "proprio", elo: 1016, partidas: 1, vitorias: 1, empates: 0 },
      { modelo: "vertex", elo: 984, partidas: 1, vitorias: 0, empates: 0 },
    ]);
    // Segunda partida: o vertex (984) vence o proprio (1016): esperado 0,4541 → +17,47.
    const dois = rankingElo([
      { a: "proprio", b: "vertex", voto: "a" },
      { a: "proprio", b: "vertex", voto: "b" },
    ]);
    expect(dois.find((r) => r.modelo === "vertex")!.elo).toBe(1001.47);
    expect(dois.find((r) => r.modelo === "proprio")!.elo).toBe(998.53);
    expect(rankingElo([{ a: "x", b: "y", voto: "empate" }]).map((r) => r.elo)).toEqual([1000, 1000]);
  });
});

describe("árvore de rastros", () => {
  const span = (id: string, paiId: string | undefined, t: number, tokens: [number, number], custo: number): Span => ({
    id,
    rastroId: "r1",
    ...(paiId ? { paiId } : {}),
    nome: id,
    inicioEm: new Date(1_700_000_000_000 + t).toISOString(),
    estado: "ok",
    atributos: { "gen_ai.usage.input_tokens": tokens[0], "gen_ai.usage.output_tokens": tokens[1] },
    custoCentavos: custo,
  });

  it("soma tokens e custo de cada nó com os filhos", () => {
    const [raiz] = montarArvore([
      span("chat", "sub", 2, [100, 50], 0.5),
      span("coord", undefined, 0, [0, 0], 0),
      span("sub", "coord", 1, [0, 0], 0),
      span("ferramenta", "sub", 3, [0, 0], 0),
      span("chat2", "coord", 4, [10, 5], 0.25),
    ]);
    expect(raiz!.id).toBe("coord");
    expect(raiz!.tokensTotal).toBe(165);
    expect(raiz!.custoTotal).toBe(0.75);
    expect(raiz!.filhos.map((f) => f.id)).toEqual(["sub", "chat2"]);
    expect(raiz!.filhos[0]!.filhos.map((f) => f.id)).toEqual(["chat", "ferramenta"]);
    expect(raiz!.filhos[0]!.tokensTotal).toBe(150);
  });
});

describe("saúde dos servidores", () => {
  it("consulta /health por adaptador e nunca mostra credencial", async () => {
    const { verificarSaude, servidoresPorAmbiente } = await import("./saude.ts");
    const servidores = servidoresPorAmbiente({
      IA_COMPATIVEL_URL: "http://usuario:senha@llm:8080/v1",
      IA_GUARDA_URL: "http://guarda:8080",
      IA_EMBEDDINGS_URL: "http://embeddings:80",
    });
    const chamadas: string[] = [];
    const fetchFalso = (async (url: string) => {
      chamadas.push(url);
      if (url.includes("guarda")) return new Response("", { status: 503 });
      if (url.includes("embeddings")) throw new Error("recusado");
      return new Response('{"status":"ok"}', { status: 200 });
    }) as unknown as typeof fetch;
    const r = await verificarSaude(servidores, { fetch: fetchFalso });
    expect(r.map((s) => [s.id, s.estado])).toEqual([
      ["llm", "ok"],
      ["llm-fundo", "nao_configurado"],
      ["guarda", "carregando"],
      ["embeddings", "falha"],
      ["reranker", "nao_configurado"],
      ["transcricao", "nao_configurado"],
    ]);
    expect(chamadas[0]).toBe("http://usuario:senha@llm:8080/health");
    expect(r[0]!.endereco).toBe("http://llm:8080");
    expect(JSON.stringify(r)).not.toContain("senha");
  });
});

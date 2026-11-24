import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it } from "vitest";
import type { RotaTarefa } from "./cerebro.ts";
import { criarModuloIA } from "./index.ts";
import { CATALOGO_PROVEDORES, motivoBloqueioTarefa } from "./provedores-catalogo.ts";
import { enderecoProibido, ProvedoresEmpresa } from "./provedores-empresa.ts";

const T = "00000000-0000-4000-8000-000000000001";
const SEGREDO = "segredo-de-teste-com-mais-de-16";
const CHAVE = "chave-ficticia-de-teste-1234";

const resposta = (texto: string) => ({
  content: [{ type: "text" as const, text: texto }],
  finishReason: { unified: "stop" as const, raw: "stop" },
  usage: {
    inputTokens: { total: 10, noCache: 10, cacheRead: 0, cacheWrite: 0 },
    outputTokens: { total: 2, text: 2, reasoning: 0 },
  },
  warnings: [],
});

const rotas: RotaTarefa[] = ["atendimento_whatsapp", "redacao_anuncio"].map((tarefa) => ({
  tarefa,
  instrucoes: "Responda.",
  principal: { provedorId: "proprio", modeloId: "qwen" },
  exigeAprovacao: false,
}));

describe("catálogo de provedores", () => {
  it("tem Vertex, Claude, ChatGPT, Gemini pago e gratuito e opções gratuitas", () => {
    const chaves = CATALOGO_PROVEDORES.map((c) => c.chave);
    for (const c of [
      "vertex",
      "claude",
      "chatgpt",
      "gemini-pago",
      "gemini-gratuito",
      "ollama",
      "groq",
      "openrouter",
      "proprio",
    ])
      expect(chaves).toContain(c);
  });

  it("plano gratuito só atende tarefa sem dado pessoal", () => {
    expect(motivoBloqueioTarefa("gratuito_pode_treinar", "atendimento_whatsapp")).toContain("sem dado pessoal");
    expect(motivoBloqueioTarefa("gratuito_pode_treinar", "redacao_anuncio")).toBeNull();
    expect(motivoBloqueioTarefa("externo", "atendimento_whatsapp")).toBeNull();
  });

  it("bloqueia endereço de metadados da nuvem", () => {
    expect(enderecoProibido("http://169.254.169.254/v1")).toBe(true);
    expect(enderecoProibido("https://metadata.google.internal/x")).toBe(true);
    expect(enderecoProibido("https://api.groq.com/openai/v1")).toBe(false);
  });
});

describe("cadastro de provedores da empresa", () => {
  it("cifra a chave, nunca devolve o texto e lê de volta só no servidor", async () => {
    const repo = new RegistrosMemoria();
    const p = new ProvedoresEmpresa(repo, { segredo: SEGREDO });
    const salvo = await p.salvar(
      T,
      {
        catalogo: "claude",
        nome: "Claude da empresa",
        modelos: ["claude-sonnet-5-5"],
        chave: CHAVE,
        ativo: true,
        motivoAutorizacao: "Comparar qualidade das respostas do copiloto",
      },
      "admin",
    );
    expect(salvo).toMatchObject({ id: "emp-claude", temChave: true, chaveFinal: "1234", politica: "externo" });
    expect(JSON.stringify(await p.listar(T))).not.toContain(CHAVE);
    const bruto = await repo.transacao(T, (tx) => tx.listar<Record<string, unknown>>("provedor_empresa"));
    expect(JSON.stringify(bruto)).not.toContain(CHAVE);
    expect(await p.lerSegredo(`empresa:${T}:emp-claude`)).toBe(CHAVE);
    const auditoria = await repo.transacao(T, (tx) => tx.listar<{ acao: string }>("auditoria"));
    expect(auditoria.map((a) => a.acao)).toContain("ia.provedor.cadastrado");
  });

  it("provedor fora do GCP exige motivo de autorização; trocar o modelo depois não pede de novo", async () => {
    const p = new ProvedoresEmpresa(new RegistrosMemoria(), { segredo: SEGREDO });
    const base = { catalogo: "chatgpt", nome: "ChatGPT", modelos: ["gpt-6.2-sol"], chave: CHAVE, ativo: true };
    await expect(p.salvar(T, base, "admin")).rejects.toThrow("motivo da autorização");
    await p.salvar(T, { ...base, motivoAutorizacao: "Redação de anúncios em teste" }, "admin");
    const r = await p.salvar(
      T,
      { catalogo: "chatgpt", nome: "ChatGPT", modelos: ["gpt-5.4-mini"], ativo: true },
      "outra",
    );
    expect(r.autorizacao?.por).toBe("admin");
    expect(r.temChave).toBe(true);
  });

  it("sem IA_SEGREDO_CHAVES não grava chave, mas aceita Vertex (sem chave)", async () => {
    const p = new ProvedoresEmpresa(new RegistrosMemoria());
    await expect(
      p.salvar(
        T,
        {
          catalogo: "claude",
          nome: "Claude",
          modelos: ["x"],
          chave: CHAVE,
          ativo: true,
          motivoAutorizacao: "teste do sem segredo",
        },
        "admin",
      ),
    ).rejects.toThrow("IA_SEGREDO_CHAVES");
    const v = await p.salvar(
      T,
      {
        catalogo: "vertex",
        nome: "Gemini Vertex",
        modelos: ["gemini-3.5-flash"],
        vertex: { projeto: "grupo-ia-01", regiao: "global" },
        ativo: true,
      },
      "admin",
    );
    expect(v.politica).toBe("gcp");
    expect((await p.configs(T))[0]?.segredoRef).toBe("grupo-ia-01/global");
  });

  it("lista modelos pela API do provedor com a chave decifrada", async () => {
    const pedidos: Array<{ url: string; auth: string | null }> = [];
    const fetchFalso = (async (url: string, init?: RequestInit) => {
      pedidos.push({ url, auth: new Headers(init?.headers).get("authorization") });
      return new Response(JSON.stringify({ data: [{ id: "modelo-b" }, { id: "modelo-a" }] }), { status: 200 });
    }) as typeof fetch;
    const p = new ProvedoresEmpresa(new RegistrosMemoria(), { segredo: SEGREDO, fetch: fetchFalso });
    await p.salvar(
      T,
      {
        catalogo: "groq",
        nome: "Groq",
        modelos: ["qualquer"],
        chave: CHAVE,
        ativo: true,
        motivoAutorizacao: "Teste de anúncios gratuitos",
      },
      "admin",
    );
    expect(await p.listarModelos(T, "emp-groq")).toEqual(["modelo-a", "modelo-b"]);
    expect(pedidos[0]).toEqual({ url: "https://api.groq.com/openai/v1/models", auth: `Bearer ${CHAVE}` });
  });
});

describe("provedores da empresa no Cérebro e na tela", () => {
  const montar = () => {
    const modelo = new MockLanguageModelV4({ doGenerate: resposta("ok") });
    const usados: string[] = [];
    const m = criarModuloIA({
      repositorio: new RegistrosMemoria(),
      provedores: [
        {
          id: "proprio",
          tipo: "compativel",
          nome: "Próprio",
          segredoRef: "env:X",
          baseURL: "http://x/v1",
          ativo: true,
        },
      ],
      rotas,
      precos: {},
      lerSegredo: async () => "",
      segredoChaves: SEGREDO,
      resolverModelo: async (p) => {
        usados.push(p.id);
        return modelo;
      },
    });
    const ctx = {
      tenantId: T,
      usuarioId: "admin",
      permissoes: new Set(["*"]),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    };
    return { m, usados, api: m.router.createCaller(ctx) };
  };

  it("cadastra pela tela, testa, entra na lista de alvos e o Cérebro usa na rota", async () => {
    const { m, usados, api } = montar();
    await api.painel.provedores.salvar({
      catalogo: "claude",
      nome: "Claude",
      modelos: ["claude-sonnet-5-5"],
      chave: CHAVE,
      ativo: true,
      motivoAutorizacao: "Atendimento com melhor qualidade em teste",
    });
    expect((await api.painel.provedores.testar({ id: "emp-claude", modeloId: "claude-sonnet-5-5" })).ok).toBe(true);
    const resumo = await api.painel.resumo();
    expect(resumo.alvos).toContainEqual({ provedorId: "emp-claude", modeloId: "claude-sonnet-5-5" });
    await m.configuracao.alterar(
      T,
      {
        tarefa: "redacao_anuncio",
        principal: { provedorId: "emp-claude", modeloId: "claude-sonnet-5-5" },
        motivo: "teste",
      },
      "admin",
    );
    const r = await m.cerebro.executar({ tenantId: T, tarefa: "redacao_anuncio", prompt: "Anúncio" });
    expect(r.provedorId).toBe("emp-claude");
    expect(usados).toContain("emp-claude");
  });

  it("não deixa pôr plano gratuito em tarefa com dado pessoal", async () => {
    const { m, api } = montar();
    await api.painel.provedores.salvar({
      catalogo: "gemini-gratuito",
      nome: "Gemini grátis",
      modelos: ["gemini-3.5-flash"],
      chave: CHAVE,
      ativo: true,
      motivoAutorizacao: "Só para textos de anúncio",
    });
    await expect(
      m.configuracao.alterar(
        T,
        {
          tarefa: "atendimento_whatsapp",
          principal: { provedorId: "emp-gemini-gratuito", modeloId: "gemini-3.5-flash" },
          motivo: "teste",
        },
        "admin",
      ),
    ).rejects.toThrow("sem dado pessoal");
    await m.configuracao.alterar(
      T,
      {
        tarefa: "redacao_anuncio",
        principal: { provedorId: "emp-gemini-gratuito", modeloId: "gemini-3.5-flash" },
        motivo: "teste",
      },
      "admin",
    );
  });

  it("quem só lê não cadastra provedor", async () => {
    const { m } = montar();
    const leitor = m.router.createCaller({
      tenantId: T,
      usuarioId: "u",
      permissoes: new Set(["ia.ler"]),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    });
    expect((await leitor.painel.provedores.catalogo()).catalogo.length).toBeGreaterThan(5);
    await expect(
      leitor.painel.provedores.salvar({ catalogo: "vertex", nome: "x", modelos: ["y"], ativo: true }),
    ).rejects.toThrow();
  });
});

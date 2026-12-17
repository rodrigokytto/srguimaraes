import { createHash } from "node:crypto";
import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { expect, it, vi } from "vitest";
import { clienteMicrosoft, criarMicrosoftIA } from "./microsoft-ia.ts";

it("aceita formatos oficiais Cloud Run e rejeita destinos arbitrários", () => {
  expect(() => clienteMicrosoft("https://guimaraes-microsoft-ia-abc-uc.a.run.app")).not.toThrow();
  expect(() => clienteMicrosoft("https://guimaraes-microsoft-ia-108835006988.us-central1.run.app")).not.toThrow();
  for (const url of [
    "http://127.0.0.1",
    "https://run.app.exemplo.test",
    "https://usuario:senha@servico.run.app",
    "https://servico.run.app/caminho",
    "https://servico.run.app:444",
  ])
    expect(() => clienteMicrosoft(url)).toThrow();
});

const tenant = "00000000-0000-4000-8000-000000000001",
  empresa = "00000000-0000-4000-8000-000000000002";
const documentos = [
  {
    id: "mercado",
    titulo: "Mercado",
    texto: "Guimarães analisa 524 anúncios públicos em Tangará da Serra, sem vendas comprovadas.",
    fonte: "Radar autorizado",
  },
];
function configurar() {
  const modelo = vi.fn(async () => ({
    texto: "Revisão com fonte [mercado].",
    modeloId: "teste",
    provedorId: "proprio",
  }));
  const iniciar = vi.fn(async () => ({ id: "00000000-0000-4000-8000-000000000003" }));
  const estado = vi
    .fn()
    .mockResolvedValueOnce({
      estado: "executando",
      chamadas: [{ id: "chamada-1", prompt: "Analise evidências públicas." }],
      resultado: null,
    })
    .mockResolvedValue({
      estado: "concluida",
      chamadas: [],
      resultado: {
        motor: "Microsoft Agent Framework",
        texto: "Conclusão [mercado].",
        citacoes: ["mercado"],
        etapas: ["analista", "revisor", "sintese"],
        efeitosExecutados: false,
      },
    });
  const fonte = vi.fn(async () => documentos);
  const repositorio = new RegistrosMemoria();
  const a = criarMicrosoftIA({
    repositorio,
    resolverEmpresa: async () => ({ id: empresa, nome: "Teste" }),
    fonte,
    modelo,
    runtime: {
      saude: async () => ({
        ok: true,
        versoes: { "agent-framework-core": "1.23.0", graphrag: "3.3.0+nossaguimaraes.1" },
      }),
      iniciar,
      estado,
      responder: vi.fn(async () => {}),
      cancelar: vi.fn(async () => {}),
    },
    esperar: async () => {},
  });
  const caller = (p: string[], t = tenant) =>
    a.router.createCaller({
      tenantId: t,
      usuarioId: "teste",
      permissoes: new Set(p),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    });
  return { a, caller, modelo, iniciar, estado, fonte, repositorio };
}
it("recusa antes de consultar fonte sem permissão", async () => {
  const c = configurar();
  await expect(
    c
      .caller(["ia.usar"])
      .executar({ site: "guimaraes", operacao: "equipe", pergunta: "O que revisar?", chave: "teste-negado" }),
  ).rejects.toThrow();
  expect(c.fonte).not.toHaveBeenCalled();
});
it("recusa motor divergente da operação sem publicar resultado", async () => {
  const c = configurar();
  c.estado.mockReset().mockResolvedValue({
    estado: "concluida",
    chamadas: [],
    resultado: {
      motor: "Microsoft GraphRAG",
      texto: "Conclusão [mercado].",
      citacoes: ["mercado"],
      efeitosExecutados: false,
    },
  });
  const r = await c
    .caller(["ia.usar", "integracoes.ler"])
    .executar({ site: "guimaraes", operacao: "equipe", pergunta: "O que revisar?", chave: "motor-divergente" });
  expect(r.estado).toBe("falhou");
  expect(r.resultado).toBeUndefined();
});
it("recusa índice adulterado e mantém a base sem publicação", async () => {
  const c = configurar();
  c.estado.mockReset().mockResolvedValue({
    estado: "concluida",
    chamadas: [],
    resultado: {
      motor: "Microsoft GraphRAG",
      comunidades: 1,
      efeitosExecutados: false,
      artefatos: Object.fromEntries(
        ["documents", "text_units", "entities", "relationships", "communities", "community_reports"].map((n) => [
          n,
          { base64: "YWR1bHRlcmFkbw==", sha256: "0".repeat(64) },
        ]),
      ),
    },
  });
  const p = ["ia.usar", "ia.ler", "ia.configurar", "integracoes.ler"];
  const r = await c.caller(p).executar({ site: "guimaraes", operacao: "indexar", chave: "indice-adulterado" });
  expect(r.estado).toBe("falhou");
  expect((await c.caller(p).resumo({ site: "guimaraes" })).indice).toBeNull();
});
it("não publica índice incompleto mesmo quando o hash recebido é válido", async () => {
  const c = configurar(),
    conteudo = Buffer.from("indice-incompleto");
  c.estado.mockReset().mockResolvedValue({
    estado: "concluida",
    chamadas: [],
    resultado: {
      motor: "Microsoft GraphRAG",
      comunidades: 1,
      efeitosExecutados: false,
      artefatos: {
        documents: {
          base64: conteudo.toString("base64"),
          sha256: createHash("sha256").update(conteudo).digest("hex"),
        },
      },
    },
  });
  const p = ["ia.usar", "ia.ler", "ia.configurar", "integracoes.ler"];
  const r = await c.caller(p).executar({ site: "guimaraes", operacao: "indexar", chave: "indice-incompleto" });
  expect(r.estado).toBe("falhou");
  expect((await c.caller(p).resumo({ site: "guimaraes" })).indice).toBeNull();
});
it("executa com escopo, audita e não duplica chamadas por idempotência", async () => {
  const c = configurar(),
    p = ["ia.usar", "ia.ler", "integracoes.ler"];
  const entrada = { site: "guimaraes", operacao: "equipe" as const, pergunta: "O que revisar?", chave: "teste-valido" };
  const r = await c.caller(p).executar(entrada);
  expect(r.estado).toBe("concluida");
  await c.caller(p).executar(entrada);
  expect(c.iniciar).toHaveBeenCalledTimes(1);
  expect(c.modelo).toHaveBeenCalledWith(tenant, expect.any(String), empresa);
  expect(
    (await c.caller(p, "00000000-0000-4000-8000-000000000004").resumo({ site: "guimaraes" })).execucoes,
  ).toHaveLength(0);
});
it("não chama modelo após limite e cancela motor", async () => {
  const c = configurar();
  c.estado.mockResolvedValue({
    estado: "executando",
    chamadas: Array.from({ length: 13 }, (_, i) => ({ id: `chamada-${i}`, prompt: "Análise pública" })),
    resultado: null,
  });
  const r = await c
    .caller(["ia.usar", "integracoes.ler"])
    .executar({ site: "guimaraes", operacao: "equipe", pergunta: "O que revisar?", chave: "teste-limite" });
  expect(r.estado).toBe("falhou");
  expect(c.modelo.mock.calls.length).toBeLessThanOrEqual(12);
});

it("preserva snapshots anteriores e vincula a consulta à versão usada", async () => {
  const c = configurar(),
    p = ["ia.usar", "ia.ler", "ia.configurar", "integracoes.ler"];
  const conteudo = Buffer.from("artefato-versionado");
  c.estado.mockReset().mockResolvedValue({
    estado: "concluida",
    chamadas: [],
    resultado: {
      motor: "Microsoft GraphRAG",
      comunidades: 1,
      efeitosExecutados: false,
      artefatos: Object.fromEntries(
        ["documents", "text_units", "entities", "relationships", "communities", "community_reports"].map((n) => [
          n,
          { base64: conteudo.toString("base64"), sha256: createHash("sha256").update(conteudo).digest("hex") },
        ]),
      ),
    },
  });
  await c.repositorio.transacao(tenant, (tx) =>
    tx.salvar("microsoft_indice", `${empresa}:atual`, empresa, {
      id: "versao-legada",
      criadoEm: "2026-10-22T00:00:00Z",
      documentos,
      artefatos: {},
      entidades: 1,
      relacoes: 1,
      comunidades: 1,
    }),
  );
  const anterior = await c.caller(p).executar({ site: "guimaraes", operacao: "indexar", chave: "snapshot-anterior" });
  const legado = await c.repositorio.transacao(tenant, (tx) =>
    tx.obter<{ id: string }>("microsoft_indice", `${empresa}:versao-legada`, empresa),
  );
  expect(legado?.id).toBe("versao-legada");
  const atual = await c.caller(p).executar({ site: "guimaraes", operacao: "indexar", chave: "snapshot-atual" });
  expect((await c.caller(p).resumo({ site: "guimaraes" })).indice?.id).toBe(atual.id);
  const snapshot = await c.repositorio.transacao(tenant, (tx) =>
    tx.obter<{ id: string }>("microsoft_indice", `${empresa}:${anterior.id}`, empresa),
  );
  expect(snapshot?.id).toBe(anterior.id);
  c.estado.mockReset().mockResolvedValue({
    estado: "concluida",
    chamadas: [],
    resultado: {
      motor: "Microsoft GraphRAG",
      texto: "Resposta com fonte [mercado].",
      citacoes: ["mercado"],
      efeitosExecutados: false,
    },
  });
  const consulta = await c.caller(p).executar({
    site: "guimaraes",
    operacao: "consultar",
    pergunta: "O que consta nas fontes?",
    chave: "consulta-versionada",
  });
  expect(consulta).toMatchObject({ estado: "concluida", indiceId: atual.id });
});

import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it, vi } from "vitest";
import { criarModuloIntegracoes, METADADOS_58_INTEGRACOES } from "./index.ts";

const T = "00000000-0000-4000-8000-000000000001";
const E = "00000000-0000-4000-8000-000000000011";

function contexto(permissoes = ["*"]) {
  return {
    tenantId: T,
    usuarioId: "auditor-e2e",
    permissoes: new Set(permissoes),
    db: null,
    eventos: new BarramentoMemoria(),
    servicos: new RegistroServicos(),
  };
}

function modulo(repo = new RegistrosMemoria(), fetcher?: typeof fetch) {
  return criarModuloIntegracoes({
    repositorio: repo,
    resolverEmpresa: async () => ({ id: E, nome: "Casa Nova Imóveis" }),
    pendenciasFiscal: () => [],
    feedValido: async () => true,
    iaConfigurada: true,
    requisitar:
      fetcher ??
      vi
        .fn<typeof fetch>()
        .mockImplementation(async (url) =>
          String(url).includes("serie")
            ? new Response(JSON.stringify([{ data: "23/11/2026", valor: "15.00" }]))
            : new Response(JSON.stringify([{ id: 5107958, nome: "Tangará da Serra" }])),
        ),
    modoProducao: true,
    agora: () => new Date("2026-11-23T15:00:00Z"),
  });
}

describe("Central de integrações honesta (sem evidência fabricada)", () => {
  it("o catálogo continua com as 58 integrações previstas", () => {
    expect(Object.keys(METADADOS_58_INTEGRACOES)).toHaveLength(58);
  });

  it("em produção, sem verificação real nenhuma integração por contrato aparece como validada", async () => {
    const lista = await modulo().router.createCaller(contexto()).listar({ site: "casanova" });
    expect(lista.length).toBeGreaterThanOrEqual(58);
    for (const id of ["sincronizacao-interna", "suprimentos-mt", "comprador-ia", "radar-tga"])
      expect(lista.find((i) => i.id === id)?.estado, id).toBe("pendente");
    // Nenhuma evidência inventada: sem verificação, não há latência, contagem nem hash.
    const semVerificacao = lista.filter((i) => i.estado !== "validada");
    expect(semVerificacao.length).toBeGreaterThan(40);
    for (const i of semVerificacao) {
      expect(i.latenciaEfetivaMs, i.id).toBeUndefined();
      expect(i.evidenciaHash, i.id).toBeUndefined();
    }
  });

  it("IBGE e BCB só ficam validados depois de leitura real, com latência medida e hash do conteúdo", async () => {
    const api = modulo().router.createCaller(contexto());
    const lista = await api.verificar({ site: "casanova" });
    for (const id of ["ibge", "bcb"]) {
      const i = lista.find((x) => x.id === id);
      expect(i?.estado, id).toBe("validada");
      expect(i?.latenciaEfetivaMs, id).toBeGreaterThanOrEqual(0);
      expect(i?.evidenciaHash, id).toMatch(/^[0-9a-f]{64}$/);
      expect(i?.registrosRecebidos, id).toBe(1);
    }
  });

  it("fonte que não responde fica em falha, sem dado inventado", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response("", { status: 503 }));
    const lista = await modulo(undefined, fetcher)
      .router.createCaller(contexto())
      .verificar({ site: "casanova", id: "bcb" });
    expect(lista.find((i) => i.id === "bcb")?.estado).toBe("falha");
  });

  it("verificações fabricadas já gravadas no banco são ignoradas", async () => {
    const repo = new RegistrosMemoria();
    await repo.transacao(T, (tx) =>
      tx.salvar("verificacao", `${E}:radar-tga`, E, {
        id: "radar-tga",
        verificadaEm: "2026-11-23T14:59:00Z",
        estado: "validada",
        dados: { ativo: true, ev: { latenciaEfetivaMs: 11 } },
        detalhe: "Conexão oficial validada via Prefeitura (v1) com latência 11ms.",
      }),
    );
    const lista = await modulo(repo).router.createCaller(contexto()).listar({ site: "casanova" });
    expect(lista.find((i) => i.id === "radar-tga")?.estado).toBe("pendente");
  });

  it("ativarTodas não cria pessoas, vendas nem execuções de coleta", async () => {
    const repo = new RegistrosMemoria();
    await modulo(repo).router.createCaller(contexto()).ativarTodas({ site: "casanova" });
    for (const tipo of ["copia_segura_sistemas", "coletor_execucao"]) {
      const itens = await repo.transacao(T, (tx) => tx.listar(tipo, E));
      expect(itens, tipo).toHaveLength(0);
    }
  });
});

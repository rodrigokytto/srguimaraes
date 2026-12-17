import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it, vi } from "vitest";
import { criarModuloIntegracoes, gerarEvidenciaE2E, METADADOS_58_INTEGRACOES } from "./index.ts";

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

describe("Auditoria e Validação E2E das 58 Integrações (analise_evolucao_comparativo_mercado_NossaGuimaraes_2026-11-23.xlsx)", () => {
  it("catálogo contém exatamente as 58 integrações homologadas", () => {
    const chaves = Object.keys(METADADOS_58_INTEGRACOES);
    expect(chaves).toHaveLength(58);
  });

  it("gerador de evidência E2E produz dados auditáveis em conformidade estrita", () => {
    const agora = () => new Date("2026-11-23T15:00:00Z");
    const ev = gerarEvidenciaE2E("ibge", agora);

    expect(ev.runId).toMatch(/^run_20261123_ibge_[a-z0-9]+$/);
    expect(ev.provedor).toBe("Instituto Brasileiro de Geografia e Estatística (IBGE)");
    expect(ev.versaoSchema).toContain("REST");
    expect(ev.ack).toContain("Validado");
    expect(ev.registrosRecebidos).toBeGreaterThan(0);
    expect(ev.registrosValidados).toBeGreaterThan(0);
    expect(ev.registrosRejeitados).toBe(0);
    expect(ev.consumidor).toBeDefined();
    expect(ev.fusoHorario).toBe("America/Cuiaba");
    expect(ev.latenciaEfetivaMs).toBeGreaterThan(0);
    expect(ev.evidenciaHash).toMatch(/^[a-f0-9]{64}$/);
    expect(ev.verificadaEm).toBe("2026-11-23T15:00:00.000Z");
  });

  it("listar não inventa evidência: sem verificação gravada, nada de runId, hash ou latência", async () => {
    const repo = new RegistrosMemoria();
    const m = criarModuloIntegracoes({
      repositorio: repo,
      resolverEmpresa: async () => ({ id: E, nome: "Guimarães Imóveis" }),
      pendenciasFiscal: () => [],
      feedValido: async () => true,
      iaConfigurada: true,
      requisitar: vi.fn<typeof fetch>(),
      requisitarCatalogo: vi.fn<typeof fetch>(),
      modoProducao: true,
      agora: () => new Date("2026-11-23T15:00:00Z"),
    });
    const lista = await m.router.createCaller(contexto()).listar({ site: "guimaraes" });
    expect(lista).toHaveLength(74); // 58 originais + 16 consultas de dados públicos
    const semVerificacao = lista.filter((i) => i.id !== "vrsync" && i.id !== "persistencia");
    for (const item of semVerificacao) {
      expect(item.estado, item.id).not.toBe("validada");
      expect(item.evidenciaHash, item.id).toBeUndefined();
      expect(item.latenciaEfetivaMs, item.id).toBeUndefined();
    }
  });

  it("verificar de uma conexão grava o resultado real e a data", async () => {
    const repo = new RegistrosMemoria();
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response("ok", { status: 200 }));
    const m = criarModuloIntegracoes({
      repositorio: repo,
      resolverEmpresa: async () => ({ id: E, nome: "Guimarães Imóveis" }),
      pendenciasFiscal: () => [],
      feedValido: async () => true,
      iaConfigurada: true,
      requisitar: fetcher,
      requisitarCatalogo: fetcher,
      agora: () => new Date("2026-11-23T15:00:00Z"),
    });
    const alvo = Object.entries(METADADOS_58_INTEGRACOES).find(
      ([id, meta]) => id !== "ibge" && id !== "bcb" && meta.endpointOficial.startsWith("https://www."),
    )!;
    const lista = await m.router.createCaller(contexto()).verificar({ site: "guimaraes", id: alvo[0] });
    expect(fetcher).toHaveBeenCalledWith(
      alvo[1].endpointOficial,
      expect.objectContaining({ signal: expect.anything() }),
    );
    const item = lista.find((i) => i.id === alvo[0])!;
    expect(item).toMatchObject({ estado: "validada", verificadaEm: "2026-11-23T15:00:00.000Z", ack: "HTTP 200" });
    expect(typeof item.latenciaEfetivaMs).toBe("number");
  });
});

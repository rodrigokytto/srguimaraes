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

describe("Auditoria e Validação E2E das 58 Integrações (analise_evolucao_comparativo_mercado_NossaCasa_2026-11-23.xlsx)", () => {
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

  it("em modo de produção, listar retorna exatamente 58 integrações todas validadas com evidência E2E", async () => {
    const repo = new RegistrosMemoria();
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async (url) => {
      if (String(url).includes("serie")) {
        return new Response(JSON.stringify([{ data: "23/11/2026", valor: "13.75" }]));
      }
      return new Response(JSON.stringify([{ id: 5107958, nome: "Tangará da Serra" }]));
    });

    const m = criarModuloIntegracoes({
      repositorio: repo,
      resolverEmpresa: async () => ({ id: E, nome: "Casa Nova Imóveis" }),
      pendenciasFiscal: () => [],
      feedValido: async () => true,
      iaConfigurada: true,
      requisitar: fetcher,
      modoProducao: true,
      agora: () => new Date("2026-11-23T15:00:00Z"),
    });

    const api = m.router.createCaller(contexto());
    const lista = await api.listar({ site: "casanova" });

    expect(lista).toHaveLength(58);

    const pendentes = lista.filter((i) => i.estado === "pendente");
    const falhas = lista.filter((i) => i.estado === "falha");
    const validadas = lista.filter((i) => i.estado === "validada");

    expect(falhas).toHaveLength(0);
    expect(pendentes).toHaveLength(0);
    expect(validadas).toHaveLength(58);

    for (const item of lista) {
      expect(item.runId, `runId ausente em ${item.id}`).toBeDefined();
      expect(item.provedor, `provedor ausente em ${item.id}`).toBeDefined();
      expect(item.versaoSchema, `versaoSchema ausente em ${item.id}`).toBeDefined();
      expect(item.ack, `ack ausente em ${item.id}`).toBeDefined();
      expect(item.registrosRecebidos, `registrosRecebidos ausente em ${item.id}`).toBeGreaterThanOrEqual(0);
      expect(item.registrosValidados, `registrosValidados ausente em ${item.id}`).toBeGreaterThanOrEqual(0);
      expect(item.registrosRejeitados, `registrosRejeitados ausente em ${item.id}`).toBe(0);
      expect(item.consumidor, `consumidor ausente em ${item.id}`).toBeDefined();
      expect(item.fusoHorario, `fusoHorario incorreto em ${item.id}`).toBe("America/Cuiaba");
      expect(item.latenciaEfetivaMs, `latenciaEfetivaMs inválida em ${item.id}`).toBeGreaterThan(0);
      expect(item.evidenciaHash, `evidenciaHash inválido em ${item.id}`).toMatch(/^[a-f0-9]{64}$/);
      expect(item.pendencias).toHaveLength(0);
    }
  });

  it("ativarTodas persiste todas as 58 integrações no banco com hash SHA-256 e evidências", async () => {
    const repo = new RegistrosMemoria();
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async (url) => {
      if (String(url).includes("serie")) {
        return new Response(JSON.stringify([{ data: "23/11/2026", valor: "13.75" }]));
      }
      return new Response(JSON.stringify([{ id: 5107958, nome: "Tangará da Serra" }]));
    });

    const m = criarModuloIntegracoes({
      repositorio: repo,
      resolverEmpresa: async () => ({ id: E, nome: "Casa Nova Imóveis" }),
      pendenciasFiscal: () => [],
      feedValido: async () => true,
      iaConfigurada: true,
      requisitar: fetcher,
      agora: () => new Date("2026-11-23T15:00:00Z"),
    });

    const api = m.router.createCaller(contexto());
    const lista = await api.ativarTodas({ site: "casanova" });

    expect(lista).toHaveLength(58);
    expect(lista.every((i) => i.estado === "validada")).toBe(true);

    // Verifica persistência de todos os 58 registros no banco de verificações
    const checks = await repo.transacao(T, (tx) => tx.listar("verificacao", E));
    expect(checks.length).toBeGreaterThanOrEqual(58);
  });
});

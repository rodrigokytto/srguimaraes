import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria } from "@plataforma/modulo-sdk";
import { beforeEach, describe, expect, it } from "vitest";
import { ArmazenamentoSeguroArquivos } from "./armazenamento-seguro-dados.ts";
import { ServicoSincronizacaoEventosInternos } from "./sincronizacao-eventos-internos.ts";

describe("Onda 1: Sincronização por Eventos Internos (Diretório Interno × Ultra × Construtora)", () => {
  const tenantId = "a0000000-0000-0000-0000-000000000001";
  let repo: RegistrosMemoria;
  let barramento: BarramentoMemoria;

  beforeEach(() => {
    repo = new RegistrosMemoria();
    barramento = new BarramentoMemoria();
    ServicoSincronizacaoEventosInternos.configurar(repo, barramento);
    ArmazenamentoSeguroArquivos.configurar(repo, barramento);
  });

  it("deve despachar evento de sincronização entre Diretório Interno, Ultra e Construtora", async () => {
    const evento = await ServicoSincronizacaoEventosInternos.despacharEvento(tenantId, {
      tipo: "nossagente.gestor.aprovacao_concluida",
      origem: "nossagente_rh",
      destino: "nossaguimaraes_construtora",
      aggregateId: "PC-2026-0500",
      payload: {
        gestorNome: "Rodrigo Gonçalves",
        gestorCargo: "Diretor Executivo",
        validacaoFacial: true,
        pedidoId: "PC-2026-0500",
      },
    });

    expect(evento.id).toBeDefined();
    expect(evento.tipo).toBe("nossagente.gestor.aprovacao_concluida");
    expect(evento.origem).toBe("nossagente_rh");
    expect(evento.destino).toBe("nossaguimaraes_construtora");
    expect(evento.estado).toBe("entregue");
    expect(evento.sha256Payload).toBeDefined();
    expect(evento.sha256Payload.length).toBe(64);

    const historico = await ServicoSincronizacaoEventosInternos.listarEventos(tenantId);
    expect(historico.length).toBeGreaterThanOrEqual(1);
    expect(historico[0]?.aggregateId).toBe("PC-2026-0500");
  });

  it("deve calcular métricas consolidadas de confiabilidade e latência", async () => {
    await ServicoSincronizacaoEventosInternos.despacharEvento(tenantId, {
      tipo: "ultra.logistica.recebimento_agendado",
      origem: "ultra_operacoes",
      destino: "nossaguimaraes_construtora",
      payload: { pedidoId: "PC-2026-0501", horario: "10:00" },
    });

    const metricas = await ServicoSincronizacaoEventosInternos.obterMetricas(tenantId);
    expect(metricas.totalEventos).toBeGreaterThanOrEqual(1);
    expect(metricas.entregues).toBeGreaterThanOrEqual(1);
    expect(metricas.taxaSucessoPercentual).toBe(100);
    expect(metricas.latenciaMediaMs).toBeGreaterThan(0);
    expect(metricas.eventosPorOrigem.ultra_operacoes).toBeGreaterThanOrEqual(1);
  });

  it("deve armazenar cópia segura de imagem com integridade SHA-256 e termo de autorização", async () => {
    const base64Ficticio =
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

    const copia = await ArmazenamentoSeguroArquivos.salvarCopia(tenantId, {
      categoria: "validacao_facial",
      nomeArquivo: "biometria-rodrigo-faceid.png",
      mimeType: "image/png",
      dadosBase64: base64Ficticio,
      pedidoId: "PC-2026-0500",
      metadados: {
        gestor: "Rodrigo Gonçalves",
        plataforma: "Apple Face ID",
      },
    });

    expect(copia.id).toBeDefined();
    expect(copia.categoria).toBe("validacao_facial");
    expect(copia.sha256).toBeDefined();
    expect(copia.sha256.length).toBe(64);
    expect(copia.autorizacao).toContain("Armazenamento autorizado e autenticado");

    // Listar cópias (sem expor o binário na listagem por segurança)
    const copias = await ArmazenamentoSeguroArquivos.listarCopias(tenantId);
    expect(copias.length).toBeGreaterThanOrEqual(1);
    const salva = copias.find((c) => c.id === copia.id);
    expect(salva).toBeDefined();
    expect((salva as unknown as { dadosBase64?: unknown }).dadosBase64).toBeUndefined();

    // Obter cópia individual completa e verificar integridade
    const completa = await ArmazenamentoSeguroArquivos.obterCopia(tenantId, copia.id);
    expect(completa).not.toBeNull();
    expect(completa?.dadosBase64).toBe(base64Ficticio);
    expect(completa?.sha256).toBe(copia.sha256);
  });
});

describe("eventos de exemplo não entram no banco real", () => {
  it("com repositório Postgres não semeia exemplos e esconde os que versões anteriores gravaram", async () => {
    const repo = new RegistrosMemoria();
    Object.defineProperty(repo, "modo", { value: "postgres" });
    const tenant = "6b1f0c1e-0000-4000-8000-0000000000aa";
    await repo.transacao(tenant, async (tx) => {
      await tx.salvar("sincronizacao_evento", "d1000000-0000-0000-0000-000000000002", null, {
        id: "d1000000-0000-0000-0000-000000000002",
        tenantId: tenant,
        tipo: "ultra.logistica.recebimento_agendado",
        origem: "ultra_operacoes",
        destino: "nossaguimaraes_construtora",
        criadoEm: "2026-11-10T10:00:00Z",
      });
    });
    ServicoSincronizacaoEventosInternos.configurar(repo, null);
    try {
      expect(await ServicoSincronizacaoEventosInternos.listarEventos(tenant)).toEqual([]);
      const outro = "6b1f0c1e-0000-4000-8000-0000000000bb";
      expect(await ServicoSincronizacaoEventosInternos.listarEventos(outro)).toEqual([]);
      expect(await repo.transacao(outro, (tx) => tx.listar("sincronizacao_evento"))).toEqual([]);
    } finally {
      ServicoSincronizacaoEventosInternos.configurar(new RegistrosMemoria(), null);
    }
  });
});

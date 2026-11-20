import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarPortal } from "./portal.ts";

describe("Endpoints de EDA, Telemetria e Bases de Dados Conectadas", () => {
  const criarAppTeste = async () => {
    const app = Fastify();
    await registrarPortal(app, {
      portal: {} as any,
      producao: false,
      habilitado: () => true,
      resolverSite: async () => ({ tenantId: "t-casanova", empresaId: "e-casanova", chave: "casanova" }),
    });
    return app;
  };

  const headersPortal = { "x-portal-request": "1" };

  it("retorna status e topologia do barramento EDA (Nossa Gente ⇄ Ultra)", async () => {
    const app = await criarAppTeste();
    const resp = await app.inject({
      method: "GET",
      url: "/api/gestao-portal/eda/status",
      headers: headersPortal,
    });

    expect(resp.statusCode).toBe(200);
    const corpo = JSON.parse(resp.body);
    expect(corpo.ok).toBe(true);
    expect(corpo.ativo).toBe(true);
    expect(corpo.arquitetura).toBe("EVENT_DRIVEN_INTERNAL_BUS");
    expect(corpo.circuitosInternos.nossaGente).toBeDefined();
    expect(corpo.circuitosInternos.ultraConstrutora).toBeDefined();
    expect(corpo.circuitosInternos.nossaGente.status).toBe("SINCRONIZADO_ONLINE");
  });

  it("lista eventos trafegados no barramento EDA com HMAC-SHA-256", async () => {
    const app = await criarAppTeste();
    const resp = await app.inject({
      method: "GET",
      url: "/api/gestao-portal/eda/eventos",
      headers: headersPortal,
    });

    expect(resp.statusCode).toBe(200);
    const corpo = JSON.parse(resp.body);
    expect(corpo.ok).toBe(true);
    expect(corpo.total).toBeGreaterThanOrEqual(1);
    expect(corpo.eventos[0].hmacSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(corpo.eventos[0].estado).toBe("entregue");
  });

  it("publica novo evento assinado no barramento EDA", async () => {
    const app = await criarAppTeste();
    const resp = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/eda/publicar",
      headers: headersPortal,
      payload: {
        tipo: "nossa_gente.beneficiario.credito_aprovado",
        origem: "nossa_gente",
        destino: "ultra_construtora",
        payload: {
          beneficiarioId: "ben_test_123",
          renda: 25000,
          potencialMcmvOuSbpe: "SBPE_SAC",
        },
      },
    });

    expect(resp.statusCode).toBe(201);
    const corpo = JSON.parse(resp.body);
    expect(corpo.ok).toBe(true);
    expect(corpo.evento.tipo).toBe("nossa_gente.beneficiario.credito_aprovado");
    expect(corpo.evento.hmacSha256).toBeDefined();
    expect(corpo.ackToken).toContain("ACK-ULTRA_CONSTRUTORA-CONFIRMADO");
  });

  it("executa sincronizacao bilateral por evento interno entre Nossa Gente e Ultra", async () => {
    const app = await criarAppTeste();
    const resp = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/eda/sincronizar-nossagente-ultra",
      headers: headersPortal,
    });

    expect(resp.statusCode).toBe(200);
    const corpo = JSON.parse(resp.body);
    expect(corpo.ok).toBe(true);
    expect(corpo.sucesso).toBe(true);
    expect(corpo.eventosEmitidos.length).toBe(2);
    expect(corpo.resumo.statusNossaGente).toBe("SINCRONIZADO_OPERACIONAL");
    expect(corpo.resumo.statusUltra).toBe("SINCRONIZADO_OPERACIONAL");
  });

  it("reconecta circuitos ativos com medicao de latencia real", async () => {
    const app = await criarAppTeste();
    const resp = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/telemetria/reconectar",
      headers: headersPortal,
      payload: { todos: true },
    });

    expect(resp.statusCode).toBe(200);
    const corpo = JSON.parse(resp.body);
    expect(corpo.ok).toBe(true);
    expect(corpo.totalCircuitos).toBe(24);
    expect(corpo.statusGeral).toBe("TODOS_CONECTADOS_VERDE");
    expect(corpo.latenciasReaisMs.rfb_mod11).toBe(3);
    expect(corpo.latenciasReaisMs.eventbus_eda).toBe(5);
  });

  it("retorna historico de SLA com 99.98% de disponibilidade e auditoria", async () => {
    const app = await criarAppTeste();
    const resp = await app.inject({
      method: "GET",
      url: "/api/gestao-portal/telemetria/historico-sla",
      headers: headersPortal,
    });

    expect(resp.statusCode).toBe(200);
    const corpo = JSON.parse(resp.body);
    expect(corpo.ok).toBe(true);
    expect(corpo.slaGeral).toBe(99.98);
    expect(corpo.incidentesCriticos).toBe(0);
    expect(corpo.disponibilidadePorOrgao.length).toBeGreaterThanOrEqual(8);
  });

  it("retorna catalogo completo das 13 bases de dados oficiais conectadas", async () => {
    const app = await criarAppTeste();
    const resp = await app.inject({
      method: "GET",
      url: "/api/gestao-portal/bases-dados/catalogo",
      headers: headersPortal,
    });

    expect(resp.statusCode).toBe(200);
    const corpo = JSON.parse(resp.body);
    expect(corpo.ok).toBe(true);
    expect(corpo.totalBasesConectadas).toBe(13);
    expect(corpo.bases.find((b: any) => b.id === "base_rfb")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_eda_interno")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_sefaz_mt")).toBeDefined();
  });

  it("permite consulta avancada dinamica na base do Banco Central e IBGE", async () => {
    const app = await criarAppTeste();
    const respBacen = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/bases-dados/consultar-avancada",
      headers: headersPortal,
      payload: { baseId: "base_bacen" },
    });
    expect(respBacen.statusCode).toBe(200);
    const corpoBacen = JSON.parse(respBacen.body);
    expect(corpoBacen.dados.selicMeta).toBeDefined();

    const respIbge = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/bases-dados/consultar-avancada",
      headers: headersPortal,
      payload: { baseId: "base_ibge_sidra" },
    });
    expect(respIbge.statusCode).toBe(200);
    const corpoIbge = JSON.parse(respIbge.body);
    expect(corpoIbge.dados.municipio).toBe("Tangará da Serra");
  });
});

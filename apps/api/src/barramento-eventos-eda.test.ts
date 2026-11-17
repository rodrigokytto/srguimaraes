import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import {
  calcularAssinaturaHmac,
  registrarBarramentoEventosEdaRotas,
  schemaDespachoEventoEda,
} from "./barramento-eventos-eda-rotas.ts";

describe("barramento-eventos-eda-rotas", () => {
  it("calcula assinatura HMAC-SHA256 consistente", () => {
    const payload = { proponente: "Rodrigo Ribeiro Gonçalves", score: 840 };
    const hmac1 = calcularAssinaturaHmac(payload, "secret-test");
    const hmac2 = calcularAssinaturaHmac(payload, "secret-test");
    expect(hmac1).toBe(hmac2);
    expect(hmac1).toMatch(/^[a-f0-9]{64}$/);
  });

  it("valida schema de despacho com sucesso", () => {
    const dados = {
      tipo: "CLIENTE_360_QUALIFICADO",
      origem: "casanova_imoveis" as const,
      destino: "ultra_construtora" as const,
      aggregateId: "cpf_11787998754",
      payload: { poderCompra: 935000 },
    };
    const validado = schemaDespachoEventoEda.parse(dados);
    expect(validado.tipo).toBe("CLIENTE_360_QUALIFICADO");
    expect(validado.origem).toBe("casanova_imoveis");
    expect(validado.destino).toBe("ultra_construtora");
  });

  it("despacha evento e responde no endpoint Fastify", async () => {
    const app = Fastify();
    await registrarBarramentoEventosEdaRotas(app);

    const resp = await app.inject({
      method: "POST",
      url: "/api/eda/eventos/despachar",
      payload: {
        tipo: "DILIGENCIA_IMOBILIARIA_HOMOLOGADA",
        origem: "casanova_imoveis",
        destino: "ultra_construtora",
        aggregateId: "matr_41280_tga",
        idempotencyKey: "test-idem-001",
        payload: { matricula: 41280, cartorio: "1º Ofício Tangará da Serra" },
      },
    });

    expect(resp.statusCode).toBe(201);
    const corpo = JSON.parse(resp.body);
    expect(corpo.sucesso).toBe(true);
    expect(corpo.evento.tipo).toBe("DILIGENCIA_IMOBILIARIA_HOMOLOGADA");
    expect(corpo.evento.estado).toBe("entregue");
    expect(corpo.evento.hmacSha256).toBeDefined();
    expect(corpo.ackToken).toContain("ACK-ULTRA_CONSTRUTORA");

    // Testar idempotência com a mesma chave
    const respIdem = await app.inject({
      method: "POST",
      url: "/api/eda/eventos/despachar",
      payload: {
        tipo: "DILIGENCIA_IMOBILIARIA_HOMOLOGADA",
        origem: "casanova_imoveis",
        destino: "ultra_construtora",
        idempotencyKey: "test-idem-001",
        payload: { matricula: 41280 },
      },
    });
    expect(respIdem.statusCode).toBe(200);
    const corpoIdem = JSON.parse(respIdem.body);
    expect(corpoIdem.idempotente).toBe(true);
  });

  it("retorna telemetria e dashboard do cluster EDA", async () => {
    const app = Fastify();
    await registrarBarramentoEventosEdaRotas(app);

    const resp = await app.inject({
      method: "GET",
      url: "/api/eda/eventos/dashboard",
    });

    expect(resp.statusCode).toBe(200);
    const corpo = JSON.parse(resp.body);
    expect(corpo.sucesso).toBe(true);
    expect(corpo.topologia).toContain("EDA");
    expect(corpo.metricas.taxaEntregaGarantidaPct).toBe(100.0);
    expect(corpo.metricas.conexoesAtivas.length).toBeGreaterThanOrEqual(4);
  });

  it("bloqueia com 401 requisições sem login quando configurada sessão da equipe", async () => {
    const app = Fastify();
    await registrarBarramentoEventosEdaRotas(app, {
      sessaoEquipe: async (token) => (token === "Bearer token-valido" ? { id: "u-1" } : null),
    });

    // 1. Sem token -> deve retornar 401
    const respSemToken = await app.inject({
      method: "GET",
      url: "/api/eda/eventos/dashboard",
    });
    expect(respSemToken.statusCode).toBe(401);

    // 2. Com token válido -> deve retornar 200
    const respComToken = await app.inject({
      method: "GET",
      url: "/api/eda/eventos/dashboard",
      headers: { authorization: "Bearer token-valido" },
    });
    expect(respComToken.statusCode).toBe(200);
  });
});

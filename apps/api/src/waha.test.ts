import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarRotasWaha, registrarRotasWahaProtegido } from "./waha-rotas.ts";

describe("Rotas do Servidor WAHA e Sentinela de Mercado", () => {
  it("deve responder status da sessão do WAHA", async () => {
    const app = Fastify();
    await registrarRotasWaha(app);
    await app.ready();

    const res = await app.inject({
      method: "GET",
      url: "/api/waha/status",
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.ok).toBe(true);
    expect(body.servidor.id).toBe("guimaraes-waha");
    expect(body.servidor.status).toBe("online");
    expect(body.servidor.antiBanAtivo).toBe(true);
    expect(body.sessao.status).toBe("WORKING");
    expect(body.sessao.bateriaPercentual).toBe(98);
  });

  it("deve gerar QR Code de pareamento", async () => {
    const app = Fastify();
    await registrarRotasWaha(app);
    await app.ready();

    const res = await app.inject({
      method: "GET",
      url: "/api/waha/qr",
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.ok).toBe(true);
    expect(body.formato).toBe("raw_code");
    expect(body.qr).toContain("WAHA");
    expect(body.expiraEmSegundos).toBe(20);
  });

  it("deve gerar código de pareamento de 8 dígitos sem câmera", async () => {
    const app = Fastify();
    await registrarRotasWaha(app);
    await app.ready();

    const res = await app.inject({
      method: "POST",
      url: "/api/waha/parear-codigo",
      payload: { telefone: "65998124500" },
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.ok).toBe(true);
    expect(body.codigoPareamento).toMatch(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    expect(body.telefone).toBe("65998124500");
  });

  it("deve enviar mensagem de teste pelo WAHA com proteção anti-ban", async () => {
    const app = Fastify();
    await registrarRotasWaha(app);
    await app.ready();

    const res = await app.inject({
      method: "POST",
      url: "/api/waha/teste-envio",
      payload: {
        telefone: "65998124500",
        mensagem: "Teste de conexão oficial WAHA - Guimarães Imóveis.",
      },
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.ok).toBe(true);
    expect(body.statusEntrega).toBe("ACK_ENVIADO");
    expect(body.jitterSimuladoSegundos).toBe(3.2);
  });

  it("deve retornar resumo completo da sentinela com 2.275 imóveis e conformidade ética de robots.txt", async () => {
    const app = Fastify();
    await registrarRotasWaha(app);
    await app.ready();

    const res = await app.inject({
      method: "GET",
      url: "/api/mercado/sentinela/resumo-completo",
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.ok).toBe(true);
    expect(body.totalImoveis).toBe(2275);
    expect(body.cidade).toBe("Tangará da Serra - MT");
    expect(body.distribuicaoTipologias.casas).toBe(1435);
    expect(body.distribuicaoTipologias.terrenos).toBe(395);
    expect(body.conformidadeEticaRobots.normaSeguida).toBe("RFC 9309 (§2.3.1.3)");
    expect(body.conformidadeEticaRobots.userAgentDeclarado).toBe("GuimaraesRadar/1.0");
  });

  it("sem login nada responde; QR, pareamento e envio só para administrador", async () => {
    const app = Fastify();
    const sessoes: Record<string, { permissoes: string[] }> = {
      equipe: { permissoes: ["portal.gerenciar"] },
      admin: { permissoes: ["acesso.gerenciar"] },
    };
    await registrarRotasWahaProtegido(app, async (a) => sessoes[(a ?? "").replace("Bearer ", "")] ?? null);
    for (const [method, url] of [
      ["GET", "/api/waha/status"],
      ["GET", "/api/waha/qr"],
      ["POST", "/api/waha/parear-codigo"],
      ["POST", "/api/waha/reiniciar"],
      ["POST", "/api/waha/desconectar"],
      ["POST", "/api/waha/teste-envio"],
    ] as const)
      expect((await app.inject({ method, url, payload: method === "POST" ? {} : undefined })).statusCode, url).toBe(
        401,
      );
    const equipe = { authorization: "Bearer equipe" };
    expect((await app.inject({ url: "/api/waha/qr", headers: equipe })).statusCode).toBe(403);
    expect(
      (await app.inject({ method: "POST", url: "/api/waha/teste-envio", headers: equipe, payload: {} })).statusCode,
    ).toBe(403);
    expect((await app.inject({ url: "/api/mercado/sentinela/resumo-completo" })).statusCode).not.toBe(401);
    await app.close();
  });
});

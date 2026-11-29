import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarErpCompletoOnda34 } from "./erp-completo-onda34.ts";

describe("ERP Completo - Onda v34", () => {
  const criarApp = async () => {
    const app = Fastify();
    await registrarErpCompletoOnda34(app);
    await app.ready();
    return app;
  };

  it("1 e 2. Conta digital com saldos fixos e split liquidado na hora saíram (Asaas por empresa)", async () => {
    const app = await criarApp();
    expect((await app.inject({ method: "GET", url: "/api/erp/conta-digital/saldo-extrato" })).statusCode).toBe(404);
    expect(
      (await app.inject({ method: "POST", url: "/api/erp/conta-digital/split-pagamentos", payload: {} })).statusCode,
    ).toBe(404);
  });

  it("3. Status fixo do cofre de certificado saiu (ATIVO_E_HOMOLOGADO): rota não existe mais", async () => {
    const app = await criarApp();
    const resp = await app.inject({ method: "GET", url: "/api/erp/fiscal/cofre-certificado-a1/status" });
    expect(resp.statusCode).toBe(404);
  });

  it("4. O pedido de e-commerce que não gravava saiu (checkout gravado em /api/loja-resolve/pedidos)", async () => {
    const app = await criarApp();
    expect(
      (await app.inject({ method: "POST", url: "/api/erp/vendas/e-commerce/pedidos", payload: {} })).statusCode,
    ).toBe(404);
  });

  it("5. Hub de marketplaces sem integração de vendedor: 401 sem sessão e 503 honesto com sessão", async () => {
    const app = Fastify();
    await registrarErpCompletoOnda34(app, {
      sessao: async (h) => (h === "Bearer valido" ? { tenantId: "t" } : null),
    });
    await app.ready();
    const semSessao = await app.inject({ method: "GET", url: "/api/erp/vendas/marketplaces/hub" });
    expect(semSessao.statusCode).toBe(401);

    const resp = await app.inject({
      method: "GET",
      url: "/api/erp/vendas/marketplaces/hub",
      headers: { authorization: "Bearer valido" },
    });
    expect(resp.statusCode).toBe(503);
    const body = resp.json();
    expect(body.ok).toBe(false);
    expect(body.erro).toBe("Integração de vendedor do Mercado Livre não configurada");
    expect(body).not.toHaveProperty("marketplacesConectados");
    expect(resp.body).not.toMatch(/ATIVO_SINCRONIZANDO|142|MercadoLíder/);
  });

  it("6. O hub de gateways que aprovava tudo com taxa fixa saiu (Asaas no razão)", async () => {
    const app = await criarApp();
    const resp = await app.inject({ method: "POST", url: "/api/erp/financeiro/gateways-hub/processar", payload: {} });
    expect(resp.statusCode).toBe(404);
  });

  it("7. A conferência 3-way que afirmava autorização na SEFAZ saiu (compras gravadas em erp-compras.ts)", async () => {
    const app = await criarApp();
    expect(
      (await app.inject({ method: "POST", url: "/api/erp/compras/recebimento-3way-match", payload: {} })).statusCode,
    ).toBe(404);
  });
});

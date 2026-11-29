import { fakerPT_BR } from "@faker-js/faker";
import Fastify from "fastify";
import { afterEach, describe, expect, it } from "vitest";
import { registrarRotasPendenciasImobiliaria } from "./imobiliaria-pendencias-rotas.ts";

describe("rotas legadas de financeiro, crédito e pós-venda", () => {
  const original = process.env.ASAAS_WEBHOOK_TOKEN;
  afterEach(() => {
    process.env.ASAAS_WEBHOOK_TOKEN = original;
  });

  it("exigem sessão e não liberam por Referer ou Sec-Fetch-Site", async () => {
    const app = Fastify();
    await registrarRotasPendenciasImobiliaria(app, { sessaoEquipe: async () => null });
    const forjado = { referer: "https://casanova.kytto.com.br/plataforma/x", "sec-fetch-site": "same-origin" };
    for (const [method, url] of [
      ["GET", "/api/financeiro/boletos-pix"],
      ["POST", "/api/webhooks/cobranca/bancos-retorno"],
      ["GET", "/api/financeiro/bancos-status-producao"],
    ] as const) {
      const r = await app.inject({ method, url, headers: forjado, payload: method === "POST" ? {} : undefined });
      expect(r.statusCode, url).toBe(401);
    }
  });

  it("sem sessaoEquipe configurada, nega rotas protegidas em vez de liberar", async () => {
    const app = Fastify();
    await registrarRotasPendenciasImobiliaria(app);
    expect((await app.inject({ method: "GET", url: "/api/financeiro/boletos-pix" })).statusCode).toBe(401);
  });

  it("webhook do Asaas exige o token configurado", async () => {
    process.env.ASAAS_WEBHOOK_TOKEN = "token-de-teste-123";
    const app = Fastify();
    await registrarRotasPendenciasImobiliaria(app, { sessaoEquipe: async () => null });
    expect((await app.inject({ method: "POST", url: "/api/webhooks/cobranca/asaas", payload: {} })).statusCode).toBe(
      401,
    );
    const ok = await app.inject({
      method: "POST",
      url: "/api/webhooks/cobranca/asaas",
      headers: { "asaas-access-token": "token-de-teste-123" },
      payload: { event: "PAYMENT_RECEIVED", payment: { id: "x" } },
    });
    expect(ok.statusCode).toBe(200);
  });

  it("conversas de captação, compartilhamento e exclusão exigem login e não fingem resultado", async () => {
    const semLogin = Fastify();
    await registrarRotasPendenciasImobiliaria(semLogin);
    for (const [method, url] of [
      ["GET", "/api/imoveis/cadastro-inteligente-ia/conversas-whatsapp"],
      ["POST", "/api/imoveis/cadastro-inteligente-ia/compartilhar-whatsapp"],
      ["DELETE", "/api/imoveis/cadastro-inteligente-ia/cs-1042"],
    ] as const) {
      const r = await semLogin.inject({ method, url, payload: method === "POST" ? {} : undefined });
      expect(r.statusCode, url).toBe(401);
    }

    const app = Fastify();
    await registrarRotasPendenciasImobiliaria(app, {
      sessaoEquipe: async () => ({ tenantId: "t", permissoes: ["*"] }),
    });
    const conv = (
      await app.inject({ method: "GET", url: "/api/imoveis/cadastro-inteligente-ia/conversas-whatsapp" })
    ).json();
    expect(conv.exemplo).toBe(true);
    expect(conv.conversas.length).toBeGreaterThanOrEqual(3);

    const telefone = fakerPT_BR.string.numeric(11);
    const wpp = await app.inject({
      method: "POST",
      url: "/api/imoveis/cadastro-inteligente-ia/compartilhar-whatsapp",
      payload: { telefone, mensagemTexto: "Confira a ficha do imóvel" },
    });
    expect(wpp.json().linkWaMe).toContain(`wa.me/55${telefone}`);
    // DDD 55 (RS) não pode ser confundido com o código do país.
    const ddd55 = `55${fakerPT_BR.string.numeric(9)}`;
    const wppRs = await app.inject({
      method: "POST",
      url: "/api/imoveis/cadastro-inteligente-ia/compartilhar-whatsapp",
      payload: { telefone: ddd55, mensagemTexto: "x" },
    });
    expect(wppRs.json().linkWaMe).toContain(`wa.me/55${ddd55}?`);
    const semTelefone = await app.inject({
      method: "POST",
      url: "/api/imoveis/cadastro-inteligente-ia/compartilhar-whatsapp",
      payload: { mensagemTexto: "x" },
    });
    expect(semTelefone.statusCode).toBe(400);

    const del = await app.inject({ method: "DELETE", url: "/api/imoveis/cadastro-inteligente-ia/cs-1042" });
    expect(del.statusCode).toBe(501);
    expect(del.json().deletado).toBe(false);
  });

  it("boleto inventado saiu e pós-venda exige login da equipe", async () => {
    const semLogin = Fastify();
    await registrarRotasPendenciasImobiliaria(semLogin);
    const boleto = await semLogin.inject({ method: "GET", url: "/api/locacao/regua-dimob/boleto-pdf?contrato=X" });
    expect(boleto.statusCode).toBe(410);
    expect(boleto.body).not.toContain("BRADESCO");
    for (const url of [
      "/api/pos-venda/cobranca/consultar",
      "/api/pos-venda/obras/consultar",
      "/api/pos-venda/os/abrir",
      "/api/pos-venda/os/consultar",
    ]) {
      const r = await semLogin.inject({ method: "POST", url, payload: { identificador: "00000000272" } });
      expect(r.statusCode, url).toBe(401);
      expect(r.body).not.toMatch(/clienteCpf|clienteTelefone/);
    }

    const app = Fastify();
    await registrarRotasPendenciasImobiliaria(app, {
      sessaoEquipe: async () => ({ tenantId: "t", permissoes: ["*"] }),
    });
    const resObra = await app.inject({
      method: "POST",
      url: "/api/pos-venda/obras/consultar",
      payload: { termo: "Residencial Buritis" },
    });
    expect(resObra.statusCode).toBe(200);

    const resAbreOs = await app.inject({
      method: "POST",
      url: "/api/pos-venda/os/abrir",
      payload: {
        clienteNome: fakerPT_BR.person.fullName(),
        clienteTelefone: fakerPT_BR.string.numeric(11),
        descricaoProblema: "Vazamento na torneira da cozinha",
      },
    });
    expect(resAbreOs.statusCode).toBe(200);
    const numeroOs = resAbreOs.json().os.numeroOs as string;
    const resConsOs = await app.inject({
      method: "POST",
      url: "/api/pos-venda/os/consultar",
      payload: { termoOuProtocolo: numeroOs },
    });
    expect(resConsOs.json().encontrado).toBe(true);
  });
});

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

  it("deve emitir boleto oficial em HTML/PDF e expor rotas integradas de pós-venda (cobrança, obras e OSs)", async () => {
    const app = Fastify();
    await registrarRotasPendenciasImobiliaria(app);
    await app.ready();

    // 1. Emissão de Boleto Oficial Registrado em HTML/PDF
    const resBoleto = await app.inject({
      method: "GET",
      url: "/api/locacao/regua-dimob/boleto-pdf?contrato=LOC-2026-CS1042",
    });
    expect(resBoleto.statusCode).toBe(200);
    expect(resBoleto.headers["content-type"]).toContain("text/html");
    expect(resBoleto.body).toContain("BRADESCO");
    expect(resBoleto.body).toContain("237-2");
    expect(resBoleto.body).toContain("LOC-2026-CS1042");
    expect(resBoleto.body).toContain("6.500,00");
    expect(resBoleto.body).toContain("financeiro@casanovaimoveistga.com.br");

    // 2. Consulta de cobrança por POST
    const resCob = await app.inject({
      method: "POST",
      url: "/api/pos-venda/cobranca/consultar",
      payload: { identificador: "00000000272" },
    });
    expect(resCob.statusCode).toBe(200);
    const bodyCob = JSON.parse(resCob.body);
    expect(bodyCob.encontrado).toBe(true);
    expect(bodyCob.cobranca.contratoCodigo).toBe("LOC-2026-SB2080");

    // 3. Consulta de obras por POST
    const resObra = await app.inject({
      method: "POST",
      url: "/api/pos-venda/obras/consultar",
      payload: { termo: "Residencial Buritis" },
    });
    expect(resObra.statusCode).toBe(200);
    const bodyObra = JSON.parse(resObra.body);
    expect(bodyObra.encontrado).toBe(true);
    expect(bodyObra.obra.percentualGlobal).toBe(78);

    // 4. Abertura e consulta de OS por POST
    const resAbreOs = await app.inject({
      method: "POST",
      url: "/api/pos-venda/os/abrir",
      payload: {
        clienteNome: "Rodrigo Gonçalves",
        clienteTelefone: "+55 65 99660-4681",
        descricaoProblema: "Vazamento na torneira gourmet da pia da cozinha",
      },
    });
    expect(resAbreOs.statusCode).toBe(200);
    const bodyAbre = JSON.parse(resAbreOs.body);
    expect(bodyAbre.sucesso).toBe(true);
    expect(bodyAbre.os.numeroOs).toContain("OS-2026-");
    expect(bodyAbre.os.garantiaDias).toBe(90);

    const resConsOs = await app.inject({
      method: "POST",
      url: "/api/pos-venda/os/consultar",
      payload: { termoOuProtocolo: bodyAbre.os.numeroOs },
    });
    expect(resConsOs.statusCode).toBe(200);
    expect(JSON.parse(resConsOs.body).encontrado).toBe(true);
  });
});

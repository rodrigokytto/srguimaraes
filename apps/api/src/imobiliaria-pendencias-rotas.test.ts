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
    const forjado = { referer: "https://guimaraes.kytto.com.br/plataforma/x", "sec-fetch-site": "same-origin" };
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

  it("não registra webhook do Asaas próprio: a recepção real (com baixa gravada) fica com a cobrança Asaas", async () => {
    const app = Fastify();
    await registrarRotasPendenciasImobiliaria(app, { sessaoEquipe: async () => null });
    expect(app.hasRoute({ method: "POST", url: "/api/webhooks/cobranca/asaas" })).toBe(false);
  });

  it("boleto/Pix sem memória do processo: 503 sem chave do Asaas e delegação à cobrança real com chave", async () => {
    const sessao = async () => ({ tenantId: "t", permissoes: ["*"] });
    const semChave = Fastify();
    await registrarRotasPendenciasImobiliaria(semChave, { sessaoEquipe: sessao, chaveAsaas: "" });
    const r503 = await semChave.inject({
      method: "POST",
      url: "/api/financeiro/boletos-pix/emitir",
      payload: { pagadorNome: fakerPT_BR.person.fullName(), valor: 100, vencimento: "2026-12-10" },
    });
    expect(r503.statusCode).toBe(503);
    expect(r503.body).not.toMatch(/linhaDigitavel|pixCopiaECola|nossoNumero/);

    const comChave = Fastify();
    await registrarRotasPendenciasImobiliaria(comChave, { sessaoEquipe: sessao, chaveAsaas: "chave-sintetica" });
    const emitir = await comChave.inject({ method: "POST", url: "/api/financeiro/boletos-pix/emitir", payload: {} });
    expect(emitir.statusCode).toBe(307);
    expect(emitir.headers.location).toBe("/api/locacao/cobrancas/emitir");
    const listar = await comChave.inject({ method: "GET", url: "/api/financeiro/boletos-pix" });
    expect(listar.statusCode).toBe(307);
    expect(listar.headers.location).toBe("/api/locacao/cobrancas");
    for (const url of [
      "/api/financeiro/boletos-pix/conciliar",
      "/api/webhooks/cobranca/bancos-retorno",
      "/api/credito/score-locatario-comprador",
      "/api/credito/esteira-corban/simular-enviar",
      "/api/estudio/videos-ia/gerar-publicar",
    ]) {
      const r = await comChave.inject({ method: "POST", url, payload: { valorLiquidado: 10, banco: "bb" } });
      expect(r.statusCode, url).toBe(410);
      expect(r.body, url).not.toMatch(/NSU-|SICAQ|score"|conciliado/);
    }
    const status = (await comChave.inject({ method: "GET", url: "/api/financeiro/bancos-status-producao" })).json();
    expect(JSON.stringify(status)).not.toMatch(/CONECTADO_PRODUCAO|HOMOLOGACAO_PRONTA/);
    expect(status.bancos.find((b: { id: string }) => b.id === "bb").status).toBe("sem_integracao");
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
    expect(conv.conversas).toEqual([]);

    // DDD fixo 65: telefone sorteado começando com "55" seria lido como DDI e o teste ficava instável.
    const telefone = `65${fakerPT_BR.string.numeric(9)}`;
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
    const resAbreOs = await app.inject({
      method: "POST",
      url: "/api/pos-venda/os/abrir",
      payload: { clienteNome: fakerPT_BR.person.fullName(), descricaoProblema: "Vazamento" },
    });
    expect(resAbreOs.statusCode).toBe(410);
    expect(resAbreOs.body).not.toMatch(/numeroOs/);
  });
});

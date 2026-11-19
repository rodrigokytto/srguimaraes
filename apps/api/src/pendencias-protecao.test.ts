import { RegistrosMemoria } from "@plataforma/db";
import Fastify from "fastify";
import { afterEach, describe, expect, it } from "vitest";
import {
  registrarRotasPendenciasImobiliariaProtegido,
  STORE_CONTRATOS_REGUA,
  STORE_ROLETAS_LEADS,
} from "./imobiliaria-pendencias-rotas.ts";
import { gravarPendencias, ligarPersistenciaPendencias, recarregarPendencias } from "./pendencias-persistencia.ts";

const SEGREDO = "segredo-de-teste-com-mais-de-24-caracteres";
const sessao = async (h?: string) =>
  h === "Bearer equipe"
    ? { permissoes: ["crm.ler"] }
    : h === "Bearer financeiro"
      ? { permissoes: ["portal.financeiro"] }
      : null;

async function montar() {
  const app = Fastify();
  await registrarRotasPendenciasImobiliariaProtegido(app, sessao);
  await app.ready();
  return app;
}

afterEach(() => {
  delete process.env.PORTAIS_WEBHOOK_SEGREDO;
  ligarPersistenciaPendencias(null);
});

describe("pendências da imobiliária: login, permissão e segredo", () => {
  it("sem login, todas as rotas de dados respondem 401 (sem exceção por Referer ou token na URL)", async () => {
    const app = await montar();
    for (const url of [
      "/api/locacao/vistorias",
      "/api/mercado/parcerias",
      "/api/crm/roleta-leads",
      "/api/locacao/regua-dimob/contratos",
      "/api/contratos/rateio-comissoes",
      "/api/financeiro/boletos-pix",
      "/api/notificacoes/push/historico",
      "/api/mcp/manifest",
      "/api/imoveis/cadastro-inteligente-ia/listar",
    ]) {
      const r = await app.inject({
        method: "GET",
        url: `${url}?token=qualquer`,
        headers: { referer: "https://casanova.kytto.com.br/plataforma/roleta-leads", "sec-fetch-site": "same-origin" },
      });
      expect(r.statusCode, url).toBe(401);
    }
    const mcp = await app.inject({ method: "POST", url: "/api/mcp/rpc", payload: { method: "tools/list" } });
    expect(mcp.statusCode).toBe(401);
  });

  it("rotas de dinheiro exigem a permissão financeira", async () => {
    const app = await montar();
    expect(
      (
        await app.inject({
          method: "GET",
          url: "/api/contratos/rateio-comissoes",
          headers: { authorization: "Bearer equipe" },
        })
      ).statusCode,
    ).toBe(403);
    expect(
      (
        await app.inject({
          method: "GET",
          url: "/api/contratos/rateio-comissoes",
          headers: { authorization: "Bearer financeiro" },
        })
      ).statusCode,
    ).toBe(200);
    expect(
      (await app.inject({ method: "GET", url: "/api/crm/roleta-leads", headers: { authorization: "Bearer equipe" } }))
        .statusCode,
    ).toBe(200);
  });

  it("webhook de portal: desligado sem segredo, 401 com segredo errado, 422 sem telefone, 200 com lead válido", async () => {
    const app = await montar();
    const url = "/api/webhooks/portais/zap-vivareal";
    expect((await app.inject({ method: "POST", url, payload: {} })).statusCode).toBe(503);
    process.env.PORTAIS_WEBHOOK_SEGREDO = SEGREDO;
    expect(
      (await app.inject({ method: "POST", url, payload: {}, headers: { "x-webhook-segredo": "errado" } })).statusCode,
    ).toBe(401);
    const semTelefone = await app.inject({
      method: "POST",
      url: `${url}?segredo=${SEGREDO}`,
      payload: { name: "Cliente Portal" },
    });
    expect(semTelefone.statusCode).toBe(422);
    const ok = await app.inject({
      method: "POST",
      url,
      headers: { "x-webhook-segredo": SEGREDO },
      payload: { name: "Cliente Portal", phone: "(65) 99111-2233", listingId: "AP-10" },
    });
    expect(ok.statusCode).toBe(200);
    expect(JSON.parse(ok.body).leadId).toBeTruthy();
    const roleta = STORE_ROLETAS_LEADS.get("principal")!;
    expect(roleta.leads[0]?.clienteTelefone).toBe("(65)99111-2233".replace(/[^\d+]/g, ""));
    expect(JSON.stringify(roleta)).not.toMatch(/99999-0000|CS1042/);
  });

  it("push não usa chave de exemplo: sem VAPID configurado responde 503", async () => {
    const app = await montar();
    const r = await app.inject({ method: "GET", url: "/api/notificacoes/push/vapid-public-key" });
    expect(r.statusCode).toBe(503);
    expect(r.body).not.toMatch(/BEl62iUYgUivxIkv69yViEuiBIa/);
  });
});

describe("pendências da imobiliária: dados no banco", () => {
  it("grava, some da memória e volta do banco (sobrevive a deploy e vale para todas as instâncias)", async () => {
    const repo = new RegistrosMemoria();
    const tenantId = "11111111-1111-4111-8111-111111111111";
    const empresaId = "22222222-2222-4222-8222-222222222222";
    ligarPersistenciaPendencias({ repo, escopo: async () => ({ tenantId, empresaId }) });
    STORE_CONTRATOS_REGUA.clear();
    STORE_CONTRATOS_REGUA.set("ctr-teste", { id: "ctr-teste", contratoCodigo: "LOC-TESTE" } as never);
    expect(await gravarPendencias()).toBe(true);
    STORE_CONTRATOS_REGUA.clear();
    expect(STORE_CONTRATOS_REGUA.size).toBe(0);
    expect(await recarregarPendencias()).toBe(true);
    expect(STORE_CONTRATOS_REGUA.get("ctr-teste")?.contratoCodigo).toBe("LOC-TESTE");
    STORE_CONTRATOS_REGUA.delete("ctr-teste");
    await gravarPendencias();
    STORE_CONTRATOS_REGUA.set("fantasma", {} as never);
    await recarregarPendencias();
    expect(STORE_CONTRATOS_REGUA.has("ctr-teste")).toBe(false);
    expect(STORE_CONTRATOS_REGUA.has("fantasma")).toBe(false);
  });
});

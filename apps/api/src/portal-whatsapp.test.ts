import { readFileSync } from "node:fs";
import { RegistrosMemoria } from "@plataforma/db";
import { ServicoPortal } from "@plataforma/mod-portal";
import Fastify from "fastify";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { configWaha, despacharMensagemWahaComProtecaoMeta, registrarPortal, WAHA_NAO_CONFIGURADO } from "./portal.ts";

const tenant = "00000000-0000-4000-8000-0000000000a1";
const empresaA = "00000000-0000-4000-8000-0000000000b1";
const empresaB = "00000000-0000-4000-8000-0000000000b2";
const VARIAVEIS_WAHA = ["WAHA_URL", "WAHA_CHAVE", "WAHA_API_KEY", "WAHA_SESSAO"] as const;

let anteriores: Record<string, string | undefined> = {};
beforeEach(() => {
  anteriores = Object.fromEntries(VARIAVEIS_WAHA.map((v) => [v, process.env[v]]));
  for (const v of VARIAVEIS_WAHA) delete process.env[v];
});
afterEach(() => {
  for (const v of VARIAVEIS_WAHA) {
    if (anteriores[v] === undefined) delete process.env[v];
    else process.env[v] = anteriores[v];
  }
  vi.restoreAllMocks();
});

/** Sessões fictícias: "Bearer a" é da empresa A, "Bearer b" da empresa B (mesmo tenant). */
async function montar(repositorio = new RegistrosMemoria()) {
  const app = Fastify();
  await registrarPortal(app, {
    portal: new ServicoPortal(repositorio, false),
    producao: false,
    habilitado: () => true,
    resolverSite: async (s) =>
      s === "site-a"
        ? { tenantId: tenant, empresaId: empresaA, chave: "site-a" }
        : s === "site-b"
          ? { tenantId: tenant, empresaId: empresaB, chave: "site-b" }
          : null,
    sessaoEquipe: async (h) =>
      h === "Bearer a" || h === "Bearer b"
        ? {
            tenantId: tenant,
            usuarioId: `usuario-${h.slice(-1)}`,
            site: h === "Bearer a" ? "site-a" : "site-b",
            permissoes: ["portal.gerenciar"],
            expiraEm: Date.now() + 3600000,
          }
        : null,
  });
  return { app, repositorio };
}

/** Liga um Servidor Kytto fictício e responde `sendText` com o id dado, sem sair para a rede. */
function wahaFicticio(idMensagem = "true_5565900000000@c.us_ABCDEF") {
  process.env.WAHA_URL = "https://waha.exemplo.invalid";
  process.env.WAHA_CHAVE = "chave-ficticia-de-teste";
  return vi.spyOn(globalThis, "fetch").mockImplementation(async (url) => {
    if (String(url).endsWith("/api/sendText"))
      return new Response(JSON.stringify({ id: { _serialized: idMensagem } }), { status: 201 });
    return new Response("[]", { status: 200 });
  });
}

describe("chave do Servidor Kytto (WAHA) fora do código", () => {
  it("iniciar conversa com WAHA configurado envia pelo servidor configurado", async () => {
    const rede = wahaFicticio();
    const { app } = await montar();
    try {
      const r = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/atendimento/whatsapp/conversas/iniciar",
        headers: { "x-portal-request": "1", authorization: "Bearer a" },
        payload: {
          clienteNome: "Cliente sintético",
          telefone: "65900000000",
          mensagemInicial: "Olá, teste de início de conversa.",
          empresa: "casanova",
          modoAtendimento: "ia_casito",
        },
      });
      expect(r.statusCode).toBe(200);
      expect(r.json().conversa.mensagens[0].texto).toBe("Olá, teste de início de conversa.");
      const envio = rede.mock.calls.find(([u]) => String(u).endsWith("/api/sendText"));
      expect(String(envio?.[0])).toBe("https://waha.exemplo.invalid/api/sendText");
    } finally {
      await app.close();
    }
  });

  it("nenhuma chave hexadecimal longa fica escrita no portal", () => {
    const fonte = readFileSync(new URL("./portal.ts", import.meta.url), "utf8");
    expect(/\b[0-9a-f]{40,}\b/i.test(fonte)).toBe(false);
    expect(fonte).not.toMatch(/https:\/\/[a-z0-9-]*waha[a-z0-9-]*\.a\.run\.app/i);
  });

  it("sem WAHA_URL e WAHA_CHAVE não há configuração", () => {
    expect(configWaha()).toBeNull();
    process.env.WAHA_URL = "https://waha.exemplo.invalid/";
    expect(configWaha()).toBeNull();
    process.env.WAHA_CHAVE = "chave-ficticia-de-teste";
    expect(configWaha()).toEqual({
      url: "https://waha.exemplo.invalid",
      chave: "chave-ficticia-de-teste",
      sessao: "casanova",
    });
  });

  it("envio sem configuração devolve erro e não chama a rede", async () => {
    const rede = vi.spyOn(globalThis, "fetch");
    const r = await despacharMensagemWahaComProtecaoMeta("5565900000000", "Olá");
    expect(r).toMatchObject({ ok: false, status: 503, erro: WAHA_NAO_CONFIGURADO });
    expect(rede).not.toHaveBeenCalled();
  });

  it("rotas de envio e início respondem 'WhatsApp não configurado' sem chamar a rede", async () => {
    const rede = vi.spyOn(globalThis, "fetch");
    const { app } = await montar();
    try {
      for (const url of [
        "/api/gestao-portal/atendimento/whatsapp/conversas/qualquer/enviar",
        "/api/gestao-portal/atendimento/whatsapp/conversas/iniciar",
      ]) {
        const r = await app.inject({
          method: "POST",
          url,
          headers: { "x-portal-request": "1", authorization: "Bearer a" },
          payload: { telefone: "65900000000", clienteNome: "Cliente sintético", texto: "Olá" },
        });
        expect(r.statusCode, url).toBe(503);
        expect(r.json().erro).toBe(WAHA_NAO_CONFIGURADO);
      }
      const acao = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/atendimento/waha/acao",
        headers: { "x-portal-request": "1", authorization: "Bearer a" },
        payload: { acao: "status" },
      });
      expect(acao.statusCode).toBe(503);
      expect(rede).not.toHaveBeenCalled();
    } finally {
      await app.close();
    }
  });
});

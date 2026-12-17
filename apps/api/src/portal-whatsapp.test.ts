import { readFileSync } from "node:fs";
import { RegistrosMemoria } from "@plataforma/db";
import { ServicoPortal } from "@plataforma/mod-portal";
import Fastify from "fastify";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type ConversaHistoricoWhatsApp,
  HistoricoConversasWhatsApp,
  TIPO_CONVERSA_WHATSAPP,
} from "./historico-whatsapp.ts";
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
          empresa: "guimaraes",
          modoAtendimento: "ia_guimaraes",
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
      sessao: "guimaraes",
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

describe("histórico do WhatsApp gravado no repositório", () => {
  const cab = (h: string) => ({ "x-portal-request": "1", authorization: h });
  const listarGravadas = (repositorio: RegistrosMemoria, empresa: string) =>
    repositorio.transacao(tenant, (tx) => tx.listar<ConversaHistoricoWhatsApp>(TIPO_CONVERSA_WHATSAPP, empresa));
  const SEGREDO = "segredo-ficticio-de-teste-com-tamanho";
  let anteriorSegredo: string | undefined;
  beforeEach(() => {
    anteriorSegredo = process.env.WAHA_WEBHOOK_SEGREDO;
    process.env.WAHA_WEBHOOK_SEGREDO = SEGREDO;
  });
  afterEach(() => {
    if (anteriorSegredo === undefined) delete process.env.WAHA_WEBHOOK_SEGREDO;
    else process.env.WAHA_WEBHOOK_SEGREDO = anteriorSegredo;
  });

  it("servidor novo começa sem conversas (nada semeado) e sem chamar a rede", async () => {
    const rede = vi.spyOn(globalThis, "fetch");
    const { app } = await montar();
    try {
      const r = await app.inject({
        url: "/api/gestao-portal/atendimento/whatsapp/conversas",
        headers: cab("Bearer a"),
      });
      expect(r.statusCode).toBe(200);
      expect(r.json()).toMatchObject({ ok: true, total: 0, conversas: [] });
      expect(rede).not.toHaveBeenCalled();
    } finally {
      await app.close();
    }
  });

  it("exige sessão da equipe (401) e permissão de atendimento (403)", async () => {
    const app = Fastify();
    await registrarPortal(app, {
      portal: new ServicoPortal(new RegistrosMemoria(), false),
      producao: false,
      habilitado: () => true,
      resolverSite: async () => ({ tenantId: tenant, empresaId: empresaA, chave: "site-a" }),
      sessaoEquipe: async (h) =>
        h === "Bearer sem-permissao"
          ? { tenantId: tenant, usuarioId: "u", site: "site-a", permissoes: ["crm.ler"], expiraEm: Date.now() + 1e6 }
          : null,
    });
    try {
      const url = "/api/gestao-portal/atendimento/whatsapp/conversas";
      // Até 27/11/2026 qualquer "Bearer" com 10+ caracteres entrava como um tenant padrão.
      expect((await app.inject({ url, headers: { authorization: "Bearer qualquer-coisa-longa" } })).statusCode).toBe(
        401,
      );
      expect((await app.inject({ url, headers: { authorization: "Bearer sem-permissao" } })).statusCode).toBe(403);
    } finally {
      await app.close();
    }
  });

  it("enviar grava a mensagem com o id do WAHA e status 'enviado'; outra instância lê o mesmo histórico", async () => {
    wahaFicticio("true_5565900000000@c.us_MSG1");
    const repositorio = new RegistrosMemoria();
    const { app } = await montar(repositorio);
    let conversaId = "";
    try {
      const r = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/atendimento/whatsapp/conversas/nova/enviar",
        headers: cab("Bearer a"),
        payload: { telefone: "65900000000", clienteNome: "Cliente sintético", texto: "Seu boleto já foi gerado?" },
      });
      expect(r.statusCode).toBe(200);
      expect(r.json().mensagem).toMatchObject({ idMensagem: "true_5565900000000@c.us_MSG1", statusEntrega: "enviado" });
      conversaId = r.json().conversa.id;
      const gravadas = await listarGravadas(repositorio, empresaA);
      expect(gravadas).toHaveLength(1);
      expect(gravadas[0]?.mensagens.at(-1)).toMatchObject({
        idMensagem: "true_5565900000000@c.us_MSG1",
        statusEntrega: "enviado",
        texto: "Seu boleto já foi gerado?",
      });
    } finally {
      await app.close();
    }

    // "Reinício": outra instância do serviço sobre o mesmo repositório, já sem WAHA.
    vi.restoreAllMocks();
    for (const v of VARIAVEIS_WAHA) delete process.env[v];
    const reinicio = await montar(repositorio);
    try {
      const lista = await reinicio.app.inject({
        url: "/api/gestao-portal/atendimento/whatsapp/conversas",
        headers: cab("Bearer a"),
      });
      expect(lista.json().total).toBe(1);
      const uma = await reinicio.app.inject({
        url: `/api/gestao-portal/atendimento/whatsapp/conversas/${conversaId}`,
        headers: cab("Bearer a"),
      });
      expect(uma.statusCode).toBe(200);
      expect(uma.json().conversa.mensagens.map((m: { texto: string }) => m.texto)).toEqual([
        "Seu boleto já foi gerado?",
      ]);
    } finally {
      await reinicio.app.close();
    }
  });

  it("falha no provedor não grava mensagem como enviada", async () => {
    process.env.WAHA_URL = "https://waha.exemplo.invalid";
    process.env.WAHA_CHAVE = "chave-ficticia-de-teste";
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("erro", { status: 500 }));
    const repositorio = new RegistrosMemoria();
    const { app } = await montar(repositorio);
    try {
      const r = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/atendimento/whatsapp/conversas/nova/enviar",
        headers: cab("Bearer a"),
        payload: { telefone: "65900000000", texto: "Mensagem sintética" },
      });
      expect(r.statusCode).toBe(502);
      expect(await listarGravadas(repositorio, empresaA)).toHaveLength(0);
    } finally {
      await app.close();
    }
  });

  it("listar lê do repositório e não mostra conversa de outra empresa", async () => {
    const repositorio = new RegistrosMemoria();
    await new HistoricoConversasWhatsApp(repositorio).salvar(
      { tenant, empresa: empresaA },
      {
        id: "waha-5565900000001_c_us",
        chatId: "5565900000001@c.us",
        telefone: "+55 (65) 90000-0001",
        clienteNome: "Contato sintético A",
        ultimaMensagem: "Oi",
        horarioUltimaMensagem: "10:00",
        naoLidas: 1,
        modoAtendimento: "humano",
        protocolo: "WPP-TESTE",
        empresa: "guimaraes",
        mensagens: [],
      },
    );
    const { app } = await montar(repositorio);
    try {
      const a = await app.inject({
        url: "/api/gestao-portal/atendimento/whatsapp/conversas",
        headers: cab("Bearer a"),
      });
      expect(a.json().conversas.map((c: { clienteNome: string }) => c.clienteNome)).toEqual(["Contato sintético A"]);
      const b = await app.inject({
        url: "/api/gestao-portal/atendimento/whatsapp/conversas",
        headers: cab("Bearer b"),
      });
      expect(b.json()).toMatchObject({ total: 0, conversas: [] });
      const bUma = await app.inject({
        url: "/api/gestao-portal/atendimento/whatsapp/conversas/waha-5565900000001_c_us",
        headers: cab("Bearer b"),
      });
      expect(bUma.statusCode).toBe(404);
    } finally {
      await app.close();
    }
  });

  it("'entregue'/'lido' só mudam pelo ack do provedor no webhook", async () => {
    wahaFicticio("true_5565900000000@c.us_MSG2");
    const repositorio = new RegistrosMemoria();
    const { app } = await montar(repositorio);
    try {
      await app.inject({
        method: "POST",
        url: "/api/gestao-portal/atendimento/whatsapp/conversas/nova/enviar",
        headers: cab("Bearer a"),
        payload: { telefone: "65900000000", texto: "Mensagem sintética" },
      });
      const webhook = (site: string, payload: unknown) =>
        app.inject({
          method: "POST",
          url: `/api/gestao-portal/atendimento/waha/webhook${site ? `?site=${site}` : ""}`,
          headers: { "x-webhook-segredo": SEGREDO },
          payload: payload as Record<string, unknown>,
        });
      const status = async () => (await listarGravadas(repositorio, empresaA))[0]?.mensagens[0]?.statusEntrega;
      const ack = { event: "message.ack", payload: { id: "true_5565900000000@c.us_MSG2", ack: 3 } };
      expect(await status()).toBe("enviado");
      // Sem a empresa do webhook, nada é gravado.
      expect((await webhook("", ack)).statusCode).toBe(503);
      // Ack recebido pela empresa B não acha a mensagem da empresa A.
      expect((await webhook("site-b", ack)).json()).toMatchObject({ atualizado: false });
      expect(await status()).toBe("enviado");
      expect((await webhook("site-a", ack)).json()).toMatchObject({ ok: true, atualizado: true, status: "lido" });
      expect(await status()).toBe("lido");
      // Ack atrasado de "entregue" não faz o status voltar.
      await webhook("site-a", { event: "message.ack", payload: { id: "true_5565900000000@c.us_MSG2", ack: 2 } });
      expect(await status()).toBe("lido");
    } finally {
      await app.close();
    }
  });

  it("mensagem recebida pelo webhook entra no histórico da empresa do site", async () => {
    const repositorio = new RegistrosMemoria();
    const { app } = await montar(repositorio);
    try {
      const r = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/atendimento/waha/webhook?site=site-a",
        headers: { "x-webhook-segredo": SEGREDO },
        payload: {
          event: "message",
          payload: { id: "false_5565900000002@c.us_IN1", from: "5565900000002@c.us", body: "falar com corretor" },
        },
      });
      expect(r.statusCode).toBe(200);
      const a = await listarGravadas(repositorio, empresaA);
      expect(a).toHaveLength(1);
      expect(a[0]?.mensagens[0]).toMatchObject({ remetente: "cliente", texto: "falar com corretor" });
      // Sem WAHA configurado, o aviso automático não saiu e não aparece como enviado.
      expect(a[0]?.mensagens.some((m) => m.remetente === "guimaraes")).toBe(false);
      expect(await listarGravadas(repositorio, empresaB)).toHaveLength(0);
    } finally {
      await app.close();
    }
  });
});

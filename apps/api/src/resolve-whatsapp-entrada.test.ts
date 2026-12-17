import { fakerPT_BR } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import { ServicoResolve } from "./resolve-servidor.ts";
import { PEDIDO_CONSENTIMENTO, registrarEntradaWhatsappResolve } from "./resolve-whatsapp-entrada.ts";

const TENANT = "11111111-1111-4111-8111-111111111111";
const OUTRO = "22222222-2222-4222-8222-222222222222";
const SEGREDO = "segredo-de-teste-do-webhook";

async function montar(o: { semSegredo?: boolean; semCanal?: boolean } = {}) {
  const app = Fastify();
  const repositorio = new RegistrosMemoria();
  const site = async (chave: string) =>
    chave === "guimaraes"
      ? { tenantId: TENANT, empresaId: "emp-a" }
      : chave === "outra"
        ? { tenantId: OUTRO, empresaId: "emp-b" }
        : null;
  const sessao = async (cab?: string) =>
    cab === "Bearer a"
      ? { tenantId: TENANT, usuarioId: "u-a", permissoes: ["resolve.operacao"], site: "guimaraes", expiraEm: 0 }
      : cab === "Bearer b"
        ? { tenantId: OUTRO, usuarioId: "u-b", permissoes: ["portal.gerenciar"], site: "outra", expiraEm: 0 }
        : null;
  const servico = new ServicoResolve({ repositorio, resolverSite: site, sessao });
  const enviar = vi.fn(async () => ({ canal: "whatsapp_waha", idMensagem: "m1" }));
  registrarEntradaWhatsappResolve(app, {
    site,
    sessao,
    repositorio,
    servico,
    siteResolve: "guimaraes",
    canal: o.semCanal ? undefined : { disponivel: async () => true, enviar },
    segredoWebhook: o.semSegredo ? undefined : SEGREDO,
    agora: () => new Date("2026-11-20T12:00:00Z"),
  });
  return { app, servico, enviar };
}

const numero = () => `55659${fakerPT_BR.string.numeric(8)}`;
const mensagem = (from: string, body: string, id: string) => ({
  event: "message",
  session: "guimaraes",
  payload: { id, from: `${from}@c.us`, body, fromMe: false },
});
const webhook = (app: Awaited<ReturnType<typeof montar>>["app"], corpo: Record<string, unknown>) =>
  app.inject({
    method: "POST",
    url: "/api/webhooks/whatsapp/waha/resolve",
    headers: { "x-kytto-waha-bridge-secret": SEGREDO },
    payload: corpo,
  });

describe("Pedidos pelo WhatsApp da Resolve", () => {
  it("webhook: 503 sem segredo configurado e 401 com segredo errado", async () => {
    const semSegredo = await montar({ semSegredo: true });
    expect(
      (await semSegredo.app.inject({ method: "POST", url: "/api/webhooks/whatsapp/waha/resolve", payload: {} }))
        .statusCode,
    ).toBe(503);
    const { app } = await montar();
    const r = await app.inject({
      method: "POST",
      url: "/api/webhooks/whatsapp/waha/resolve",
      headers: { "x-kytto-waha-bridge-secret": "errado" },
      payload: mensagem(numero(), "oi", "x"),
    });
    expect(r.statusCode).toBe(401);
  });

  it("rotas da equipe: 401 sem sessão e isolamento por tenant", async () => {
    const { app } = await montar();
    expect((await app.inject({ url: "/api/resolve/equipe/conversas" })).statusCode).toBe(401);
    expect(
      (await app.inject({ url: "/api/resolve/equipe/conversas", headers: { authorization: "Bearer b" } })).statusCode,
    ).toBe(403);
  });

  it("caminho feliz: triagem com instrução de segurança, pede SIM, grava o consentimento e abre o pedido", async () => {
    const { app, servico, enviar } = await montar();
    const tel = numero();
    await webhook(app, mensagem(tel, "O cano estourou e está alagando a cozinha", "w1"));
    expect(enviar).toHaveBeenCalledTimes(1);
    const resposta = (enviar.mock.calls[0] as unknown[])[3] as string;
    expect(resposta).toContain("registro");
    expect(resposta).toContain(PEDIDO_CONSENTIMENTO);

    // Mensagem repetida (mesmo id) não gera nova resposta.
    expect((await webhook(app, mensagem(tel, "O cano estourou", "w1"))).json().repetido).toBe(true);

    const lista = (
      await app.inject({ url: "/api/resolve/equipe/conversas", headers: { authorization: "Bearer a" } })
    ).json();
    expect(lista.conversas).toHaveLength(1);
    const id = lista.conversas[0].id;
    expect(lista.conversas[0].telefone).not.toContain(tel.slice(2, 8));
    expect(lista.conversas[0].triagem).toMatchObject({ urgencia: "emergencia", alerta: true, iaReal: false });

    const pedido = {
      nome: fakerPT_BR.person.fullName(),
      endereco: "Rua de Teste, 50",
      bairro: "Centro",
      servicos: [{ descricao: "Vazamento na cozinha" }],
    };
    const semSim = await app.inject({
      method: "POST",
      url: `/api/resolve/equipe/conversas/${id}/abrir-pedido`,
      headers: { authorization: "Bearer a" },
      payload: pedido,
    });
    expect(semSim.statusCode).toBe(409);

    await webhook(app, mensagem(tel, "Sim", "w2"));
    const aberto = await app.inject({
      method: "POST",
      url: `/api/resolve/equipe/conversas/${id}/abrir-pedido`,
      headers: { authorization: "Bearer a" },
      payload: pedido,
    });
    expect(aberto.statusCode).toBe(201);
    const ordem = await servico.obter(TENANT, "emp-a", aberto.json().protocolo);
    expect(ordem).toMatchObject({ origem: "whatsapp", status: "recebida" });
    expect(ordem?.cliente.telefone).toBe(tel.slice(2));
    const de2 = await app.inject({
      method: "POST",
      url: `/api/resolve/equipe/conversas/${id}/abrir-pedido`,
      headers: { authorization: "Bearer a" },
      payload: pedido,
    });
    expect(de2.statusCode).toBe(409);
  });

  it("sem canal: a resposta fica gravada como não enviada; grupos são ignorados", async () => {
    const { app } = await montar({ semCanal: true });
    await webhook(app, mensagem(numero(), "Preciso trocar uma torneira", "s1"));
    const grupo = await webhook(app, {
      event: "message",
      payload: { id: "g1", from: "120363000000000000@g.us", body: "oi" },
    });
    expect(grupo.json().ignorado).toBe(true);
    const lista = (
      await app.inject({ url: "/api/resolve/equipe/conversas", headers: { authorization: "Bearer a" } })
    ).json();
    expect(lista.conversas).toHaveLength(1);
    expect(lista.conversas[0].ultimaMensagem).toMatchObject({ de: "bot", enviada: false });
  });
});

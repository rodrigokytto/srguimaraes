import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoOutbox } from "@plataforma/modulo-sdk";
import Fastify from "fastify";
import { expect, it } from "vitest";
import { ServicoRazao } from "./erp-razao.ts";
import { ligarMarketplaces } from "./marketplaces-servidor.ts";

const T = "00000000-0000-4000-8000-0000000000c1",
  E = "00000000-0000-4000-8000-0000000000d1";

async function ligar(env: Record<string, string | undefined>) {
  const app = Fastify();
  const r = await ligarMarketplaces(app, {
    env,
    integracoes: new RegistrosMemoria(),
    catalogo: new RegistrosMemoria(),
    eventos: new BarramentoOutbox(new RegistrosMemoria()),
    razao: new ServicoRazao({
      repositorio: new RegistrosMemoria(),
      resolverSite: async () => null,
      sessao: async () => null,
    }),
    sessao: async () => ({
      tenantId: T,
      usuarioId: "u",
      permissoes: ["*"],
      site: "guimaraes",
      expiraEm: Date.now() + 60_000,
    }),
    resolverSite: async (s) => (s === "guimaraes" ? { tenantId: T, empresaId: E } : null),
    administrador: async () => true,
    segredoCofre: "segredo-ficticio-com-mais-de-32-caracteres",
  });
  return { app, ...r };
}

it("sem variáveis do app vendedor fica desligado e o hub responde 503", async () => {
  const { app, configurado } = await ligar({});
  expect(configurado).toBe(false);
  const r = await app.inject({
    method: "GET",
    url: "/api/erp/vendas/marketplaces/hub",
    headers: { authorization: "x" },
  });
  expect(r.statusCode).toBe(503);
  const n = await app.inject({ method: "POST", url: "/integracoes/mercadolivre/notificacoes?chave=x", payload: {} });
  expect(n.statusCode).toBe(503);
});

it("com client id e segredo liga; o callback usa o caminho do redirect configurado", async () => {
  const { app, configurado } = await ligar({
    MERCADO_LIVRE_VENDEDOR_CLIENT_ID: "123456",
    MERCADO_LIVRE_VENDEDOR_CLIENT_SECRET: "segredo-app-ficticio",
  });
  expect(configurado).toBe(true);
  const r = await app.inject({
    method: "GET",
    url: "/api/erp/vendas/marketplaces/hub",
    headers: { authorization: "x" },
  });
  expect(r.statusCode).toBe(200);
  expect(r.json().marketplaces[0].estado).toBe("desconectado");
  const cb = await app.inject({ method: "GET", url: "/integracoes/mercadolivre/vendedor/callback" });
  expect(cb.statusCode).toBe(303);
});

it("redirect que não é HTTPS público deixa a aplicação desligada", async () => {
  const { configurado } = await ligar({
    MERCADO_LIVRE_VENDEDOR_CLIENT_ID: "123456",
    MERCADO_LIVRE_VENDEDOR_CLIENT_SECRET: "segredo-app-ficticio",
    MERCADO_LIVRE_VENDEDOR_REDIRECT_URI: "http://localhost/retorno",
  });
  expect(configurado).toBe(false);
});

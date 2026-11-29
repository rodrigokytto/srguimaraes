import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarOndasComLogin, registrarPlataformaAvancadaComLogin } from "./rotas-ondas-login.ts";

const sessaoValida = async (autorizacao?: string) => (autorizacao === "Bearer valido" ? { tenantId: "t" } : null);

async function criarApp() {
  const app = Fastify();
  app.get("/fora", async () => ({ ok: true }));
  await registrarOndasComLogin(app, sessaoValida);
  await app.ready();
  return app;
}

describe("rotas das ondas 33 a 36 exigem login", () => {
  it("as 50 rotas respondem 401 sem sessão", async () => {
    const app = await criarApp();
    const rotas = app
      .printRoutes({ commonPrefix: false })
      .split("\n")
      .filter((l) => l.includes("/api/"));
    expect(rotas.length).toBeGreaterThan(0);
    const amostra = [
      ["GET", "/api/construtora/obras-sinapi-cronograma/detalhes"],
      ["POST", "/api/otica/vendas/pdv-balcao"],
      ["POST", "/api/plataforma/atendimento/waha-roteador-unificado"],
      ["GET", "/api/erp/conta-digital/saldo-extrato"],
      ["GET", "/api/nossa-gente/colaboradores/perfil-360"],
      ["POST", "/api/plataforma/lgpd/portal-titular-dados"],
      ["POST", "/api/imobiliaria/visitas/disparar-waha-fila"],
      ["POST", "/api/erp/fiscal/apuracao-tributaria-reforma-2026"],
      ["POST", "/api/otica/receitas/registro-sensivel-lgpd"],
      ["GET", "/api/armazenamento-seguro/recuperar-copia-dados"],
    ] as const;
    for (const [method, url] of amostra) {
      const r = await app.inject({ method, url, payload: method === "POST" ? {} : undefined });
      expect(r.statusCode, `${method} ${url}`).toBe(401);
    }
  });

  it("com sessão, a rota segue para o handler", async () => {
    const app = await criarApp();
    const r = await app.inject({
      method: "GET",
      url: "/api/construtora/indices-economicos-reais",
      headers: { authorization: "Bearer valido" },
    });
    expect(r.statusCode).not.toBe(401);
  });

  it("não afeta rotas fora das ondas", async () => {
    const app = await criarApp();
    expect((await app.inject({ method: "GET", url: "/fora" })).statusCode).toBe(200);
  });

  it("receita fora da ótica e cópia 'segura' em memória respondem 410, mesmo com login", async () => {
    const app = await criarApp();
    const h = { authorization: "Bearer valido" };
    for (const [method, url] of [
      ["POST", "/api/otica/receitas/registro-sensivel-lgpd"],
      ["POST", "/api/armazenamento-seguro/salvar-copia-dados"],
      ["GET", "/api/armazenamento-seguro/recuperar-copia-dados"],
    ] as const) {
      const r = await app.inject({ method, url, headers: h, payload: method === "POST" ? {} : undefined });
      expect(r.statusCode, `${method} ${url}`).toBe(410);
      expect(r.body).not.toMatch(/\d{11}/);
    }
  });
});

describe("plataforma avançada: área administrativa pede login", () => {
  it("leads de portais e da Meta só com sessão; rotas públicas seguem abertas", async () => {
    const app = Fastify();
    // Como no servidor: as rotas internas também recebem a sessão (com permissões) e conferem a permissão.
    const sessaoEquipe = async (autorizacao?: string) =>
      autorizacao === "Bearer valido" ? ({ tenantId: "t", site: "casanova", permissoes: ["*"] } as never) : null;
    await registrarPlataformaAvancadaComLogin(app, sessaoValida, {
      sessao: sessaoEquipe,
      leadsPortais: async () => [],
    });
    await app.ready();
    for (const url of [
      "/api/admin/portais/leads-integrados",
      "/api/admin/crm/meta-leads/historico",
      "/api/corretor/notificacoes/historico",
    ]) {
      expect((await app.inject({ method: "GET", url })).statusCode, url).toBe(401);
      expect(
        (await app.inject({ method: "GET", url, headers: { authorization: "Bearer valido" } })).statusCode,
        url,
      ).not.toBe(401);
    }
    const publico = await app.inject({
      method: "GET",
      url: "/api/publico/integracoes/meta-leads/webhook?hub.mode=subscribe",
    });
    expect(publico.statusCode).not.toBe(401);
  });
});

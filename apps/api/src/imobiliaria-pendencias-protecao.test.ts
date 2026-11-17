import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarRotasPendenciasImobiliariaProtegido } from "./imobiliaria-pendencias-rotas.ts";

/** Sessão de teste: "Bearer leitura" só lê; "Bearer total" lê e grava tudo. Sem cabeçalho, sem sessão. */
async function montar() {
  const app = Fastify();
  await registrarRotasPendenciasImobiliariaProtegido(app, async (autorizacao) => {
    if (autorizacao === "Bearer leitura") return { permissoes: ["crm.ler", "imobiliaria.ler"] };
    if (autorizacao === "Bearer total")
      return {
        permissoes: [
          "crm.ler",
          "crm.comercial.gravar",
          "imobiliaria.ler",
          "imobiliaria.imovel.gravar",
          "portal.financeiro",
        ],
      };
    return null;
  });
  await app.ready();
  return app;
}

const ROTAS_GET = [
  "/api/locacao/regua-dimob/contratos",
  "/api/locacao/vistorias",
  "/api/crm/roleta-leads",
  "/api/mercado/parcerias",
  "/api/contratos/rateio-comissoes",
  "/api/imoveis/cadastro-inteligente-ia/listar",
  "/api/crm/visitas-roteiro/imoveis-catalogo",
];

describe("rotas de pendências da imobiliária", () => {
  it("respondem 401 sem login", async () => {
    const app = await montar();
    for (const url of ROTAS_GET) {
      const r = await app.inject({ method: "GET", url });
      expect(r.statusCode, url).toBe(401);
    }
    const post = await app.inject({ method: "POST", url: "/api/crm/roleta-leads/distribuir", payload: {} });
    expect(post.statusCode).toBe(401);
  });

  it("exigem a permissão certa para gravar e para o financeiro", async () => {
    const app = await montar();
    const leitura = { authorization: "Bearer leitura" };
    expect((await app.inject({ method: "GET", url: "/api/crm/roleta-leads", headers: leitura })).statusCode).toBe(200);
    expect(
      (await app.inject({ method: "POST", url: "/api/crm/roleta-leads/configurar", headers: leitura, payload: {} }))
        .statusCode,
    ).toBe(403);
    expect(
      (await app.inject({ method: "GET", url: "/api/locacao/regua-dimob/contratos", headers: leitura })).statusCode,
    ).toBe(403);
  });

  it("não devolvem pessoas escritas no código", async () => {
    const app = await montar();
    const total = { authorization: "Bearer total" };
    for (const url of ROTAS_GET) {
      const r = await app.inject({ method: "GET", url, headers: total });
      expect(r.body, url).not.toMatch(/\d{3}\.\d{3}\.\d{3}-\d{2}|Gonçalves|Passos Silva|Meirelles|Kothe/);
    }
  });

  it("ações sem integração devolvem 501 em vez de fingir envio, Pix, assinatura ou DIMOB", async () => {
    const app = await montar();
    const total = { authorization: "Bearer total" };
    const casos: Array<{ method: "GET" | "POST"; url: string }> = [
      { method: "POST", url: "/api/locacao/regua-dimob/disparar-acao" },
      { method: "POST", url: "/api/locacao/regua-dimob/repassar-proprietario" },
      { method: "GET", url: "/api/locacao/regua-dimob/dimob-txt" },
      { method: "POST", url: "/api/locacao/vistorias/qualquer/assinar" },
    ];
    for (const c of casos) {
      const r = await app.inject({ ...c, headers: total, payload: c.method === "POST" ? {} : undefined });
      expect(r.statusCode, c.url).toBe(501);
      expect(r.json().erro).toBeTruthy();
    }
  });

  it("o rascunho do cadastro por IA não é publicado no site", async () => {
    const app = await montar();
    const r = await app.inject({
      method: "POST",
      url: "/api/imoveis/cadastro-inteligente-ia/salvar",
      headers: { authorization: "Bearer total" },
      payload: { id: "x1", codigo: "RASC-1" },
    });
    expect(r.statusCode).toBe(200);
    expect(r.json().mensagem).toMatch(/Rascunho/);
  });
});

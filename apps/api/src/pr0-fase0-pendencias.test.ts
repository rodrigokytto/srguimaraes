import { RegistrosMemoria } from "@plataforma/db";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { leitoresImobiliaria } from "./catalogo.ts";
import { registrarErpProtegido } from "./erp-rotas.ts";
import { registrarResolveServidor } from "./resolve-servidor.ts";

const TENANT = "11111111-1111-4111-8111-111111111111";
const EMPRESA = "emp-resolve";

describe("PR-0 Fase 0: Pendências que bloqueiam a contagem", () => {
  it("2.1 e 2.2 Resolve: /api/resolve/tecnico/ordens responde 401 sem sessão e técnicos não são inventados", async () => {
    const app = Fastify();
    const repo = new RegistrosMemoria();
    await registrarResolveServidor(app, {
      repositorio: repo,
      resolverSite: async (c) => (c === "casanova" ? { tenantId: TENANT, empresaId: EMPRESA } : null),
      sessao: async (cab) =>
        cab === "Bearer tec"
          ? { tenantId: TENANT, usuarioId: "u-tec", permissoes: ["portal.gerenciar"], site: "casanova", expiraEm: 0 }
          : null,
      agora: () => new Date("2026-11-21T14:00:00Z"),
    });

    // 401 sem sessão na rota de ordens do técnico
    const semLogin = await app.inject({ method: "GET", url: "/api/resolve/tecnico/ordens" });
    expect(semLogin.statusCode).toBe(401);

    // 200 com sessão válida do técnico
    const comLogin = await app.inject({
      method: "GET",
      url: "/api/resolve/tecnico/ordens",
      headers: { authorization: "Bearer tec" },
    });
    expect(comLogin.statusCode).toBe(200);
    expect(comLogin.json()).toHaveProperty("ordens");

    // Técnicos não são semeados com dados inventados (TEC-001..004 eliminados)
    const tecs = await app.inject({
      method: "GET",
      url: "/api/resolve/equipe/tecnicos",
      headers: { authorization: "Bearer tec" },
    });
    expect(tecs.statusCode).toBe(200);
    expect(tecs.json().tecnicos).toHaveLength(0);
  });

  it("2.1 ERP: /api/admin/razao/consolidado responde 401 sem sessão e 200 com sessão", async () => {
    const app = Fastify();
    await registrarErpProtegido(app, async (cab) =>
      cab === "Bearer admin" ? { permissoes: ["portal.gerenciar", "acesso.gerenciar"] } : null,
    );

    // 401 sem sessão
    const semLogin = await app.inject({ method: "GET", url: "/api/admin/razao/consolidado" });
    expect(semLogin.statusCode).toBe(401);

    // 200 com sessão
    const comLogin = await app.inject({
      method: "GET",
      url: "/api/admin/razao/consolidado",
      headers: { authorization: "Bearer admin" },
    });
    expect(comLogin.statusCode).toBe(200);
    const corpo = comLogin.json();
    expect(corpo.ok).toBe(true);
    expect(corpo.consolidado).toHaveProperty("saldoTotalCentavos");
  });

  it("2.4 Leitor de fotos não possui fallback para OpenAI", () => {
    // Sem IMOB_LEITOR_FOTOS, deve ser estritamente null (nunca fallback para api.openai.com)
    expect(leitoresImobiliaria.fotos).toBeNull();
    expect(leitoresImobiliaria.documentos).toBeNull();
  });
});

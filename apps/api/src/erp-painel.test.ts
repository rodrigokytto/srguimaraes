import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarPainelErp } from "./erp-painel.ts";
import { registrarRazaoErp } from "./erp-razao.ts";

const TENANT = "66666666-6666-4666-8666-666666666666";

async function montar() {
  const app = Fastify();
  const resolverSite = async (k: string) =>
    k === "a" ? { tenantId: TENANT, empresaId: "emp-a" } : k === "b" ? { tenantId: TENANT, empresaId: "emp-b" } : null;
  const sessao = async (cab?: string) =>
    cab === "Bearer a"
      ? {
          tenantId: TENANT,
          usuarioId: "u-a",
          permissoes: ["financeiro.ler", "financeiro.operar"],
          site: "a",
          expiraEm: 0,
        }
      : cab === "Bearer b"
        ? { tenantId: TENANT, usuarioId: "u-b", permissoes: ["financeiro.ler"], site: "b", expiraEm: 0 }
        : cab === "Bearer sem"
          ? { tenantId: TENANT, usuarioId: "u-s", permissoes: ["imoveis.ver"], site: "a", expiraEm: 0 }
          : null;
  const razao = await registrarRazaoErp(app, {
    repositorio: new RegistrosMemoria(),
    resolverSite,
    sessao,
    agora: () => new Date("2026-11-20T15:00:00Z"),
  });
  registrarPainelErp(app, { razao, sessao, resolverSite });
  return { app, razao };
}

describe("painel de gestão do ERP", () => {
  it("exige sessão e permissão; começa zerado, sem número fixo", async () => {
    const { app } = await montar();
    expect((await app.inject({ url: "/api/admin/razao/painel" })).statusCode).toBe(401);
    expect(
      (await app.inject({ url: "/api/admin/razao/painel", headers: { authorization: "Bearer sem" } })).statusCode,
    ).toBe(403);
    const p = (await app.inject({ url: "/api/admin/razao/painel", headers: { authorization: "Bearer a" } })).json();
    expect(p.dre.faturamentoBruto).toBe(0);
    expect(p.agingReceber).toEqual({ aVencer: 0, ate30: 0, de31a60: 0, de61a90: 0, acima90: 0, semVencimento: 0 });
    expect(JSON.stringify(p)).not.toContain("184");
  });

  it("mostra só os números do razão da própria empresa", async () => {
    const { app } = await montar();
    const h = { authorization: "Bearer a" };
    const lancar = (payload: Record<string, unknown>) =>
      app.inject({
        method: "POST",
        url: "/api/admin/razao/lancamentos",
        headers: h,
        payload: { descricao: faker.commerce.productName(), ...payload },
      });
    await lancar({
      tipo: "receita",
      categoria: "Serviços prestados",
      valor: 1000,
      vencimento: "2026-11-05",
      status: "pago",
    });
    await lancar({ tipo: "receita", categoria: "Serviços prestados", valor: 300, vencimento: "2026-10-01" });
    await lancar({ tipo: "receita", categoria: "Serviços prestados", valor: 200, vencimento: "2026-12-01" });
    await lancar({ tipo: "despesa", categoria: "Marketing e anúncios", valor: 150, vencimento: "2026-11-10" });

    const p = (await app.inject({ url: "/api/admin/razao/painel?mesAno=2026-11", headers: h })).json();
    expect(p.dre.faturamentoBruto).toBe(1000);
    expect(p.agingReceber).toMatchObject({ aVencer: 200, de31a60: 300 });
    expect(p.despesasPorCategoria[0]).toMatchObject({ categoria: "Marketing e anúncios", total: 150 });

    const outra = (
      await app.inject({ url: "/api/admin/razao/painel?mesAno=2026-11", headers: { authorization: "Bearer b" } })
    ).json();
    expect(outra.dre.faturamentoBruto).toBe(0);
  });

  it("mês inválido ou repetido na URL responde 400; vencimento ilegível não cai em 'acima de 90'", async () => {
    const { app, razao } = await montar();
    const h = { authorization: "Bearer a" };
    for (const q of ["mesAno=2026-11&mesAno=2026-10", "mesAno=2026-13", "mesAno=abc"])
      expect((await app.inject({ url: `/api/admin/razao/painel?${q}`, headers: h })).statusCode, q).toBe(400);
    // Lançamento automático com data que passa no formato mas não existe (mês 13).
    await razao.lancar(TENANT, "emp-a", {
      chave: "teste:vencimento-invalido",
      tipo: "receita",
      categoria: "Serviços prestados",
      descricao: "Título com data ilegível",
      valor: 80,
      vencimento: "2026-13-01",
      status: "pendente",
      origem: "teste",
      origemId: "1",
    });
    const p = (await app.inject({ url: "/api/admin/razao/painel?mesAno=2026-11", headers: h })).json();
    expect(p.agingReceber).toMatchObject({ acima90: 0, semVencimento: 80 });
  });
});

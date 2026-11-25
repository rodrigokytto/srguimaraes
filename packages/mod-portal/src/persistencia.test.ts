import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { type Banco, RegistrosPostgres } from "@plataforma/db";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ServicoPortal } from "./index.ts";

const tenant = "00000000-0000-4000-8000-000000000001",
  outro = "00000000-0000-4000-8000-000000000002",
  empresa = "00000000-0000-4000-8000-000000000011";
describe("Portal persistente e RLS", () => {
  let pg: PGlite;
  let repo: RegistrosPostgres;
  beforeAll(async () => {
    pg = new PGlite();
    await pg.exec(readFileSync(new URL("../migrations/0001_registros.sql", import.meta.url), "utf8"));
    repo = new RegistrosPostgres(drizzle(pg) as unknown as Banco, "portal");
  }, 60000);
  afterAll(async () => {
    await pg?.close();
  });
  it("mantém conta, contrato e liquidação entre instâncias e isola tenants", async () => {
    const s = new ServicoPortal(repo, true),
      e = { tenant, empresa, ator: "teste-persistencia" };
    const c = await s.convidar(e, { nome: "Cliente fictício persistente", login: "persistente", papel: "comprador" });
    await s.ativar(tenant, empresa, c.codigo, "Senha-ficticia-persistente");
    const cob = await s.cobrar(e, {
      clienteId: c.cliente.id,
      descricao: "Parcela fictícia persistente",
      valorCentavos: 20000,
      vencimento: "2026-11-01",
      natureza: "receber",
    });
    await s.conciliar(e, cob.id, {
      tipo: "liquidacao",
      valorCentavos: 20000,
      data: "2026-10-21",
      referencia: "PERSISTENCIA-1",
      evidencia: "Conferência fictícia persistente",
    });
    const outra = new ServicoPortal(new RegistrosPostgres(drizzle(pg) as unknown as Banco, "portal"), true);
    const login = (await outra.entrar(tenant, empresa, "persistente", "Senha-ficticia-persistente"))!;
    expect((await outra.painel((await outra.validar(login.token))!)).cobrancas[0]?.situacao).toBe("paga");
    expect((await outra.resumo({ ...e, tenant: outro })).clientes).toEqual([]);
  });
  it("RLS impede leitura e escrita de outro tenant sob papel sem privilégios", async () => {
    await pg.exec(
      "CREATE ROLE portal_app; GRANT USAGE ON SCHEMA portal TO portal_app; GRANT SELECT,INSERT,UPDATE ON portal.registro TO portal_app; SET ROLE portal_app;",
    );
    try {
      await pg.query("select set_config('app.tenant_id',$1,false)", [outro]);
      expect((await pg.query("select * from portal.registro")).rows).toEqual([]);
      await expect(
        pg.query("insert into portal.registro(tenant_id,tipo,id,payload) values($1,'teste','invasao','{}')", [tenant]),
      ).rejects.toThrow();
    } finally {
      await pg.exec("RESET ROLE");
    }
  });
});

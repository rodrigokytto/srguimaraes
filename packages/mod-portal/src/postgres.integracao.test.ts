import { readFileSync } from "node:fs";
import { comTenant, conectar, RegistrosPostgres } from "@plataforma/db";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

describe.skipIf(!process.env.TESTES_INTEGRACAO)("Portal em Postgres real", () => {
  let container: StartedPostgreSqlContainer;
  let conexao: ReturnType<typeof conectar>;
  let restrita: ReturnType<typeof conectar>;
  const a = "00000000-0000-4000-8000-000000000001",
    b = "00000000-0000-4000-8000-000000000002";
  beforeAll(async () => {
    container = await new PostgreSqlContainer("postgres:17-alpine").start();
    conexao = conectar(container.getConnectionUri());
    await conexao.pool.query(readFileSync(new URL("../migrations/0001_registros.sql", import.meta.url), "utf8"));
    await conexao.pool.query(
      "CREATE ROLE portal_app LOGIN PASSWORD 'teste-local'; GRANT USAGE ON SCHEMA portal TO portal_app; GRANT SELECT,INSERT,UPDATE ON portal.registro TO portal_app;",
    );
    const url = new URL(container.getConnectionUri());
    url.username = "portal_app";
    url.password = "teste-local";
    restrita = conectar(url.toString());
  }, 120000);
  afterAll(async () => {
    await restrita?.pool.end();
    await conexao?.pool.end();
    await container?.stop();
  });
  it("isola registros e impede escrita para outro tenant", async () => {
    const repo = new RegistrosPostgres(restrita.banco, "portal");
    await repo.transacao(a, (tx) => tx.salvar("teste", "mesma", null, { valor: "A" }));
    await repo.transacao(b, (tx) => tx.salvar("teste", "mesma", null, { valor: "B" }));
    expect(await repo.transacao(a, (tx) => tx.obter("teste", "mesma"))).toEqual({ valor: "A" });
    await expect(
      comTenant(restrita.banco, a, (tx) =>
        tx.execute(
          sql`insert into portal.registro(tenant_id,tipo,id,payload) values(${b}::uuid,'teste','invasao','{}')`,
        ),
      ),
    ).rejects.toThrow();
  });
});

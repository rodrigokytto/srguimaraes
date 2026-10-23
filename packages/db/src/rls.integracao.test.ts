import { randomUUID } from "node:crypto";
import { fakerPT_BR as faker } from "@faker-js/faker";
import type { PostgreSqlContainer, StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { sql } from "drizzle-orm";
import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { comTenant, conectar, politicaRlsTenant } from "./index.ts";

/**
 * Prova, num Postgres real, que o RLS gerado por `politicaRlsTenant` isola os tenants.
 * Precisa de Docker: roda no CI e localmente com TESTES_INTEGRACAO=1 pnpm test.
 * O teste usa um papel sem privilégio, porque superusuário ignora o RLS.
 */
describe.skipIf(!process.env.TESTES_INTEGRACAO)("RLS por tenant (Postgres real)", () => {
  let container: StartedPostgreSqlContainer;
  let Container: typeof PostgreSqlContainer;
  let app: ReturnType<typeof conectar>;
  const tenantA = randomUUID();
  const tenantB = randomUUID();

  beforeAll(async () => {
    ({ PostgreSqlContainer: Container } = await import("@testcontainers/postgresql"));
    container = await new Container("pgvector/pgvector:pg17").start();
    const admin = new pg.Client({ connectionString: container.getConnectionUri() });
    await admin.connect();
    await admin.query(`
      create schema teste;
      create table teste.cliente (id uuid primary key default gen_random_uuid(), tenant_id uuid not null, nome text not null);
      ${politicaRlsTenant("teste", "cliente")}
      create role app login password 'app';
      grant usage on schema teste to app;
      grant select, insert, update, delete on teste.cliente to app;
    `);
    await admin.end();

    const url = new URL(container.getConnectionUri());
    url.username = "app";
    url.password = "app";
    app = conectar(url.toString());

    for (const [tenant, qtd] of [
      [tenantA, 3],
      [tenantB, 2],
    ] as const) {
      await comTenant(app.banco, tenant, async (tx) => {
        for (let i = 0; i < qtd; i++) {
          await tx.execute(
            sql`insert into teste.cliente (tenant_id, nome) values (${tenant}, ${faker.person.fullName()})`,
          );
        }
      });
    }
  }, 120_000);

  afterAll(async () => {
    await app?.pool.end();
    await container?.stop();
  });

  it("cada tenant enxerga só os próprios registros", async () => {
    const contar = (tenant: string) =>
      comTenant(app.banco, tenant, async (tx) => {
        const r = await tx.execute<{ n: number }>(sql`select count(*)::int as n from teste.cliente`);
        return r.rows[0]?.n;
      });
    expect(await contar(tenantA)).toBe(3);
    expect(await contar(tenantB)).toBe(2);
  });

  it("sem tenant fixado nenhum registro vaza", async () => {
    // Conexão nova: numa conexão reaproveitada do pool, app.tenant_id já existe vazio
    // e o cast ''::uuid gera erro em vez de zero linhas. Os dois desfechos não vazam dado.
    const url = new URL(container.getConnectionUri());
    url.username = "app";
    url.password = "app";
    const cliente = new pg.Client({ connectionString: url.toString() });
    await cliente.connect();
    try {
      const r = await cliente.query<{ n: number }>("select count(*)::int as n from teste.cliente");
      expect(r.rows[0]?.n).toBe(0);
    } finally {
      await cliente.end();
    }
  });

  it("não deixa gravar registro em nome de outro tenant", async () => {
    await expect(
      comTenant(app.banco, tenantA, (tx) =>
        tx.execute(sql`insert into teste.cliente (tenant_id, nome) values (${tenantB}, 'intruso')`),
      ),
    ).rejects.toThrow();
  });
});

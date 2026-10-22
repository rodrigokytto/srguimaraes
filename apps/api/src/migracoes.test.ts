import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { describe, expect, it } from "vitest";
import { aplicarMigracoes } from "./migracoes.ts";

/** Pool mínimo sobre o PGlite, com a mesma forma usada pelo runner. */
function poolFalso(db: PGlite) {
  const executar = (q: string, p?: unknown[]) => {
    if (q.includes("pg_advisory_lock") || q.includes("pg_advisory_unlock")) return Promise.resolve({ rows: [] });
    if (p || /^\s*(select|with)\b/i.test(q)) return db.query(q, p);
    return db.exec(q).then(() => ({ rows: [] }));
  };
  const cliente = { query: executar, release: () => {} };
  return { query: (q: string) => db.query(q), connect: async () => cliente } as never;
}

describe("migrations", () => {
  it("aplica uma vez, em ordem, e não repete", async () => {
    const dir = mkdtempSync(join(tmpdir(), "mig-"));
    writeFileSync(join(dir, "0001_a.sql"), "create table t (id int); create policy p on t using (true);");
    writeFileSync(join(dir, "0002_b.sql"), "insert into t values (1);");
    const db = new PGlite();
    const pool = poolFalso(db);
    expect(await aplicarMigracoes(pool, [{ modulo: "x", dir }], () => {})).toBe(2);
    expect(await aplicarMigracoes(pool, [{ modulo: "x", dir }], () => {})).toBe(0);
    expect((await db.query<{ n: number }>("select count(*)::int as n from t")).rows[0]!.n).toBe(1);
    expect(
      (
        await db.query<{ checksum: string | null }>(
          "select checksum from public.migracao_aplicada where nome='x/0001_a.sql'",
        )
      ).rows[0]?.checksum,
    ).toMatch(/[a-f0-9]{64}/);
  });

  it("migration com erro não fica marcada", async () => {
    const dir = mkdtempSync(join(tmpdir(), "mig-"));
    writeFileSync(join(dir, "0001_ruim.sql"), "create table x (; ");
    const db = new PGlite();
    await expect(aplicarMigracoes(poolFalso(db), [{ modulo: "x", dir }], () => {})).rejects.toThrow(/0001_ruim/);
    expect((await db.query("select * from public.migracao_aplicada")).rows).toHaveLength(0);
  });

  it("recusa alteração silenciosa de uma migration já aplicada", async () => {
    const dir = mkdtempSync(join(tmpdir(), "mig-"));
    const arquivo = join(dir, "0001_a.sql");
    writeFileSync(arquivo, "create table drift (id int);");
    const db = new PGlite();
    const pool = poolFalso(db);
    await expect(aplicarMigracoes(pool, [{ modulo: "x", dir }], () => {})).resolves.toBe(1);
    writeFileSync(arquivo, "create table drift (id bigint);");
    await expect(aplicarMigracoes(pool, [{ modulo: "x", dir }], () => {})).rejects.toThrow(/Checksum divergente/);
  });
});

import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { describe, expect, it } from "vitest";
import { aplicarMigracoes, verificarMigracoes } from "./migracoes.ts";

/** Pool mínimo sobre o PGlite, com a mesma forma usada pelo runner. */
function poolFalso(db: PGlite) {
  const cliente = {
    query: (q: string, p?: unknown[]) =>
      p ? db.query(q, p) : db.exec(q).then((resultados) => resultados.at(-1) ?? { rows: [] }),
    release: () => {},
  };
  return { query: (q: string) => db.query(q), connect: async () => cliente } as never;
}

// O PGlite (Postgres em WebAssembly) demora a iniciar quando o CI roda os pacotes em paralelo.
describe("migrations", { timeout: 30_000 }, () => {
  it("aplica uma vez, em ordem, e não repete", async () => {
    const dir = mkdtempSync(join(tmpdir(), "mig-"));
    writeFileSync(join(dir, "0001_a.sql"), "create table t (id int); create policy p on t using (true);");
    writeFileSync(join(dir, "0002_b.sql"), "insert into t values (1);");
    const db = new PGlite();
    const pool = poolFalso(db);
    expect(await aplicarMigracoes(pool, [{ modulo: "x", dir }], () => {})).toBe(2);
    expect(await aplicarMigracoes(pool, [{ modulo: "x", dir }], () => {})).toBe(0);
    expect((await db.query<{ n: number }>("select count(*)::int as n from t")).rows[0]!.n).toBe(1);
  });

  it("migration com erro não fica marcada", async () => {
    const dir = mkdtempSync(join(tmpdir(), "mig-"));
    writeFileSync(join(dir, "0001_ruim.sql"), "create table x (; ");
    const db = new PGlite();
    await expect(aplicarMigracoes(poolFalso(db), [{ modulo: "x", dir }], () => {})).rejects.toThrow(/0001_ruim/);
    expect((await db.query("select * from public.migracao_aplicada")).rows).toHaveLength(0);
  });
});

it("recusa migration alterada e verifica sem DDL", async () => {
  const dir = mkdtempSync(join(tmpdir(), "mig-hash-"));
  writeFileSync(join(dir, "0001_a.sql"), "create table integridade (id int);");
  const db = new PGlite();
  const pool = poolFalso(db);
  await aplicarMigracoes(pool, [{ modulo: "hash", dir }], () => {});
  expect(await verificarMigracoes(pool, [{ modulo: "hash", dir }])).toBe(1);
  writeFileSync(join(dir, "0001_a.sql"), "create table integridade (id bigint);");
  await expect(aplicarMigracoes(pool, [{ modulo: "hash", dir }], () => {})).rejects.toThrow("alterada");
  await expect(verificarMigracoes(pool, [{ modulo: "hash", dir }])).rejects.toThrow("divergentes");
  await db.close();
});

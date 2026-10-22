import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { expect, it } from "vitest";

it("bootstrap da ótica aceita schema existente e preserva as três políticas de tenant", async () => {
  const pg = new PGlite();
  try {
    const sql = readFileSync(new URL("../../../packages/mod-otica/migrations/0001_otica.sql", import.meta.url), "utf8");
    await pg.exec(sql);
    await pg.exec(sql);
    const r = await pg.query<{ tablename: string; qual: string; with_check: string }>(
      "select tablename,qual,with_check from pg_policies where schemaname='otica' order by tablename",
    );
    expect(r.rows).toHaveLength(3);
    for (const p of r.rows) {
      expect(p.qual).toContain("app.tenant_id");
      expect(p.with_check).toContain("app.tenant_id");
    }
  } finally {
    await pg.close();
  }
}, 30_000);

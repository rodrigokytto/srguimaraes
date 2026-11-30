import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { expect, it } from "vitest";
import { aplicarMigracoes } from "./migracoes.ts";

it("runner da ótica aplica o histórico uma vez e preserva as três políticas de tenant", async () => {
  const pg = new PGlite();
  try {
    const cliente = {
      query: (q: string, p?: unknown[]) => (p ? pg.query(q, p) : pg.exec(q).then((r) => r.at(-1) ?? { rows: [] })),
      release: () => {},
    };
    const pool = { connect: async () => cliente } as never;
    const pastas = [
      { modulo: "otica", dir: fileURLToPath(new URL("../../../packages/mod-otica/migrations", import.meta.url)) },
    ];
    expect(await aplicarMigracoes(pool, pastas, () => {})).toBe(2);
    expect(await aplicarMigracoes(pool, pastas, () => {})).toBe(0);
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

it("preserva os bytes da migration histórica da ótica já aplicada", () => {
  const sql = readFileSync(new URL("../../../packages/mod-otica/migrations/0001_otica.sql", import.meta.url));
  expect(createHash("sha256").update(sql).digest("hex")).toBe(
    "452060b1b8555c052d247b076f14811043ac138a708dc5f723f0e46816cd1136",
  );
});

import { conectar } from "@plataforma/db";
import { aplicarMigracoes } from "./migracoes.ts";
import { pastasMigracoes } from "./pastas-migracoes.ts";

const url = process.env.MIGRACAO_DATABASE_URL;
if (!url) throw new Error("MIGRACAO_DATABASE_URL obrigatória para o job de migração.");
const { pool } = conectar(url);
try {
  const total = await aplicarMigracoes(pool, pastasMigracoes());
  console.log(JSON.stringify({ ok: true, migrationsAplicadas: total }));
} finally {
  await pool.end();
}

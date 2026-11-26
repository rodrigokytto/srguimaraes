import type { Pool } from "@plataforma/db";
import { pastasMigracoes } from "./pastas-migracoes.ts";

/** Concede DML nos módulos migrados, preservando RLS e sem conceder DDL. */
export async function concederPermissoesRuntime(pool: Pool, papel: string) {
  if (!/^[_a-z][_a-z0-9]{2,62}$/.test(papel)) throw new Error("Papel de runtime inválido.");
  const r = await pool.query<{ rolsuper: boolean; rolbypassrls: boolean }>(
    "select rolsuper,rolbypassrls from pg_roles where rolname=$1",
    [papel],
  );
  if (!r.rows[0] || r.rows[0].rolsuper || r.rows[0].rolbypassrls)
    throw new Error("Runtime exige usuário sem SUPERUSER/BYPASSRLS.");
  for (const { modulo } of pastasMigracoes()) {
    if (!/^[a-z_][a-z0-9_]*$/.test(modulo)) throw new Error("Schema inválido.");
    await pool.query(`GRANT USAGE ON SCHEMA "${modulo}" TO "${papel}"`);
    await pool.query(`GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA "${modulo}" TO "${papel}"`);
    await pool.query(`GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA "${modulo}" TO "${papel}"`);
    try {
      await pool.query(
        `ALTER DEFAULT PRIVILEGES IN SCHEMA "${modulo}" GRANT SELECT,INSERT,UPDATE,DELETE ON TABLES TO "${papel}"`,
      );
      await pool.query(`ALTER DEFAULT PRIVILEGES IN SCHEMA "${modulo}" GRANT USAGE,SELECT ON SEQUENCES TO "${papel}"`);
    } catch {
      // Ignora caso o papel executor não tenha privilégio de alterar defaults do schema
    }
  }
  try {
    await pool.query(`GRANT SELECT ON public.migracao_aplicada TO "${papel}"`);
  } catch {
    // Ignora caso a tabela ainda não exista
  }
}

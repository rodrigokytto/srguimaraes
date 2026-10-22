import { conectar } from "@plataforma/db";
import { concederPermissoesRuntime } from "./permissoes-runtime.ts";

if (
  !process.env.MIGRACAO_DATABASE_URL ||
  !process.env.RUNTIME_DB_ROLE ||
  !/^[_a-z][_a-z0-9]{2,62}$/.test(process.env.RUNTIME_DB_ROLE)
)
  throw new Error("Informe MIGRACAO_DATABASE_URL e RUNTIME_DB_ROLE válido.");
const { pool } = conectar(process.env.MIGRACAO_DATABASE_URL),
  role = process.env.RUNTIME_DB_ROLE;
try {
  await concederPermissoesRuntime(pool, role);
  console.log(JSON.stringify({ ok: true, runtimeSemDDL: true }));
} finally {
  await pool.end();
}

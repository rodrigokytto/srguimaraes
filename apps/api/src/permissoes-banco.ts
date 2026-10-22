import { conectar } from "@plataforma/db";

if (
  !process.env.MIGRACAO_DATABASE_URL ||
  !process.env.RUNTIME_DB_ROLE ||
  !/^[_a-z][_a-z0-9]{2,62}$/.test(process.env.RUNTIME_DB_ROLE)
)
  throw new Error("Informe MIGRACAO_DATABASE_URL e RUNTIME_DB_ROLE válido.");
const { pool } = conectar(process.env.MIGRACAO_DATABASE_URL),
  role = process.env.RUNTIME_DB_ROLE;
try {
  const r = await pool.query<{ rolsuper: boolean; rolbypassrls: boolean }>(
    "select rolsuper,rolbypassrls from pg_roles where rolname=$1",
    [role],
  );
  if (!r.rows[0] || r.rows[0].rolsuper || r.rows[0].rolbypassrls)
    throw new Error("Crie previamente o usuário de runtime sem SUPERUSER/BYPASSRLS.");
  for (const schema of [
    "core",
    "pessoas",
    "crm",
    "imobiliaria",
    "dados",
    "fiscal",
    "integracoes",
    "acesso",
    "automacao",
    "oportunidades",
    "otica",
    "construtora",
    "portal",
    "canais",
    "documentos",
    "credito",
    "ia",
  ]) {
    await pool.query(`GRANT USAGE ON SCHEMA ${schema} TO ${role}`);
    await pool.query(`GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA ${schema} TO ${role}`);
  }
  await pool.query(`GRANT SELECT ON public.migracao_aplicada TO ${role}`);
  console.log(JSON.stringify({ ok: true, runtimeSemDDL: true }));
} finally {
  await pool.end();
}

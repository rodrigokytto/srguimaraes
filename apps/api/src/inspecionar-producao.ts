/** Diagnóstico operacional somente leitura; nunca imprime conexão, credenciais ou dados de clientes. */
import { conectar } from "@plataforma/db";

const original = process.env.MIGRACAO_DATABASE_URL;
if (!original || process.env.INSPECAO_CONFIRMADA !== "1")
  throw new Error("Inspeção exige conexão por secret e confirmação explícita.");
const destino = new URL(original);
const copia = process.env.COPIA_CLOUDSQL;
if (copia) {
  if (copia !== "avd-uisa-sistema-vision:us-central1:casanova-restauro-mesa-20261022")
    throw new Error("Cópia não autorizada para o ensaio.");
  destino.searchParams.set("host", `/cloudsql/${copia}`);
}
const { pool } = conectar(destino.toString());
try {
  await pool.query("BEGIN READ ONLY");
  const papel = await pool.query(
    "select rolsuper,rolbypassrls,rolcreatedb,rolcreaterole from pg_roles where rolname=current_user",
  );
  const tabelas = await pool.query(
    "select schemaname,relname,n_live_tup from pg_stat_user_tables order by schemaname,relname",
  );
  const migracoes = await pool.query("select nome from public.migracao_aplicada order by nome");
  await pool.query("COMMIT");
  console.log(
    JSON.stringify({
      ok: true,
      copia: !!copia,
      papel: papel.rows[0],
      tabelas: tabelas.rows,
      migracoes: migracoes.rows.map((r) => r.nome),
    }),
  );
} catch {
  console.error(JSON.stringify({ ok: false, motivo: "Inspeção não concluída. Confira acesso, conexão e esquema." }));
  process.exitCode = 1;
} finally {
  await pool.end();
}

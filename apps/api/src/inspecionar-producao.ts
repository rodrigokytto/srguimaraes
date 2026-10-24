/** Diagnóstico operacional somente leitura; nunca imprime conexão, credenciais ou dados de clientes. */
import { conectar } from "@plataforma/db";

let pool: ReturnType<typeof conectar>["pool"] | undefined;
try {
  const original = process.env.MIGRACAO_DATABASE_URL;
  if (!original || process.env.INSPECAO_CONFIRMADA !== "1") throw new Error("Inspeção não confirmada.");
  const copia = process.env.COPIA_CLOUDSQL;
  let destino = original;
  if (copia) {
    const origem = "/cloudsql/avd-uisa-sistema-vision:us-central1:casanova-pg";
    if (copia !== "avd-uisa-sistema-vision:us-central1:casanova-restauro-mesa-20261022" || !original.includes(origem))
      throw new Error("Cópia não autorizada.");
    destino = original.replace(origem, `/cloudsql/${copia}`);
  }
  // A conexão por socket usa autoridade vazia (@/), aceita pelo driver pg, mas não pelo URL nativo.
  pool = conectar(destino).pool;
  await pool.query("BEGIN READ ONLY");
  const papel = await pool.query(
    "select rolsuper,rolbypassrls,rolcreatedb,rolcreaterole from pg_roles where rolname=current_user",
  );
  const privilegios = await pool.query(`select
    case when to_regclass('crm.oportunidade') is null then false
      else has_table_privilege('crm.oportunidade','REFERENCES') end as referencias_oportunidade,
    has_schema_privilege('crm','CREATE') as criar_crm,
    has_schema_privilege('imobiliaria','CREATE') as criar_imobiliaria`);
  const tabelas = await pool.query(
    "select schemaname,relname,n_live_tup from pg_stat_user_tables order by schemaname,relname",
  );
  const migracoes = await pool.query("select nome,sha256 from public.migracao_aplicada order by nome");
  await pool.query("COMMIT");
  console.log(
    JSON.stringify({
      ok: true,
      copia: !!copia,
      papel: papel.rows[0],
      privilegiosMigrador: privilegios.rows[0],
      tabelas: tabelas.rows,
      migracoes: migracoes.rows.map((r) => r.nome),
      migracoesDetalhadas: migracoes.rows,
    }),
  );
} catch {
  console.error(JSON.stringify({ ok: false, motivo: "Inspeção não concluída. Confira acesso, conexão e esquema." }));
  process.exitCode = 1;
} finally {
  await pool?.end();
}

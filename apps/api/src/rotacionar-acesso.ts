/** Operação explícita de implantação; não é uma rota da aplicação. Nunca registra credenciais. */
import { conectar } from "@plataforma/db";

let pool: ReturnType<typeof conectar>["pool"] | undefined;
let verificacao: ReturnType<typeof conectar>["pool"] | undefined;
try {
  if (process.env.ROTACAO_CONFIRMADA !== "1") throw new Error("Rotação não confirmada.");
  const etapa = process.env.ROTACAO_ETAPA;
  if (etapa !== "preparar" && etapa !== "concluir") throw new Error("Etapa inválida.");
  const alvo = process.env.COPIA_CLOUDSQL ?? "gcp-projeto-guimaraes:us-central1:guimaraes-pg";
  if (
    ![
      "gcp-projeto-guimaraes:us-central1:guimaraes-pg",
      "gcp-projeto-guimaraes:us-central1:guimaraes-restauro-mesa-20261022",
    ].includes(alvo)
  )
    throw new Error("Alvo inválido.");
  const ler = (nome: string) => {
    const v = process.env[nome];
    if (!v) throw new Error("Referência ausente.");
    const u = new URL(v.replace("@/", "@localhost/"));
    if (u.searchParams.get("host") !== "/cloudsql/gcp-projeto-guimaraes:us-central1:guimaraes-pg")
      throw new Error("Origem inválida.");
    u.searchParams.set("host", `/cloudsql/${alvo}`);
    return u;
  };
  const original = ler("MIGRACAO_DATABASE_URL"),
    runtime = ler("RUNTIME_DATABASE_URL"),
    futura = ler("FUTURA_DATABASE_URL");
  if (
    original.username !== "plataforma" ||
    futura.username !== "plataforma" ||
    runtime.username !== "guimaraes_runtime"
  )
    throw new Error("Papéis não autorizados.");
  if (!/^[a-f0-9]{64}$/.test(runtime.password) || !/^[a-f0-9]{64}$/.test(futura.password))
    throw new Error("Formato inválido.");
  pool = conectar(original.toString()).pool;
  if (etapa === "preparar") {
    await pool.query("BEGIN");
    await pool.query("select pg_advisory_xact_lock(hashtextextended('plataforma:rotacao-mesa',0))");
    const existente = await pool.query(
      "select shobj_description(oid,'pg_authid') as origem from pg_roles where rolname='guimaraes_runtime'",
    );
    if (existente.rows[0] && existente.rows[0].origem !== "mesa-credito-20261022")
      throw new Error("Papel existente fora desta operação.");
    if (!existente.rows[0]) {
      await pool.query(
        `CREATE ROLE guimaraes_runtime LOGIN NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE PASSWORD '${runtime.password}'`,
      );
      await pool.query("COMMENT ON ROLE guimaraes_runtime IS 'mesa-credito-20261022'");
    } else await pool.query(`ALTER ROLE guimaraes_runtime PASSWORD '${runtime.password}'`);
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
      "leiloes",
    ]) {
      const r = await pool.query("select 1 from pg_namespace where nspname=$1", [schema]);
      if (!r.rowCount) continue;
      await pool.query(`GRANT USAGE ON SCHEMA ${schema} TO guimaraes_runtime`);
      await pool.query(`GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA ${schema} TO guimaraes_runtime`);
      await pool.query(`GRANT USAGE,SELECT,UPDATE ON ALL SEQUENCES IN SCHEMA ${schema} TO guimaraes_runtime`);
    }
    await pool.query("GRANT SELECT ON public.migracao_aplicada TO guimaraes_runtime");
    await pool.query("COMMIT");
    verificacao = conectar(runtime.toString()).pool;
    const r = await verificacao.query(
      "select rolsuper,rolbypassrls,rolcreatedb,rolcreaterole from pg_roles where rolname=current_user",
    );
    if (!r.rows[0] || Object.values(r.rows[0]).some(Boolean)) throw new Error("Privilégios de runtime divergentes.");
    await verificacao.query("select count(*) from public.migracao_aplicada");
  } else {
    await pool.query(`ALTER ROLE plataforma PASSWORD '${futura.password}'`);
    verificacao = conectar(futura.toString()).pool;
    await verificacao.query("select 1");
  }
  console.log(JSON.stringify({ ok: true, etapa, copia: !!process.env.COPIA_CLOUDSQL, credenciaisExibidas: false }));
} catch {
  if (pool) await pool.query("ROLLBACK").catch(() => {});
  console.error(
    JSON.stringify({ ok: false, motivo: "Operação interrompida. Nenhuma credencial foi incluída no diagnóstico." }),
  );
  process.exitCode = 1;
} finally {
  await verificacao?.end();
  await pool?.end();
}

import type { Pool } from "@plataforma/db";
/** Perfil explícito: não muda o comportamento do piloto existente. */
export function validarProducao(env: NodeJS.ProcessEnv) {
  if (env.AMBIENTE_IMPLANTACAO !== "producao") return;
  const erros: string[] = [];
  if (env.NODE_ENV !== "production") erros.push("NODE_ENV");
  for (const nome of ["IMOB_REPOSITORIO", "GRUPO_REPOSITORIO"]) if (env[nome] !== "postgres") erros.push(nome);
  if (!env.DATABASE_URL) erros.push("DATABASE_URL");
  if ((env.PAINEL_SEGREDO?.length ?? 0) < 32) erros.push("PAINEL_SEGREDO");
  if (env.MIGRACOES_MODO !== "verificar") erros.push("MIGRACOES_MODO");
  let origem = "";
  try {
    const u = new URL(env.SITE_URL_PUBLICA ?? "");
    if (u.protocol !== "https:" || u.username || u.password || u.pathname !== "/" || u.search || u.hash)
      throw new Error();
    origem = u.origin;
  } catch {
    erros.push("SITE_URL_PUBLICA");
  }
  if (env.IMOB_ACERVO === "demonstracao") erros.push("IMOB_ACERVO");
  // A central de documentos guarda arquivos de clientes: em produção, só com bucket privado (nunca em memória).
  const modulos = (env.MODULOS_HABILITADOS ?? "documentos").split(",").map((m) => m.trim());
  if (
    modulos.includes("documentos") &&
    !/^gs:\/\/[a-z0-9][a-z0-9._-]{1,61}[a-z0-9](\/.*)?$/.test(env.DOCUMENTOS_GCS ?? "")
  )
    erros.push("DOCUMENTOS_GCS");
  if (env.IMOB_ESTADO_GCS) erros.push("IMOB_ESTADO_GCS");
  if (
    (env.PORTAL_ORIGENS_PERMITIDAS ?? "")
      .split(",")
      .filter(Boolean)
      .some((o) => o !== origem)
  )
    erros.push("PORTAL_ORIGENS_PERMITIDAS");
  if (erros.length)
    throw new Error(
      `Configuração de produção incompleta/inválida: ${erros.join(", ")}. Nenhum valor secreto foi incluído neste diagnóstico.`,
    );
}
/** O runtime não deve ignorar RLS por ser superusuário ou BYPASSRLS. */
export async function validarPapelBanco(pool: Pool) {
  const r = await pool.query<{ rolsuper: boolean; rolbypassrls: boolean }>(
    "select rolsuper, rolbypassrls from pg_roles where rolname=current_user",
  );
  if (!r.rows[0] || r.rows[0].rolsuper || r.rows[0].rolbypassrls)
    throw new Error("Runtime de produção exige papel de banco sem SUPERUSER/BYPASSRLS.");
}
export async function prontidao(pools: Pool[]) {
  if (pools.length === 0) return false;
  try {
    await Promise.all([...new Set(pools)].map((p) => p.query("select 1")));
    return true;
  } catch {
    return false;
  }
}

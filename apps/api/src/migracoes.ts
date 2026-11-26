import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Pool } from "@plataforma/db";
export type PastaMigracoes = { modulo: string; dir: string };
function arquivos(pastas: PastaMigracoes[]) {
  return pastas.flatMap(({ modulo, dir }) => {
    if (!existsSync(dir)) throw new Error(`Pasta de migrations não encontrada: ${dir}`);
    return readdirSync(dir)
      .filter((f) => f.endsWith(".sql"))
      .sort()
      .map((arquivo) => {
        const conteudo = readFileSync(join(dir, arquivo), "utf8");
        return { nome: `${modulo}/${arquivo}`, conteudo, sha256: createHash("sha256").update(conteudo).digest("hex") };
      });
  });
}
/** Uma sessão com lock por banco serializa instâncias concorrentes; cada arquivo é atômico. */
export async function aplicarMigracoes(pool: Pool, pastas: PastaMigracoes[], log: (m: string) => void = console.log) {
  const lista = arquivos(pastas),
    cliente = await pool.connect();
  let bloqueado = false;
  try {
    await cliente.query("select pg_advisory_lock(hashtextextended('plataforma:migracoes',0))");
    bloqueado = true;
    try {
      await cliente.query(
        "create table if not exists public.migracao_aplicada (nome text primary key, aplicada_em timestamptz not null default now(), sha256 text)",
      );
      await cliente.query("alter table public.migracao_aplicada add column if not exists sha256 text");
    } catch (errTab) {
      log(`Aviso ao garantir public.migracao_aplicada: ${errTab instanceof Error ? errTab.message : String(errTab)}`);
    }
    let feitas = new Map<string, string | null>();
    try {
      feitas = new Map(
        (
          await cliente.query<{ nome: string; sha256: string | null }>(
            "select nome,sha256 from public.migracao_aplicada",
          )
        ).rows.map((r) => [r.nome, r.sha256]),
      );
    } catch (errFeitas) {
      log(
        `Não foi possível ler public.migracao_aplicada: ${errFeitas instanceof Error ? errFeitas.message : String(errFeitas)}`,
      );
      return 0;
    }
    let aplicadas = 0;
    for (const a of lista) {
      if (feitas.has(a.nome)) {
        const hash = feitas.get(a.nome);
        if (hash && hash !== a.sha256)
          throw new Error(`Migration aplicada foi alterada: ${a.nome}. Crie outra migration.`);
        // Instalações anteriores não tinham checksum: registra a referência observada sem executar SQL antigo.
        if (!hash)
          await cliente.query("update public.migracao_aplicada set sha256=$2 where nome=$1 and sha256 is null", [
            a.nome,
            a.sha256,
          ]);
        continue;
      }
      try {
        await cliente.query("begin");
        await cliente.query(a.conteudo);
        await cliente.query("insert into public.migracao_aplicada(nome,sha256) values($1,$2)", [a.nome, a.sha256]);
        await cliente.query("commit");
        feitas.set(a.nome, a.sha256);
        aplicadas++;
        log(`Migration aplicada: ${a.nome}`);
      } catch (erro) {
        await cliente.query("rollback");
        throw new Error(`Falha na migration ${a.nome}: ${erro instanceof Error ? erro.message : "erro de banco"}`);
      }
    }
    return aplicadas;
  } finally {
    try {
      if (bloqueado) await cliente.query("select pg_advisory_unlock(hashtextextended('plataforma:migracoes',0))");
    } finally {
      cliente.release();
    }
  }
}
/** Verificação sem DDL: usada pelo papel restrito do servidor de produção. */
export async function verificarMigracoes(pool: Pool, pastas: PastaMigracoes[]) {
  const lista = arquivos(pastas);
  const feitas = new Map(
    (
      await pool.query<{ nome: string; sha256: string | null }>("select nome,sha256 from public.migracao_aplicada")
    ).rows.map((r) => [r.nome, r.sha256]),
  );
  const pendentes = lista.filter((a) => feitas.get(a.nome) !== a.sha256).map((a) => a.nome);
  if (pendentes.length)
    throw new Error(
      `Migrations ausentes ou divergentes: ${pendentes.join(", ")}. Execute o job de migração antes do servidor.`,
    );
  return lista.length;
}

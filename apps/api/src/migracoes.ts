import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Pool } from "@plataforma/db";

/**
 * Aplica as migrations SQL que ainda não rodaram, em ordem, cada uma numa transação.
 * O controle fica em public.migracao_aplicada (nome do arquivo + data).
 */
export async function aplicarMigracoes(
  pool: Pool,
  pastas: { modulo: string; dir: string }[],
  log: (m: string) => void = console.log,
) {
  const cliente = await pool.connect();
  let lockAdquirido = false;
  try {
    // Lock por conexão: impede dois boots/revisões do Cloud Run de aplicarem o mesmo SQL.
    await cliente.query("select pg_advisory_lock(hashtextextended($1, 0))", ["imob_facil:migrations:v1"]);
    lockAdquirido = true;
    await cliente.query(
      "create table if not exists public.migracao_aplicada (nome text primary key, aplicada_em timestamptz not null default now())",
    );
    await cliente.query("alter table public.migracao_aplicada add column if not exists checksum text");
    const feitas = new Map(
      (
        await cliente.query<{ nome: string; checksum: string | null }>(
          "select nome, checksum from public.migracao_aplicada",
        )
      ).rows.map((r) => [r.nome, r.checksum]),
    );
    let aplicadas = 0;
    for (const { modulo, dir } of pastas) {
      if (!existsSync(dir)) throw new Error(`Pasta de migrations não encontrada: ${dir}`);
      for (const arquivo of readdirSync(dir)
        .filter((f) => f.endsWith(".sql"))
        .sort()) {
        const nome = `${modulo}/${arquivo}`;
        const conteudo = readFileSync(join(dir, arquivo), "utf8");
        const checksum = createHash("sha256").update(conteudo).digest("hex");
        const checksumAnterior = feitas.get(nome);
        if (checksumAnterior !== undefined) {
          if (checksumAnterior && checksumAnterior !== checksum)
            throw new Error(`Checksum divergente na migration já aplicada: ${nome}`);
          // Registros legados não tinham checksum; completa apenas o metadado, sem repetir o SQL.
          if (!checksumAnterior)
            await cliente.query("update public.migracao_aplicada set checksum=$2 where nome=$1", [nome, checksum]);
          continue;
        }
        try {
          await cliente.query("begin");
          await cliente.query(conteudo);
          await cliente.query("insert into public.migracao_aplicada (nome, checksum) values ($1, $2)", [
            nome,
            checksum,
          ]);
          await cliente.query("commit");
          aplicadas++;
          log(`Migration aplicada: ${nome}`);
        } catch (e) {
          await cliente.query("rollback");
          throw new Error(`Falha na migration ${nome}: ${(e as Error).message}`);
        }
      }
    }
    return aplicadas;
  } finally {
    if (lockAdquirido)
      await cliente
        .query("select pg_advisory_unlock(hashtextextended($1, 0))", ["imob_facil:migrations:v1"])
        .catch(() => {});
    cliente.release();
  }
}

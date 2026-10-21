import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Pool } from "@plataforma/db";

/**
 * Aplica as migrations SQL que ainda não rodaram, em ordem, cada uma numa transação.
 * O controle fica em public.migracao_aplicada (nome do arquivo + data).
 */
export async function aplicarMigracoes(pool: Pool, pastas: { modulo: string; dir: string }[], log: (m: string) => void = console.log) {
  await pool.query("create table if not exists public.migracao_aplicada (nome text primary key, aplicada_em timestamptz not null default now())");
  const feitas = new Set((await pool.query<{ nome: string }>("select nome from public.migracao_aplicada")).rows.map((r) => r.nome));
  let aplicadas = 0;
  for (const { modulo, dir } of pastas) {
    if (!existsSync(dir)) throw new Error(`Pasta de migrations não encontrada: ${dir}`);
    for (const arquivo of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
      const nome = `${modulo}/${arquivo}`;
      if (feitas.has(nome)) continue;
      const cliente = await pool.connect();
      try {
        await cliente.query("begin");
        await cliente.query(readFileSync(join(dir, arquivo), "utf8"));
        await cliente.query("insert into public.migracao_aplicada (nome) values ($1)", [nome]);
        await cliente.query("commit");
        aplicadas++;
        log(`Migration aplicada: ${nome}`);
      } catch (e) {
        await cliente.query("rollback");
        throw new Error(`Falha na migration ${nome}: ${(e as Error).message}`);
      } finally {
        cliente.release();
      }
    }
  }
  return aplicadas;
}

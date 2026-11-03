import type { Pool } from "@plataforma/db";
/** Três pools por instância; o teto de instâncias deve respeitar o orçamento total do banco. */
export function opcoesPoolBanco(ambiente: Record<string, string | undefined> = process.env) {
  const bruto = ambiente.DB_POOL_MAX;
  if (bruto !== undefined && !/^[1-9]\d?$/.test(bruto)) throw Error("DB_POOL_MAX deve ser um inteiro entre 1 e 20.");
  const maximoConexoes = bruto === undefined ? 3 : Number(bruto);
  if (maximoConexoes > 20) throw Error("DB_POOL_MAX deve ser um inteiro entre 1 e 20.");
  // Aberturas de telas disparam consultas paralelas; a fila é limitada sem ampliar conexões.
  return { maximoConexoes, esperaConexaoMs: 15000 };
}
export async function capacidadeBanco(pool: Pool) {
  const r = await pool.query<{ limite: number; em_uso: number }>(
    "select current_setting('max_connections')::integer as limite, (select coalesce(sum(numbackends),0)::integer from pg_stat_database) as em_uso",
  );
  const d = r.rows[0];
  if (!d || !Number.isInteger(d.limite) || d.limite < 1 || !Number.isInteger(d.em_uso) || d.em_uso < 0)
    throw Error("Capacidade do banco indisponível.");
  return {
    limiteConexoes: d.limite,
    conexoesEmUso: d.em_uso,
    poolsPorInstancia: 3,
    maximoPorPool: opcoesPoolBanco().maximoConexoes,
  };
}

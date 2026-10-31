import { sql } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";

export type Banco = NodePgDatabase<Record<string, never>>;
export type Pool = pg.Pool;

export function conectar(
  urlConexao: string,
  opcoes: { maximoConexoes?: number; esperaConexaoMs?: number } = {},
): { banco: Banco; pool: pg.Pool } {
  const maximo = opcoes.maximoConexoes;
  if (maximo !== undefined && (!Number.isInteger(maximo) || maximo < 1 || maximo > 100))
    throw new Error("Limite de conexões inválido.");
  const espera = opcoes.esperaConexaoMs ?? 5000;
  if (!Number.isInteger(espera) || espera < 1000 || espera > 30000)
    throw new Error("Espera por conexão deve ficar entre 1000 e 30000 ms.");
  const pool = new pg.Pool({
    connectionString: urlConexao,
    connectionTimeoutMillis: espera,
    ...(maximo === undefined ? {} : { max: maximo }),
  });
  return { banco: drizzle(pool), pool };
}

/**
 * Executa o bloco dentro de uma transação com o tenant fixado em `app.tenant_id`.
 * As políticas RLS de todas as tabelas filtram por esse valor, então um bug de
 * consulta não vaza dado de um tenant para outro.
 */
export async function comTenant<T>(banco: Banco, tenantId: string, bloco: (tx: Banco) => Promise<T>): Promise<T> {
  return banco.transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.tenant_id', ${tenantId}, true)`);
    return bloco(tx as unknown as Banco);
  });
}

/**
 * Gera o SQL de RLS para uma tabela multi-tenant. Usado nas migrations de cada módulo.
 * Exemplo: politicaRlsTenant("pessoas", "pessoa")
 */
export function politicaRlsTenant(schema: string, tabela: string): string {
  const alvo = `"${schema}"."${tabela}"`;
  return [
    `alter table ${alvo} enable row level security;`,
    `alter table ${alvo} force row level security;`,
    `create policy isolamento_tenant on ${alvo}`,
    `  using (tenant_id = current_setting('app.tenant_id', true)::uuid)`,
    `  with check (tenant_id = current_setting('app.tenant_id', true)::uuid);`,
  ].join("\n");
}

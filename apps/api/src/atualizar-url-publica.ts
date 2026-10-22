import { conectar } from "@plataforma/db";
import { atualizarUrlPublica, URL_PRINCIPAL } from "./url-publica.ts";

if (!process.env.MIGRACAO_DATABASE_URL || process.env.CONFIRMAR_URL_PUBLICA !== URL_PRINCIPAL)
  throw new Error("Confirmação explícita do domínio principal obrigatória.");
const { pool } = conectar(process.env.MIGRACAO_DATABASE_URL);
try {
  await atualizarUrlPublica(pool);
  console.log(JSON.stringify({ ok: true, urlPublica: URL_PRINCIPAL, demaisConfiguracoesPreservadas: true }));
} finally {
  await pool.end();
}

import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { conectar } from "@plataforma/db";
import { aplicarMigracoes } from "./migracoes.ts";

const urlBanco = process.env.DATABASE_URL;
if (!urlBanco) throw new Error("DATABASE_URL é obrigatório para o job de migrations.");

const raizMigracoes = process.env.GRUPO_MIGRATIONS_DIR ?? fileURLToPath(new URL("../migrations", import.meta.url));
const pastas = [
  { modulo: "imobiliaria", dir: process.env.IMOB_MIGRATIONS_DIR ?? join(raizMigracoes, "imobiliaria") },
  ...["dados", "fiscal", "integracoes", "otica", "construtora", "automacao", "acesso"].map((modulo) => ({
    modulo,
    dir: join(raizMigracoes, modulo),
  })),
];
const { pool } = conectar(urlBanco);
try {
  const total = await aplicarMigracoes(pool, pastas);
  console.log(`Job de migrations concluído: ${total} aplicada(s).`);
} finally {
  await pool.end();
}

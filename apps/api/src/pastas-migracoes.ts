import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { PastaMigracoes } from "./migracoes.ts";
export function pastasMigracoes(env: NodeJS.ProcessEnv = process.env): PastaMigracoes[] {
  return [
    ...["core", "pessoas", "crm"].map((modulo) => ({
      modulo,
      dir: env.GRUPO_MIGRATIONS_DIR
        ? join(env.GRUPO_MIGRATIONS_DIR, modulo)
        : fileURLToPath(new URL(`../../../packages/mod-${modulo}/migrations`, import.meta.url)),
    })),
    {
      modulo: "imobiliaria",
      dir:
        env.IMOB_MIGRATIONS_DIR ??
        fileURLToPath(new URL("../../../packages/mod-imobiliaria/migrations", import.meta.url)),
    },
    ...[
      "dados",
      "fiscal",
      "integracoes",
      "automacao",
      "portal",
      "oportunidades",
      "otica",
      "construtora",
      "canais",
      "documentos",
      "credito",
      "ia",
    ].map(
      (modulo) => ({
        modulo,
        dir: env.GRUPO_MIGRATIONS_DIR
          ? join(env.GRUPO_MIGRATIONS_DIR, modulo)
          : fileURLToPath(new URL(`../../../packages/mod-${modulo}/migrations`, import.meta.url)),
      }),
    ),
    {
      modulo: "leiloes",
      dir:
        env.LEILOES_MIGRATIONS_DIR ??
        (env.GRUPO_MIGRATIONS_DIR
          ? join(env.GRUPO_MIGRATIONS_DIR, "leiloes")
          : fileURLToPath(new URL("../../../packages/mod-leiloes/migrations", import.meta.url))),
    },
    {
      modulo: "acesso",
      dir: env.GRUPO_MIGRATIONS_DIR
        ? join(env.GRUPO_MIGRATIONS_DIR, "acesso")
        : fileURLToPath(new URL("../migrations/acesso", import.meta.url)),
    },
  ];
}

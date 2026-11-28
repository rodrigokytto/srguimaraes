import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const raiz = fileURLToPath(new URL("../../..", import.meta.url));
const pastas = [
  join(raiz, "apps/api/src"),
  ...readdirSync(join(raiz, "packages")).map((p) => join(raiz, "packages", p, "src")),
];

function arquivos(dir: string): string[] {
  try {
    return readdirSync(dir).flatMap((n) => {
      const c = join(dir, n);
      if (statSync(c).isDirectory()) return arquivos(c);
      return /\.tsx?$/.test(n) && !/\.test\.tsx?$/.test(n) ? [c] : [];
    });
  } catch {
    return [];
  }
}

// Variável de segredo com valor padrão escrito no código: quem lê o repositório usa a chave.
const PADRAO = /(KEY|CHAVE|TOKEN|SECRET|SEGREDO)[A-Z_]*\s*(\|\||\?\?)\s*["'`][^"'`]{6,}["'`]/;
// Marcadores que não são segredo (o código trata como "não configurado").
const PERMITIDOS = ["HOMOLOGACAO_SEFAZ_MT", '"sem-chave"'];

describe("segredos só no Secret Manager", () => {
  it("nenhuma variável de segredo tem valor padrão escrito no código", () => {
    const achados = pastas
      .flatMap(arquivos)
      .flatMap((f) =>
        readFileSync(f, "utf8")
          .split("\n")
          .map((l, i) => ({ f: f.replace(raiz, ""), i: i + 1, l }))
          .filter(({ l }) => PADRAO.test(l) && !PERMITIDOS.some((p) => l.includes(p))),
      )
      .map(({ f, i }) => `${f}:${i}`);
    expect(achados).toEqual([]);
  });
});

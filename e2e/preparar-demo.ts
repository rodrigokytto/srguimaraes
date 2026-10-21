import { cp, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { imoveisDemonstracao } from "../packages/mod-imobiliaria/src/demo.ts";

// O protótipo real usa um acervo exportado à parte. O CI usa uma cópia temporária
// com demonstração determinística: não depende de arquivos privados/não versionados.
const destino = join(tmpdir(), "imob-facil-e2e-public");
await mkdir(destino, { recursive: true });
await cp(fileURLToPath(new URL("../apps/site-imobiliaria/public", import.meta.url)), destino, {
  recursive: true,
  force: false,
});
await mkdir(join(destino, "dados"), { recursive: true });
await writeFile(
  join(destino, "dados/acervo.json"),
  JSON.stringify({
    imoveis: imoveisDemonstracao().map((i) => ({
      codigo: i.codigo,
      dados: i,
      publicadoEm: i.publicadoEm?.toISOString(),
    })),
  }),
);
await writeFile(join(destino, "dados/indice-galeria.json"), "{}");

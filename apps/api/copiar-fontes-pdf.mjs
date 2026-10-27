import { cp, mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname } from "node:path";

const requireFiscal = createRequire(new URL("../../packages/mod-fiscal/package.json", import.meta.url));
const fontes = dirname(requireFiscal.resolve("pdfkit/standard-fonts/Helvetica"));
const destino = new URL("./dist/", import.meta.url);
await mkdir(destino, { recursive: true });
await cp(fontes, new URL("standard-fonts/", destino), { recursive: true });
await writeFile(
  new URL("package.json", destino),
  JSON.stringify(
    {
      private: true,
      imports: { "#standard-fonts/*": "./standard-fonts/*.cjs" },
    },
    null,
    2,
  ),
);

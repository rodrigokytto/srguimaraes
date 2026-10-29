import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url),
  raiz = fileURLToPath(new URL("../", import.meta.url)),
  destino = join(raiz, "public/ocr");
mkdirSync(destino, { recursive: true });
const pacote = dirname(require.resolve("tesseract.js/package.json"));
const core = dirname(require.resolve("tesseract.js-core/package.json", { paths: [pacote] }));
copyFileSync(join(pacote, "dist/worker.min.js"), join(destino, "worker.min.js"));
for (const f of readdirSync(core).filter((f) => /\.wasm(?:\.js)?$/.test(f)))
  copyFileSync(join(core, f), join(destino, f));

for (const [nome, pasta] of [
  ["tesseract-js", pacote],
  ["tesseract-core", core],
])
  copyFileSync(join(pasta, nome === "tesseract-js" ? "LICENSE.md" : "LICENSE"), join(destino, `${nome}-LICENSE.txt`));

if (
  createHash("sha256")
    .update(readFileSync(join(destino, "por.traineddata")))
    .digest("hex") !== "c4932b937207a9514b7514d518b931a99938c02a28a5a5a553f8599ed58b7deb"
)
  throw Error("Modelo português diferente do arquivo homologado.");

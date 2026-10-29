import { cp, mkdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";

const require = createRequire(import.meta.url);
const origem = dirname(require.resolve("@napi-rs/canvas/package.json"));
const destino = resolve(process.argv[2] ?? "dist", "node_modules/@napi-rs");
await mkdir(destino, { recursive: true });
await cp(origem, join(destino, "canvas"), { recursive: true, dereference: true });
const pacote = JSON.parse(await readFile(join(origem, "package.json"), "utf8"));
for (const nome of Object.keys(pacote.optionalDependencies ?? {})) {
  try {
    const caminho = dirname(require.resolve(`${nome}/package.json`, { paths: [origem] }));
    await cp(caminho, join(destino, nome.split("/")[1]), { recursive: true, dereference: true });
  } catch (erro) {
    if (erro.code !== "MODULE_NOT_FOUND") throw erro;
  }
}

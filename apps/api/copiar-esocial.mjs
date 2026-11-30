// Leva para o build os XSD oficiais do eSocial (dist/esocial-xsd) e o validador xmllint-wasm, que fica fora do
// bundle porque carrega o .wasm e o worker pelo próprio diretório (dist/node_modules/xmllint-wasm).
import { cp, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const destino = resolve(process.argv[2] ?? "dist");
await cp(fileURLToPath(new URL("./esocial/xsd/", import.meta.url)), join(destino, "esocial-xsd"), { recursive: true });
const xmllint = dirname(require.resolve("xmllint-wasm/package.json"));
await mkdir(join(destino, "node_modules"), { recursive: true });
await cp(xmllint, join(destino, "node_modules", "xmllint-wasm"), { recursive: true, dereference: true });

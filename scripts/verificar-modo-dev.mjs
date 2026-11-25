#!/usr/bin/env node
// O servidor de desenvolvimento e o e2e rodam com `node --experimental-strip-types`, que não troca
// "./arquivo.js" por "./arquivo.ts". Este verificador barra import relativo ".js" para um arquivo que só
// existe em .ts no código de produção. (Sintaxe que o Node não remove é barrada por erasableSyntaxOnly.)
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const raizes = ["apps/api/src", ...readdirSync("packages").map((p) => join("packages", p, "src"))].filter(existsSync);
const problemas = [];

function varrer(pasta) {
  for (const nome of readdirSync(pasta)) {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) {
      if (nome !== "node_modules") varrer(caminho);
      continue;
    }
    if (!/\.tsx?$/.test(nome) || /\.test\.tsx?$/.test(nome)) continue;
    const texto = readFileSync(caminho, "utf8");
    for (const m of texto.matchAll(/(?:from|import)\s*\(?\s*["'](\.{1,2}\/[^"']+)\.js["']/g)) {
      const alvo = resolve(dirname(caminho), m[1]);
      if (!existsSync(`${alvo}.js`) && existsSync(`${alvo}.ts`)) {
        const linha = texto.slice(0, m.index).split("\n").length;
        problemas.push(`${caminho}:${linha} importa "${m[1]}.js"; use "${m[1]}.ts"`);
      }
    }
  }
}
for (const r of raizes) varrer(r);

if (problemas.length) {
  console.error(`[Modo dev] ${problemas.length} import(s) que quebram o node --experimental-strip-types:`);
  for (const p of problemas) console.error(`  ${p}`);
  process.exit(1);
}
console.log(`[Modo dev] ${raizes.length} pastas conferidas: imports compatíveis com --experimental-strip-types.`);

#!/usr/bin/env node
// Confere a licença de todas as dependências de produção de cada workspace.
// Regra do projeto: só licenças permissivas. Falha (exit 1) se aparecer qualquer outra.
// Uso: pnpm licencas
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";

/** Licenças aceitas. OFL-1.1 só aparece em fontes tipográficas (@fontsource). */
const PERMITIDAS = [
  "MIT",
  "Apache-2.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "ISC",
  "0BSD",
  "PostgreSQL",
  "BlueOak-1.0.0",
  "CC0-1.0",
  "OFL-1.1",
];

const workspaces = ["apps", "packages"].flatMap((pasta) => readdirSync(pasta).map((nome) => join(pasta, nome)));
const bin = join("node_modules", ".bin", "license-checker-rseidelsohn");
let falhas = 0;

for (const ws of workspaces) {
  const saida = execFileSync(bin, ["--production", "--excludePrivatePackages", "--json", "--start", ws], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  for (const [pacote, info] of Object.entries(JSON.parse(saida))) {
    const licenca = String(info.licenses ?? "SEM LICENÇA");
    // Expressão SPDX "A OR B": basta uma das opções ser permitida.
    const opcoes = licenca.replace(/[()]/g, "").split(/\s+OR\s+/);
    if (!opcoes.some((l) => PERMITIDAS.includes(l.trim()))) {
      falhas++;
      console.error(`✗ ${ws}: ${pacote} → ${licenca}`);
    }
  }
}

if (falhas > 0) {
  console.error(`\n${falhas} dependência(s) fora da regra de licenças. Ver vendor/LICENCAS.md.`);
  process.exit(1);
}
console.log(`✓ Licenças conferidas em ${workspaces.length} workspaces.`);

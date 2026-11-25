#!/usr/bin/env node
// Confere a licença de todas as dependências de produção de cada workspace.
// Regra do projeto: só licenças permissivas. Falha (exit 1) se aparecer qualquer outra.
// Uso: pnpm licencas
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** Licenças aceitas. OFL-1.1 só aparece em fontes tipográficas (@fontsource). */
const PERMITIDAS = [
  "MIT",
  "Apache-2.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "ISC",
  "Zlib",
  "0BSD",
  "PostgreSQL",
  "BlueOak-1.0.0",
  "CC0-1.0",
  "OFL-1.1",
  "Unlicense",
  "MPL-2.0",
];

const workspaces = ["apps", "packages"].flatMap((pasta) => readdirSync(pasta).map((nome) => join(pasta, nome)));
const bin = join("node_modules", ".bin", "license-checker-rseidelsohn");
let falhas = 0;
const auditadas = JSON.parse(readFileSync("docs/pesquisa/licencas-verificadas.json", "utf8"));

for (const ws of workspaces) {
  const saida = execFileSync(bin, ["--production", "--excludePrivatePackages", "--json", "--start", ws], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  for (const [pacote, info] of Object.entries(JSON.parse(saida))) {
    let licenca = String(info.licenses ?? "SEM LICENÇA");
    // Metadados inferidos ou grafados fora do SPDX só são resolvidos quando o LICENSE é exatamente o arquivo auditado.
    const auditada = auditadas[pacote];
    if (
      auditada &&
      info.licenseFile &&
      (licenca === `${auditada.spdx}*` ||
        licenca === "UNKNOWN" ||
        licenca === auditada.spdx ||
        // Grafia fora do SPDX ("Apache 2.0") só vale se for exatamente a auditada e o LICENSE bater no hash.
        (auditada.declarada !== undefined && licenca === auditada.declarada)) &&
      createHash("sha256").update(readFileSync(info.licenseFile)).digest("hex") === auditada.sha256
    )
      licenca = auditada.spdx;
    // Expressão SPDX "A OR B": basta uma das opções ser permitida; "A AND B": todas precisam ser.
    const opcoes = licenca.replace(/[()]/g, "").split(/\s+OR\s+/);
    if (!opcoes.some((o) => o.split(/\s+AND\s+/).every((l) => PERMITIDAS.includes(l.trim())))) {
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

#!/usr/bin/env node
// Trava contra dado inventado: Math.random gerando valor, protocolo, score, percentual ou número de documento
// em código de produção. Funciona como catraca: cada arquivo pode ter no máximo o que está na base
// (scripts/dados-inventados-base.json). Corrigiu um? Rode com --atualizar-base para baixar o limite.
// Nunca aumente a base à mão.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const BASE = new URL("./dados-inventados-base.json", import.meta.url);
const SUSPEITO =
  /(valor|pre[cç]o|protocolo|score|percent|nsu|chave|c[oó]digo|saldo|taxa|numero|n[uú]mero|romaneio|nota|boleto|pix|placa|cnpj|cpf|lat|lng|temperatura|consumo|quantidade|total|nota|rating|probabilidade)/i;

export function contarSuspeitos(texto) {
  const linhas = texto.split("\n");
  let n = 0;
  linhas.forEach((l, i) => {
    if (!l.includes("Math.random")) return;
    const viz = [linhas[i - 1] ?? "", l, linhas[i + 1] ?? ""].join(" ");
    // id técnico é permitido
    if (/\b(id|uuid|chaveIdempotencia|nonce)\s*[:=]/.test(l) && !SUSPEITO.test(l.replace(/\bid\b/g, ""))) return;
    if (SUSPEITO.test(viz)) n++;
  });
  return n;
}

function arquivos() {
  return execFileSync("git", ["ls-files", "apps/api/src", "apps/site-imobiliaria/src", "packages"], {
    encoding: "utf8",
  })
    .split("\n")
    .filter((f) => /\.(ts|tsx|mjs)$/.test(f) && !/\.(test|spec)\.|\/fixtures\/|\/e2e\//.test(f));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const atual = {};
  for (const f of arquivos()) {
    const n = contarSuspeitos(readFileSync(f, "utf8"));
    if (n) atual[f] = n;
  }
  const base = JSON.parse(readFileSync(BASE, "utf8"));
  if (process.argv.includes("--atualizar-base")) {
    const nova = {};
    for (const [f, n] of Object.entries(atual)) nova[f] = Math.min(n, base[f] ?? n);
    writeFileSync(BASE, `${JSON.stringify(nova, null, 2)}\n`);
    console.log(`Base atualizada: ${Object.keys(nova).length} arquivo(s).`);
    process.exit(0);
  }
  const piorou = Object.entries(atual).filter(([f, n]) => n > (base[f] ?? 0));
  for (const [f, n] of piorou) console.error(`${f}: ${n} uso(s) de Math.random gerando dado (limite ${base[f] ?? 0}).`);
  if (piorou.length) {
    console.error('\nDado inventado não entra: use dado real, sequência do banco ou mostre "sem dados".');
    process.exit(1);
  }
  const total = Object.values(atual).reduce((a, b) => a + b, 0);
  console.log(`Varredura de dado inventado: nada novo (${total} ponto(s) antigos a corrigir nas próximas fases).`);
}

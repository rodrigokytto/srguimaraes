#!/usr/bin/env node
// Varredura LGPD: falha se o código-fonte ou o build do site tiver CPF com dígitos válidos
// (fora os CPFs fictícios de teste) ou link de perfil pessoal em rede social.
// Uso: node scripts/varrer-dados-pessoais.mjs [pasta-ou-arquivo ...]
// Sem argumentos, varre o código versionado de apps/ e packages/ (sem testes).
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

export const CPFS_FICTICIOS = new Set(["52998224725", "12345678909", "11144477735", "10987654357", "00000000191"]);
// Perfis oficiais das empresas do grupo (não são pessoa física).
const PERFIS_DO_GRUPO = /instagram\.com\/casanovaimoveistga/i;
const EXTENSOES = /\.(m?[jt]sx?|json|sql|html)$/;
const PERFIL_SOCIAL =
  /(?:linkedin\.com\/(?:in|pub)\/[\w-]{3,}|facebook\.com\/public\/|instagram\.com\/(?!p\/|explore\/|accounts\/)[a-z0-9_.]{3,}\/?["'`])/gi;

export function cpfValido(digitos) {
  if (!/^\d{11}$/.test(digitos) || /^(\d)\1{10}$/.test(digitos)) return false;
  const d = [...digitos].map(Number);
  for (const n of [9, 10]) {
    let s = 0;
    for (let i = 0; i < n; i++) s += d[i] * (n + 1 - i);
    if (((s * 10) % 11) % 10 !== d[n]) return false;
  }
  return true;
}

/** Devolve os achados de um texto sem expor o dado: só o tipo e a linha. */
export function varrerTexto(texto) {
  const achados = [];
  const linha = (pos) => texto.slice(0, pos).split("\n").length;
  for (const m of texto.matchAll(/(?<![\w.])(\d{3})\.?(\d{3})\.?(\d{3})-?(\d{2})(?![\w])/g)) {
    const digitos = m.slice(1).join("");
    const antes = texto.slice(Math.max(0, m.index - 2), m.index);
    if (/[a-f]/i.test(antes)) continue; // trecho de hash hexadecimal
    if (cpfValido(digitos) && !CPFS_FICTICIOS.has(digitos)) achados.push({ tipo: "cpf", linha: linha(m.index) });
  }
  for (const m of texto.matchAll(PERFIL_SOCIAL))
    if (!PERFIS_DO_GRUPO.test(m[0])) achados.push({ tipo: "perfil_social", linha: linha(m.index) });
  return achados;
}

function arquivosDe(caminho) {
  const st = statSync(caminho);
  if (st.isFile()) return [caminho];
  return readdirSync(caminho, { withFileTypes: true }).flatMap((e) =>
    e.name === "node_modules" ? [] : arquivosDe(join(caminho, e.name)),
  );
}

function arquivosVersionados() {
  return execFileSync("git", ["ls-files", "apps", "packages"], { encoding: "utf8" })
    .split("\n")
    .filter((f) => f && EXTENSOES.test(f) && !/\.(test|spec)\.|\/e2e\/|\/dados\/amostra-/.test(f));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const alvos = process.argv.slice(2);
  const arquivos = alvos.length ? alvos.flatMap(arquivosDe).filter((f) => EXTENSOES.test(f)) : arquivosVersionados();
  let total = 0;
  for (const f of arquivos) {
    for (const a of varrerTexto(readFileSync(f, "utf8"))) {
      total++;
      console.error(`${f}:${a.linha}: ${a.tipo === "cpf" ? "CPF válido de pessoa real" : "link de perfil pessoal"}`);
    }
  }
  if (total) {
    console.error(`\n${total} achado(s). Dado pessoal real não entra no código nem no build (LGPD).`);
    process.exit(1);
  }
  console.log(`Varredura LGPD: ${arquivos.length} arquivo(s) sem CPF real nem perfil pessoal.`);
}

/**
 * Gera dados/casanova-acervo.json a partir da coleta do site atual da Casa Nova
 * (arquivo casanova-acervo.json salvo pelo navegador).
 *
 *   node --experimental-strip-types scripts/gerar-acervo-casanova.ts /caminho/casanova-acervo.json
 */
import { readFileSync, writeFileSync } from "node:fs";
import { converterAnuncioWidesys, type AnuncioWidesys } from "../src/widesys.ts";

/** Destaques da página inicial do site atual em 21/10/2026. */
const DESTAQUES = ["CA2615", "CA2623", "CA2634", "CA2644", "CA2648", "CA2655", "CA2660", "CA1734", "CA2568", "CA2582"];

const entrada = process.argv[2];
if (!entrada) throw new Error("Informe o arquivo da coleta.");
const bruto = JSON.parse(readFileSync(entrada, "utf8")) as { coletadoEm: string; origem: string; imoveis: AnuncioWidesys[] };
const url = (chave: string) => `https://widesysw1255.s3.sa-east-1.amazonaws.com/${chave}`;

const vistos = new Set<string>();
const imoveis = bruto.imoveis
  .map((a) => converterAnuncioWidesys(a, url))
  .filter((i): i is NonNullable<typeof i> => !!i && !vistos.has(i.codigo) && !!vistos.add(i.codigo))
  .map((i) => ({ ...i, dados: { ...i.dados, destaque: DESTAQUES.includes(i.codigo) } }))
  .sort((a, b) => (b.publicadoEm ?? "").localeCompare(a.publicadoEm ?? ""));

writeFileSync(
  new URL("../dados/casanova-acervo.json", import.meta.url),
  JSON.stringify({ coletadoEm: bruto.coletadoEm, origem: bruto.origem, total: imoveis.length, imoveis }, null, 1) + "\n",
);
const porTipo: Record<string, number> = {};
for (const i of imoveis) porTipo[i.dados.tipo] = (porTipo[i.dados.tipo] ?? 0) + 1;
console.log(`${imoveis.length} imóveis`, porTipo);

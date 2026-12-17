/**
 * Gera dados/guimaraes-acervo.json a partir da coleta do site atual da Guimarães
 * (arquivo guimaraes-acervo.json salvo pelo navegador).
 *
 *   node --experimental-strip-types scripts/gerar-acervo-guimaraes.ts /caminho/guimaraes-acervo.json
 */
import { readFileSync, writeFileSync } from "node:fs";
import { type AnuncioWidesys, converterAnuncioWidesys } from "../src/widesys.ts";

/** Destaques da página inicial do site atual em 21/10/2026. */
const DESTAQUES = ["CA2615", "CA2623", "CA2634", "CA2644", "CA2648", "CA2655", "CA2660", "CA1734", "CA2568", "CA2582"];

const entrada = process.argv[2];
if (!entrada) throw new Error("Informe o arquivo da coleta.");
const bruto = JSON.parse(readFileSync(entrada, "utf8")) as {
  coletadoEm: string;
  origem: string;
  imoveis: AnuncioWidesys[];
};
const url = (chave: string) => `https://widesysw1255.s3.sa-east-1.amazonaws.com/${chave}`;

const vistos = new Set<string>();
const imoveis = bruto.imoveis
  .map((a) => converterAnuncioWidesys(a, url))
  .filter((i): i is NonNullable<typeof i> => !!i && !vistos.has(i.codigo) && !!vistos.add(i.codigo))
  .map((i) => ({ ...i, dados: { ...i.dados, destaque: DESTAQUES.includes(i.codigo) } }))
  .sort((a, b) => (b.publicadoEm ?? "").localeCompare(a.publicadoEm ?? ""));

// Quem estava na coleta anterior e sumiu do site antigo: a sincronização tira do site novo (ver sincronizar-acervo.ts).
const destino = new URL("../dados/guimaraes-acervo.json", import.meta.url);
let anterior: { imoveis: { codigo: string }[]; saiuDoSiteAntigo?: string[] } = { imoveis: [] };
try {
  anterior = JSON.parse(readFileSync(destino, "utf8"));
} catch {
  // primeira coleta
}
const atuais = new Set(imoveis.map((i) => i.codigo));
const saiuDoSiteAntigo = [...new Set([...(anterior.saiuDoSiteAntigo ?? []), ...anterior.imoveis.map((i) => i.codigo)])]
  .filter((c) => !atuais.has(c))
  .sort();
writeFileSync(
  destino,
  JSON.stringify(
    { coletadoEm: bruto.coletadoEm, origem: bruto.origem, total: imoveis.length, saiuDoSiteAntigo, imoveis },
    null,
    1,
  ) + "\n",
);
const porTipo: Record<string, number> = {};
for (const i of imoveis) porTipo[i.dados.tipo] = (porTipo[i.dados.tipo] ?? 0) + 1;
console.log(`${imoveis.length} imóveis`, porTipo);

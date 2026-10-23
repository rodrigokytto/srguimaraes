import { strFromU8, unzipSync } from "fflate";

/** É um arquivo .xlsx (zip)? */
export const ehXlsx = (b: Uint8Array) => b[0] === 0x50 && b[1] === 0x4b;

const desescapar = (s: string) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, n: string) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, "&");

const coluna = (ref: string) => {
  let n = 0;
  for (const c of ref.replace(/\d+/g, "")) n = n * 26 + (c.charCodeAt(0) - 64);
  return n - 1;
};

/**
 * Lê a primeira aba de uma planilha .xlsx (como a que o leiloeiro manda) e devolve as linhas.
 * Basta para planilhas simples: texto, número e data serial do Excel.
 */
export function lerXlsx(bytes: Uint8Array): string[][] {
  const zip = unzipSync(bytes);
  const compartilhadas = zip["xl/sharedStrings.xml"]
    ? [...strFromU8(zip["xl/sharedStrings.xml"]).matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) =>
        desescapar([...m[1]!.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join("")),
      )
    : [];
  const aba = Object.keys(zip)
    .filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k))
    .sort((a, b) => Number(/\d+/.exec(a.slice(14))?.[0]) - Number(/\d+/.exec(b.slice(14))?.[0]))[0];
  if (!aba) throw new Error("A planilha não tem abas.");
  const xml = strFromU8(zip[aba]!);
  const linhas: string[][] = [];
  for (const r of xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
    const linha: string[] = [];
    for (const c of r[1]!.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attrs = c[1]!;
      const ref = /r="([A-Z]+\d+)"/.exec(attrs)?.[1];
      const tipo = /t="(\w+)"/.exec(attrs)?.[1];
      const v = /<v>([\s\S]*?)<\/v>/.exec(c[2] ?? "")?.[1];
      const inline = /<is>[\s\S]*?<t[^>]*>([\s\S]*?)<\/t>/.exec(c[2] ?? "")?.[1];
      const valor =
        tipo === "s"
          ? (compartilhadas[Number(v)] ?? "")
          : tipo === "inlineStr"
            ? desescapar(inline ?? "")
            : desescapar(v ?? "");
      linha[ref ? coluna(ref) : linha.length] = valor;
    }
    linhas.push(Array.from(linha, (x) => x ?? ""));
  }
  return linhas.filter((l) => l.some((x) => x.trim()));
}

/** Data serial do Excel (ex.: 46337) → "dd/mm/aaaa". */
export function dataSerialExcel(n: number): string {
  const d = new Date(Date.UTC(1899, 11, 30) + Math.round(n) * 86_400_000);
  return `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${d.getUTCFullYear()}`;
}

/** Linhas → texto ";" no formato que dadosDaPlanilha entende (colunas de data viram dd/mm/aaaa). */
export function xlsxParaTexto(bytes: Uint8Array): string {
  const linhas = lerXlsx(bytes);
  const cab = (linhas[0] ?? []).map((c) => c.toLowerCase());
  const datas = new Set(cab.map((c, i) => (/data/.test(c) ? i : -1)).filter((i) => i >= 0));
  return linhas
    .map((l, n) =>
      l
        .map((v, i) => (n > 0 && datas.has(i) && /^\d{5}(\.\d+)?$/.test(v) ? dataSerialExcel(Number(v)) : v))
        .map((v) => v.replace(/[;\r\n]+/g, " "))
        .join(";"),
    )
    .join("\n");
}

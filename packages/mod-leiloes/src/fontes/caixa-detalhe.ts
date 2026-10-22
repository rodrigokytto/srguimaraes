import { numeroBR } from "../caixa.ts";
import type { DetalhesFonte } from "../tipos.ts";

/**
 * Página pública de um imóvel da Caixa (detalhe-imovel.asp). Lida uma por vez, quando a equipe
 * abre a oportunidade ou acompanha o imóvel: traz o que a lista diária não tem (matrícula,
 * FGTS, regras de despesas, edital, leiloeiro e datas do 1º e 2º leilão).
 */
export const BASE_CAIXA = "https://venda-imoveis.caixa.gov.br";
export const URL_DETALHE_CAIXA = (codigo: string) =>
  `${BASE_CAIXA}/sistema/detalhe-imovel.asp?hdnimovel=${encodeURIComponent(codigo)}`;

const ENTIDADES: Record<string, string> = {
  nbsp: " ",
  amp: "&",
  quot: '"',
  lt: "<",
  gt: ">",
  ordm: "º",
  ordf: "ª",
  deg: "°",
};

/** HTML → linhas de texto, sem script e estilo. */
export function linhasDoHtml(html: string): string[] {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<(br|\/p|\/div|\/li|\/h\d|\/span|\/strong|\/b)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, "\n")
    .replace(/&#(\d+);/g, (_m, n: string) => String.fromCharCode(Number(n)))
    .replace(/&([a-z]+);/gi, (m, n: string) => ENTIDADES[n.toLowerCase()] ?? m)
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

const data = (s: string | undefined) => {
  const m = s ? /(\d{2})\/(\d{2})\/(\d{4})(?:\D+(\d{1,2})h(\d{2})?)?/.exec(s) : null;
  // Horário de Brasília (UTC-3) na página.
  return m ? new Date(`${m[3]}-${m[2]}-${m[1]}T${(m[4] ?? "12").padStart(2, "0")}:${m[5] ?? "00"}:00-03:00`) : null;
};

export function lerDetalheCaixa(html: string, agora: Date): DetalhesFonte {
  const l = linhasDoHtml(html);
  const depois = (rotulo: RegExp) => {
    const i = l.findIndex((x) => rotulo.test(x));
    if (i < 0) return null;
    const resto = l[i]!.replace(rotulo, "")
      .replace(/^[\s:=-]+/, "")
      .trim();
    return resto || l[i + 1] || null;
  };
  const tudo = l.join("\n");
  const doc = (tipo: RegExp) => {
    const m = [...html.matchAll(/ExibeDoc\(['"]([^'"]+)['"]\)/g)].map((x) => x[1]!).find((u) => tipo.test(u));
    return m ? new URL(m, BASE_CAIXA).toString() : null;
  };
  const foto = /src=["'](\/fotos\/[^"']+)["']/.exec(html)?.[1];
  const observacoes: string[] = [];
  if (/Averba[cç][aã]o dos leil[oõ]es negativos:\s*\n?\s*Averbado/i.test(tudo))
    observacoes.push("Leilões negativos averbados na matrícula (já passou pelos leilões da alienação fiduciária).");
  if (/Imovel_Ocupado\(\)/.test(html) && /ocupad/i.test(tudo.replace(/Imovel_Ocupado/g, "")))
    observacoes.push("A página indica imóvel ocupado.");
  const financiamento =
    l.find((x) => /^Permite financiamento/i.test(x)) ??
    (l.some((x) => /^N[aã]o permite financiamento/i.test(x)) ? "Não permite financiamento" : null);
  const segundo = depois(/Valor m[ií]nimo de venda 2[º°o] Leil[aã]o:?/i);
  return {
    consultadoEm: agora,
    matriculas: (depois(/^Matr[ií]cula\(s\):?/i) ?? "")
      .split(/[,;/]/)
      .map((x) => x.trim())
      .filter(Boolean),
    comarca: depois(/^Comarca:?/i),
    oficio: depois(/^Of[ií]cio:?/i),
    inscricaoImobiliaria: depois(/^Inscri[cç][aã]o imobili[aá]ria:?/i),
    aceitaFgts: l.some((x) => /^Permite utiliza[cç][aã]o de FGTS/i.test(x))
      ? true
      : l.some((x) => /n[aã]o permite (a )?utiliza[cç][aã]o de FGTS/i.test(x))
        ? false
        : null,
    financiamento,
    despesasCondominio: depois(/^Condom[ií]nio:/i),
    despesasTributos: depois(/^Tributos:/i),
    edital: depois(/^Edital:?/i),
    editalPublicadoEm: /Edital publicado em:?\s*([\d/]+)/i.exec(tudo)?.[1] ?? null,
    leiloeiro: depois(/^Leiloeiro\(a\):?/i),
    primeiroLeilao: data(l.find((x) => /^Data do 1[º°o] Leil[aã]o/i.test(x))),
    segundoLeilao: data(l.find((x) => /^Data do 2[º°o] Leil[aã]o/i.test(x))),
    precoSegundoLeilao: segundo ? numeroBR(segundo.replace(/R\$\s*/, "")) : null,
    linkMatricula: doc(/matricula/i),
    linkEdital: doc(/\/editais\/(?!matricula)/i),
    foto: foto ? new URL(foto, BASE_CAIXA).toString() : null,
    latitude: null,
    longitude: null,
    observacoes,
  };
}

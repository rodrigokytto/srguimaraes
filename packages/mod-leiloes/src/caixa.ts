import type { Localidades } from "./localidades.ts";
import type { Modalidade, TipoBem } from "./tipos.ts";

/**
 * Lista oficial de imóveis da Caixa (venda direta, licitação e leilões SFI), publicada
 * todo dia para download em venda-imoveis.caixa.gov.br/listaweb/Lista_imoveis_<UF|geral>.csv.
 * Arquivo em ISO-8859-1, separado por ";", com 2 linhas de cabeçalho antes das colunas.
 */
export const URL_LISTA_CAIXA = (uf: string) => `https://venda-imoveis.caixa.gov.br/listaweb/Lista_imoveis_${uf}.csv`;

export interface LinhaCaixa {
  codigoFonte: string;
  uf: string;
  cidadeFonte: string;
  bairro: string;
  endereco: string;
  preco: number;
  avaliacao: number | null;
  descontoPct: number | null;
  aceitaFinanciamento: boolean | null;
  descricao: string;
  modalidadeFonte: string;
  link: string;
}

/** "233.554,23" → 233554.23 */
export function numeroBR(s: string): number | null {
  const t = s.trim().replace(/\./g, "").replace(",", ".");
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

export function lerListaCaixa(bruto: Uint8Array | string): {
  dataGeracao: string | null;
  linhas: LinhaCaixa[];
  erros: string[];
} {
  const texto = typeof bruto === "string" ? bruto : new TextDecoder("latin1").decode(bruto);
  const linhas = texto.split(/\r?\n/);
  const dataGeracao = /Data de gera[cç][aã]o:;\s*([\d/]+)/i.exec(linhas.slice(0, 3).join("\n"))?.[1] ?? null;
  const inicio = linhas.findIndex((l) => /N[°º]\s*do im[oó]vel/i.test(l));
  const erros: string[] = [];
  const saida: LinhaCaixa[] = [];
  for (const [n, l] of linhas.slice(inicio + 1).entries()) {
    if (!l.trim()) continue;
    const c = l.split(";");
    if (c.length < 12) {
      erros.push(`linha ${inicio + n + 2}: ${c.length} colunas`);
      continue;
    }
    const preco = numeroBR(c[5]!);
    const codigo = c[0]!.trim();
    if (!codigo || preco === null) {
      erros.push(`linha ${inicio + n + 2}: sem código ou preço`);
      continue;
    }
    const desconto = Number(c[7]!.trim());
    saida.push({
      codigoFonte: codigo,
      uf: c[1]!.trim().toUpperCase(),
      cidadeFonte: c[2]!.trim(),
      bairro: c[3]!.trim(),
      endereco: c[4]!.trim().replace(/\s+/g, " "),
      preco,
      avaliacao: numeroBR(c[6]!),
      descontoPct: Number.isFinite(desconto) ? desconto : null,
      aceitaFinanciamento: /^sim/i.test(c[8]!.trim()) ? true : /^n[aã]o/i.test(c[8]!.trim()) ? false : null,
      descricao: c
        .slice(9, c.length - 2)
        .join(";")
        .trim(),
      modalidadeFonte: c[c.length - 2]!.trim(),
      link: c[c.length - 1]!.trim(),
    });
  }
  return { dataGeracao, linhas: saida, erros };
}

export function modalidadeCaixa(s: string): Modalidade {
  const t = s.toLowerCase();
  if (t.includes("venda direta")) return "venda_direta";
  if (t.includes("venda online")) return "venda_online";
  if (t.includes("licita")) return "licitacao";
  if (t.includes("leil")) return "leilao_sfi";
  return "outra";
}

export function tipoDaDescricao(descricao: string): TipoBem {
  const t = descricao.toLowerCase().split(",")[0] ?? "";
  if (/apartamento|apto|flat|kitnet/.test(t)) return "apartamento";
  if (/casa|sobrado/.test(t)) return "casa";
  if (/terreno|lote/.test(t)) return "terreno";
  if (/gleba|rural|fazenda|s[ií]tio|ch[aá]cara/.test(t)) return "rural";
  if (/galp[aã]o|barrac/.test(t)) return "galpao";
  if (/loja|sala|comercial|pr[eé]dio|ponto/.test(t)) return "comercial";
  return "outro";
}

/** Tira área, quartos e vagas da descrição da Caixa ("Casa, 56.84 de área total, ... 2 qto(s), 1 vaga(s) de garagem"). */
export function detalhesDaDescricao(descricao: string) {
  const num = (re: RegExp) => {
    const m = re.exec(descricao);
    if (!m) return null;
    const n = Number(m[1]!.replace(/,/g, "."));
    return Number.isFinite(n) && n > 0 ? n : null;
  };
  return {
    areaPrivativa: num(/([\d.,]+)\s*de [aá]rea privativa/i) ?? num(/([\d.,]+)\s*de [aá]rea total/i),
    areaTerreno: num(/([\d.,]+)\s*de [aá]rea do terreno/i),
    quartos: num(/(\d+)\s*qto/i),
    vagas: num(/(\d+)\s*vaga/i),
    /** A Caixa avisa na descrição quando aceita FGTS em alguns anúncios. */
    aceitaFgts: /fgts/i.test(descricao) ? !/n[aã]o aceita fgts/i.test(descricao) : null,
  };
}

/** Normaliza uma linha da Caixa com a localidade do IBGE. */
export function normalizarLinhaCaixa(l: LinhaCaixa, localidades: Localidades) {
  const loc = localidades.achar(l.uf, l.cidadeFonte);
  const d = detalhesDaDescricao(l.descricao);
  return {
    ...loc,
    fonte: "caixa" as const,
    codigoFonte: l.codigoFonte,
    bairro: l.bairro,
    endereco: l.endereco,
    tipo: tipoDaDescricao(l.descricao),
    descricao: l.descricao,
    preco: l.preco,
    avaliacao: l.avaliacao,
    descontoPct: l.descontoPct,
    aceitaFinanciamento: l.aceitaFinanciamento,
    aceitaFgts: d.aceitaFgts,
    modalidade: modalidadeCaixa(l.modalidadeFonte),
    areaPrivativa: d.areaPrivativa,
    areaTerreno: d.areaTerreno,
    quartos: d.quartos,
    vagas: d.vagas,
    ocupado: null,
    link: l.link,
    dataLeilao: null,
  };
}

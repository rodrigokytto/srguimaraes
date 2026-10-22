import { numeroBR } from "./caixa.ts";

/**
 * Página de detalhe de um imóvel da Caixa (venda-imoveis.caixa.gov.br/sistema/detalhe-imovel.asp).
 * Traz o que a lista diária não tem: matrícula, comarca e ofício, inscrição imobiliária, datas e
 * valores do 1º e 2º leilão, edital, leiloeiro, formas de pagamento e regra de condomínio/tributos.
 * Lemos o texto da página (não a estrutura HTML), para resistir a mudanças de layout.
 */
export const URL_DETALHE_CAIXA = (codigo: string) =>
  `https://venda-imoveis.caixa.gov.br/sistema/detalhe-imovel.asp?hdnimovel=${encodeURIComponent(codigo.replace(/\D/g, ""))}`;

export interface DetalheCaixa {
  codigo: string | null;
  avaliacao: number | null;
  valorMinimo: number | null;
  leiloes: { ordem: 1 | 2; data: Date | null; valorMinimo: number | null }[];
  matriculas: string[];
  comarca: string | null;
  oficio: string | null;
  inscricaoImobiliaria: string | null;
  averbacaoLeiloesNegativos: string | null;
  edital: string | null;
  leiloeiro: string | null;
  aceitaFgts: boolean | null;
  aceitaFinanciamento: boolean | null;
  regraCondominio: string | null;
  regraTributos: string | null;
  linkMatricula: string | null;
  cep: string | null;
}

const ENTIDADES: Record<string, string> = { nbsp: " ", amp: "&", quot: '"', lt: "<", gt: ">", ordm: "º", deg: "°" };

export function textoDaPagina(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<br\s*\/?>|<\/p>|<\/li>|<\/div>|<\/h\d>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(#\d+|\w+);/g, (m, e: string) =>
      e.startsWith("#") ? String.fromCharCode(Number(e.slice(1))) : (ENTIDADES[e] ?? m),
    )
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*/g, "\n");
}

const pegar = (t: string, re: RegExp) => re.exec(t)?.[1]?.trim() || null;
const dinheiro = (t: string, re: RegExp) => {
  const v = pegar(t, re);
  return v ? numeroBR(v) : null;
};

function dataHora(d: string | null): Date | null {
  const m = d && /(\d{2})\/(\d{2})\/(\d{4})(?:\D+(\d{1,2})h(\d{2})?)?/.exec(d);
  if (!m) return null;
  // Horário de Brasília (UTC-3), como publicado pela Caixa.
  return new Date(Date.UTC(+m[3]!, +m[2]! - 1, +m[1]!, (m[4] ? +m[4] : 0) + 3, m[5] ? +m[5] : 0));
}

export function lerDetalheCaixa(html: string): DetalheCaixa {
  const t = textoDaPagina(html);
  const leiloes: DetalheCaixa["leiloes"] = [];
  for (const ordem of [1, 2] as const) {
    const data = dataHora(
      pegar(t, new RegExp(`Data do ${ordem}º Leil[aã]o\\s*-\\s*([^\\n]+?)(?=Data do|Endere|\\n|$)`, "i")),
    );
    const valor = dinheiro(t, new RegExp(`Valor m[ií]nimo de venda ${ordem}º Leil[aã]o:\\s*R\\$\\s*([\\d.,]+)`, "i"));
    if (data || valor !== null) leiloes.push({ ordem, data, valorMinimo: valor });
  }
  const pagamento = pegar(t, /FORMAS DE PAGAMENTO ACEITAS:([\s\S]*?)(?:REGRAS PARA|$)/i) ?? "";
  const codigo = pegar(t, /N[uú]mero do im[oó]vel:\s*([\d-]+)/i);
  return {
    codigo: codigo ? codigo.replace(/\D/g, "") : null,
    avaliacao: dinheiro(t, /Valor de avalia[cç][aã]o:\s*R\$\s*([\d.,]+)/i),
    valorMinimo: dinheiro(t, /Valor m[ií]nimo de venda:\s*R\$\s*([\d.,]+)/i),
    leiloes,
    matriculas: (pegar(t, /Matr[ií]cula\(s\):\s*([^\n]+?)(?=\s*Comarca|\n|$)/i) ?? "")
      .split(/[,;/ ]+/)
      .map((s) => s.trim())
      .filter(Boolean),
    comarca: pegar(t, /Comarca:\s*([^\n]+?)(?=\s*Of[ií]cio|\n|$)/i),
    oficio: pegar(t, /Of[ií]cio:\s*([^\n]+?)(?=\s*Inscri|\n|$)/i),
    inscricaoImobiliaria: pegar(t, /Inscri[cç][aã]o imobili[aá]ria:\s*([^\n]+?)(?=\s*Averba|\n|$)/i),
    averbacaoLeiloesNegativos: pegar(t, /Averba[cç][aã]o dos leil[oõ]es negativos:\s*([^\n]+?)(?=\s*[ÁA]rea|\n|$)/i),
    edital: pegar(t, /Edital:\s*([^\n]+?)(?=\s*N[uú]mero do item|\n|$)/i),
    leiloeiro: pegar(t, /Leiloeiro\(a\):\s*([^\n]+?)(?=\s*Data do|\n|$)/i),
    aceitaFgts: /FGTS/i.test(pagamento) ? !/n[aã]o (permite|aceita)[^.]*FGTS/i.test(pagamento) : null,
    aceitaFinanciamento: /financiamento/i.test(pagamento)
      ? !/n[aã]o (permite|aceita)[^.]*financiamento/i.test(pagamento)
      : pagamento
        ? false
        : null,
    regraCondominio: pegar(t, /Condom[ií]nio:\s*([^\n]+)/i),
    regraTributos: pegar(t, /Tributos:\s*([^\n]+)/i),
    linkMatricula: (() => {
      const p = /ExibeDoc\('([^']*matricula[^']*)'\)/i.exec(html)?.[1];
      return p ? new URL(p, "https://venda-imoveis.caixa.gov.br").toString() : null;
    })(),
    cep: pegar(t, /CEP:\s*(\d{5}-?\d{3})/i),
  };
}

/**
 * Juros do financiamento imobiliário, direto do Banco Central (API Olinda "taxaJuros", dado público
 * e sem chave). A série é mensal e por instituição: usamos a taxa da Caixa e a menor/mediana do mercado
 * em cada modalidade para estimar o custo de financiar uma arrematação. Não é proposta de crédito.
 */
export const URL_JUROS_BCB = (anoMes?: string) => {
  const filtro = anoMes ? `contains(Modalidade,'imobili') and anoMes eq '${anoMes}'` : "contains(Modalidade,'imobili')";
  return (
    "https://olinda.bcb.gov.br/olinda/servico/taxaJuros/versao/v2/odata/TaxasJurosMensalPorMes" +
    `?$format=json&$top=${anoMes ? 500 : 60}&$orderby=anoMes%20desc&$filter=${encodeURIComponent(filtro)}`
  );
};

export interface LinhaJurosBcb {
  Modalidade: string;
  InstituicaoFinanceira: string;
  TaxaJurosAoMes: number;
  TaxaJurosAoAno: number;
  anoMes: string;
  Posicao?: number;
}

export interface ModalidadeJuros {
  modalidade: string;
  /** "mercado" ou "reguladas" (SFH); indexador TR, IPCA ou prefixado. */
  regime: "mercado" | "reguladas" | "outro";
  indexador: "TR" | "IPCA" | "prefixado" | "outro";
  bancos: number;
  menorAoAno: number;
  medianaAoAno: number;
  caixaAoAno: number | null;
  menores: { banco: string; aoAno: number }[];
}

export interface JurosImobiliario {
  anoMes: string;
  fonte: string;
  modalidades: ModalidadeJuros[];
}

const mediana = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};

/** Lê a resposta da API e resume por modalidade (só o mês mais recente presente). */
export function lerJurosBcb(bruto: string | { value?: LinhaJurosBcb[] }): JurosImobiliario | null {
  const j = typeof bruto === "string" ? (JSON.parse(bruto) as { value?: LinhaJurosBcb[] }) : bruto;
  const linhas = (j.value ?? []).filter(
    (l) => /imobili/i.test(l.Modalidade) && Number.isFinite(l.TaxaJurosAoAno) && l.anoMes,
  );
  if (!linhas.length) return null;
  const anoMes = linhas
    .map((l) => l.anoMes)
    .sort()
    .at(-1)!;
  const grupos = new Map<string, LinhaJurosBcb[]>();
  for (const l of linhas.filter((x) => x.anoMes === anoMes))
    grupos.set(l.Modalidade, [...(grupos.get(l.Modalidade) ?? []), l]);
  const modalidades = [...grupos].map(([modalidade, ls]): ModalidadeJuros => {
    const taxas = ls.map((l) => l.TaxaJurosAoAno);
    const ord = [...ls].sort((a, b) => a.TaxaJurosAoAno - b.TaxaJurosAoAno);
    const caixa = ls.find((l) => /CAIXA ECON/i.test(l.InstituicaoFinanceira));
    return {
      modalidade,
      regime: /mercado/i.test(modalidade) ? "mercado" : /regulad/i.test(modalidade) ? "reguladas" : "outro",
      indexador: /\bTR\b/.test(modalidade)
        ? "TR"
        : /IPCA/i.test(modalidade)
          ? "IPCA"
          : /prefixado/i.test(modalidade)
            ? "prefixado"
            : "outro",
      bancos: ls.length,
      menorAoAno: ord[0]!.TaxaJurosAoAno,
      medianaAoAno: Math.round(mediana(taxas) * 100) / 100,
      caixaAoAno: caixa?.TaxaJurosAoAno ?? null,
      menores: ord.slice(0, 3).map((l) => ({ banco: l.InstituicaoFinanceira, aoAno: l.TaxaJurosAoAno })),
    };
  });
  modalidades.sort((a, b) => a.modalidade.localeCompare(b.modalidade, "pt-BR"));
  return { anoMes, fonte: "Banco Central do Brasil — taxas de juros por instituição (API Olinda)", modalidades };
}

/** Parcela pela tabela Price (taxa anual efetiva → mensal). */
export function parcelaPrice(valor: number, taxaAoAno: number, meses: number): number {
  const i = (1 + taxaAoAno / 100) ** (1 / 12) - 1;
  if (i <= 0) return Math.round(valor / meses);
  return Math.round((valor * i) / (1 - (1 + i) ** -meses));
}

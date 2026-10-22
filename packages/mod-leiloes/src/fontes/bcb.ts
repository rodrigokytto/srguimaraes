/**
 * Banco Central (SGS): taxa média de juros do financiamento imobiliário de pessoa física,
 * para estimar a parcela de quem compra financiado. Séries públicas, sem chave:
 * 20772 = taxas de mercado (SBPE), 20773 = taxas reguladas (% ao ano).
 */
export const SERIES_FINANCIAMENTO = { mercado: 20772, reguladas: 20773 } as const;
export const URL_SGS = (serie: number) =>
  `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${serie}/dados/ultimos/1?formato=json`;

export interface TaxasFinanciamento {
  mercadoAa: number;
  reguladasAa: number | null;
  referencia: string;
  consultadoEm: Date;
}

export async function buscarTaxas(
  baixarJson: (url: string) => Promise<unknown>,
  agora: Date,
): Promise<TaxasFinanciamento> {
  const ler = async (serie: number) => {
    const r = (await baixarJson(URL_SGS(serie))) as { data: string; valor: string }[];
    const ultimo = r.at(-1);
    const v = ultimo ? Number(ultimo.valor) : Number.NaN;
    if (!ultimo || !Number.isFinite(v)) throw new Error(`série ${serie} sem valor`);
    return { valor: v, data: ultimo.data };
  };
  const mercado = await ler(SERIES_FINANCIAMENTO.mercado);
  const reguladas = await ler(SERIES_FINANCIAMENTO.reguladas).catch(() => null);
  return {
    mercadoAa: mercado.valor,
    reguladasAa: reguladas?.valor ?? null,
    referencia: mercado.data,
    consultadoEm: agora,
  };
}

/**
 * Parcela estimada: entrada informada, prazo em meses e taxa anual efetiva.
 * SAC (primeira parcela, a maior) e Price. Sem seguros e taxa de administração.
 */
export function simularParcela(valor: number, entradaPct: number, meses: number, taxaAa: number) {
  const financiado = Math.max(0, valor * (1 - entradaPct / 100));
  const i = (1 + taxaAa / 100) ** (1 / 12) - 1;
  const sacPrimeira = financiado / meses + financiado * i;
  const sacUltima = financiado / meses + (financiado / meses) * i;
  const price = i > 0 ? (financiado * i) / (1 - (1 + i) ** -meses) : financiado / meses;
  return {
    entrada: Math.round(valor - financiado),
    financiado: Math.round(financiado),
    meses,
    taxaAa,
    taxaAm: Math.round(i * 10000) / 100,
    sacPrimeira: Math.round(sacPrimeira),
    sacUltima: Math.round(sacUltima),
    price: Math.round(price),
    /** Renda familiar mínima para a parcela caber em 30% (regra usual dos bancos). */
    rendaMinima: Math.round(sacPrimeira / 0.3),
  };
}

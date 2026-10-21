/**
 * Cálculos da Lei do Inquilinato (Lei 8.245/1991) que a administração de aluguéis usa todo mês.
 * Sem biblioteca open source pronta (ver docs/pesquisa/novos-legislacao.tsv): implementado aqui.
 */

/** Séries do Banco Central (SGS) com a variação mensal em %. */
export const SERIES_BCB = { igpm: 189, ipca: 433, incc: 192, inpc: 188 } as const;
export type IndiceReajuste = keyof typeof SERIES_BCB;

/** Variação acumulada (fator) de uma lista de variações mensais em %. Ex.: [1, 2] → 1,0302. */
export function fatorAcumulado(variacoesMensaisPct: number[]): number {
  return variacoesMensaisPct.reduce((f, v) => f * (1 + v / 100), 1);
}

/**
 * Reajuste anual do aluguel pelo índice do contrato (art. 17 e 18; reajuste só a cada 12 meses, Lei 10.192/2001).
 * Índice negativo no período: muitos contratos preveem manter o valor; `permitirReducao` decide.
 */
export function reajustarAluguel(valorAtual: number, variacoesMensaisPct: number[], opcoes: { permitirReducao?: boolean } = {}) {
  if (variacoesMensaisPct.length !== 12) throw new Error("O reajuste usa os 12 meses do período contratual.");
  const fator = fatorAcumulado(variacoesMensaisPct);
  const aplicado = fator < 1 && !opcoes.permitirReducao ? 1 : fator;
  return {
    variacaoPct: Math.round((fator - 1) * 10_000) / 100,
    novoValor: Math.round(valorAtual * aplicado * 100) / 100,
    reduziu: aplicado < 1,
  };
}

/**
 * Multa por devolução antecipada pelo inquilino, proporcional ao prazo que falta (art. 4º, redação da Lei 12.744/2012).
 * Isenção (art. 4º, parágrafo único): transferência de emprego para outra cidade, com aviso de 30 dias.
 */
export function multaRescisoria(entrada: {
  aluguel: number;
  /** Multa contratual cheia, em número de aluguéis (o mais comum é 3). */
  alugueisDeMulta: number;
  prazoContratoMeses: number;
  mesesCumpridos: number;
  transferenciaDeEmprego?: boolean;
}) {
  const { aluguel, alugueisDeMulta, prazoContratoMeses, mesesCumpridos } = entrada;
  if (prazoContratoMeses <= 0 || mesesCumpridos < 0) throw new Error("Prazo inválido.");
  if (entrada.transferenciaDeEmprego) return { valor: 0, mesesRestantes: Math.max(0, prazoContratoMeses - mesesCumpridos), fundamento: "Isento: transferência de emprego (art. 4º, parágrafo único)." };
  const restantes = Math.max(0, prazoContratoMeses - mesesCumpridos);
  const valor = Math.round(((aluguel * alugueisDeMulta * restantes) / prazoContratoMeses) * 100) / 100;
  return { valor, mesesRestantes: restantes, fundamento: "Proporcional ao prazo restante (Lei 8.245/1991, art. 4º)." };
}

/** Busca no SGS do Banco Central as variações mensais (%) de um índice entre duas datas (dd/mm/aaaa). */
export async function variacoesDoBcb(indice: IndiceReajuste, inicio: string, fim: string, buscar: typeof fetch = fetch): Promise<number[]> {
  const url = `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${SERIES_BCB[indice]}/dados?formato=json&dataInicial=${inicio}&dataFinal=${fim}`;
  const r = await buscar(url);
  if (!r.ok) throw new Error(`Banco Central respondeu ${r.status} para a série ${indice}.`);
  const dados = (await r.json()) as { data: string; valor: string }[];
  return dados.map((d) => Number(d.valor));
}

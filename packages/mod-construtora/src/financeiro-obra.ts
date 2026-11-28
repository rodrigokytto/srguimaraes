/**
 * Financeiro da obra lido do razão do ERP (nada fixo no código):
 * - cada obra tem um centro de custo próprio no razão (`centroCustoDaObra`);
 * - curva S financeira: previsto do cronograma gravado (linha de base × orçamento aprovado) contra
 *   o realizado, que é a soma das despesas pagas no centro de custo da obra até cada data;
 *
 * Valores em centavos inteiros.
 */

/** Id determinístico do centro de custo da obra no razão do ERP (um por obra). */
export const centroCustoDaObra = (obraId: string) => `cc-obra-${obraId}`;

export interface MovimentoFinanceiroObra {
  /** Data do pagamento/recebimento (AAAA-MM-DD). */
  data: string;
  valorCentavos: number;
}

export interface PontoCurvaSFinanceira {
  data: string;
  previstoCentavos: number;
  /** Despesas pagas acumuladas no centro de custo; null depois da data de status. */
  realizadoCentavos: number | null;
}

/**
 * Curva S financeira: mantém as datas e o previsto da curva do cronograma e troca o realizado pela soma
 * acumulada das despesas pagas no razão. Sem pontos previstos (sem cronograma), devolve lista vazia.
 */
export function curvaSFinanceira(
  previsto: { data: string; previstoCentavos: number }[],
  despesasPagas: MovimentoFinanceiroObra[],
  dataStatus: string,
): PontoCurvaSFinanceira[] {
  return previsto.map((p) => ({
    data: p.data,
    previstoCentavos: p.previstoCentavos,
    realizadoCentavos:
      p.data <= dataStatus
        ? despesasPagas.filter((d) => d.data <= p.data).reduce((s, d) => s + d.valorCentavos, 0)
        : null,
  }));
}

/**
 * Financeiro da obra lido do razão do ERP (nada fixo no código):
 * - cada obra tem um centro de custo próprio no razão (`centroCustoDaObra`);
 * - curva S financeira: previsto do cronograma gravado (linha de base × orçamento aprovado) contra
 *   o realizado, que é a soma das despesas pagas no centro de custo da obra até cada data;
 * - apuração do RET (Lei 10.931/2004) sobre a receita mensal recebida do patrimônio de afetação.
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

// ---------- RET (Lei 10.931/2004) ----------

export type RegimeRet = "ret_geral_4pct" | "ret_social_1pct";

/**
 * Alíquotas do RET em pontos-base de centésimo (1,26% = 126).
 * - Geral, 4%: art. 4º, caput, e art. 8º da Lei 10.931/2004 (redação da Lei 12.844/2013):
 *   COFINS 1,71%, PIS/Pasep 0,37%, IRPJ 1,26% e CSLL 0,66%.
 * - Interesse social, 1%: art. 4º, § 6º, e art. 8º, parágrafo único, da Lei 10.931/2004
 *   (unidades residenciais de valor até o limite legal): COFINS 0,44%, PIS/Pasep 0,09%, IRPJ 0,31% e CSLL 0,16%.
 *   O enquadramento no limite de valor é responsabilidade do contador: a obra informa o regime.
 */
export const ALIQUOTAS_RET: Record<
  RegimeRet,
  { total: number; irpj: number; csll: number; pis: number; cofins: number }
> = {
  ret_geral_4pct: { total: 400, irpj: 126, csll: 66, pis: 37, cofins: 171 },
  ret_social_1pct: { total: 100, irpj: 31, csll: 16, pis: 9, cofins: 44 },
};

/**
 * Código de receita do DARF do pagamento unificado do RET da incorporação (Lei 10.931/2004, art. 4º; IN RFB 1.435/2013).
 * Parametrizável por obra, porque a tabela de códigos é da Receita Federal e pode mudar.
 */
export const CODIGO_DARF_RET_PADRAO = "4095";

/** DARF abaixo de R$ 10,00 não é recolhido: o valor se soma ao do período seguinte (Lei 9.430/1996, art. 68). */
export const MINIMO_DARF_CENTAVOS = 1000;

const doisDigitos = (n: number) => String(n).padStart(2, "0");

/**
 * Vencimento do RET: até o 20º dia do mês seguinte ao do recebimento (Lei 10.931/2004, art. 5º, redação da
 * Lei 12.024/2009). Caindo em sábado ou domingo, antecipa para a sexta anterior. Feriados não são tratados:
 * confira no calendário da Receita.
 */
export function vencimentoDarfRet(competencia: string): string {
  const [a, m] = competencia.split("-").map(Number) as [number, number];
  const d = new Date(Date.UTC(a, m, 20));
  const dia = d.getUTCDay();
  if (dia === 6) d.setUTCDate(19);
  if (dia === 0) d.setUTCDate(18);
  return `${d.getUTCFullYear()}-${doisDigitos(d.getUTCMonth() + 1)}-${doisDigitos(d.getUTCDate())}`;
}

/** Último dia do mês da competência (período de apuração no DARF). */
export function fimDaCompetencia(competencia: string): string {
  const [a, m] = competencia.split("-").map(Number) as [number, number];
  const d = new Date(Date.UTC(a, m, 0));
  return `${d.getUTCFullYear()}-${doisDigitos(d.getUTCMonth() + 1)}-${doisDigitos(d.getUTCDate())}`;
}

export interface ApuracaoRetObra {
  competencia: string;
  regime: RegimeRet;
  /** Receita mensal recebida (base do RET). */
  baseCentavos: number;
  quantidadeRecebimentos: number;
  aliquotaPercentual: number;
  totalCentavos: number;
  tributos: { irpjCentavos: number; csllCentavos: number; pisCentavos: number; cofinsCentavos: number };
  darf: {
    codigoReceita: string;
    cnpj: string;
    periodoApuracao: string;
    vencimento: string;
    valorPrincipalCentavos: number;
    /** true quando o valor fica abaixo de R$ 10,00 e não deve ser recolhido no mês. */
    abaixoDoMinimo: boolean;
  };
  fundamento: string;
}

/**
 * Apura o RET de uma competência (AAAA-MM) a partir dos recebimentos gravados do patrimônio de afetação.
 * Só entram recebimentos com data dentro do mês. Os quatro tributos são arredondados um a um e o total do
 * DARF é a soma deles (o COFINS absorve o resíduo do arredondamento para fechar com 4% da base).
 */
export function apurarRetObra(p: {
  competencia: string;
  regime: RegimeRet;
  cnpjPatrimonioAfetacao: string;
  codigoReceita?: string;
  recebimentos: MovimentoFinanceiroObra[];
}): ApuracaoRetObra {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(p.competencia)) throw new Error("Competência no formato AAAA-MM.");
  const doMes = p.recebimentos.filter((r) => r.data.slice(0, 7) === p.competencia && r.valorCentavos > 0);
  const base = doMes.reduce((s, r) => s + r.valorCentavos, 0);
  const a = ALIQUOTAS_RET[p.regime];
  const total = Math.round((base * a.total) / 10_000);
  const irpj = Math.round((base * a.irpj) / 10_000);
  const csll = Math.round((base * a.csll) / 10_000);
  const pis = Math.round((base * a.pis) / 10_000);
  const cofins = total - irpj - csll - pis;
  return {
    competencia: p.competencia,
    regime: p.regime,
    baseCentavos: base,
    quantidadeRecebimentos: doMes.length,
    aliquotaPercentual: a.total / 100,
    totalCentavos: total,
    tributos: { irpjCentavos: irpj, csllCentavos: csll, pisCentavos: pis, cofinsCentavos: cofins },
    darf: {
      codigoReceita: p.codigoReceita ?? CODIGO_DARF_RET_PADRAO,
      cnpj: p.cnpjPatrimonioAfetacao,
      periodoApuracao: fimDaCompetencia(p.competencia),
      vencimento: vencimentoDarfRet(p.competencia),
      valorPrincipalCentavos: total,
      abaixoDoMinimo: total > 0 && total < MINIMO_DARF_CENTAVOS,
    },
    fundamento:
      p.regime === "ret_geral_4pct"
        ? "Lei 10.931/2004, arts. 4º, 5º e 8º: 4% sobre a receita mensal recebida (IRPJ 1,26%, CSLL 0,66%, PIS 0,37%, COFINS 1,71%)."
        : "Lei 10.931/2004, art. 4º, § 6º, e art. 8º, parágrafo único: 1% (IRPJ 0,31%, CSLL 0,16%, PIS 0,09%, COFINS 0,44%).",
  };
}

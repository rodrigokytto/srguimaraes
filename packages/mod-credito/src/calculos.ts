/** Indicadores da análise de crédito: funções puras, valores em centavos. */

export const OPERACOES = ["financiamento_imobiliario", "venda_planta", "locacao_fiador", "crediario_otica"] as const;
export type Operacao = (typeof OPERACOES)[number];
export const ROTULO_OPERACAO: Record<Operacao, string> = {
  financiamento_imobiliario: "Financiamento imobiliário",
  venda_planta: "Venda na planta (construtora)",
  locacao_fiador: "Locação com fiador",
  crediario_otica: "Crediário da ótica",
};
/** Operações que seguem para banco/correspondente depois da decisão interna. */
export const VAI_AO_BANCO: ReadonlySet<Operacao> = new Set(["financiamento_imobiliario", "venda_planta"]);

/** Taxa mensal equivalente a uma taxa efetiva anual (em %): (1 + a)^(1/12) − 1. */
export function taxaMensal(anualPercent: number): number {
  return (1 + anualPercent / 100) ** (1 / 12) - 1;
}

/** Parcela fixa da tabela Price: PV·i / (1 − (1+i)^−n). Com juros zero, PV/n. */
export function parcelaPrice(valor: number, meses: number, i: number): number {
  if (meses <= 0) throw new Error("Prazo inválido.");
  if (i === 0) return valor / meses;
  return (valor * i) / (1 - (1 + i) ** -meses);
}

/** SAC: amortização constante PV/n; juros sobre o saldo. Primeira, última parcela e total de juros. */
export function sac(valor: number, meses: number, i: number) {
  if (meses <= 0) throw new Error("Prazo inválido.");
  const amortizacao = valor / meses;
  return {
    amortizacao,
    primeira: amortizacao + valor * i,
    ultima: amortizacao * (1 + i),
    totalJuros: (i * valor * (meses + 1)) / 2,
  };
}

export interface ValoresDossie {
  /** Valor do bem (avaliação ou preço), do aluguel mensal na locação, ou da venda na ótica. */
  valorBemCentavos: number;
  entradaCentavos: number;
  prazoMeses: number;
  /** Taxa efetiva anual em %, informada pelo banco/política. */
  taxaAnualPercent: number;
  sistema: "SAC" | "PRICE";
  /** Locação: aluguel + encargos mensais. */
  aluguelCentavos: number;
  /** Parcelas de outras dívidas já existentes (informadas). */
  compromissosMensaisCentavos: number;
}
export interface Indicadores {
  rendaCompostaCentavos: number;
  valorFinanciadoCentavos: number;
  parcelaInicialCentavos: number;
  parcelaFinalCentavos: number;
  totalJurosCentavos: number;
  /** (parcela inicial + compromissos) ÷ renda composta. null sem renda. */
  comprometimentoRenda: number | null;
  /** Valor financiado ÷ valor do bem. null quando não se aplica. */
  ltv: number | null;
  /** Renda composta ÷ aluguel (locação). */
  rendaSobreAluguel: number | null;
  prazoMeses: number;
}

const arred = (v: number) => Math.round(v);
const razao = (v: number) => Math.round(v * 10_000) / 10_000;

/** Indicadores do dossiê. A renda composta soma titular, cônjuge e coobrigados — fiador não entra na renda. */
export function calcularIndicadores(
  operacao: Operacao,
  v: ValoresDossie,
  participantes: { papel: string; rendaMensalCentavos: number }[],
): Indicadores {
  const renda = participantes.filter((p) => p.papel !== "fiador").reduce((s, p) => s + p.rendaMensalCentavos, 0);
  if (operacao === "locacao_fiador") {
    const parcela = v.aluguelCentavos;
    return {
      rendaCompostaCentavos: renda,
      valorFinanciadoCentavos: 0,
      parcelaInicialCentavos: parcela,
      parcelaFinalCentavos: parcela,
      totalJurosCentavos: 0,
      comprometimentoRenda: renda > 0 ? razao((parcela + v.compromissosMensaisCentavos) / renda) : null,
      ltv: null,
      rendaSobreAluguel: parcela > 0 ? razao(renda / parcela) : null,
      prazoMeses: v.prazoMeses,
    };
  }
  const financiado = Math.max(0, v.valorBemCentavos - v.entradaCentavos);
  const i = taxaMensal(v.taxaAnualPercent);
  let inicial: number;
  let final: number;
  let juros: number;
  if (v.sistema === "SAC") {
    const s = sac(financiado, v.prazoMeses, i);
    [inicial, final, juros] = [s.primeira, s.ultima, s.totalJuros];
  } else {
    const p = parcelaPrice(financiado, v.prazoMeses, i);
    [inicial, final, juros] = [p, p, p * v.prazoMeses - financiado];
  }
  return {
    rendaCompostaCentavos: renda,
    valorFinanciadoCentavos: financiado,
    parcelaInicialCentavos: arred(inicial),
    parcelaFinalCentavos: arred(final),
    totalJurosCentavos: arred(juros),
    comprometimentoRenda: renda > 0 ? razao((arred(inicial) + v.compromissosMensaisCentavos) / renda) : null,
    ltv: v.valorBemCentavos > 0 && operacao !== "crediario_otica" ? razao(financiado / v.valorBemCentavos) : null,
    rendaSobreAluguel: null,
    prazoMeses: v.prazoMeses,
  };
}

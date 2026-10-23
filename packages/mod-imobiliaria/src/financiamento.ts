import { z } from "zod";

export const entradaSimulacao = z.object({
  valorImovel: z.number().positive().max(10000000000),
  entrada: z.number().nonnegative().max(10000000000),
  prazoMeses: z.number().int().min(12).max(420),
  /** Taxa efetiva anual em %, ex.: 11.5 */
  taxaAnual: z.number().min(0).max(40),
  sistema: z.enum(["sac", "price"]).default("sac"),
  rendaMensal: z.number().positive().max(1000000000).optional(),
});
export type EntradaSimulacao = z.input<typeof entradaSimulacao>;

export interface ResultadoSimulacao {
  sistema: "sac" | "price";
  valorFinanciado: number;
  percentualFinanciado: number;
  taxaMensal: number;
  primeiraParcela: number;
  ultimaParcela: number;
  totalPago: number;
  totalJuros: number;
  /** Renda mínima para a primeira parcela caber em 30% da renda (regra usual dos bancos). */
  rendaMinima: number;
  comprometimentoRenda: number | null;
  /** Saldo devedor ao fim de cada ano, para o gráfico. */
  saldoPorAno: { ano: number; saldo: number; parcela: number }[];
  avisos: string[];
}

const arred = (v: number) => Math.round(v * 100) / 100;

/**
 * Simulação simplificada de financiamento imobiliário (SAC ou Price).
 * Não inclui seguros (MIP/DFI), taxa de administração nem correção pela TR:
 * o resultado é uma estimativa e o valor final é sempre o do banco.
 */
export function simularFinanciamento(entrada: EntradaSimulacao): ResultadoSimulacao {
  const e = entradaSimulacao.parse(entrada);
  const avisos: string[] = [];
  const financiado = e.valorImovel - e.entrada;
  if (financiado <= 0) throw new Error("A entrada cobre o valor do imóvel: não há o que financiar.");
  const pctFinanciado = financiado / e.valorImovel;
  if (pctFinanciado > 0.8)
    avisos.push("A maioria dos bancos financia até 80% do valor do imóvel; considere uma entrada maior.");

  const i = (1 + e.taxaAnual / 100) ** (1 / 12) - 1;
  const n = e.prazoMeses;
  let saldo = financiado;
  let totalPago = 0;
  let primeira = 0;
  let ultima = 0;
  const saldoPorAno: ResultadoSimulacao["saldoPorAno"] = [];
  const pmtPrice = i === 0 ? financiado / n : (financiado * i) / (1 - (1 + i) ** -n);
  const amortSac = financiado / n;

  for (let mes = 1; mes <= n; mes++) {
    const juros = saldo * i;
    const parcela = e.sistema === "sac" ? amortSac + juros : pmtPrice;
    const amortizacao = parcela - juros;
    saldo = Math.max(0, saldo - amortizacao);
    totalPago += parcela;
    if (mes === 1) primeira = parcela;
    if (mes === n) ultima = parcela;
    if (mes % 12 === 0 || mes === n)
      saldoPorAno.push({ ano: Math.ceil(mes / 12), saldo: arred(saldo), parcela: arred(parcela) });
  }

  const rendaMinima = primeira / 0.3;
  const comprometimento = e.rendaMensal ? primeira / e.rendaMensal : null;
  if (comprometimento !== null && comprometimento > 0.3) {
    avisos.push("A primeira parcela passa de 30% da renda informada; os bancos costumam recusar ou pedir prazo maior.");
  }
  return {
    sistema: e.sistema,
    valorFinanciado: arred(financiado),
    percentualFinanciado: arred(pctFinanciado * 100),
    taxaMensal: Math.round(i * 1e6) / 1e4,
    primeiraParcela: arred(primeira),
    ultimaParcela: arred(ultima),
    totalPago: arred(totalPago),
    totalJuros: arred(totalPago - financiado),
    rendaMinima: arred(rendaMinima),
    comprometimentoRenda: comprometimento === null ? null : arred(comprometimento * 100),
    saldoPorAno,
    avisos,
  };
}

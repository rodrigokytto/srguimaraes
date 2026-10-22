/**
 * Cálculos financeiros da construtora em TypeScript puro: BDI, correção pelo INCC e
 * tabelas SAC/Price. Valores monetários em centavos inteiros; arredondamento só na saída
 * de cada parcela, com a última absorvendo o resíduo para que a soma feche.
 * Ideias de `precifica-obra-core` (fórmula do BDI) e `numpy-financial` (pmt), sem copiar código.
 */

/** Componentes do BDI em percentual (ex.: 5 = 5%). */
export interface ComponentesBdi {
  administracao: number;
  seguro: number;
  garantia: number;
  risco: number;
  despesasFinanceiras: number;
  tributos: number;
  lucro: number;
}

/**
 * BDI composto (modelo do TCU, Acórdão 2622/2013):
 * BDI = ((1 + AC + S + G + R) × (1 + DF) × (1 + L) / (1 − I)) − 1. Devolve percentual.
 */
export function calcularBdi(c: ComponentesBdi): number {
  const p = (v: number) => v / 100;
  if (c.tributos >= 100) throw new Error("Tributos precisam ficar abaixo de 100%.");
  const fator =
    ((1 + p(c.administracao) + p(c.seguro) + p(c.garantia) + p(c.risco)) *
      (1 + p(c.despesasFinanceiras)) *
      (1 + p(c.lucro))) /
      (1 - p(c.tributos)) -
    1;
  return Math.round(fator * 1_000_000) / 10_000;
}

/** Aplica o BDI (percentual) sobre um custo em centavos. */
export const comBdi = (centavos: number, bdiPercentual: number) => Math.round(centavos * (1 + bdiPercentual / 100));

/** Valor do item: quantidade × preço unitário, arredondado uma vez em centavos. */
export const totalItem = (quantidade: number, precoUnitarioCentavos: number) =>
  Math.round(quantidade * precoUnitarioCentavos);

// ---------- INCC ----------

export interface IndiceMensal {
  /** AAAA-MM */
  mes: string;
  /** Número-índice do mês (ex.: INCC-DI série 192 do BCB). */
  indice: number;
}

export interface Correcao {
  valorCentavos: number;
  fator: number;
  /** Mês do índice usado como referência da correção. */
  mesIndice: string | null;
  /** true quando o índice do mês devido ainda não foi informado e o último conhecido foi usado. */
  provisorio: boolean;
}

/**
 * Corrige um valor-base pelo INCC: fator = I(mês alvo) / I(mês base).
 * O mês alvo é o mês do vencimento menos a defasagem (padrão: 1, "índice do mês anterior").
 * Sem o índice do mês alvo, usa o último informado antes dele e marca como provisório.
 * Nunca corrige para trás da base (alvo ≤ base ⇒ fator 1).
 */
export function corrigirIncc(
  valorBaseCentavos: number,
  mesBase: string,
  vencimento: string,
  indices: IndiceMensal[],
  defasagemMeses = 1,
): Correcao {
  const alvo = somarMes(vencimento.slice(0, 7), -defasagemMeses);
  if (alvo <= mesBase) return { valorCentavos: valorBaseCentavos, fator: 1, mesIndice: mesBase, provisorio: false };
  const base = indices.find((i) => i.mes === mesBase);
  if (!base) return { valorCentavos: valorBaseCentavos, fator: 1, mesIndice: null, provisorio: true };
  const exato = indices.find((i) => i.mes === alvo);
  const usado =
    exato ?? [...indices].filter((i) => i.mes > mesBase && i.mes < alvo).sort((a, b) => b.mes.localeCompare(a.mes))[0];
  if (!usado) return { valorCentavos: valorBaseCentavos, fator: 1, mesIndice: mesBase, provisorio: true };
  const fator = usado.indice / base.indice;
  return {
    valorCentavos: Math.round(valorBaseCentavos * fator),
    fator: Math.round(fator * 1_000_000) / 1_000_000,
    mesIndice: usado.mes,
    provisorio: !exato,
  };
}

function somarMes(mes: string, n: number): string {
  const [a, m] = mes.split("-").map(Number) as [number, number];
  const d = new Date(Date.UTC(a, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

// ---------- SAC e Price ----------

export type SistemaAmortizacao = "sac" | "price";

export interface ParcelaFinanciamento {
  numero: number;
  parcelaCentavos: number;
  jurosCentavos: number;
  amortizacaoCentavos: number;
  saldoCentavos: number;
}

export interface Financiamento {
  sistema: SistemaAmortizacao;
  valorFinanciadoCentavos: number;
  taxaMensal: number;
  prazoMeses: number;
  primeiraParcelaCentavos: number;
  ultimaParcelaCentavos: number;
  totalJurosCentavos: number;
  totalPagoCentavos: number;
  parcelas: ParcelaFinanciamento[];
}

/** Taxa anual efetiva (percentual) → taxa mensal equivalente (fração): (1 + a)^(1/12) − 1. */
export const taxaMensalEquivalente = (taxaAnualPercentual: number) => (1 + taxaAnualPercentual / 100) ** (1 / 12) - 1;

/** Prestação constante da tabela Price: PMT = PV × i / (1 − (1 + i)^−n). */
export function prestacaoPrice(valor: number, taxaMensal: number, prazo: number): number {
  if (taxaMensal === 0) return valor / prazo;
  return (valor * taxaMensal) / (1 - (1 + taxaMensal) ** -prazo);
}

/**
 * Tabela de amortização. SAC: amortização constante (PV/n) e juros sobre o saldo.
 * Price: prestação constante. Juros arredondados por parcela; a última zera o saldo.
 */
export function simularFinanciamento(
  valorCentavos: number,
  taxaMensal: number,
  prazoMeses: number,
  sistema: SistemaAmortizacao,
): Financiamento {
  if (!Number.isInteger(valorCentavos) || valorCentavos < 0) throw new Error("Valor financiado inválido.");
  if (!Number.isInteger(prazoMeses) || prazoMeses < 1 || prazoMeses > 420) throw new Error("Prazo inválido.");
  if (!(taxaMensal >= 0 && taxaMensal < 1)) throw new Error("Taxa inválida.");
  const parcelas: ParcelaFinanciamento[] = [];
  let saldo = valorCentavos;
  const pmt = Math.round(prestacaoPrice(valorCentavos, taxaMensal, prazoMeses));
  const amortSac = Math.round(valorCentavos / prazoMeses);
  for (let n = 1; n <= prazoMeses; n++) {
    const juros = Math.round(saldo * taxaMensal);
    let amortizacao = sistema === "sac" ? amortSac : pmt - juros;
    if (n === prazoMeses || amortizacao > saldo) amortizacao = saldo;
    saldo -= amortizacao;
    parcelas.push({
      numero: n,
      parcelaCentavos: amortizacao + juros,
      jurosCentavos: juros,
      amortizacaoCentavos: amortizacao,
      saldoCentavos: saldo,
    });
  }
  const totalJurosCentavos = parcelas.reduce((s, p) => s + p.jurosCentavos, 0);
  return {
    sistema,
    valorFinanciadoCentavos: valorCentavos,
    taxaMensal,
    prazoMeses,
    primeiraParcelaCentavos: parcelas[0]?.parcelaCentavos ?? 0,
    ultimaParcelaCentavos: parcelas.at(-1)?.parcelaCentavos ?? 0,
    totalJurosCentavos,
    totalPagoCentavos: valorCentavos + totalJurosCentavos,
    parcelas,
  };
}

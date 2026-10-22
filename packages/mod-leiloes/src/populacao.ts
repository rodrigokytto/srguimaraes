import populacaoIbge from "../dados/populacao-ibge.json" with { type: "json" };

/** População residente estimada (IBGE, agregado 6579), por código de município. Embutida no pacote. */
const dados = populacaoIbge as unknown as { ano: number; fonte: string; populacao: Record<string, number> };

export const ANO_POPULACAO = dados.ano;
export const FONTE_POPULACAO = dados.fonte;

export function populacaoDe(codigoIbge: number | null | undefined): number | null {
  return codigoIbge ? (dados.populacao[String(codigoIbge)] ?? null) : null;
}

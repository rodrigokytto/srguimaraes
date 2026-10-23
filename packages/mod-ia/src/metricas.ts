/** Contas da visão geral: percentis, agregados por dia e alerta de limite de gasto. */

/** Percentil pelo método do posto mais próximo (nearest-rank): p50 de [1..10] = 5, p95 = 10. */
export function percentil(valores: number[], p: number): number {
  if (!valores.length) return 0;
  const ordenados = [...valores].sort((a, b) => a - b);
  const posto = Math.ceil((p / 100) * ordenados.length);
  return ordenados[Math.min(Math.max(posto, 1), ordenados.length) - 1]!;
}

export const LIMIAR_ALERTA = 0.8;

export interface SituacaoLimite {
  gastoCentavos: number;
  limiteCentavos: number | null;
  percentual: number | null;
  nivel: "sem_limite" | "normal" | "alerta" | "estourado";
}

export function situacaoLimite(gasto: number, limite: number | null | undefined): SituacaoLimite {
  if (limite === null || limite === undefined || limite <= 0)
    return { gastoCentavos: gasto, limiteCentavos: null, percentual: null, nivel: "sem_limite" };
  const percentual = gasto / limite;
  return {
    gastoCentavos: gasto,
    limiteCentavos: limite,
    percentual,
    nivel: percentual >= 1 ? "estourado" : percentual >= LIMIAR_ALERTA ? "alerta" : "normal",
  };
}

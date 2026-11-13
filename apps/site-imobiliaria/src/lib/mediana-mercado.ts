/** Zero representa ausência na apresentação existente, nunca uma estimativa de preço. */
export function medianaMercado(valores: number[]): number {
  const ordenados = valores.filter((v) => Number.isFinite(v) && v > 0).sort((a, b) => a - b);
  if (!ordenados.length) return 0;
  const meio = Math.floor(ordenados.length / 2);
  return ordenados.length % 2 ? ordenados[meio]! : (ordenados[meio - 1]! + ordenados[meio]!) / 2;
}

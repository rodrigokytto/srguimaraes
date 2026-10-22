/**
 * Diferença linha a linha (maior subsequência comum), para comparar versões de instrução.
 * Mesma ideia do jsdiff, sem a dependência: as instruções têm poucas centenas de linhas.
 */
export interface LinhaDiff {
  tipo: "igual" | "incluida" | "removida";
  texto: string;
}

export function diffLinhas(antes: string, depois: string): LinhaDiff[] {
  const a = antes.split("\n");
  const b = depois.split("\n");
  if (a.length * b.length > 4_000_000) throw new Error("Texto grande demais para comparar.");
  const tab: number[][] = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      tab[i]![j] = a[i] === b[j] ? tab[i + 1]![j + 1]! + 1 : Math.max(tab[i + 1]![j]!, tab[i]![j + 1]!);
  const saida: LinhaDiff[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      saida.push({ tipo: "igual", texto: a[i]! });
      i++;
      j++;
    } else if (tab[i + 1]![j]! >= tab[i]![j + 1]!) saida.push({ tipo: "removida", texto: a[i++]! });
    else saida.push({ tipo: "incluida", texto: b[j++]! });
  }
  while (i < a.length) saida.push({ tipo: "removida", texto: a[i++]! });
  while (j < b.length) saida.push({ tipo: "incluida", texto: b[j++]! });
  return saida;
}

export function resumoDiff(linhas: LinhaDiff[]) {
  return {
    incluidas: linhas.filter((l) => l.tipo === "incluida").length,
    removidas: linhas.filter((l) => l.tipo === "removida").length,
  };
}

/**
 * Medidas de similaridade de texto em TypeScript puro.
 * Mesmas definições de jamesturk/jellyfish (MIT) e rapidfuzz/RapidFuzz (MIT):
 * Levenshtein, Jaro, Jaro-Winkler (prefixo até 4, p = 0,1) e similaridade por conjunto de palavras.
 */

/** Distância de edição (inserção, remoção, troca). */
export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let anterior = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const atual = [i];
    for (let j = 1; j <= b.length; j++) {
      const custo = a[i - 1] === b[j - 1] ? 0 : 1;
      atual[j] = Math.min(atual[j - 1]! + 1, anterior[j]! + 1, anterior[j - 1]! + custo);
    }
    anterior = atual;
  }
  return anterior[b.length]!;
}

/** Similaridade de 0 a 1 a partir da distância de Levenshtein (1 = iguais). */
export function similaridadeLevenshtein(a: string, b: string): number {
  const maior = Math.max(a.length, b.length);
  return maior === 0 ? 1 : 1 - levenshtein(a, b) / maior;
}

export function jaro(a: string, b: string): number {
  if (a === b) return 1;
  if (!a.length || !b.length) return 0;
  const janela = Math.max(0, Math.floor(Math.max(a.length, b.length) / 2) - 1);
  const casouA = new Array<boolean>(a.length).fill(false);
  const casouB = new Array<boolean>(b.length).fill(false);
  let iguais = 0;
  for (let i = 0; i < a.length; i++) {
    const inicio = Math.max(0, i - janela);
    const fim = Math.min(i + janela + 1, b.length);
    for (let j = inicio; j < fim; j++) {
      if (casouB[j] || a[i] !== b[j]) continue;
      casouA[i] = true;
      casouB[j] = true;
      iguais++;
      break;
    }
  }
  if (!iguais) return 0;
  let transposicoes = 0;
  let k = 0;
  for (let i = 0; i < a.length; i++) {
    if (!casouA[i]) continue;
    while (!casouB[k]) k++;
    if (a[i] !== b[k]) transposicoes++;
    k++;
  }
  const t = transposicoes / 2;
  return (iguais / a.length + iguais / b.length + (iguais - t) / iguais) / 3;
}

/** Jaro-Winkler: favorece prefixo comum (até 4 letras, fator 0,1). */
export function jaroWinkler(a: string, b: string): number {
  const j = jaro(a, b);
  let prefixo = 0;
  while (prefixo < Math.min(4, a.length, b.length) && a[prefixo] === b[prefixo]) prefixo++;
  return j + prefixo * 0.1 * (1 - j);
}

/**
 * Similaridade por conjunto de palavras (como o token_set_ratio do RapidFuzz):
 * compara a interseção ordenada com cada lado, o que tolera palavra a mais ("Maria Silva" × "Maria A. Silva").
 */
export function similaridadeTokens(a: string, b: string): number {
  const pa = new Set(a.split(/\s+/).filter(Boolean));
  const pb = new Set(b.split(/\s+/).filter(Boolean));
  if (!pa.size && !pb.size) return 1;
  if (!pa.size || !pb.size) return 0;
  const comuns = [...pa].filter((p) => pb.has(p)).sort();
  const soA = [...pa].filter((p) => !pb.has(p)).sort();
  const soB = [...pb].filter((p) => !pa.has(p)).sort();
  const base = comuns.join(" ");
  const ladoA = [base, ...soA].filter(Boolean).join(" ");
  const ladoB = [base, ...soB].filter(Boolean).join(" ");
  const razao = (x: string, y: string) => {
    const total = x.length + y.length;
    if (!total) return 1;
    // Indel normalizado (inserções e remoções), a mesma base do ratio do RapidFuzz.
    const lcs = (x.length + y.length - indel(x, y)) / 2;
    return (2 * lcs) / total;
  };
  if (comuns.length && (!soA.length || !soB.length)) return 1;
  return Math.max(razao(base, ladoA), razao(base, ladoB), razao(ladoA, ladoB));
}

/** Distância só com inserção e remoção (= len(a) + len(b) − 2·LCS). */
function indel(a: string, b: string): number {
  let anterior = new Array<number>(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    const atual = [0];
    for (let j = 1; j <= b.length; j++) {
      atual[j] = a[i - 1] === b[j - 1] ? anterior[j - 1]! + 1 : Math.max(anterior[j]!, atual[j - 1]!);
    }
    anterior = atual;
  }
  return a.length + b.length - 2 * anterior[b.length]!;
}

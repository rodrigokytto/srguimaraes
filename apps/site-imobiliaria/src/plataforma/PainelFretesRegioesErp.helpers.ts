/** Aceita moeda pt-BR e decimal com ponto; nunca presume zero para campo vazio/inválido. */
export function moedaParaCentavos(valor: string): number | null {
  const texto = valor
    .trim()
    .replace(/^R\$\s*/, "")
    .replace(/\s/g, "");
  if (!texto) return null;
  let normalizado: string;
  if (texto.includes(",")) {
    if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+),\d{0,2}$/.test(texto)) return null;
    normalizado = texto.replace(/\./g, "").replace(",", ".");
  } else if (/^\d+(?:\.\d{0,2})?$/.test(texto)) {
    normalizado = texto;
  } else if (/^\d{1,3}(?:\.\d{3})+$/.test(texto)) {
    normalizado = texto.replace(/\./g, "");
  } else {
    return null;
  }
  const centavos = Math.round(Number(normalizado) * 100);
  return Number.isSafeInteger(centavos) && centavos >= 0 ? centavos : null;
}

export function moedaParaEdicao(centavos: number | null): string {
  return centavos === null ? "" : (centavos / 100).toFixed(2).replace(".", ",");
}

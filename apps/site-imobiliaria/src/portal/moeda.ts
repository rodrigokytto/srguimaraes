/** Valores apresentados em reais; domínio e API permanecem em centavos inteiros. */
export function lerReais(entrada: string): number {
  const texto = entrada.trim().replace(/^R\$\s*/, "");
  let normalizado: string;
  if (/^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(texto)) normalizado = texto.replaceAll(".", "").replace(",", ".");
  else if (/^\d+(?:,\d{1,2})?$/.test(texto)) normalizado = texto.replace(",", ".");
  else if (/^\d+\.\d{1,2}$/.test(texto)) normalizado = texto;
  else throw new Error("Informe um valor em reais, como R$ 1.234,56.");
  const [inteiro, fracao = ""] = normalizado.split(".");
  const centavos = Number(inteiro) * 100 + Number(fracao.padEnd(2, "0"));
  if (!Number.isSafeInteger(centavos)) throw new Error("Valor em reais fora do limite.");
  return centavos;
}
export const formatarReais = (centavos: number) =>
  (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function lerDecimal(entrada: string): number {
  const texto = entrada.trim();
  if (!/^\d{1,12}(?:[,.]\d{1,2})?$/.test(texto)) {
    throw new Error("Informe um número com até duas casas decimais, como 10,75.");
  }
  return Number(texto.replace(",", "."));
}

export const formatarDecimal = (valor: number) =>
  valor.toLocaleString("pt-BR", { useGrouping: false, maximumFractionDigits: 2 });

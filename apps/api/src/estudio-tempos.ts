/** A mesma linha do tempo em 30 fps orienta player, legendas, análise e motor do servidor. */
export function cronogramaCenas(p: {
  duracao: number;
  edicao?: { acabamento?: "referencia" | "cinema" };
  cenas: readonly { ritmo?: "breve" | "equilibrado" | "destaque" }[];
}) {
  const pesos = p.cenas.map((c) =>
    p.edicao?.acabamento !== "cinema" ? 2 : c.ritmo === "breve" ? 1 : c.ritmo === "destaque" ? 3 : 2,
  );
  const total = pesos.reduce((a, b) => a + b, 0);
  const quadros = (p.duracao - 4) * 30;
  let acumulado = 0;
  return pesos.map((peso) => {
    const inicio = Math.round((quadros * acumulado) / total);
    acumulado += peso;
    const fim = Math.round((quadros * acumulado) / total);
    return { inicio: inicio / 30, fim: fim / 30, duracao: (fim - inicio) / 30 };
  });
}

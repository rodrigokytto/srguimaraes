/** Datas da construtora em texto AAAA-MM-DD, no fuso das obras (Mato Grosso). */
export function hojeCuiaba(agora: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Cuiaba",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(agora);
}

function partes(data: string): [number, number, number] {
  const [a, m, d] = data.split("-").map(Number);
  if (!a || !m || !d) throw new Error(`Data inválida: ${data}`);
  return [a, m, d];
}

const texto = (d: Date) => d.toISOString().slice(0, 10);

/** Soma meses mantendo o dia; quando o mês é mais curto, cai no último dia (31/01 + 1 mês = 28 ou 29/02). */
export function somarMeses(data: string, meses: number): string {
  const [a, m, d] = partes(data);
  const ultimoDia = new Date(Date.UTC(a, m - 1 + meses + 1, 0)).getUTCDate();
  return texto(new Date(Date.UTC(a, m - 1 + meses, Math.min(d, ultimoDia))));
}

export function somarDias(data: string, dias: number): string {
  const [a, m, d] = partes(data);
  return texto(new Date(Date.UTC(a, m - 1, d + dias)));
}

/** Dias de `de` até `ate` (positivo quando `ate` é depois). */
export function diasEntre(de: string, ate: string): number {
  const [a1, m1, d1] = partes(de);
  const [a2, m2, d2] = partes(ate);
  return Math.round((Date.UTC(a2, m2 - 1, d2) - Date.UTC(a1, m1 - 1, d1)) / 86_400_000);
}

/** Mês AAAA-MM de uma data AAAA-MM-DD. */
export const mesDe = (data: string) => data.slice(0, 7);

/** Soma meses a um mês AAAA-MM (negativo volta). */
export function somarMesesAoMes(mes: string, meses: number): string {
  return somarMeses(`${mes}-01`, meses).slice(0, 7);
}

/** Maior de duas datas AAAA-MM-DD (comparação de texto vale para esse formato). */
export const maiorData = (a: string, b: string) => (a > b ? a : b);

/** Menor de duas datas AAAA-MM-DD. */
export const menorData = (a: string, b: string) => (a < b ? a : b);

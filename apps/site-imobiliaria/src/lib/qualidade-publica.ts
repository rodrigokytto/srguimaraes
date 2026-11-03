/** Campos ausentes nunca significam isenção. O total exclui consumo, seguro e tarifas. */
export function custosPublicos(i: {
  precoAluguel?: number | null;
  valorCondominio?: number | null;
  iptuAnual?: number | null;
}) {
  const valido = (n: number | null | undefined): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0;
  const completo = valido(i.valorCondominio) && valido(i.iptuAnual);
  return {
    completo,
    mensal:
      completo && valido(i.precoAluguel) && i.precoAluguel > 0
        ? i.precoAluguel + i.valorCondominio! + i.iptuAnual! / 12
        : null,
  };
}

/** Apenas avisa: descrição livre não substitui cadastro, vistoria ou documento. */
export function conferirAreaDescricao(i: { areaConstruida?: number | null; descricao: string }) {
  const m = i.descricao.match(/(?:constru[çc][aã]o|[aá]rea\s+constru[ií]da)\s*[:=]?\s*([\d.,]+)\s*m[²2]/i);
  if (!m || !i.areaConstruida) return null;
  const n = m[1]!.includes(",") ? Number(m[1]!.replaceAll(".", "").replace(",", ".")) : Number(m[1]);
  return Number.isFinite(n) && n > 0 && Math.abs(n - i.areaConstruida) > 0.005
    ? {
        cadastrada: i.areaConstruida,
        descrita: n,
        arredondamento:
          (Number.isInteger(i.areaConstruida) && Math.round(n) === i.areaConstruida) ||
          (Number.isInteger(n) && Math.round(i.areaConstruida) === n),
      }
    : null;
}

export function coordenadaPublica(i: { latitude?: number | null; longitude?: number | null }): [number, number] | null {
  const { latitude: lat, longitude: lng } = i;
  return typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180 &&
    !(lat === 0 && lng === 0)
    ? [lat, lng]
    : null;
}

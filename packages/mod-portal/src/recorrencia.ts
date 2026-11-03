import { z } from "zod";

export const entradaMensalidades = z
  .object({
    contratoId: z.string().uuid(),
    revisaoContrato: z.number().int().positive(),
    competenciaInicial: z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/),
    quantidade: z.number().int().min(1).max(24),
    diaVencimento: z.number().int().min(1).max(31),
    valorCentavos: z.number().int().positive().max(1_000_000_000_000),
  })
  .strict();

/** Calendário informado pela equipe; sem proporcionalidade ou reajuste inferidos. */
export function parcelasMensais(entrada: z.input<typeof entradaMensalidades>) {
  const d = entradaMensalidades.parse(entrada);
  const [ano, mes] = d.competenciaInicial.split("-").map(Number) as [number, number];
  return Array.from({ length: d.quantidade }, (_, i) => {
    const ultimo = new Date(Date.UTC(ano, mes + i, 0));
    const competencia = ultimo.toISOString().slice(0, 7);
    return {
      competencia,
      vencimento: `${competencia}-${String(Math.min(d.diaVencimento, ultimo.getUTCDate())).padStart(2, "0")}`,
      valorCentavos: d.valorCentavos,
      chave: `locacao:${d.contratoId}:${competencia}`,
    };
  });
}

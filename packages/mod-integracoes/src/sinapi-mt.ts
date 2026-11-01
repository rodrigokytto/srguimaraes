import { z } from "zod";

export const FONTE_SINAPI_MT =
  "https://servicodados.ibge.gov.br/api/v3/agregados/2296/periodos/-12/variaveis/48%7C2119%7C2120%7C1196%7C1198?localidades=N3%5B51%5D";
const ids = ["48", "2119", "2120", "1196", "1198"];
export function interpretarSinapiMt(bruto: unknown, agora: Date) {
  const dados = z
    .array(
      z.object({
        id: z.string(),
        variavel: z.string().min(1).max(200),
        unidade: z.string(),
        resultados: z
          .array(
            z.object({
              series: z
                .array(
                  z.object({
                    localidade: z.object({ id: z.literal("51"), nivel: z.object({ id: z.literal("N3") }) }),
                    serie: z.record(z.string().regex(/^\d{4}(0[1-9]|1[0-2])$/), z.string()),
                  }),
                )
                .length(1),
            }),
          )
          .length(1),
      }),
    )
    .length(5)
    .parse(bruto);
  if (new Set(dados.map((d) => d.id)).size !== 5 || dados.some((d) => !ids.includes(d.id)))
    throw Error("Variáveis SINAPI incompatíveis.");
  const corte = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Cuiaba", year: "numeric", month: "2-digit" })
    .format(agora)
    .replace(/\D/g, "");
  const periodos = Object.keys(dados[0]!.resultados[0]!.series[0]!.serie).sort();
  if (!periodos.length || periodos.length > 12 || periodos.some((p) => p > corte))
    throw Error("Competência SINAPI inválida.");
  for (const d of dados) {
    if (d.unidade !== (["48", "2119", "2120"].includes(d.id) ? "Reais" : "%")) throw Error("Unidade SINAPI inválida.");
    if (JSON.stringify(Object.keys(d.resultados[0]!.series[0]!.serie).sort()) !== JSON.stringify(periodos))
      throw Error("Competências SINAPI divergentes.");
  }
  const valor = (id: string, periodo: string) => {
    const texto = dados.find((d) => d.id === id)!.resultados[0]!.series[0]!.serie[periodo]!;
    if (!/^-?\d+(?:\.\d+)?$/.test(texto)) throw Error("Valor SINAPI ausente ou suprimido.");
    const n = Number(texto),
      custo = ["48", "2119", "2120"].includes(id);
    if (!Number.isFinite(n) || (custo ? n <= 0 || n > 100000 : Math.abs(n) > 100))
      throw Error("Valor SINAPI inválido.");
    return n;
  };
  return periodos.map((periodo) => {
    const custoM2 = valor("48", periodo),
      materialM2 = valor("2119", periodo),
      maoObraM2 = valor("2120", periodo);
    if (Math.abs(custoM2 - materialM2 - maoObraM2) > 0.03) throw Error("Componentes SINAPI inconsistentes.");
    return {
      periodo,
      custoM2,
      materialM2,
      maoObraM2,
      variacaoMes: valor("1196", periodo),
      variacao12Meses: valor("1198", periodo),
    };
  });
}

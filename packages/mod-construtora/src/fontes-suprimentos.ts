import { z } from "zod";
export const fonteSuprimentos = z.enum(["suprimentos_catalogo", "suprimentos_precos"]);
export type FonteSuprimentos = z.infer<typeof fonteSuprimentos>;
const registro = z
  .object({
    id: z.string().min(1).max(120),
    codigo: z.number().int().positive(),
    descricao: z.string().max(1200),
    natureza: z.enum(["catalogo_tecnico", "contrato_publico"]),
    url: z.url().startsWith("https://dadosabertos.compras.gov.br/"),
    valorCentavos: z.number().int().positive().max(100_000_000_000).optional(),
    valorOriginalReais: z.number().positive().max(1_000_000_000).optional(),
    unidade: z.string().max(160).optional(),
    marca: z.string().max(160).optional(),
    dataFato: z.string().max(10).optional(),
    uf: z.string().length(2).optional(),
    municipio: z.string().max(120).optional(),
  })
  .strict();
export const resultadoFonteSuprimentos = z
  .object({
    fonte: fonteSuprimentos,
    coletadoEm: z.iso.datetime(),
    registros: z.array(registro).max(5000),
    cobertura: z
      .object({
        descricao: z.string().max(1000),
        parcial: z.boolean(),
        paginas: z.number().int().nonnegative().max(30),
        totalInformado: z.number().int().nonnegative(),
        rejeitados: z.number().int().nonnegative(),
      })
      .strict(),
  })
  .strict();
export type ColetaFonteSuprimentos = z.infer<typeof resultadoFonteSuprimentos>;

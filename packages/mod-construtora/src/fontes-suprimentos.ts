import { z } from "zod";

const fonteSuprimentos = z.enum([
  "suprimentos_catalogo",
  "suprimentos_precos",
  "suprimentos_hiperliga",
  "suprimentos_telhanorte",
  "suprimentos_mercadolivre",
]);
export type FonteSuprimentos = z.infer<typeof fonteSuprimentos>;
const registro = z
  .object({
    id: z.string().min(1).max(120),
    codigo: z.number().int().positive(),
    descricao: z.string().max(1200),
    natureza: z.enum(["catalogo_tecnico", "contrato_publico", "preco_anunciado"]),
    url: z.url().refine((v) => {
      const u = new URL(v);
      return (
        u.protocol === "https:" &&
        !u.username &&
        !u.password &&
        [
          "dadosabertos.compras.gov.br",
          "loja.hiperliga.com.br",
          "www.telhanorte.com.br",
          "produto.mercadolivre.com.br",
          "www.mercadolivre.com.br",
        ].includes(u.hostname) &&
        !u.port
      );
    }),
    sku: z.string().max(120).optional(),
    disponibilidade: z.enum(["anunciada", "indisponivel"]).optional(),
    cep: z
      .string()
      .regex(/^\d{8}$/)
      .optional(),
    freteEstimadoCentavos: z.number().int().nonnegative().max(100_000_000_000).optional(),
    quantidadeFrete: z.literal(1).optional(),
    entregaEstimada: z.iso.datetime({ offset: true }).optional(),
    precoAnteriorCentavos: z.number().int().positive().optional(),
    variacaoCentavos: z.number().int().optional(),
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

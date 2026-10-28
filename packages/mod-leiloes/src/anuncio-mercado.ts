import { z } from "zod";

/** Anúncio público do radar regional: o contrato que toda fonte entrega. */
export const anuncioMercado = z
  .object({
    id: z.string().min(1).max(160),
    fonte: z.string().regex(/^[a-z][a-z0-9_-]{1,40}$/),
    referencia: z.string().min(1).max(120),
    titulo: z.string().trim().min(3).max(160),
    url: z
      .string()
      .url()
      .max(1000)
      .refine((s) => {
        const u = new URL(s);
        const identificadorCaixa =
          u.hostname === "venda-imoveis.caixa.gov.br" &&
          !u.port &&
          u.pathname === "/sistema/detalhe-imovel.asp" &&
          /^\?hdnimovel=\d{1,30}$/.test(u.search);
        return u.protocol === "https:" && !u.username && !u.password && (!u.search || identificadorCaixa) && !u.hash;
      }, "Use link HTTPS público, sem credencial ou rastreamento."),
    cidade: z.string().min(2).max(100),
    uf: z.literal("MT"),
    bairro: z.string().trim().max(100),
    tipo: z.enum(["casa", "apartamento", "terreno", "rural", "comercial", "galpao", "outro"]),
    operacao: z.enum(["venda", "locacao", "leilao"]),
    preco: z.number().positive().max(10_000_000_000),
    area: z.number().positive().max(100_000_000).nullable(),
    baseArea: z.enum(["construida", "privativa", "terreno"]).nullable(),
    observadoEm: z.string().datetime(),
    // Especificações opcionais: só o que a fonte mostra publicamente (anúncios antigos não têm).
    quartos: z.number().int().min(0).max(50).nullable().optional(),
    suites: z.number().int().min(0).max(50).nullable().optional(),
    banheiros: z.number().int().min(0).max(50).nullable().optional(),
    vagas: z.number().int().min(0).max(100).nullable().optional(),
    condominioMensal: z.number().nonnegative().max(1_000_000).nullable().optional(),
    iptuAnual: z.number().nonnegative().max(10_000_000).nullable().optional(),
    /** Desde quando está anunciado, quando a própria fonte informa (o acervo informa a publicação). */
    anunciadoDesde: z.string().datetime().nullable().optional(),
    /** Somente coordenada divulgada no anúncio; casas decimais não comprovam precisão ou endereço. */
    localizacao: z
      .object({
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180),
        precisao: z.enum(["nao_confirmada", "aproximada"]),
      })
      .strict()
      .optional(),
    /** Empresa concorrente que publicou (nome comercial, nunca pessoa): captura assistida. */
    concorrente: z.string().trim().min(2).max(80).optional(),
  })
  .strict();
export type AnuncioMercado = z.infer<typeof anuncioMercado>;

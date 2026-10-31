import { readFileSync } from "node:fs";
import { z } from "zod";

/** Arquivo histórico de observações externas. Nunca converte ofertas em imóveis do portfólio. */
export function ofertasMercado() {
  const arquivo = esquemaOfertasMercado.parse(
    JSON.parse(readFileSync(new URL("../dados/ofertas-mercado.json", import.meta.url), "utf8")),
  );
  if (arquivo.total !== arquivo.imoveis.length) throw new Error("Quantidade de ofertas divergente do arquivo.");
  const codigos = new Set(arquivo.imoveis.map((i) => i.codigo));
  const urls = new Set(arquivo.imoveis.map((i) => i.urlOrigem));
  if (codigos.size !== arquivo.total || urls.size !== arquivo.total) throw new Error("Oferta repetida no arquivo.");
  return arquivo;
}
const esquemaOfertasMercado = z.object({
  coletadoEm: z.string().datetime(),
  total: z.number().int().nonnegative(),
  imoveis: z.array(
    z.object({
      codigo: z.string().regex(/^MERC-[0-9]+$/),
      urlOrigem: z
        .string()
        .url()
        .refine((s) => {
          const u = new URL(s);
          return (
            u.protocol === "https:" &&
            u.hostname === "www.vivareal.com.br" &&
            !u.search &&
            !u.hash &&
            !u.username &&
            !u.password &&
            !u.port
          );
        }),
      dados: z.object({
        tipo: z.string(),
        titulo: z.string(),
        cidade: z.string(),
        uf: z.literal("MT"),
        precoVenda: z.number().positive(),
        areaUtil: z.number().positive(),
      }),
    }),
  ),
});

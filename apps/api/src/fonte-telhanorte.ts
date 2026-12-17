import type { ColetaFonteSuprimentos } from "@plataforma/mod-construtora";
import { ErroColetaAdiada } from "@plataforma/mod-integracoes";
import { z } from "zod";
import { requisitarHttpsPublico } from "./https-publico.ts";
import { permiteRobo } from "./robots-publicos.ts";

const BASE = "https://www.telhanorte.com.br";
const caminho = "/api/catalog_system/pub/products/search";
const oferta = z.object({
  sellerId: z.string().regex(/^[\w-]{1,80}$/),
  commertialOffer: z.object({ Price: z.number().nonnegative().max(1_000_000_000), IsAvailable: z.boolean() }),
});
const produto = z.object({
  productId: z.string().regex(/^\d{1,12}$/),
  productName: z.string().min(3).max(1200),
  brand: z.string().max(160),
  link: z.url().refine((v) => {
    const u = new URL(v);
    return u.origin === BASE && !u.username && !u.password && !u.search && !u.hash && u.pathname.endsWith("/p");
  }),
  items: z
    .array(
      z.object({
        itemId: z.string().regex(/^\d{1,12}$/),
        measurementUnit: z.string().min(1).max(20),
        unitMultiplier: z.number().positive().max(1_000_000),
        sellers: z.array(oferta).max(100),
      }),
    )
    .max(100),
});
const limpar = (s: string) =>
  s
    .replace(/<[^>]*>/g, " ")
    .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, "[contato removido]")
    .replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, "[documento removido]")
    .replace(/(?:\+55\s*)?\(?\d{2}\)?[\s.-]*\d{4,5}[\s.-]*\d{4}\b/g, "[contato removido]")
    .replace(/\s+/g, " ")
    .trim();
async function ler(url: string, buscar: typeof fetch) {
  const r = await buscar(url, {
    method: "GET",
    redirect: "error",
    signal: AbortSignal.timeout(15_000),
    headers: { accept: "application/json", "user-agent": "GuimaraesRadar/1.0 (+https://guimaraes.kytto.com.br)" },
  });
  if (r.status === 429) {
    const n = r.headers.get("retry-after"),
      agora = Date.now();
    const data = n && /^\d+$/.test(n) ? agora + Number(n) * 1000 : n ? Date.parse(n) : NaN;
    const fim = Number.isFinite(new Date(data).getTime()) && data > agora ? data : agora + 3_600_000;
    throw new ErroColetaAdiada(new Date(fim).toISOString());
  }
  if (!r.ok) throw Error(`Catálogo Telhanorte indisponível (HTTP ${r.status}); retrato anterior preservado.`);
  if (!r.body || Number(r.headers.get("content-length") ?? 0) > 1_500_000) throw Error("Catálogo excede o limite.");
  const leitor = r.body.getReader(),
    partes: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const p = await leitor.read();
    if (p.done) break;
    total += p.value.length;
    if (total > 1_500_000) {
      await leitor.cancel();
      throw Error("Catálogo excede o limite.");
    }
    partes.push(p.value);
  }
  return Buffer.concat(partes).toString("utf8");
}
/** Catálogo brasileiro público: sem checkout, preço personalizado ou promessa de entrega. */
export async function coletarTelhanorte(
  buscar: typeof fetch = requisitarHttpsPublico,
): Promise<ColetaFonteSuprimentos> {
  const robots = await ler(`${BASE}/robots.txt`, buscar);
  const registros = new Map<string, ColetaFonteSuprimentos["registros"][number]>();
  let rejeitados = 0,
    totalInformado = 0;
  for (const termo of ["cimento", "argamassa", "vergalhao"]) {
    const consulta = `${caminho}?ft=${termo}&_from=0&_to=9`;
    if (!permiteRobo(robots, consulta)) throw Error("Coleta Telhanorte impedida pelo robots da fonte.");
    const itens = z
      .array(z.unknown())
      .max(10)
      .parse(JSON.parse(await ler(`${BASE}${consulta}`, buscar)));
    totalInformado += itens.length;
    for (const bruto of itens) {
      const v = produto.safeParse(bruto);
      if (!v.success) {
        rejeitados++;
        continue;
      }
      for (const sku of v.data.items)
        for (const vendedor of sku.sellers) {
          const o = vendedor.commertialOffer,
            c = Math.round(o.Price * 100);
          if (!Number.isSafeInteger(c) || c <= 0 || Math.abs(c / 100 - o.Price) > 0.000001) {
            rejeitados++;
            continue;
          }
          const id = `telhanorte:${sku.itemId}:${vendedor.sellerId}`;
          if (!registros.has(id) && registros.size >= 5000)
            throw Error("Catálogo excede o limite de ofertas; retrato anterior preservado.");
          registros.set(id, {
            id,
            codigo: Number(v.data.productId),
            descricao: limpar(v.data.productName),
            sku: `${sku.itemId}:${vendedor.sellerId}`,
            marca: limpar(v.data.brand),
            natureza: "preco_anunciado",
            url: v.data.link,
            valorCentavos: c,
            valorOriginalReais: o.Price,
            unidade: `${sku.unitMultiplier} ${sku.measurementUnit} por SKU; conferir embalagem e variação`,
            disponibilidade: o.IsAvailable ? "anunciada" : "indisponivel",
          });
        }
    }
  }
  if (!registros.size) throw Error("Catálogo sem preços elegíveis; retrato anterior preservado.");
  return {
    fonte: "suprimentos_telhanorte",
    coletadoEm: new Date().toISOString(),
    registros: [...registros.values()],
    cobertura: {
      descricao:
        "Amostra do catálogo público brasileiro Telhanorte: até dez produtos por termo (cimento, argamassa e vergalhão), por SKU e vendedor. Preço anunciado em reais, sem condição personalizada, estoque exato ou entrega em TGA. Checkout não consultado; frete e prazo desconhecidos.",
      parcial: true,
      paginas: 3,
      totalInformado,
      rejeitados,
    },
  };
}

/**
 * Cliente da API de vendedor do Mercado Livre (pedidos, anúncios e estoque).
 *
 * - O token vem sempre de `token()` (a conexão OAuth da empresa, que renova sozinha); nunca é guardado aqui.
 * - Erros saem em categorias controladas (`ErroApiMercadoLivre.motivo`), sem corpo bruto do provedor.
 * - Dados do comprador não são guardados: só uma referência opaca (hash) para agrupar pedidos.
 */
import { createHash } from "node:crypto";
import { z } from "zod";
import { requisitarHttpsPublico } from "./https-publico.ts";

export const API_MERCADO_LIVRE = "https://api.mercadolibre.com";

export type MotivoApiMercadoLivre =
  | "token"
  | "permissao"
  | "limite"
  | "nao_encontrado"
  | "provedor"
  | "rede"
  | "resposta"
  | "recusado";

export class ErroApiMercadoLivre extends Error {
  readonly motivo: MotivoApiMercadoLivre;
  readonly statusHttp?: number;
  constructor(motivo: MotivoApiMercadoLivre, statusHttp?: number) {
    super(
      {
        token: "O Mercado Livre recusou o token da conta. Reconecte a conta da empresa.",
        permissao: "A conta conectada não tem permissão para este recurso.",
        limite: "Limite de requisições do Mercado Livre atingido. Tente mais tarde.",
        nao_encontrado: "Recurso não encontrado no Mercado Livre.",
        provedor: "O Mercado Livre não respondeu como esperado.",
        rede: "Falha de rede ao falar com o Mercado Livre.",
        resposta: "Resposta do Mercado Livre em formato inesperado.",
        recusado: "O Mercado Livre recusou a alteração.",
      }[motivo],
    );
    this.motivo = motivo;
    this.statusHttp = statusHttp;
  }
}

const centavos = (v: number) => Math.round(v * 100);
const id = z.union([z.string().regex(/^\d{1,20}$/), z.number().int().nonnegative()]).transform(String);

const itemPedido = z.object({
  item: z.object({
    id: z.string().regex(/^MLB\d{1,15}$/),
    title: z.string().max(400).default(""),
    seller_sku: z.string().max(120).nullish(),
    seller_custom_field: z.string().max(120).nullish(),
    variation_id: id.nullish(),
  }),
  quantity: z.number().int().positive(),
  unit_price: z.number().nonnegative(),
  sale_fee: z.number().nonnegative().nullish(),
});
const pedidoBruto = z.object({
  id,
  status: z.string().max(40),
  date_created: z.string().max(40),
  date_closed: z.string().max(40).nullish(),
  last_updated: z.string().max(40).nullish(),
  total_amount: z.number().nonnegative(),
  paid_amount: z.number().nonnegative().nullish(),
  currency_id: z.string().max(5).default("BRL"),
  pack_id: id.nullish(),
  order_items: z.array(itemPedido).max(200),
  buyer: z.object({ id }).partial().nullish(),
});

export type SituacaoPedidoMl = "pendente" | "paga" | "cancelada";
export interface PedidoMl {
  id: string;
  status: string;
  situacao: SituacaoPedidoMl;
  criadoEm: string;
  fechadoEm: string | null;
  atualizadoEm: string | null;
  totalCentavos: number;
  pagoCentavos: number;
  taxaCentavos: number;
  moeda: string;
  packId: string | null;
  compradorRef: string | null;
  itens: {
    anuncioId: string;
    variacaoId: string | null;
    sku: string | null;
    titulo: string;
    quantidade: number;
    precoUnitarioCentavos: number;
  }[];
}

/** paid → paga; cancelled/invalid → cancelada; o resto (payment_required, confirmed…) segue pendente. */
export function situacaoPedido(status: string): SituacaoPedidoMl {
  if (status === "paid" || status === "partially_refunded") return "paga";
  if (status === "cancelled" || status === "invalid") return "cancelada";
  return "pendente";
}

function normalizarPedido(p: z.infer<typeof pedidoBruto>): PedidoMl {
  return {
    id: p.id,
    status: p.status,
    situacao: situacaoPedido(p.status),
    criadoEm: p.date_created,
    fechadoEm: p.date_closed ?? null,
    atualizadoEm: p.last_updated ?? null,
    totalCentavos: centavos(p.total_amount),
    pagoCentavos: centavos(p.paid_amount ?? 0),
    taxaCentavos: p.order_items.reduce((s, i) => s + centavos((i.sale_fee ?? 0) * i.quantity), 0),
    moeda: p.currency_id,
    packId: p.pack_id ?? null,
    compradorRef: p.buyer?.id
      ? createHash("sha256").update(`ml-comprador:${p.buyer.id}`).digest("hex").slice(0, 16)
      : null,
    itens: p.order_items.map((i) => ({
      anuncioId: i.item.id,
      variacaoId: i.item.variation_id ?? null,
      sku: i.item.seller_sku || i.item.seller_custom_field || null,
      titulo: i.item.title.slice(0, 200),
      quantidade: i.quantity,
      precoUnitarioCentavos: centavos(i.unit_price),
    })),
  };
}

const anuncioBruto = z.object({
  id: z.string().regex(/^MLB\d{1,15}$/),
  title: z.string().max(400).default(""),
  price: z.number().nonnegative().nullish(),
  available_quantity: z.number().int().nonnegative().nullish(),
  status: z.string().max(40).default("desconhecido"),
  seller_custom_field: z.string().max(120).nullish(),
  attributes: z
    .array(z.object({ id: z.string().max(80), value_name: z.string().max(200).nullish() }))
    .max(500)
    .nullish(),
  variations: z.array(z.unknown()).max(500).nullish(),
});
export interface AnuncioMl {
  id: string;
  titulo: string;
  precoCentavos: number | null;
  estoque: number | null;
  status: string;
  sku: string | null;
  temVariacoes: boolean;
}
function normalizarAnuncio(a: z.infer<typeof anuncioBruto>): AnuncioMl {
  const skuAtributo = a.attributes?.find((x) => x.id === "SELLER_SKU")?.value_name;
  return {
    id: a.id,
    titulo: a.title.slice(0, 200),
    precoCentavos: a.price == null ? null : centavos(a.price),
    estoque: a.available_quantity ?? null,
    status: a.status,
    sku: a.seller_custom_field || skuAtributo || null,
    temVariacoes: (a.variations?.length ?? 0) > 0,
  };
}

const paginaPedidos = z.object({
  results: z.array(z.unknown()).max(100),
  paging: z.object({ total: z.number().int().nonnegative(), offset: z.number().int(), limit: z.number().int() }),
});
const paginaAnuncios = z.object({
  results: z.array(z.string().regex(/^MLB\d{1,15}$/)).max(100),
  paging: z.object({ total: z.number().int().nonnegative(), offset: z.number().int(), limit: z.number().int() }),
});
const perguntaBruta = z.object({
  id,
  item_id: z.string().regex(/^MLB\d{1,15}$/),
  status: z.string().max(40),
  date_created: z.string().max(40).nullish(),
});
const multiget = z.array(z.object({ code: z.number().int(), body: z.unknown() })).max(20);

/** A busca por offset do Mercado Livre não passa de 1.000 resultados; além disso o resultado sai marcado truncado. */
const LIMITE_OFFSET = 1000;

export interface ConfigClienteVendedorMl {
  token: () => Promise<string>;
  requisitar?: typeof fetch;
  base?: string;
  tamanhoPagina?: number;
}

export function criarClienteVendedorMl(c: ConfigClienteVendedorMl) {
  const base = c.base ?? API_MERCADO_LIVRE;
  const limite = Math.min(50, Math.max(1, c.tamanhoPagina ?? 50));
  const http = c.requisitar ?? requisitarHttpsPublico;

  async function chamar(caminho: string, opcoes: { metodo?: "GET" | "PUT"; corpo?: unknown } = {}): Promise<unknown> {
    const token = await c.token();
    let r: Response;
    try {
      r = await http(`${base}${caminho}`, {
        method: opcoes.metodo ?? "GET",
        headers: {
          authorization: `Bearer ${token}`,
          accept: "application/json",
          ...(opcoes.corpo ? { "content-type": "application/json" } : {}),
        },
        body: opcoes.corpo ? JSON.stringify(opcoes.corpo) : undefined,
        signal: AbortSignal.timeout(20_000),
        redirect: "error",
      });
    } catch {
      throw new ErroApiMercadoLivre("rede");
    }
    if (r.status === 401) throw new ErroApiMercadoLivre("token", 401);
    if (r.status === 403) throw new ErroApiMercadoLivre("permissao", 403);
    if (r.status === 404) throw new ErroApiMercadoLivre("nao_encontrado", 404);
    if (r.status === 429) throw new ErroApiMercadoLivre("limite", 429);
    if (r.status === 400 || r.status === 422) throw new ErroApiMercadoLivre("recusado", r.status);
    if (!r.ok) throw new ErroApiMercadoLivre("provedor", r.status);
    const texto = await r.text().catch(() => {
      throw new ErroApiMercadoLivre("rede");
    });
    if (texto.length > 2_000_000) throw new ErroApiMercadoLivre("resposta");
    try {
      return JSON.parse(texto);
    } catch {
      throw new ErroApiMercadoLivre("resposta");
    }
  }
  const validar = <T>(esquema: z.ZodType<T>, dado: unknown): T => {
    const r = esquema.safeParse(dado);
    if (!r.success) throw new ErroApiMercadoLivre("resposta");
    return r.data;
  };

  return {
    /** Pedidos do vendedor, mais recentes primeiro, página a página (offset/limit), desde uma data opcional. */
    async pedidos(vendedor: string, opcoes: { desde?: string } = {}) {
      const pedidos: PedidoMl[] = [];
      let offset = 0,
        total = 0;
      for (;;) {
        const q = new URLSearchParams({
          seller: validar(id, vendedor),
          sort: "date_desc",
          offset: String(offset),
          limit: String(limite),
        });
        if (opcoes.desde) q.set("order.date_last_updated.from", opcoes.desde);
        const pagina = validar(paginaPedidos, await chamar(`/orders/search?${q}`));
        total = pagina.paging.total;
        for (const bruto of pagina.results) pedidos.push(normalizarPedido(validar(pedidoBruto, bruto)));
        offset += pagina.results.length;
        if (!pagina.results.length || offset >= total || offset >= LIMITE_OFFSET) break;
      }
      return { pedidos, total, truncado: total > offset };
    },
    async pedido(pedidoId: string) {
      return normalizarPedido(validar(pedidoBruto, await chamar(`/orders/${validar(id, pedidoId)}`)));
    },
    /** Anúncios do vendedor: ids paginados e detalhes em lotes de 20 (multiget). */
    async anuncios(vendedor: string) {
      const ids: string[] = [];
      let offset = 0,
        total = 0;
      for (;;) {
        const q = new URLSearchParams({ offset: String(offset), limit: String(limite) });
        const pagina = validar(paginaAnuncios, await chamar(`/users/${validar(id, vendedor)}/items/search?${q}`));
        total = pagina.paging.total;
        ids.push(...pagina.results);
        offset += pagina.results.length;
        if (!pagina.results.length || offset >= total || offset >= LIMITE_OFFSET) break;
      }
      const anuncios: AnuncioMl[] = [];
      for (let i = 0; i < ids.length; i += 20) {
        const lote = ids.slice(i, i + 20);
        const respostas = validar(multiget, await chamar(`/items?ids=${lote.join(",")}`));
        for (const r of respostas) if (r.code === 200) anuncios.push(normalizarAnuncio(validar(anuncioBruto, r.body)));
      }
      return { anuncios, total, truncado: total > offset };
    },
    async anuncio(anuncioId: string) {
      if (!/^MLB\d{1,15}$/.test(anuncioId)) throw new ErroApiMercadoLivre("resposta");
      return normalizarAnuncio(validar(anuncioBruto, await chamar(`/items/${anuncioId}`)));
    },
    /** Pergunta de comprador: guarda só id, anúncio e situação (o texto livre pode trazer dado pessoal). */
    async pergunta(perguntaId: string) {
      const p = validar(perguntaBruta, await chamar(`/questions/${validar(id, perguntaId)}`));
      return { id: p.id, anuncioId: p.item_id, status: p.status, criadaEm: p.date_created ?? null };
    },
    /** Atualiza estoque e/ou preço de anúncio sem variações. */
    async atualizarAnuncio(anuncioId: string, mudanca: { estoque?: number; precoCentavos?: number }) {
      if (!/^MLB\d{1,15}$/.test(anuncioId)) throw new ErroApiMercadoLivre("resposta");
      const corpo: Record<string, number> = {};
      if (mudanca.estoque !== undefined) corpo.available_quantity = Math.max(0, Math.floor(mudanca.estoque));
      if (mudanca.precoCentavos !== undefined) corpo.price = mudanca.precoCentavos / 100;
      if (!Object.keys(corpo).length) return;
      await chamar(`/items/${anuncioId}`, { metodo: "PUT", corpo });
    },
  };
}
export type ClienteVendedorMl = ReturnType<typeof criarClienteVendedorMl>;

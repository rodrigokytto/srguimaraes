/**
 * Mercado Livre falso, só para testes: OAuth (troca e renovação), pedidos, anúncios, perguntas e atualização.
 * Cada token pertence a uma conta de vendedor; recurso de outra conta responde 403, token desconhecido 401.
 */
export interface PedidoFalso {
  id: number;
  status: string;
  date_created: string;
  date_closed?: string;
  last_updated?: string;
  total_amount: number;
  paid_amount?: number;
  currency_id: string;
  order_items: {
    item: { id: string; title: string; seller_sku?: string | null; variation_id?: number | null };
    quantity: number;
    unit_price: number;
    sale_fee?: number;
  }[];
  buyer: { id: number };
}
export interface AnuncioFalso {
  id: string;
  title: string;
  price: number;
  available_quantity: number;
  status: string;
  seller_custom_field?: string | null;
  variations?: unknown[];
}

const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { "content-type": "application/json" } });

export function criarMercadoLivreFalso() {
  const tokens = new Map<string, number>();
  const renovacoes = new Map<string, number>();
  const pedidos = new Map<number, PedidoFalso[]>();
  const anuncios = new Map<number, AnuncioFalso[]>();
  const perguntas = new Map<number, { id: number; item_id: string; status: string; seller_id: number }>();
  const chamadas: { metodo: string; caminho: string; token: string | null; corpo?: unknown }[] = [];
  let forcado: { status: number; vezes: number; caminho?: RegExp } | null = null;
  let emitidos = 0;
  const expiraEm = { segundos: 21600 };

  const emitir = (vendedor: number) => {
    emitidos++;
    const access = `acesso-falso-${vendedor}-${emitidos}`,
      refresh = `renovacao-falsa-${vendedor}-${emitidos}`;
    tokens.set(access, vendedor);
    renovacoes.set(refresh, vendedor);
    return {
      access_token: access,
      refresh_token: refresh,
      expires_in: expiraEm.segundos,
      user_id: vendedor,
      scope: "offline_access read write",
    };
  };
  const dono = (anuncioId: string) => [...anuncios].find(([, l]) => l.some((a) => a.id === anuncioId))?.[0];

  const requisitar = (async (entrada: Parameters<typeof fetch>[0], init: RequestInit = {}) => {
    const url = new URL(String(entrada));
    const metodo = init.method ?? "GET";
    const auth = new Headers(init.headers).get("authorization");
    const token = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
    const corpo = typeof init.body === "string" && init.body.startsWith("{") ? JSON.parse(init.body) : init.body;
    chamadas.push({ metodo, caminho: `${url.pathname}${url.search}`, token, corpo });
    if (forcado && forcado.vezes > 0 && (!forcado.caminho || forcado.caminho.test(url.pathname))) {
      forcado.vezes--;
      return json({ error: "forcado" }, forcado.status);
    }
    if (url.pathname === "/oauth/token") {
      const p = new URLSearchParams(String(init.body));
      if (p.get("grant_type") === "authorization_code") {
        const m = /^codigo-(\d+)$/.exec(p.get("code") ?? "");
        if (!m || !p.get("code_verifier")) return json({ error: "invalid_grant" }, 400);
        return json(emitir(Number(m[1])));
      }
      const vendedor = renovacoes.get(p.get("refresh_token") ?? "");
      if (!vendedor) return json({ error: "invalid_grant" }, 400);
      renovacoes.delete(p.get("refresh_token")!);
      return json(emitir(vendedor));
    }
    const vendedor = token ? tokens.get(token) : undefined;
    if (!vendedor) return json({ message: "invalid access token" }, 401);
    if (url.pathname === "/orders/search") {
      if (Number(url.searchParams.get("seller")) !== vendedor) return json({ message: "forbidden" }, 403);
      const desde = url.searchParams.get("order.date_last_updated.from");
      const lista = (pedidos.get(vendedor) ?? [])
        .filter((p) => !desde || (p.last_updated ?? p.date_created) >= desde)
        .sort((a, b) => b.date_created.localeCompare(a.date_created));
      const offset = Number(url.searchParams.get("offset") ?? 0),
        limite = Number(url.searchParams.get("limit") ?? 50);
      return json({
        results: lista.slice(offset, offset + limite),
        paging: { total: lista.length, offset, limit: limite },
      });
    }
    const pedido = /^\/orders\/(\d+)$/.exec(url.pathname);
    if (pedido) {
      const achado = [...pedidos].find(([, l]) => l.some((p) => p.id === Number(pedido[1])));
      if (!achado) return json({ message: "not found" }, 404);
      if (achado[0] !== vendedor) return json({ message: "forbidden" }, 403);
      return json(achado[1].find((p) => p.id === Number(pedido[1])));
    }
    const busca = /^\/users\/(\d+)\/items\/search$/.exec(url.pathname);
    if (busca) {
      if (Number(busca[1]) !== vendedor) return json({ message: "forbidden" }, 403);
      const ids = (anuncios.get(vendedor) ?? []).map((a) => a.id);
      const offset = Number(url.searchParams.get("offset") ?? 0),
        limite = Number(url.searchParams.get("limit") ?? 50);
      return json({
        results: ids.slice(offset, offset + limite),
        paging: { total: ids.length, offset, limit: limite },
      });
    }
    if (url.pathname === "/items" && metodo === "GET") {
      const ids = (url.searchParams.get("ids") ?? "").split(",");
      return json(
        ids.map((i) => {
          const a = (anuncios.get(vendedor) ?? []).find((x) => x.id === i);
          return a ? { code: 200, body: a } : { code: 404, body: { message: "not found" } };
        }),
      );
    }
    const item = /^\/items\/(MLB\d+)$/.exec(url.pathname);
    if (item) {
      const d = dono(item[1]!);
      if (d === undefined) return json({ message: "not found" }, 404);
      if (d !== vendedor) return json({ message: "forbidden" }, 403);
      const a = anuncios.get(d)!.find((x) => x.id === item[1])!;
      if (metodo === "PUT") {
        const c = corpo as { available_quantity?: number; price?: number };
        if (c.available_quantity !== undefined) a.available_quantity = c.available_quantity;
        if (c.price !== undefined) a.price = c.price;
      }
      return json(a);
    }
    const pergunta = /^\/questions\/(\d+)$/.exec(url.pathname);
    if (pergunta) {
      const q = perguntas.get(Number(pergunta[1]));
      if (!q) return json({ message: "not found" }, 404);
      if (q.seller_id !== vendedor) return json({ message: "forbidden" }, 403);
      return json({
        ...q,
        text: "texto-livre-que-nao-deve-ser-guardado",
        date_created: "2026-11-20T10:00:00.000-04:00",
      });
    }
    return json({ message: "rota falsa inexistente" }, 404);
  }) as typeof fetch;

  return {
    requisitar,
    chamadas,
    expiraEm,
    pedidos,
    anuncios,
    perguntas,
    forcar(status: number, vezes = 1, caminho?: RegExp) {
      forcado = { status, vezes, caminho };
    },
    revogarTodos() {
      tokens.clear();
      renovacoes.clear();
    },
  };
}

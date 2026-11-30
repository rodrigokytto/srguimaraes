import { fakerPT_BR as faker } from "@faker-js/faker";
import { describe, expect, it } from "vitest";
import { criarClienteVendedorMl, ErroApiMercadoLivre, situacaoPedido } from "./mercadolivre-vendedor-cliente.ts";
import { criarMercadoLivreFalso, type PedidoFalso } from "./mercadolivre-vendedor-falso.ts";

const VENDEDOR = 7001;
function pedido(n: number, status = "paid"): PedidoFalso {
  return {
    id: 2000000000 + n,
    status,
    date_created: `2026-11-${String((n % 28) + 1).padStart(2, "0")}T10:00:00.000-04:00`,
    total_amount: 100 + n,
    paid_amount: 100 + n,
    currency_id: "BRL",
    order_items: [
      {
        item: { id: `MLB${1000 + n}`, title: faker.commerce.productName(), seller_sku: `SKU-${n}` },
        quantity: 1,
        unit_price: 100 + n,
        sale_fee: 12.5,
      },
    ],
    buyer: { id: faker.number.int({ min: 1000, max: 999999 }) },
  };
}
function montar() {
  const ml = criarMercadoLivreFalso();
  const tokenInicial = (async () => {
    const r = await ml.requisitar("https://api.mercadolibre.com/oauth/token", {
      method: "POST",
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code: `codigo-${VENDEDOR}`,
        code_verifier: "v",
      }).toString(),
    });
    return ((await r.json()) as { access_token: string }).access_token;
  })();
  const cliente = criarClienteVendedorMl({ token: () => tokenInicial, requisitar: ml.requisitar, tamanhoPagina: 50 });
  return { ml, cliente };
}

describe("cliente de vendedor do Mercado Livre", () => {
  it("pagina os pedidos do vendedor até o total e normaliza valores em centavos", async () => {
    const { ml, cliente } = montar();
    ml.pedidos.set(
      VENDEDOR,
      Array.from({ length: 120 }, (_, i) => pedido(i)),
    );
    const r = await cliente.pedidos(String(VENDEDOR));
    expect(r.pedidos).toHaveLength(120);
    expect(r.truncado).toBe(false);
    const buscas = ml.chamadas.filter((c) => c.caminho.startsWith("/orders/search"));
    expect(buscas.map((c) => new URLSearchParams(c.caminho.split("?")[1]).get("offset"))).toEqual(["0", "50", "100"]);
    const p = r.pedidos.find((x) => x.id === "2000000005")!;
    expect(p.totalCentavos).toBe(10500);
    expect(p.taxaCentavos).toBe(1250);
    expect(p.situacao).toBe("paga");
    expect(p.itens[0]!.sku).toBe("SKU-5");
    expect(p.compradorRef).toMatch(/^[0-9a-f]{16}$/);
    expect(JSON.stringify(p)).not.toMatch(/buyer|nickname/);
  });

  it("para no limite de offset do provedor e marca o resultado como truncado", async () => {
    const { ml, cliente } = montar();
    ml.pedidos.set(
      VENDEDOR,
      Array.from({ length: 1030 }, (_, i) => pedido(i)),
    );
    const r = await cliente.pedidos(String(VENDEDOR));
    expect(r.pedidos).toHaveLength(1000);
    expect(r.truncado).toBe(true);
  });

  it("classifica 401, 403, 404, 429 e 5xx sem expor corpo do provedor", async () => {
    const { ml, cliente } = montar();
    for (const [status, motivo] of [
      [401, "token"],
      [403, "permissao"],
      [404, "nao_encontrado"],
      [429, "limite"],
      [502, "provedor"],
    ] as const) {
      ml.forcar(status);
      const erro = await cliente.pedidos(String(VENDEDOR)).catch((e) => e);
      expect(erro).toBeInstanceOf(ErroApiMercadoLivre);
      expect(erro.motivo).toBe(motivo);
      expect(erro.message).not.toContain("forcado");
    }
  });

  it("recusa ler pedidos de outra conta (403 do provedor)", async () => {
    const { ml, cliente } = montar();
    ml.pedidos.set(9999, [pedido(1)]);
    await expect(cliente.pedidos("9999")).rejects.toMatchObject({ motivo: "permissao" });
    await expect(cliente.pedido(String(pedido(1).id))).rejects.toMatchObject({ motivo: "permissao" });
  });

  it("lê anúncios em lotes, encontra o SKU e atualiza estoque e preço", async () => {
    const { ml, cliente } = montar();
    ml.anuncios.set(
      VENDEDOR,
      Array.from({ length: 45 }, (_, i) => ({
        id: `MLB${5000 + i}`,
        title: faker.commerce.productName(),
        price: 50,
        available_quantity: 3,
        status: "active",
        seller_custom_field: i === 0 ? "SKU-A" : null,
      })),
    );
    const r = await cliente.anuncios(String(VENDEDOR));
    expect(r.anuncios).toHaveLength(45);
    expect(ml.chamadas.filter((c) => c.caminho.startsWith("/items?ids=")).length).toBe(3);
    expect(r.anuncios[0]).toMatchObject({ id: "MLB5000", sku: "SKU-A", precoCentavos: 5000, estoque: 3 });
    await cliente.atualizarAnuncio("MLB5000", { estoque: 9, precoCentavos: 6190 });
    expect(ml.anuncios.get(VENDEDOR)![0]).toMatchObject({ available_quantity: 9, price: 61.9 });
  });

  it("pergunta guarda só id, anúncio e situação", async () => {
    const { ml, cliente } = montar();
    ml.perguntas.set(55, { id: 55, item_id: "MLB1", status: "UNANSWERED", seller_id: VENDEDOR });
    const p = await cliente.pergunta("55");
    expect(p).toEqual({ id: "55", anuncioId: "MLB1", status: "UNANSWERED", criadaEm: expect.any(String) });
    expect(JSON.stringify(p)).not.toContain("texto-livre");
  });

  it("mapeia a situação do pedido", () => {
    expect(situacaoPedido("paid")).toBe("paga");
    expect(situacaoPedido("cancelled")).toBe("cancelada");
    expect(situacaoPedido("payment_required")).toBe("pendente");
  });
});

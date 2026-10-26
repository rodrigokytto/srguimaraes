import { describe, expect, it, vi } from "vitest";
import { coletarHiperliga, coletarMercadoLivre, diagnosticarCenariosMercadoLivre } from "./fontes-lojas.ts";

describe("cenários privados de leitura Mercado Livre", () => {
  it.each([
    [{ status: "active", buy_box_winner: null }, "sem_oferta"],
    [{ status: "inactive", buy_box_winner: null }, "produto_inativo"],
    [{ status: "active" }, "formato_desconhecido"],
    [{ status: "active", buy_box_winner: { item_id: "invalido" } }, "formato_desconhecido"],
    [{ status: "active", buy_box_winner: { item_id: "MLB987654321" } }, "oferta_sem_preco"],
    [
      { status: "active", buy_box_winner: { item_id: "MLB987654321", price: 12.5, currency_id: "BRL" } },
      "oferta_com_preco",
    ],
  ])("distingue ausência de oferta de formato incompatível sem divulgar a resposta: %j", async (detalhe, estado) => {
    const buscar = vi.fn<typeof fetch>(async (url) => {
      const u = new URL(String(url));
      if (u.pathname === "/products/search") return Response.json({ results: [{ id: "MLB123456789" }] });
      if (u.pathname === "/products/MLB123456789") return Response.json(detalhe);
      return Response.json({});
    });
    const r = await diagnosticarCenariosMercadoLivre("token-ficticio", buscar);
    expect(r.find((c) => c.cenario === "produto_catalogo")).toMatchObject({ estadoCatalogo: estado });
    if (estado === "sem_oferta" || estado === "produto_inativo" || estado === "formato_desconhecido")
      expect(r.some((c) => c.cenario === "anuncio_catalogo")).toBe(false);
    expect(JSON.stringify(r)).not.toMatch(/MLB987654321|MLB123456789|token-ficticio/);
  });

  it("confere lote sem projeção de campos e oferta do catálogo, sem divulgar produto ou vendedor", async () => {
    const buscar = vi.fn<typeof fetch>(async (url) => {
      const u = new URL(String(url));
      if (u.pathname === "/users/me") return Response.json({ id: 123456 });
      if (u.pathname === "/items/bulk") {
        expect(u.searchParams.has("attributes")).toBe(false);
        return Response.json([{ status_code: 403, body: { error: "access_denied" } }]);
      }
      if (u.pathname === "/products/search") {
        expect(u.searchParams.get("status")).toBe("active");
        return Response.json({ results: [{ id: "MLB123456789" }] });
      }
      if (u.pathname === "/products/MLB123456789")
        return Response.json({
          status: "active",
          buy_box_winner: { item_id: "MLB987654321", price: 29.9, currency_id: "BRL" },
          seller_id: 654321,
        });
      return Response.json({ results: [] });
    });
    const r = await diagnosticarCenariosMercadoLivre("token-ficticio", buscar);
    expect(r.find((c) => c.cenario === "lote")).toMatchObject({ statusItens: [403] });
    expect(r.find((c) => c.cenario === "produto_catalogo")).toMatchObject({
      ofertaCatalogoPresente: true,
      precoCatalogoInformado: true,
    });
    expect(r.find((c) => c.cenario === "anuncio_catalogo")).toMatchObject({ http: 200 });
    expect(r.find((c) => c.cenario === "frete_catalogo")).toMatchObject({ http: 200 });
    expect(JSON.stringify(r)).not.toMatch(/MLB123456789|MLB987654321|654321|123456|29\.9/);
  });

  it("separa capacidades e usa somente GET autenticado, sem registrar identidade ou resposta bruta", async () => {
    const buscar = vi.fn<typeof fetch>(async (url) => {
      const u = new URL(String(url));
      if (u.pathname === "/users/me") return Response.json({ id: 123456, email: "privado@example.test" });
      if (u.pathname === "/items/bulk")
        return Response.json([{ status_code: 403, id: "MLB4477246229", body: { segredo: "privado" } }]);
      if (u.pathname.endsWith("/sale_price"))
        return Response.json({ error: "access_denied", token: "privado" }, { status: 403 });
      return Response.json({ results: [], paging: { total: 0 } });
    });
    const r = await diagnosticarCenariosMercadoLivre("token-ficticio", buscar);
    expect(r.find((c) => c.cenario === "preco")).toMatchObject({ http: 403, recusa: "acesso_negado" });
    expect(r.find((c) => c.cenario === "lote")).toMatchObject({ http: 200, statusItens: [403] });
    expect(r.find((c) => c.cenario === "itens_proprios")).toMatchObject({ http: 200, quantidade: 0 });
    expect(
      buscar.mock.calls.every(
        ([u, op]) =>
          String(u).startsWith("https://api.mercadolibre.com/") &&
          op?.method === "GET" &&
          new Headers(op.headers).get("authorization") === "Bearer token-ficticio",
      ),
    ).toBe(true);
    expect(JSON.stringify(r)).not.toMatch(/123456|privado|token-ficticio|example/);
  });

  it("interrompe em limitação do provedor e não tenta outra credencial ou rota para o mesmo recurso", async () => {
    const buscar = vi.fn<typeof fetch>(async () => Response.json({}, { status: 429 }));
    const r = await diagnosticarCenariosMercadoLivre("token-ficticio", buscar);
    expect(buscar).toHaveBeenCalledTimes(1);
    expect(r).toEqual([{ cenario: "conta", http: 429, recusa: "limite" }]);
  });

  it("reconhece envelope de lote sem confundir HTTP externo com acesso e usa anúncio próprio somente como controle", async () => {
    const buscar = vi.fn<typeof fetch>(async (url) => {
      const u = new URL(String(url));
      if (u.pathname === "/users/me") return Response.json({ id: 123456 });
      if (u.pathname === "/items/bulk")
        return Response.json({ results: [{ code: 403, body: { contato: "privado" } }] });
      if (u.pathname === "/users/123456/items/search") return Response.json({ results: ["MLB99999999"] });
      return Response.json({});
    });
    const r = await diagnosticarCenariosMercadoLivre("token-ficticio", buscar);
    expect(r.find((c) => c.cenario === "lote")).toMatchObject({
      http: 200,
      statusItens: [403],
      estruturaLote: "results",
    });
    expect(r.find((c) => c.cenario === "anuncio_proprio")).toMatchObject({ http: 200 });
    expect(r.find((c) => c.cenario === "preco_proprio")).toMatchObject({ http: 200 });
    expect(JSON.stringify(r)).not.toMatch(/MLB99999999|privado|123456/);
  });
});

const produto = {
  id: 1,
  name: "Material fictício 25 kg",
  sku: "TESTE25",
  type: "simple",
  permalink: "https://loja.hiperliga.com.br/product/teste/",
  is_in_stock: true,
  is_purchasable: true,
  is_password_protected: false,
  prices: { price: "7500", currency_code: "BRL", currency_minor_unit: 2, price_range: null },
};
describe("leitura de lojas sem compra", () => {
  it("Hiperliga respeita robots e publica somente preço de produto simples em reais", async () => {
    const buscar = vi.fn<typeof fetch>(async (url) =>
      String(url).endsWith("robots.txt")
        ? new Response("User-agent: *\nDisallow: /wp-admin/")
        : Response.json(
            [
              produto,
              { ...produto, id: 2, type: "variable" },
              { ...produto, id: 3, prices: { ...produto.prices, price: "0" } },
              { ...produto, id: 4, description: "Dado privado descartado", name: "Outro produto" },
            ],
            { headers: { "x-wp-total": "4", "x-wp-totalpages": "1" } },
          ),
    );
    const r = await coletarHiperliga(buscar);
    expect(r.registros).toHaveLength(2);
    expect(r.registros[0]?.valorCentavos).toBe(7500);
    expect(r.cobertura.rejeitados).toBe(2);
    expect(JSON.stringify(r)).not.toContain("Dado privado");
  });
  it("não contorna robots, bloqueios ou ausência de produtos elegíveis", async () => {
    const negado = vi.fn<typeof fetch>(async () => new Response("User-agent: *\nDisallow: /"));
    await expect(coletarHiperliga(negado)).rejects.toThrow();
    expect(negado).toHaveBeenCalledTimes(1);
    await expect(coletarHiperliga(async () => new Response("", { status: 403 }))).rejects.toThrow();
  });
  it("Mercado Livre sem credencial não faz requisição", async () => {
    const buscar = vi.fn<typeof fetch>();
    await expect(
      coletarMercadoLivre(
        [{ provedor: "mercadolivre", codigo: "MLB123456", rotulo: "Material", cep: "78300000" }],
        "",
        buscar,
      ),
    ).rejects.toThrow();
    expect(buscar).not.toHaveBeenCalled();
  });
  it("usa o preço oficial vigente mesmo sem preço legado no anúncio", async () => {
    const buscar = vi.fn<typeof fetch>(async (url) => {
      const u = new URL(String(url));
      if (u.pathname.endsWith("/sale_price")) {
        expect(u.searchParams.get("context")).toBe("channel_marketplace");
        return Response.json({ amount: 89.9, currency_id: "BRL", metadata: { privado: "descartar" } });
      }
      return Response.json({
        id: "MLB123456",
        site_id: "MLB",
        status: "active",
        condition: "new",
        currency_id: "BRL",
        available_quantity: 0,
        title: "Material teste",
        variations: [],
        permalink: "https://produto.mercadolivre.com.br/MLB-123456-teste-_JM",
      });
    });
    const r = await coletarMercadoLivre(
      [{ provedor: "mercadolivre", codigo: "MLB123456", rotulo: "Material", cep: "78300000" }],
      "ficticio",
      buscar,
    );
    expect(r.registros[0]?.valorCentavos).toBe(8990);
    expect(buscar).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(r)).not.toMatch(/metadata|privado|descartar/);
  });
  it("não usa preço legado quando o recurso de preço é recusado", async () => {
    const buscar = vi.fn<typeof fetch>(async (url) =>
      String(url).includes("sale_price")
        ? Response.json({ error: "access_denied" }, { status: 403 })
        : Response.json({
            id: "MLB123456",
            site_id: "MLB",
            status: "active",
            condition: "new",
            currency_id: "BRL",
            price: 100,
            available_quantity: 0,
            title: "Material teste",
            variations: [],
            permalink: "https://produto.mercadolivre.com.br/MLB-123456-teste-_JM",
          }),
    );
    await expect(
      coletarMercadoLivre(
        [{ provedor: "mercadolivre", codigo: "MLB123456", rotulo: "Material", cep: "78300000" }],
        "ficticio",
        buscar,
      ),
    ).rejects.toMatchObject({ statusHttp: 403, etapa: "preco" });
    expect(buscar).toHaveBeenCalledTimes(2);
  });
  it("preserva a pausa do provedor quando o preço responde 429", async () => {
    const buscar = vi.fn<typeof fetch>(async (url) =>
      String(url).includes("sale_price")
        ? new Response("", { status: 429, headers: { "retry-after": "7200" } })
        : Response.json({
            id: "MLB123456",
            site_id: "MLB",
            status: "active",
            condition: "new",
            currency_id: "BRL",
            available_quantity: 0,
            title: "Material teste",
            variations: [],
            permalink: "https://produto.mercadolivre.com.br/MLB-123456-teste-_JM",
          }),
    );
    await expect(
      coletarMercadoLivre(
        [{ provedor: "mercadolivre", codigo: "MLB123456", rotulo: "Material", cep: "78300000" }],
        "ficticio",
        buscar,
      ),
    ).rejects.toHaveProperty("retomarEm");
    expect(buscar).toHaveBeenCalledTimes(2);
  });
  it("Mercado Livre lê item e frete de um artigo, sem guardar vendedor ou assumir quantidade", async () => {
    const buscar = vi.fn<typeof fetch>(async (url) =>
      String(url).includes("sale_price")
        ? Response.json({ amount: 100, currency_id: "BRL" })
        : String(url).includes("shipping_options")
          ? Response.json({
              destination: { zip_code: "78300000" },
              options: [
                {
                  currency_id: "BRL",
                  cost: 15,
                  shipping_option_type: "address",
                  name: "Normal",
                  estimated_delivery_time: { date: "2026-11-01T12:00:00-04:00" },
                },
              ],
            })
          : Response.json({
              id: "MLB123456",
              site_id: "MLB",
              status: "active",
              condition: "new",
              currency_id: "BRL",
              price: 100,
              available_quantity: 50,
              title: "Material",
              permalink: "http://produto.mercadolivre.com.br/MLB-123456-material-_JM",
              variations: [],
              seller_id: 999,
              attributes: [{ id: "BRAND", value_name: "Marca" }],
            }),
    );
    const r = await coletarMercadoLivre(
      [{ provedor: "mercadolivre", codigo: "MLB123456", rotulo: "Material", cep: "78300000" }],
      "credencial-ficticia",
      buscar,
    );
    expect(r.registros[0]).toMatchObject({
      valorCentavos: 10000,
      freteEstimadoCentavos: 1500,
      quantidadeFrete: 1,
      cep: "78300000",
    });
    expect(JSON.stringify(r)).not.toMatch(/seller_id|available_quantity|credencial-ficticia/);
    expect(r.registros[0]?.url).toMatch(/^https:/);
    expect(buscar).toHaveBeenCalledTimes(3);
    expect(r.cobertura.paginas).toBe(3);
  });
  it("403 interrompe sem fallback e variação ambígua não vira preço simples", async () => {
    const buscar = vi.fn<typeof fetch>(async () => new Response("", { status: 403 }));
    await expect(
      coletarMercadoLivre(
        [{ provedor: "mercadolivre", codigo: "MLB123456", rotulo: "Material", cep: "78300000" }],
        "teste",
        buscar,
      ),
    ).rejects.toThrow();
    expect(buscar).toHaveBeenCalledTimes(1);
  });
});

it("429 preserva o prazo do fornecedor e não repete a chamada", async () => {
  const buscar = vi.fn<typeof fetch>(async () => new Response("", { status: 429, headers: { "retry-after": "7200" } }));
  try {
    await coletarHiperliga(buscar);
    throw Error("deveria adiar");
  } catch (e) {
    expect(e).toHaveProperty("retomarEm");
    expect(Date.parse((e as { retomarEm: string }).retomarEm)).toBeGreaterThan(Date.now() + 7_190_000);
  }
  expect(buscar).toHaveBeenCalledTimes(1);
});
it("variações Mercado Livre exigem revisão e indisponibilidade não consulta frete", async () => {
  const item = {
    id: "MLB123456",
    site_id: "MLB",
    status: "active",
    condition: "new",
    currency_id: "BRL",
    price: 100,
    available_quantity: 0,
    title: "Material de teste",
    permalink: "https://produto.mercadolivre.com.br/MLB-123456-material-_JM",
    variations: [],
  };
  const config = [{ provedor: "mercadolivre" as const, codigo: "MLB123456", rotulo: "Material", cep: "78300000" }];
  const buscar = vi.fn<typeof fetch>(async (u) =>
    Response.json(String(u).includes("sale_price") ? { amount: 100, currency_id: "BRL" } : item),
  );
  expect((await coletarMercadoLivre(config, "ficticio", buscar)).registros[0]?.disponibilidade).toBe("indisponivel");
  expect(buscar).toHaveBeenCalledTimes(2);
  await expect(
    coletarMercadoLivre(config, "ficticio", async () => Response.json({ ...item, variations: [{ id: 1 }] })),
  ).rejects.toThrow();
});

it("identifica se a recusa veio do anúncio ou do frete sem descartar diagnóstico", async () => {
  const { ErroLeituraLoja } = await import("./fontes-lojas.ts");
  const monitorados = [{ provedor: "mercadolivre" as const, codigo: "MLB123456", rotulo: "Teste", cep: "78300000" }];
  const item = {
    id: "MLB123456",
    site_id: "MLB",
    status: "active",
    condition: "new",
    currency_id: "BRL",
    price: 100,
    available_quantity: 1,
    title: "Material fictício",
    permalink: "https://produto.mercadolivre.com.br/MLB-123456-teste-_JM",
    variations: [],
  };
  for (const etapa of ["anuncio", "preco", "frete"]) {
    try {
      await coletarMercadoLivre(monitorados, "ficticio", async (u) =>
        etapa !== "anuncio" && !String(u).includes("shipping_options")
          ? String(u).includes("sale_price")
            ? etapa === "preco"
              ? new Response("", { status: 403 })
              : Response.json({ amount: 100, currency_id: "BRL" })
            : Response.json(item)
          : new Response("", { status: 403 }),
      );
      throw Error("deveria recusar");
    } catch (e) {
      expect(e).toBeInstanceOf(ErroLeituraLoja);
      expect(e).toMatchObject({ statusHttp: 403, etapa });
    }
  }
});

it("diagnóstico da aplicação consulta somente metadados necessários e descarta dados privados", async () => {
  const { diagnosticarAplicacaoMercadoLivre } = await import("./fontes-lojas.ts");
  const buscar = vi.fn<typeof fetch>(async (u) =>
    String(u).endsWith("/users/me")
      ? Response.json({ id: 123, email: "privado-nao-retornar", status: { site_status: "active" } })
      : Response.json({
          active: true,
          sandbox_mode: false,
          client_secret: "nao-retornar",
          scopes: ["read", "offline_access", "urn:ml:mktp:read", "token-nao-retornar"],
          certification_status: "not_certified",
        }),
  );
  const r = await diagnosticarAplicacaoMercadoLivre("123456", "ficticio", buscar);
  expect(r).toMatchObject({
    conta: { http: 200, ativa: true },
    aplicacao: { http: 200, ativa: true, escopos: ["read", "offline_access", "urn:ml:mktp:read"] },
  });
  expect(JSON.stringify(r)).not.toMatch(/privado|client_secret|nao-retornar|ficticio/);
  expect(
    buscar.mock.calls.every(([u, o]) => String(u).startsWith("https://api.mercadolibre.com/") && o?.method === "GET"),
  ).toBe(true);
});

it("classifica a recusa oficial sem propagar corpo, mensagem ou chave", async () => {
  for (const [code, esperado] of [
    ["PA_UNAUTHORIZED_RESULT_FROM_POLICIES", "politica"],
    ["access_denied", "acesso_negado"],
    ["segredo-nao-propagar", "desconhecido"],
  ]) {
    try {
      await coletarMercadoLivre(
        [{ provedor: "mercadolivre", codigo: "MLB123456", rotulo: "Teste", cep: "78300000" }],
        "ficticio",
        async () => Response.json({ code, message: "segredo-nao-propagar" }, { status: 403 }),
      );
      throw Error("deveria recusar");
    } catch (e) {
      expect(e).toMatchObject({ statusHttp: 403, recusa: esperado });
      expect(JSON.stringify(e)).not.toContain("segredo-nao-propagar");
    }
  }
});

it("diagnóstico de preço usa recurso oficial e contexto público, sem retornar metadados privados", async () => {
  const { diagnosticarPrecoMercadoLivre } = await import("./fontes-lojas.ts");
  const buscar = vi.fn<typeof fetch>(async () =>
    Response.json({ amount: 49.9, currency_id: "BRL", metadata: { segredo: "descartar" } }),
  );
  expect(await diagnosticarPrecoMercadoLivre("MLB123456", "ficticio", buscar)).toEqual({
    http: 200,
    valorCentavos: 4990,
    moeda: "BRL",
  });
  expect(String(buscar.mock.calls[0]?.[0])).toBe(
    "https://api.mercadolibre.com/items/MLB123456/sale_price?context=channel_marketplace",
  );
  expect(
    await diagnosticarPrecoMercadoLivre("MLB123456", "ficticio", async () =>
      Response.json({ error: "access_denied", segredo: "descartar" }, { status: 403 }),
    ),
  ).toEqual({ http: 403, recusa: "acesso_negado" });
  await expect(
    diagnosticarPrecoMercadoLivre("MLB123456", "ficticio", async () =>
      Response.json({ amount: 49.999, currency_id: "BRL" }),
    ),
  ).rejects.toThrow();
});

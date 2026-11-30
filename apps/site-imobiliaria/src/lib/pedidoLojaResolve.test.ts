import { describe, expect, it, vi } from "vitest";
import { criarPedidoLojaResolve } from "./pedidoLojaResolve";

const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { "content-type": "application/json" } });

const entrada = () => ({
  itens: [{ itemId: "00000000-0000-4000-8000-000000000001", quantidade: 2 }],
  forma: "PIX" as const,
  // Valores sintéticos, sem pessoa real.
  pagador: { nome: "Pagador Sintético de Teste", cpfCnpj: "00000000000" },
});

describe("checkout da loja Resolve", () => {
  it("grava pelo POST /api/loja-resolve/pedidos?site= e devolve o que o servidor respondeu", async () => {
    const fetcher = vi.fn(async () =>
      json(
        {
          pedido: {
            id: "p1",
            numero: "LJ-000001",
            status: "aguardando_pagamento",
            subtotal: 50,
            frete: 0,
            desconto: 0,
            total: 50,
          },
          pagamento: {
            forma: "PIX",
            invoiceUrl: null,
            pixCopiaECola: "codigo-do-provedor",
            pixQrCode: null,
            linhaDigitavel: null,
          },
        },
        201,
      ),
    );
    const r = await criarPedidoLojaResolve("loja teste", entrada(), fetcher as unknown as typeof fetch);
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/loja-resolve/pedidos?site=loja%20teste");
    expect(init.method).toBe("POST");
    expect(r.ok && r.pedido.numero).toBe("LJ-000001");
    expect(r.ok && r.pagamento.pixCopiaECola).toBe("codigo-do-provedor");
  });

  it("sem Asaas (503) ou sem conexão, devolve o erro e nenhum número de pedido", async () => {
    const semAsaas = vi.fn(async () =>
      json({ erro: "Pagamento online não configurado (ASAAS_API_KEY): o pedido não foi gravado." }, 503),
    );
    const r = await criarPedidoLojaResolve("loja", entrada(), semAsaas as unknown as typeof fetch);
    expect(r).toEqual({ ok: false, status: 503, erro: expect.stringContaining("não configurado") });
    const offline = vi.fn(async () => {
      throw new TypeError("rede");
    });
    const r2 = await criarPedidoLojaResolve("loja", entrada(), offline as unknown as typeof fetch);
    expect(r2.ok).toBe(false);
  });
});

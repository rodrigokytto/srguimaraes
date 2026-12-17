import { describe, expect, it, vi } from "vitest";
import { simularCupomResolve } from "./cuponsResolve";

describe("consulta comercial de cupons", () => {
  it("envia contexto atual e preserva desconto de frete separado sem consumir usos", async () => {
    const resultado = {
      valido: true,
      simulacao: true,
      valorDescontoCentavos: 0,
      descontoFreteCentavos: 2000,
      valorFinalCentavos: 10000,
      cupom: { id: "cup-ficticio", codigo: "FRETE", tipoDesconto: "frete_gratis" },
    };
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify(resultado)));
    await expect(
      simularCupomResolve(
        "loja teste",
        "FRETE",
        { valorPedidoCentavos: 10000, freteCentavos: 2000, bairro: "Centro", categorias: ["hidraulica"] },
        undefined,
        fetcher,
      ),
    ).resolves.toEqual(resultado);
    const [url, req] = fetcher.mock.calls[0]!;
    expect(url).toBe("/api/loja-resolve/cupons/simular?site=loja%20teste");
    expect(req?.method).toBe("POST");
    expect(JSON.parse(String(req?.body))).toEqual({
      codigo: "FRETE",
      valorPedidoCentavos: 10000,
      freteCentavos: 2000,
      bairro: "Centro",
      categorias: ["hidraulica"],
    });
    expect(req?.cache).toBe("no-store");
  });
  it("preserva recusa por regra em vez de fabricar promoção local", async () => {
    const retorno = {
      valido: false,
      motivoRecusa: "Identidade não comprovada",
      valorDescontoCentavos: 0,
      descontoFreteCentavos: 0,
      valorFinalCentavos: 10000,
      simulacao: true,
    };
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify(retorno)));
    await expect(
      simularCupomResolve("guimaraes", "EXEMPLO", { valorPedidoCentavos: 10000, freteCentavos: 0 }, undefined, fetcher),
    ).resolves.toEqual(retorno);
  });
  it("falha de API e envelope inválido não geram fallback de cupom", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify({ erro: "Indisponível" }), { status: 503 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ valido: true, valorDescontoCentavos: 500 })));
    await expect(
      simularCupomResolve(
        "guimaraes",
        "RESOLVE10",
        { valorPedidoCentavos: 10000, freteCentavos: 0 },
        undefined,
        fetcher,
      ),
    ).rejects.toThrow("Indisponível");
    await expect(
      simularCupomResolve(
        "guimaraes",
        "RESOLVE10",
        { valorPedidoCentavos: 10000, freteCentavos: 0 },
        undefined,
        fetcher,
      ),
    ).rejects.toThrow("Resposta inválida");
  });
});

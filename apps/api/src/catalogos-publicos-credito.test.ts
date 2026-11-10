import { describe, expect, it, vi } from "vitest";
import { consultarCatalogosPublicos, instituicoesCatalogo } from "./catalogos-publicos-credito.ts";

describe("catálogos públicos de crédito", () => {
  it("lista instituições adicionais para consulta sem depender de um conector de concessão", () => {
    expect(instituicoesCatalogo).toHaveLength(13);
    expect(instituicoesCatalogo.map((b) => b.codigo)).toEqual(
      expect.arrayContaining(["banrisul", "safra", "mercantil", "bv", "pan"]),
    );
  });

  it("consulta apenas endereços oficiais por GET e isola falhas entre catálogos", async () => {
    const requisitar = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        Response.json({
          data: [{ type: "FINANCIAMENTO_IMOBILIARIO", participant: { name: "Banco fictício" } }],
          meta: { totalRecords: 2, totalPages: 1 },
        }),
      )
      .mockRejectedValueOnce(new Error("detalhe interno de rede"));

    const retorno = await consultarCatalogosPublicos("bb", requisitar);
    expect(retorno.financiamentos).toMatchObject({
      estado: "consultado",
      total: 2,
      tipos: ["FINANCIAMENTO_IMOBILIARIO"],
    });
    expect(retorno.emprestimos).toMatchObject({ estado: "indisponivel" });
    expect(JSON.stringify(retorno)).not.toMatch(/Banco fictício|detalhe interno/);
    expect(requisitar).toHaveBeenCalledTimes(2);
    for (const [url, opcoes] of requisitar.mock.calls) {
      expect(new URL(String(url)).hostname).toBe("opendata.api.bb.com.br");
      expect(opcoes).toMatchObject({ method: "GET", redirect: "error" });
      expect(opcoes).not.toHaveProperty("body");
    }
  });

  it("distingue catálogo vazio de resposta incompatível", async () => {
    const requisitar = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ data: [], meta: { totalRecords: 0, totalPages: 0 } }))
      .mockResolvedValueOnce(Response.json({ data: [{ type: "incompatível" }] }));
    const retorno = await consultarCatalogosPublicos("inter", requisitar);
    expect(retorno.financiamentos).toMatchObject({ estado: "consultado", total: 0, tipos: [] });
    expect(retorno.emprestimos).toMatchObject({ estado: "resposta_invalida" });
  });

  it("percorre a paginação publicada mesmo quando o banco entrega um item por página", async () => {
    const requisitar = vi.fn<typeof fetch>(async (url) => {
      const fonte = new URL(String(url));
      const financiamento = fonte.pathname.endsWith("/personal-financings");
      return Response.json(
        financiamento
          ? {
              data: [{ type: fonte.searchParams.get("page") === "1" ? "VEICULOS" : "IMOBILIARIO" }],
              meta: { totalRecords: 2, totalPages: 2 },
            }
          : { data: [], meta: { totalRecords: 0, totalPages: 0 } },
      );
    });
    const resultado = await consultarCatalogosPublicos("bb", requisitar);
    expect(resultado.financiamentos).toMatchObject({
      estado: "consultado",
      total: 2,
      amostra: 2,
      tipos: ["IMOBILIARIO", "VEICULOS"],
    });
    expect(requisitar).toHaveBeenCalledTimes(3);
  });

  it("preserva os tipos válidos quando a primeira página informa um total menor que a lista", async () => {
    const requisitar = vi.fn<typeof fetch>().mockImplementation(async () =>
      Response.json({
        data: [{ type: "TIPO_A" }, { type: "TIPO_B" }],
        meta: { totalRecords: 1, totalPages: 1 },
      }),
    );
    const resultado = await consultarCatalogosPublicos("pan", requisitar);
    expect(resultado.emprestimos).toMatchObject({
      estado: "consultado",
      total: null,
      amostra: 2,
      tipos: ["TIPO_A", "TIPO_B"],
    });
    expect(requisitar).toHaveBeenCalledTimes(2);
  });
});

import { X509Certificate } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { consultarCatalogosPublicos, instituicoesCatalogo } from "./catalogos-publicos-credito.ts";
import { raizIcpBrasilV10 } from "./raiz-icp-brasil-v10.ts";

describe("catálogos públicos de crédito", () => {
  it("usa a raiz ICP-Brasil v10 oficial do ITI", () => {
    const cert = new X509Certificate(raizIcpBrasilV10);
    expect(cert.ca).toBe(true);
    expect(cert.fingerprint256).toBe(
      "6E:0B:FF:06:9A:26:99:4C:15:DE:2C:48:88:CC:54:AF:84:88:2E:54:95:B7:FB:F6:6B:E9:CC:FF:EC:74:89:F6",
    );
  });

  it("lista instituições adicionais para consulta sem depender de um conector de concessão", () => {
    expect(instituicoesCatalogo).toHaveLength(17);
    expect(instituicoesCatalogo.map((b) => b.codigo)).toEqual(
      expect.arrayContaining([
        "banrisul",
        "safra",
        "mercantil",
        "bv",
        "pan",
        "aymore",
        "guanabara",
        "mercadopago",
        "unicred",
      ]),
    );
  });

  it("consulta apenas endereços oficiais por GET e isola falhas entre catálogos", async () => {
    const requisitar = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        Response.json({
          data: [{ type: "FINANCIAMENTO_IMOBILIARIO", participant: { name: "Banco fictício" } }],
          meta: { totalRecords: 1, totalPages: 1 },
        }),
      )
      .mockRejectedValueOnce(new Error("detalhe interno de rede"));

    const retorno = await consultarCatalogosPublicos("bb", requisitar);
    expect(retorno.financiamentos).toMatchObject({
      estado: "consultado",
      total: 1,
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

  it("identifica a recusa HTTP da fonte sem tentar um endereço alternativo", async () => {
    const requisitar = vi.fn<typeof fetch>().mockImplementation(async () => new Response("interno", { status: 403 }));
    const resultado = await consultarCatalogosPublicos("bv", requisitar);
    expect(resultado.financiamentos).toMatchObject({ estado: "indisponivel", motivo: "acesso_recusado" });
    expect(resultado.emprestimos).toMatchObject({ estado: "indisponivel", motivo: "acesso_recusado" });
    expect(JSON.stringify(resultado)).not.toContain("interno");
    expect(requisitar).toHaveBeenCalledTimes(2);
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
    expect(requisitar).toHaveBeenCalledTimes(4);
  });

  it("mostra a amostra quando a única página do Mercantil diverge do total", async () => {
    const requisitar = vi.fn<typeof fetch>(async () =>
      Response.json({
        data: [{ type: "EMPRESTIMO_CREDITO_PESSOAL_CONSIGNADO" }],
        meta: { totalRecords: 4, totalPages: 1 },
      }),
    );
    const resultado = await consultarCatalogosPublicos("mercantil", requisitar);
    expect(resultado.emprestimos).toMatchObject({ estado: "consultado", amostra: 1, total: null, totalDeclarado: 4 });
    expect(requisitar).toHaveBeenCalledTimes(4);
  });

  it("completa as 34 páginas publicadas pelo Sicoob, com concorrência limitada por catálogo", async () => {
    let ativos = 0;
    let pico = 0;
    const requisitar = vi.fn<typeof fetch>(async (url) => {
      const fonte = new URL(String(url));
      if (fonte.pathname.endsWith("/personal-loans"))
        return Response.json({ data: [], meta: { totalRecords: 0, totalPages: 0 } });
      const n = Number(fonte.searchParams.get("page"));
      ativos++;
      pico = Math.max(pico, ativos);
      await Promise.resolve();
      ativos--;
      return Response.json({
        data: Array.from({ length: n === 34 ? 5 : 25 }, () => ({ type: n === 34 ? "IMOBILIARIO" : "VEICULOS" })),
        meta: { totalRecords: 830, totalPages: 34 },
      });
    });

    const resultado = await consultarCatalogosPublicos("sicoob", requisitar);
    expect(resultado.financiamentos).toMatchObject({
      estado: "consultado",
      total: 830,
      amostra: 830,
      tipos: ["IMOBILIARIO", "VEICULOS"],
    });
    expect(requisitar).toHaveBeenCalledTimes(35);
    expect(pico).toBeGreaterThan(1);
    expect(pico).toBeLessThanOrEqual(4);
  });

  it("conserva só páginas consecutivas verificadas quando uma página intermediária falha", async () => {
    const requisitar = vi.fn<typeof fetch>(async (url) => {
      const n = Number(new URL(String(url)).searchParams.get("page"));
      if (n === 3) return new Response(null, { status: 503 });
      return Response.json({
        data: [{ type: n === 4 ? "APOS_FALHA" : "VERIFICADO" }],
        meta: { totalRecords: 4, totalPages: 4 },
      });
    });

    const resultado = await consultarCatalogosPublicos("sicoob", requisitar);
    expect(resultado.financiamentos).toMatchObject({ estado: "consultado", amostra: 2, tipos: ["VERIFICADO"] });
  });

  it("aceita a página maior que a solicitada sem perder o limite de consulta", async () => {
    const requisitar = vi.fn<typeof fetch>(async () =>
      Response.json({
        data: Array.from({ length: 25 }, () => ({ type: "FINANCIAMENTO_IMOBILIARIO" })),
        meta: { totalRecords: 25, totalPages: 1 },
      }),
    );
    const resultado = await consultarCatalogosPublicos("bradesco", requisitar);
    expect(resultado.financiamentos).toMatchObject({ estado: "consultado", amostra: 25, total: 25 });
  });
  it("revalida uma contagem divergente e aceita a recuperação da fonte", async () => {
    let chamadas = 0;
    const requisitar = vi.fn<typeof fetch>(async (url) => {
      if (String(url).includes("personal-financings"))
        return Response.json({ data: [], meta: { totalRecords: 0, totalPages: 0 } });
      chamadas++;
      return Response.json({
        data: [{ type: "CONSIGNADO" }],
        meta: { totalRecords: chamadas === 1 ? 4 : 1, totalPages: 1 },
      });
    });
    const r = await consultarCatalogosPublicos("mercantil", requisitar);
    expect(r.emprestimos).toMatchObject({ total: 1, amostra: 1, revalidado: true });
    expect(chamadas).toBe(2);
  });

  it("preserva a divergência bancária persistente com diagnóstico após revalidar", async () => {
    const requisitar = vi.fn<typeof fetch>(async () =>
      Response.json({ data: [{ type: "A" }, { type: "B" }, { type: "C" }], meta: { totalRecords: 1, totalPages: 1 } }),
    );
    const r = await consultarCatalogosPublicos("pan", requisitar);
    expect(r.emprestimos).toMatchObject({
      total: null,
      totalDeclarado: 1,
      amostra: 3,
      revalidado: true,
      divergencia: "total_menor_que_recebido",
    });
    expect(requisitar).toHaveBeenCalledTimes(4);
  });

  it("identifica mudança de contagem em páginas posteriores sem declarar catálogo completo", async () => {
    const requisitar = vi.fn<typeof fetch>(async (url) => {
      const n = Number(new URL(String(url)).searchParams.get("page"));
      return Response.json({ data: [{ type: "A" }], meta: { totalRecords: n === 1 ? 2 : 3, totalPages: 2 } });
    });
    const r = await consultarCatalogosPublicos("bb", requisitar);
    expect(r.emprestimos).toMatchObject({
      total: null,
      totalDeclarado: 2,
      amostra: 1,
      divergencia: "paginacao_alterada",
    });
  });
  it("uma falha na revalidação preserva a amostra sem afirmar confirmação", async () => {
    let n = 0;
    const requisitar = vi.fn<typeof fetch>(async (url) => {
      if (String(url).includes("personal-financings"))
        return Response.json({ data: [], meta: { totalRecords: 0, totalPages: 0 } });
      if (++n > 1) throw Error("falha transitória");
      return Response.json({ data: [{ type: "CONSIGNADO" }], meta: { totalRecords: 4, totalPages: 1 } });
    });
    const r = await consultarCatalogosPublicos("mercantil", requisitar);
    expect(r.emprestimos).toMatchObject({ total: null, totalDeclarado: 4, amostra: 1, revalidado: false });
  });
});

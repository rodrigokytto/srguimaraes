import { FONTES_PUBLICAS } from "@plataforma/mod-integracoes";
import { expect, it, vi } from "vitest";
import { requisitadorPublico } from "./conector-publico.ts";
import { criarServidorFontes } from "./fontes-publicas.ts";

it("conector serve apenas municípios oficiais e descarta campos fora do contrato", async () => {
  const fetcher = vi
    .fn<typeof fetch>()
    .mockResolvedValue(
      new Response(JSON.stringify([{ id: 5107958, nome: "Tangará da Serra", campoExtra: "não devolver" }])),
    );
  const app = criarServidorFontes(fetcher);
  try {
    const r = await app.inject({ method: "GET", url: "/ibge/municipios-mt" });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toEqual([{ id: 5107958, nome: "Tangará da Serra" }]);
    expect(fetcher.mock.calls[0]?.[0]).toBe(FONTES_PUBLICAS.ibge.url);
    expect(fetcher.mock.calls[0]?.[1]?.redirect).toBe("error");
    await app.inject({ method: "GET", url: "/buscar?url=http://metadata.google.internal/" });
    await app.inject({ method: "POST", url: "/ibge/municipios-mt", payload: { url: "https://outra.invalid" } });
    expect(fetcher).toHaveBeenCalledTimes(1);
  } finally {
    await app.close();
  }
});
it.each([new Response('{"erro":"indisponível"}'), new Response("falha", { status: 503 })])(
  "não declara consulta válida quando a fonte falha",
  async (resposta) => {
    const app = criarServidorFontes(vi.fn<typeof fetch>().mockResolvedValue(resposta));
    try {
      expect((await app.inject({ method: "GET", url: "/ibge/municipios-mt" })).statusCode).toBe(503);
    } finally {
      await app.close();
    }
  },
);
it("falha de rede não expõe mensagem interna e saúde não consulta fonte", async () => {
  const fetcher = vi.fn<typeof fetch>().mockRejectedValue(new Error("detalhe interno não publicar"));
  const app = criarServidorFontes(fetcher);
  try {
    expect((await app.inject({ method: "GET", url: "/saude" })).statusCode).toBe(200);
    expect(fetcher).not.toHaveBeenCalled();
    const r = await app.inject({ method: "GET", url: "/ibge/municipios-mt" });
    expect(r.statusCode).toBe(503);
    expect(r.body).not.toContain("detalhe interno");
  } finally {
    await app.close();
  }
});
const GATEWAY = "https://guimaraes-fontes-publicas-teste.a.run.app";
it("autentica somente no conector privado e não envia token ao BCB", async () => {
  const fetcher = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(new Response("id-token-ficticio"))
    .mockResolvedValueOnce(new Response("[]"))
    .mockResolvedValueOnce(new Response("[]"));
  const chamar = requisitadorPublico(GATEWAY, fetcher);
  await chamar(FONTES_PUBLICAS.ibge.url, { signal: AbortSignal.timeout(1000) });
  expect(String(fetcher.mock.calls[0]?.[0])).toContain(`audience=${encodeURIComponent(GATEWAY)}`);
  expect(fetcher.mock.calls[0]?.[1]?.headers).toEqual({ "Metadata-Flavor": "Google" });
  expect(fetcher.mock.calls[1]?.[0]).toBe(`${GATEWAY}/ibge/municipios-mt`);
  expect(new Headers(fetcher.mock.calls[1]?.[1]?.headers).get("authorization")).toBe("Bearer id-token-ficticio");
  await chamar(FONTES_PUBLICAS.bcb.url, { headers: { accept: "application/json" } });
  expect(fetcher.mock.calls[2]?.[0]).toBe(FONTES_PUBLICAS.bcb.url);
  expect(new Headers(fetcher.mock.calls[2]?.[1]?.headers).has("authorization")).toBe(false);
});
it.each(["http://outra.invalid", "https://outra.invalid", `${GATEWAY}/outro`, `${GATEWAY}?token=qualquer`])(
  "recusa destino não autorizado: %s",
  (url) => {
    expect(() => requisitadorPublico(url, vi.fn())).toThrow("Conector público inválido");
  },
);
it("sem identidade válida não chama conector e nunca aceita URL arbitrária", async () => {
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response("negado", { status: 403 }));
  const chamar = requisitadorPublico(GATEWAY, fetcher);
  await expect(chamar(FONTES_PUBLICAS.ibge.url)).rejects.toThrow("Identidade de serviço indisponível");
  expect(fetcher).toHaveBeenCalledTimes(1);
  await expect(chamar("http://metadata.google.internal/qualquer")).rejects.toThrow("Fonte não autorizada");
  expect(fetcher).toHaveBeenCalledTimes(1);
});

it("conector territorial aceita somente as cinco camadas fixas e não envia identidade à fonte", async () => {
  const { FONTES_TERRITORIO } = await import("@plataforma/mod-integracoes");
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ id: 5107958, nome: "Tangará da Serra" }));
  const app = criarServidorFontes(fetcher);
  try {
    expect(
      (await app.inject({ method: "GET", url: "/ibge/territorio/municipio?url=http://metadata.google.internal" }))
        .statusCode,
    ).toBe(200);
    expect(fetcher.mock.calls[0]?.[0]).toBe(FONTES_TERRITORIO.municipio);
    expect(new Headers(fetcher.mock.calls[0]?.[1]?.headers).has("authorization")).toBe(false);
    expect((await app.inject({ method: "GET", url: "/ibge/territorio/desconhecida" })).statusCode).toBe(404);
    expect(fetcher).toHaveBeenCalledTimes(1);
  } finally {
    await app.close();
  }
  const transporte = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(new Response("identidade-ficticia"))
    .mockResolvedValueOnce(Response.json({ id: 5107958, nome: "Tangará da Serra" }));
  await requisitadorPublico(GATEWAY, transporte)(FONTES_TERRITORIO.municipio);
  expect(transporte.mock.calls[1]?.[0]).toBe(`${GATEWAY}/ibge/territorio/municipio`);
  expect(new Headers(transporte.mock.calls[1]?.[1]?.headers).get("authorization")).toBe("Bearer identidade-ficticia");
});
it("camada de outro município falha sem expor a resposta upstream", async () => {
  const app = criarServidorFontes(
    vi.fn<typeof fetch>().mockResolvedValue(Response.json({ id: 9999999, nome: "Outra cidade" })),
  );
  try {
    const r = await app.inject({ method: "GET", url: "/ibge/territorio/municipio" });
    expect(r.statusCode).toBe(503);
    expect(r.body).not.toContain("9999999");
  } finally {
    await app.close();
  }
});

it.each([
  "https://brasilapi.com.br/api/cnpj/v1/47960950000121",
  "https://brasilapi.com.br/api/fipe/marcas/v1/trator%20de%20rodas",
  "https://servicodados.ibge.gov.br/api/v1/localidades/estados/MT/municipios",
  "https://servicodados.ibge.gov.br/api/v3/agregados/4714/periodos/-1/variaveis/93?localidades=N6%5B5107958%5D",
  "https://api.bcb.gov.br/dados/serie/bcdata.sgs.432/dados/ultimos/3?formato=json",
  "https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/CotacaoDolarPeriodo(dataInicial=@dataInicial,dataFinalCotacao=@dataFinalCotacao)?@dataInicial='12-17-2025'&@dataFinalCotacao='12-17-2026'&$top=1&$orderby=dataHoraCotacao%20desc&$format=json",
  "https://economia.awesomeapi.com.br/json/last/USD-BRL,EUR-BRL",
  "https://api.open-meteo.com/v1/forecast?latitude=-14.6200&longitude=-57.9900&current=temperature_2m&timezone=America%2FCuiaba&forecast_days=3",
  "https://geocoding-api.open-meteo.com/v1/search?name=Tangar%C3%A1%20da%20Serra&count=5&language=pt&format=json&countryCode=BR",
  "https://open.er-api.com/v6/latest/USD",
  "https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=-14.6200&lon=-57.9900",
])("libera fonte pública fixa de dados abertos: %s", async (url) => {
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response("{}"));
  const chamar = requisitadorPublico(undefined, fetcher);
  await chamar(url, { headers: { accept: "application/json" } });
  expect(fetcher.mock.calls[0]?.[0]).toBe(url);
  expect(fetcher.mock.calls[0]?.[1]?.headers).toEqual({ accept: "application/json" });
});

it.each([
  "http://brasilapi.com.br/api/cnpj/v1/47960950000121",
  "https://brasilapi.com.br.evil.invalid/api/cnpj/v1/47960950000121",
  "https://brasilapi.com.br@outra.invalid/api/cnpj/v1/1",
  "https://brasilapi.com.br:8443/api/cnpj/v1/47960950000121",
  "https://servicodados.ibge.gov.br/api/v3/agregados/4715/periodos/-1",
  "https://outra.invalid/api/cnpj/v1/47960950000121",
  "https://open.er-api.com/v6/other/USD",
  "https://api.met.no/weatherapi/locationforecast/2.0/other",
  "https://169.254.169.254/latest/meta-data/",
])("recusa destino fora da lista de fontes públicas: %s", async (url) => {
  const fetcher = vi.fn<typeof fetch>();
  await expect(requisitadorPublico(undefined, fetcher)(url)).rejects.toThrow("Fonte não autorizada");
  expect(fetcher).not.toHaveBeenCalled();
});

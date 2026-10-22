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
const GATEWAY = "https://casanova-fontes-publicas-teste.a.run.app";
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

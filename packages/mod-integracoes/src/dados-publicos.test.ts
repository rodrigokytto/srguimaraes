import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it, vi } from "vitest";
import { CONSULTAS_DADOS_PUBLICOS, DadosPublicos, ErroEntrada } from "./dados-publicos.ts";
import { CATALOGO_DADOS_PUBLICOS, CATALOGO_INTEGRACOES, criarModuloIntegracoes } from "./index.ts";

const T = "00000000-0000-4000-8000-000000000001";
const E = "00000000-0000-4000-8000-000000000011";
const AGORA = () => new Date("2026-12-17T15:00:00Z");

function resposta(corpo: unknown, status = 200) {
  return new Response(JSON.stringify(corpo), { status, headers: { "content-type": "application/json" } });
}

describe("DadosPublicos: consultas reais com validação de formato", () => {
  it("CNPJ: valida 14 dígitos e devolve razão social, situação, CNAE, endereço e sócios", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      resposta({
        cnpj: "47960950000121",
        razao_social: "MAGAZINE LUIZA S/A",
        nome_fantasia: "MAGAZINE LUIZA",
        descricao_situacao_cadastral: "ATIVA",
        data_inicio_atividade: "1966-10-24",
        natureza_juridica: "Sociedade Anônima Fechada",
        capital_social: 100,
        porte: "DEMAIS",
        cnae_fiscal: 4712100,
        cnae_fiscal_descricao: "Comércio varejista de mercadorias em geral",
        descricao_tipo_de_logradouro: "RUA",
        logradouro: "BENEDITO FERNANDES",
        numero: "100",
        bairro: "Centro",
        municipio: "São Paulo",
        uf: "SP",
        cep: "01000000",
        ddd_telefone_1: "1130000000",
        email: "contato@exemplo.com",
        qsa: [{ nome_socio: "Fulano", qualificacao_socio: "Diretor", data_entrada_sociedade: "2010-01-01" }],
      }),
    );
    const d = new DadosPublicos({ requisitar: fetcher, agora: AGORA });
    const r = await d.cnpj("47.960.950/0001-21");
    expect(fetcher.mock.calls[0]![0]).toBe("https://brasilapi.com.br/api/cnpj/v1/47960950000121");
    expect(r.ok).toBe(true);
    expect(r.ack).toBe("HTTP 200");
    expect(r.dados?.razaoSocial).toBe("MAGAZINE LUIZA S/A");
    expect(r.dados?.cnaePrincipal.codigo).toBe(4712100);
    expect(r.dados?.endereco.municipio).toBe("São Paulo");
    expect(r.dados?.socios).toHaveLength(1);
    expect(() => d.cnpj("123")).toThrow(ErroEntrada);
  });

  it("resposta fora do formato ou recusa da fonte vira falha explícita, sem dado inventado", async () => {
    const formato = new DadosPublicos({
      requisitar: vi.fn<typeof fetch>().mockResolvedValue(resposta({ foo: 1 })),
      agora: AGORA,
    });
    const r1 = await formato.cep("78300000");
    expect(r1.ok).toBe(false);
    expect(r1.dados).toBeNull();
    expect(r1.erro).toMatch(/formato/);

    const recusa = new DadosPublicos({
      requisitar: vi
        .fn<typeof fetch>()
        .mockResolvedValue(resposta({ message: "Fonte temporariamente indisponível." }, 503)),
      agora: AGORA,
    });
    const r2 = await recusa.fipePreco("0010042");
    expect(r2.ok).toBe(false);
    expect(r2.erro).toContain("HTTP 503");

    const queda = new DadosPublicos({
      requisitar: vi.fn<typeof fetch>().mockRejectedValue(new Error("fetch failed")),
      agora: AGORA,
    });
    const r3 = await queda.cambio();
    expect(r3.ok).toBe(false);
    expect(r3.erro).toContain("fetch failed");
  });

  it("fonte sem JSON (HTML) é tratada como falha", async () => {
    const d = new DadosPublicos({
      requisitar: vi.fn<typeof fetch>().mockResolvedValue(new Response("<html>", { status: 200 })),
      agora: AGORA,
    });
    const r = await d.municipios("MT");
    expect(r.ok).toBe(false);
    expect(r.erro).toMatch(/sem JSON/);
  });

  it("IBGE população e malha: extrai valor e conta feições; valida código de município", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        resposta([
          {
            id: "93",
            variavel: "População residente",
            resultados: [
              {
                series: [{ localidade: { id: "5107958", nome: "Tangará da Serra (MT)" }, serie: { "2022": "106434" } }],
              },
            ],
          },
        ]),
      )
      .mockResolvedValueOnce(resposta({ type: "FeatureCollection", features: [{ type: "Feature" }] }));
    const d = new DadosPublicos({ requisitar: fetcher, agora: AGORA });
    const p = await d.populacao("5107958");
    expect(p.dados).toEqual({ municipio: "Tangará da Serra (MT)", ano: "2022", habitantes: 106434 });
    expect(String(fetcher.mock.calls[0]![0])).toContain("localidades=N6%5B5107958%5D");
    const m = await d.malhaMunicipio("5107958");
    expect(m.dados?.municipios).toBe(1);
    expect(() => d.populacao("123")).toThrow(ErroEntrada);
  });

  it("Banco Central SGS e PTAX convertem vírgula decimal e rejeitam série inválida", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(resposta([{ data: "17/12/2026", valor: "13,75" }]))
      .mockResolvedValueOnce(
        resposta({ value: [{ cotacaoCompra: 5.7, cotacaoVenda: 5.7001, dataHoraCotacao: "2026-12-17 13:10:00" }] }),
      );
    const d = new DadosPublicos({ requisitar: fetcher, agora: AGORA });
    const s = await d.sgs(432, 1);
    expect(s.dados).toEqual([{ data: "17/12/2026", valor: 13.75 }]);
    expect(String(fetcher.mock.calls[0]![0])).toContain("bcdata.sgs.432/dados/ultimos/1?formato=json");
    const p = await d.ptax(AGORA());
    expect(p.dados?.cotacaoVenda).toBeCloseTo(5.7001);
    expect(() => d.sgs(0)).toThrow(ErroEntrada);
  });

  it("câmbio, clima e geocodificação validam entradas e formato", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        resposta({ USDBRL: { bid: "5.7", ask: "5.71", high: "5.8", low: "5.6", create_date: "x" } }),
      )
      .mockResolvedValueOnce(
        resposta({
          current: { temperature_2m: 28, precipitation: 0, wind_speed_10m: 9 },
          daily: {
            time: ["2026-12-17"],
            temperature_2m_max: [31],
            temperature_2m_min: [23],
            precipitation_sum: [2],
            precipitation_probability_max: [80],
          },
        }),
      )
      .mockResolvedValueOnce(
        resposta({
          results: [
            {
              name: "Tangará da Serra",
              admin1: "Mato Grosso",
              country: "Brasil",
              latitude: -14.6,
              longitude: -57.5,
              population: 1,
              timezone: "America/Cuiaba",
            },
          ],
        }),
      );
    const d = new DadosPublicos({ requisitar: fetcher, agora: AGORA });
    const c = await d.cambio(["USD-BRL"]);
    expect(c.dados?.USDBRL?.venda).toBe(5.71);
    const t = await d.previsaoTempo(-14.62, -57.99, 1);
    expect(t.dados?.dias[0]?.chanceChuva).toBe(80);
    const g = await d.geocodificar("Tangará da Serra");
    expect(g.dados?.[0]?.uf).toBe("Mato Grosso");
    expect(() => d.cambio(["USD"])).toThrow(ErroEntrada);
    expect(() => d.previsaoTempo(200, 0)).toThrow(ErroEntrada);
  });

  it("cache por URL evita repetir a chamada dentro da janela", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(resposta([{ valor: "102", nome: "AGRALE" }]));
    const d = new DadosPublicos({ requisitar: fetcher, agora: AGORA });
    await d.fipeMarcas("caminhoes");
    const r = await d.fipeMarcas("caminhoes");
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(r.ack).toBe("cache");
  });

  it("catálogo expõe 16 consultas e o catálogo de integrações inclui todas", () => {
    expect(CONSULTAS_DADOS_PUBLICOS).toHaveLength(16);
    expect(CATALOGO_DADOS_PUBLICOS).toHaveLength(16);
    const ids = new Set(CATALOGO_INTEGRACOES.map((c) => c.id));
    for (const c of CONSULTAS_DADOS_PUBLICOS) expect(ids.has(c.id)).toBe(true);
  });
});

describe("rotas tRPC integracoes.dadosPublicos", () => {
  function contexto() {
    return {
      tenantId: T,
      usuarioId: "auditor",
      permissoes: new Set(["*"]),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    };
  }
  function modulo(fetcher: typeof fetch) {
    return criarModuloIntegracoes({
      repositorio: new RegistrosMemoria(),
      resolverEmpresa: async () => ({ id: E, nome: "Guimarães Construtora" }),
      pendenciasFiscal: () => [],
      feedValido: async () => true,
      iaConfigurada: true,
      requisitar: fetcher,
      requisitarCatalogo: fetcher,
      modoProducao: true,
      agora: AGORA,
    });
  }

  it("cep devolve o dado real e entrada inválida vira BAD_REQUEST", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      resposta({
        cep: "78300000",
        state: "MT",
        city: "Tangará da Serra",
        neighborhood: null,
        street: null,
        service: "open-cep",
      }),
    );
    const m = modulo(fetcher);
    const r = await m.router.createCaller(contexto()).dadosPublicos.cep({ site: "guimaraes", cep: "78300000" });
    expect(r.dados?.cidade).toBe("Tangará da Serra");
    await expect(
      m.router.createCaller(contexto()).dadosPublicos.cep({ site: "guimaraes", cep: "1" }),
    ).rejects.toThrow();
  });

  it("fonte fora do ar vira SERVICE_UNAVAILABLE; verificar grava evidência real por integração", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response("{}", { status: 500 }));
    const m = modulo(fetcher);
    await expect(
      m.router.createCaller(contexto()).dadosPublicos.municipios({ site: "guimaraes", uf: "MT" }),
    ).rejects.toMatchObject({
      code: "SERVICE_UNAVAILABLE",
    });
    const v = await m.router
      .createCaller(contexto())
      .dadosPublicos.verificar({ site: "guimaraes", id: "ibge-municipios" });
    expect(v.resultados).toHaveLength(1);
    expect(v.resultados[0]!.estado).toBe("falha");
    const item = v.lista.find((i) => i.id === "ibge-municipios")!;
    expect(item.estado).toBe("falha");
  });
});

describe("sondagem do catálogo: regras honestas de estado", () => {
  function contexto() {
    return {
      tenantId: T,
      usuarioId: "auditor",
      permissoes: new Set(["*"]),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    };
  }
  it("403/404/2xx e componente sem endpoint recebem estados diferentes", async () => {
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async (url) => {
      const u = String(url);
      if (u.includes("cub.org.br")) return new Response("", { status: 403 });
      if (u.includes("clicksign")) return new Response("", { status: 404 });
      if (u.includes("graph.facebook.com")) return new Response("", { status: 400 });
      return new Response("{}", { status: 200 });
    });
    const repo = new RegistrosMemoria();
    const m = criarModuloIntegracoes({
      repositorio: repo,
      resolverEmpresa: async () => ({ id: E, nome: "Guimarães Construtora" }),
      pendenciasFiscal: () => [],
      feedValido: async () => true,
      iaConfigurada: true,
      requisitar: fetcher,
      requisitarCatalogo: fetcher,
      modoProducao: true,
      agora: AGORA,
    });
    const verificar = m.router.createCaller(contexto()).verificar;
    const estado = async (id: string) => (await verificar({ site: "guimaraes", id })).find((i) => i.id === id)!;
    const cub = await estado("cub-mt");
    expect(cub.estado).toBe("configurada");
    expect(cub.detalhe).toMatch(/exige credencial|bloqueia/);
    const ass = await estado("assinatura");
    expect(ass.estado).toBe("falha");
    expect(ass.detalhe).toMatch(/não encontrado|respondeu HTTP 404/);
    const whats = await estado("whatsapp");
    expect(whats.estado).toBe("configurada");
    // Componente interno (sem endpoint público) não é sondado e continua pendente.
    const chamadasAntes = fetcher.mock.calls.length;
    const gantt = await estado("gantt");
    expect(fetcher.mock.calls.length).toBe(chamadasAntes);
    expect(gantt.estado).toBe("pendente");
    // Endereços públicos seguem o redirecionamento (gov.br, Caixa, Sefaz): parâmetro explícito.
    for (const [, init] of fetcher.mock.calls) {
      expect(init?.redirect).toBe("follow");
      expect(String((init?.headers as Record<string, string>)?.["user-agent"])).toMatch(/Mozilla/);
    }
  });
});

describe("DadosPublicos: reserva honesta quando a fonte principal recusa", () => {
  it("câmbio: AwesomeAPI 429 cai para a ExchangeRate-API aberta e informa a recusa", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(resposta({ code: "429", message: "Quota exceeded" }, 429))
      .mockResolvedValueOnce(
        resposta({
          result: "success",
          time_last_update_utc: "Thu, 17 Dec 2026 00:02:32 +0000",
          rates: { USD: 1, BRL: 5.5, EUR: 0.85 },
        }),
      );
    const d = new DadosPublicos({ requisitar: fetcher, agora: AGORA });
    const r = await d.cambio(["USD-BRL", "USD-EUR"]);
    expect(r.ok).toBe(true);
    expect(r.reserva).toBe("open-er-api");
    expect(r.recusaPrincipal).toContain("429");
    expect(r.dados?.USDBRL?.venda).toBe(5.5);
    expect(r.dados?.USDEUR?.venda).toBe(0.85);
    expect(String(fetcher.mock.calls[1]?.[0])).toBe("https://open.er-api.com/v6/latest/USD");
  });
  it("previsão: Open-Meteo 429 cai para a MET Norway com identificação no cabeçalho", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(resposta({ error: "rate" }, 429))
      .mockResolvedValueOnce(
        resposta({
          properties: {
            timeseries: [
              {
                time: "2026-12-17T18:00:00Z",
                data: {
                  instant: { details: { air_temperature: 31.2, wind_speed: 2.5 } },
                  next_1_hours: { details: { precipitation_amount: 0.4 } },
                },
              },
              {
                time: "2026-12-18T12:00:00Z",
                data: {
                  instant: { details: { air_temperature: 34.0, wind_speed: 3 } },
                  next_6_hours: { details: { precipitation_amount: 1.1 } },
                },
              },
            ],
          },
        }),
      );
    const d = new DadosPublicos({ requisitar: fetcher, agora: AGORA });
    const r = await d.previsaoTempo(-14.62, -57.99, 2);
    expect(r.ok).toBe(true);
    expect(r.reserva).toBe("met-no");
    expect(r.dados?.atual.temperaturaC).toBe(31.2);
    expect(r.dados?.atual.ventoKmh).toBe(9);
    expect(r.dados?.dias.length).toBe(2);
    expect(r.dados?.dias[0]?.data).toBe("2026-12-17");
    expect(r.dados?.dias[0]?.chuvaMm).toBe(0.4);
    const cab = new Headers(fetcher.mock.calls[1]?.[1]?.headers);
    expect(cab.get("user-agent")).toContain("KyttoGuimaraesIntegracoes");
  });
  it("quando principal e reserva falham, devolve erro explícito com os dois motivos", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(resposta({ erro: "x" }, 429));
    const d = new DadosPublicos({ requisitar: fetcher, agora: AGORA });
    const r = await d.cambio(["USD-BRL"]);
    expect(r.ok).toBe(false);
    expect(r.erro).toContain("429");
    expect(r.erro).toContain("reserva open-er-api");
    expect(r.dados).toBeNull();
  });
});

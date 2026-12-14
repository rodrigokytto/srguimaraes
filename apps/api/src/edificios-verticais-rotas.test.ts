import fastify from "fastify";
import { describe, expect, it } from "vitest";
import type { Sessao } from "./acesso.ts";
import { registrarConstrutoraAvancadaRotas } from "./construtora-avancada-rotas.ts";

const T1 = "00000000-0000-4000-8000-000000000001";

const sessaoEng: Sessao = {
  tenantId: T1,
  usuarioId: "eng-guimaraes",
  permissoes: ["construtora.ler", "construtora.orcar", "construtora.planejar"],
  site: "guimaraes",
  expiraEm: Date.now() + 3_600_000,
  empresaId: "empresa-guimaraes",
};

describe("Rotas de Edifícios Verticais (Prédios) e Copiloto de IA", () => {
  const criarApp = async () => {
    const app = fastify();
    await registrarConstrutoraAvancadaRotas(app, async (req) => {
      const auth = req.headers.authorization;
      if (auth === "Bearer eng") return sessaoEng;
      return null;
    });
    await app.ready();
    return app;
  };

  it("GET /api/construtora/edificios/tipologias deve retornar tipologias e 27 UFs CUB", async () => {
    const app = await criarApp();
    const res = await app.inject({
      method: "GET",
      url: "/api/construtora/edificios/tipologias",
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.tipologias.TORRE_RESIDENCIAL_PADRAO).toBeDefined();
    expect(body.tipologias.TORRE_RESIDENCIAL_LUXO).toBeDefined();
    expect(body.ufsCubDisponiveis.length).toBe(27);
    expect(body.ufsCubDisponiveis.some((u: any) => u.uf === "MT")).toBe(true);
  });

  it("POST /api/construtora/edificios/calcular deve exigir autenticação", async () => {
    const app = await criarApp();
    const res = await app.inject({
      method: "POST",
      url: "/api/construtora/edificios/calcular",
      payload: {
        tipologia: "TORRE_RESIDENCIAL_PADRAO",
        numeroPavimentosTipo: 16,
      },
    });

    expect(res.statusCode).toBe(401);
  });

  it("POST /api/construtora/edificios/calcular deve dimensionar torre residencial e retornar EAP, Curva ABC e Parecer IA", async () => {
    const app = await criarApp();
    const res = await app.inject({
      method: "POST",
      url: "/api/construtora/edificios/calcular",
      headers: { authorization: "Bearer eng" },
      payload: {
        nomeEdificio: "Torre Guimarães Royal",
        tipologia: "TORRE_RESIDENCIAL_PADRAO",
        uf: "MT",
        numeroPavimentosTipo: 18,
        numeroSubsolos: 2,
        unidadesPorAndar: 4,
        areaPrivativaPorUnidadeM2: 95,
        bdiPercentual: 24,
        acabamentoFachada: "VENTILADA_PORCELANATO",
        incluirPressurizacaoEscada: true,
      },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.orcamento).toBeDefined();
    expect(body.orcamento.edificio.totalPavimentos).toBe(22); // 2 subsolos + térreo + 18 tipo + ático
    expect(body.orcamento.areas.areaConstruidaRealTotalM2).toBeGreaterThan(8000);
    expect(body.orcamento.financeiro.custoDiretoTotalCentavos).toBeGreaterThan(2000000000); // > 20M R$
    expect(body.orcamento.curvaAbcInsumos.length).toBeGreaterThanOrEqual(10);
    expect(body.orcamento.eap.length).toBe(12);

    // Parecer IA
    expect(body.parecerIa).toBeDefined();
    expect(body.parecerIa.otimizacoesSugeridasPelaIa.length).toBe(4);
    expect(body.parecerIa.estrategiaComprasDiretas.length).toBe(5);
    expect(body.parecerIa.memorialDescritivoSintetico).toContain("LEI FEDERAL 4.591/64");
  });
});

import fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarRotasPlataformaAvancada } from "./plataforma-avancada-rotas.js";

describe("Rotas Fastify da Plataforma Avançada (IA, Imobiliária e Construtora)", () => {
  it("1. Consulta pós-venda unificado via endpoint público", async () => {
    const app = fastify();
    await registrarRotasPlataformaAvancada(app);

    const res = await app.inject({
      method: "POST",
      url: "/api/publico/ia/pos-venda/consultar",
      payload: { cpfCnpj: "000.111.222-33" },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.relatorio.cpfCnpjCliente).toBe("000.111.222-33");
  });

  it("2. Consulta base canônica regulatória com citação formal", async () => {
    const app = fastify();
    await registrarRotasPlataformaAvancada(app);

    const res = await app.inject({
      method: "POST",
      url: "/api/publico/ia/conhecimento/consultar-canonico",
      payload: { pergunta: "Qual o recuo obrigatório nas construções em Tangará da Serra?" },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.resultado.documentoTitulo).toContain("Código de Obras");
    expect(body.resultado.paginaCitada).toBe(34);
  });

  it("3. Busca imóveis por similaridade de cosseno", async () => {
    const app = fastify();
    await registrarRotasPlataformaAvancada(app);

    const res = await app.inject({
      method: "POST",
      url: "/api/publico/imoveis/busca-similaridade-cosseno",
      payload: {
        criterios: { precoAlvoCentavos: 50000000, bairroPreferencia: "Jardim Tarumã" },
      },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.totalEncontrados).toBeGreaterThan(0);
  });

  it("4. Simula vendas na planta da construtora com Tabela SAC", async () => {
    const app = fastify();
    await registrarRotasPlataformaAvancada(app);

    const res = await app.inject({
      method: "POST",
      url: "/api/publico/construtora/avancado/vendas-planta",
      payload: {
        valorImovelCentavos: 60000000,
        valorEntradaCentavos: 12000000,
        mesesAteChaves: 18,
        projecaoInccAnualPct: 5.5,
        prazoFinanciamentoMeses: 180,
        taxaJurosAnualPosChavesPct: 11.0,
        sistemaAmortizacao: "SAC",
      },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.simulacao.sistemaAmortizacao).toBe("SAC");
  });

  it("5. Audita minuta de contrato da construtora conforme Lei 13.786/2018", async () => {
    const app = fastify();
    await registrarRotasPlataformaAvancada(app);

    const res = await app.inject({
      method: "POST",
      url: "/api/admin/construtora/avancado/auditoria-contrato",
      payload: {
        textoContrato: "Minuta de venda na planta. Quadro-resumo. Tolerância de 180 dias. Retenção de 50%.",
        aderePatrimonioAfetacao: true,
      },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.auditoria.toleranciaAtrasoPrazoDias).toBe(180);
  });
});

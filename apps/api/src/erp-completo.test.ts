import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarErp } from "./erp-rotas.ts";

describe("ERP Integrado Kytto - Suíte de Rotas e Módulos", () => {
  it("reserva as rotas financeiras simuladas para o modo de demonstração", async () => {
    const app = Fastify();
    await registrarErp(app);
    try {
      for (const url of ["/api/admin/razao/lancamentos", "/api/admin/fechamento-diario", "/api/admin/erp/ativos"]) {
        expect((await app.inject({ method: "GET", url })).statusCode).toBe(404);
      }
    } finally {
      await app.close();
    }
  });

  const prepararApp = async () => {
    const app = Fastify();
    await registrarErp(app, true);
    await app.ready();
    return app;
  };

  it("1. Financeiro & Razão: lista lançamentos, DRE analítica e fluxo de caixa", async () => {
    const app = await prepararApp();
    const respLanc = await app.inject({
      method: "GET",
      url: "/api/admin/razao/lancamentos",
    });
    expect(respLanc.statusCode).toBe(200);
    const lancamentos = JSON.parse(respLanc.body);
    expect(Array.isArray(lancamentos)).toBe(true);
    expect(lancamentos.length).toBeGreaterThan(0);

    const respDre = await app.inject({
      method: "GET",
      url: "/api/admin/razao/dre?periodoInicio=2026-11-01&periodoFim=2026-11-30",
    });
    expect(respDre.statusCode).toBe(200);
    const dre = JSON.parse(respDre.body);
    expect(dre).toHaveProperty("receitaBruta");
    expect(dre).toHaveProperty("resultadoLiquido");
  });

  it("2. Fechamento Diário: confere caixas balcão/móveis e executa homologação", async () => {
    const app = await prepararApp();
    const respCaixas = await app.inject({
      method: "GET",
      url: "/api/admin/fechamento-diario?data=2026-11-14",
    });
    expect(respCaixas.statusCode).toBe(200);
    const dados = JSON.parse(respCaixas.body);
    expect(dados.ok).toBe(true);
    expect(Array.isArray(dados.caixas)).toBe(true);
    expect(dados.totais).toHaveProperty("geral");
    expect(dados.totais).toHaveProperty("pix");

    const respFech = await app.inject({
      method: "POST",
      url: "/api/admin/fechamento-diario/executar",
      payload: { empresaId: "casanossa", fecharCaixasAbertos: true },
    });
    expect(respFech.statusCode).toBe(200);
    const fechamento = JSON.parse(respFech.body);
    expect(fechamento.ok).toBe(true);
    expect(fechamento.caixasFechados).toBeGreaterThan(0);
  });

  it("3. Patrimônio & Ativos: lista bens tombados com depreciação linear", async () => {
    const app = await prepararApp();
    const respAtivos = await app.inject({
      method: "GET",
      url: "/api/admin/erp/ativos",
    });
    expect(respAtivos.statusCode).toBe(200);
    const ativos = JSON.parse(respAtivos.body);
    expect(Array.isArray(ativos)).toBe(true);
    expect(ativos[0]).toHaveProperty("codigo_tombamento");
    expect(ativos[0]).toHaveProperty("taxa_depreciacao_anual");
    expect(ativos[0]).toHaveProperty("valor_residual");

    const respKpis = await app.inject({
      method: "GET",
      url: "/api/admin/erp/kpis",
    });
    expect(respKpis.statusCode).toBe(200);
    const kpis = JSON.parse(respKpis.body);
    expect(kpis.patrimonio.totalBens).toBe(6);
  });

  it("4. Compras & Almoxarifado Central: lista estoque ABC e ordens de compra", async () => {
    const app = await prepararApp();
    const respEstoque = await app.inject({
      method: "GET",
      url: "/api/erp/compras/estoque",
    });
    expect(respEstoque.statusCode).toBe(200);
    const estoque = JSON.parse(respEstoque.body);
    expect(estoque.sucesso).toBe(true);
    expect(Array.isArray(estoque.itens)).toBe(true);
    expect(estoque.itens[0]).toHaveProperty("curvaAbc");
    expect(estoque.itens[0]).toHaveProperty("precoReferenciaSinapiMt");

    const respOrdens = await app.inject({
      method: "GET",
      url: "/api/erp/compras/ordens",
    });
    expect(respOrdens.statusCode).toBe(200);
    const ordens = JSON.parse(respOrdens.body);
    expect(ordens.sucesso).toBe(true);
  });

  it("5. WhatsApp Cloud API & NPS: avalia canal oficial e régua de atendimento", async () => {
    const app = await prepararApp();
    const respNps = await app.inject({
      method: "GET",
      url: "/api/erp/whatsapp/nps",
    });
    expect(respNps.statusCode).toBe(200);
    const nps = JSON.parse(respNps.body);
    expect(nps.sucesso).toBe(true);
    expect(nps.scoreGeral).toBeGreaterThanOrEqual(95);
  });

  it("6. Governança Multi-Tenant & Fiscal MT: valida isolamento e SEFAZ-MT", async () => {
    const app = await prepararApp();
    const respGov = await app.inject({
      method: "GET",
      url: "/api/erp/governanca/tenants",
    });
    expect(respGov.statusCode).toBe(200);
    const gov = JSON.parse(respGov.body);
    expect(gov.sucesso).toBe(true);
    expect(gov.tenants.length).toBe(4);
    expect(gov.certificadoA1.status).toBe("VALIDO");

    const respFiscal = await app.inject({
      method: "GET",
      url: "/api/erp/fiscal/parametros-mt",
    });
    expect(respFiscal.statusCode).toBe(200);
    const fiscal = JSON.parse(respFiscal.body);
    expect(fiscal.sucesso).toBe(true);
    expect(fiscal.parametros).toHaveProperty("aliquotaIcmsInternaPadrao");
  });
});

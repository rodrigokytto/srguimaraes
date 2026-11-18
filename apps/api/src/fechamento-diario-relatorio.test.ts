import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarErp } from "./erp-rotas.js";

async function prepararApp() {
  const app = Fastify();
  await registrarErp(app);
  await app.ready();
  return app;
}

describe("ERP Fechamento Diário, Edição de Vendas & Relatório Detalhado", () => {
  it("deve editar e corrigir vendas e valores de um caixa com recálculo automático do saldo", async () => {
    const app = await prepararApp();
    const resp = await app.inject({
      method: "PUT",
      url: "/api/admin/fechamento-diario/caixas/cx-1",
      payload: {
        fundoTroco: 300.0,
        vendasDinheiro: 500.0,
        vendasPix: 2500.0,
        vendasCartaoDebito: 1000.0,
        vendasCartaoCredito: 2000.0,
        vendasFaturadas: 200.0,
        sangriasTotal: 500.0,
        suprimentosTotal: 100.0,
      },
    });
    expect(resp.statusCode).toBe(200);
    const dados = JSON.parse(resp.body);
    expect(dados.ok).toBe(true);
    // 300 + 500 + 2500 + 1000 + 2000 + 200 - 500 + 100 = 6100.0
    expect(dados.caixa.saldoSistema).toBe(6100.0);
    expect(dados.caixa.vendasPix).toBe(2500.0);
    expect(dados.caixa.vendasFaturadas).toBe(200.0);
  });

  it("deve executar fechamento diário geral e homologar caixas", async () => {
    const app = await prepararApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/admin/fechamento-diario/executar",
      payload: {
        empresaId: "todas",
        data: "2026-11-18",
        fechadoPor: "Auditoria Financeira",
      },
    });
    expect(resp.statusCode).toBe(200);
    const dados = JSON.parse(resp.body);
    expect(dados.ok).toBe(true);
    expect(dados.caixasFechados).toBeGreaterThanOrEqual(2);
    expect(dados).toHaveProperty("dataHomologacao");
  });

  it("deve gerar dados do relatório pericial de fechamento com hash SHA-256 e totais por meio", async () => {
    const app = await prepararApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/admin/fechamento-diario/relatorio?data=2026-11-18&empresaId=todas",
    });
    expect(resp.statusCode).toBe(200);
    const rel = JSON.parse(resp.body);
    expect(rel.ok).toBe(true);
    expect(rel.totais).toHaveProperty("geral");
    expect(rel.totais).toHaveProperty("pix");
    expect(rel.totais).toHaveProperty("dinheiro");
    expect(rel.totais).toHaveProperty("debito");
    expect(rel.totais).toHaveProperty("credito");
    expect(rel.hashFechamento).toBeDefined();
    expect(rel.hashFechamento.length).toBe(64);
  });
});

import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarErp } from "./erp-rotas.js";

describe("Rotas Fastify do ERP Avançado Casa Nova / Kytto", () => {
  it("POST /api/admin/erp/avancado/aging deve retornar aging de duplicatas e índice de inadimplência", async () => {
    const app = Fastify();
    await registrarErp(app);

    const resp = await app.inject({
      method: "POST",
      url: "/api/admin/erp/avancado/aging",
      payload: {
        titulos: [
          {
            id: "T-01",
            tipo: "receber",
            empresaId: "emp-1",
            contraparteNome: "Cliente X",
            contraparteCpfCnpj: "000.111.222-33",
            numeroDocumento: "FAT-10",
            dataEmissao: "2026-11-01",
            dataVencimento: "2026-11-30",
            valorOriginalCentavos: 100000,
            jurosMultaCentavos: 0,
            descontoCentavos: 0,
            status: "aberto",
          },
        ],
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.sucesso).toBe(true);
    expect(body.aging.totalGeralCentavos).toBe(100000);
  });

  it("POST /api/admin/erp/avancado/dre-ebitda deve apurar DRE com EBITDA CPC 26", async () => {
    const app = Fastify();
    await registrarErp(app);

    const resp = await app.inject({
      method: "POST",
      url: "/api/admin/erp/avancado/dre-ebitda",
      payload: {
        periodo: "2026-11",
        faturamentoBrutoCentavos: 20000000, // R$ 200.000,00
        impostosSobreFaturamentoCentavos: 2400000,
        cmvCspCentavos: 8000000,
        despesasVendasCentavos: 2500000,
        despesasAdministrativasCentavos: 1500000,
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.sucesso).toBe(true);
    expect(body.dre.ebitdaLajidaCentavos).toBeGreaterThan(0);
    expect(body.dre.margemEbitdaPct).toBeGreaterThan(0);
  });

  it("POST /api/admin/erp/avancado/boleto-hibrido deve emitir boleto Febraban com Pix", async () => {
    const app = Fastify();
    await registrarErp(app);

    const resp = await app.inject({
      method: "POST",
      url: "/api/admin/erp/avancado/boleto-hibrido",
      payload: {
        sacadoNome: "João da Silva",
        sacadoCpfCnpj: "123.456.789-00",
        valorCentavos: 35000,
        dataVencimento: "2026-12-15",
        numeroDocumento: "NF-104",
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.sucesso).toBe(true);
    expect(body.boleto.nossoNumero).toBeDefined();
    expect(body.boleto.pixCopiaEColaPayload).toContain("br.gov.bcb.pix");
  });

  it("POST /api/admin/erp/avancado/classificacao-fiscal-ia deve classificar produto por IA", async () => {
    const app = Fastify();
    await registrarErp(app);

    const resp = await app.inject({
      method: "POST",
      url: "/api/admin/erp/avancado/classificacao-fiscal-ia",
      payload: {
        descricao: "Armação Acetato Premium Tartaruga",
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.sucesso).toBe(true);
    expect(body.classificacao.ncmSugerido).toBe("9003.11.00");
    expect(body.classificacao.aliquotaIcmsMtPct).toBe(17);
  });

  it("POST /api/admin/erp/avancado/curva-abc deve classificar estoque", async () => {
    const app = Fastify();
    await registrarErp(app);

    const resp = await app.inject({
      method: "POST",
      url: "/api/admin/erp/avancado/curva-abc",
      payload: {
        itens: [
          { codigo: "A1", descricao: "Item Alto Giro", saldo: 100, custoUnitarioCentavos: 10000 },
          { codigo: "B1", descricao: "Item Médio Giro", saldo: 20, custoUnitarioCentavos: 2000 },
        ],
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.sucesso).toBe(true);
    expect(body.itensClassificados.length).toBe(2);
  });

  it("POST /api/admin/erp/avancado/fechamento-contabil deve gerar balancete 4 colunas e SPED EFD", async () => {
    const app = Fastify();
    await registrarErp(app);

    const resp = await app.inject({
      method: "POST",
      url: "/api/admin/erp/avancado/fechamento-contabil",
      payload: {
        empresaCnpj: "12.345.678/0001-90",
        empresaRazaoSocial: "CASA NOVA GESTAO LTDA",
        mesAnoCompetencia: "2026-11",
        linhasContas: [
          {
            contaCodigo: "1.1.1.01",
            contaDescricao: "Caixa",
            saldoAnteriorCentavos: 50000,
            debitosPeriodoCentavos: 100000,
            creditosPeriodoCentavos: 80000,
            saldoAtualCentavos: 70000,
            natureza: "D",
          },
        ],
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.sucesso).toBe(true);
    expect(body.pacote.arquivoBalanceteTexto).toContain("BALANCETE DE VERIFICAÇÃO");
    expect(body.pacote.arquivoSpedFiscalEfd).toContain("|0000|018|");
  });
});

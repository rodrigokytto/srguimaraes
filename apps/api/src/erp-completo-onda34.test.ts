import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarErpCompletoOnda34 } from "./erp-completo-onda34.ts";

describe("ERP Completo - Onda v34", () => {
  const criarApp = async () => {
    const app = Fastify();
    await registrarErpCompletoOnda34(app);
    await app.ready();
    return app;
  };

  it("1. Deve consultar saldo e dados da Conta Digital Própria (BaaS)", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/erp/conta-digital/saldo-extrato?empresa=imobiliaria",
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.subconta.empresa).toContain("Imobiliários");
    expect(body.subconta.saldos.saldoDisponivelCentavos).toBeGreaterThan(0);
    expect(body.bancoProvedorBaaS).toContain("Casa Nova Bank");
  });

  it("2. Deve executar split de pagamentos em tempo real entre empresas do grupo", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/erp/conta-digital/split-pagamentos",
      payload: {
        transacaoOrigemId: "TX-VENDA-IMOB-1020",
        valorBrutoCentavos: 1000000,
        divisaoSplit: [
          {
            empresaOuFavorecido: "Casa Nova Imobiliária (Corretagem)",
            chavePixOuConta: "financeiro@casanova.kytto.com.br",
            percentualSplit: 50,
            tipoRetencaoTributariaPct: 6,
          },
          {
            empresaOuFavorecido: "Parceiro Corretor Vendedor",
            chavePixOuConta: "corretor@gmail.com",
            percentualSplit: 50,
            tipoRetencaoTributariaPct: 11,
          },
        ],
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.splitLiquidado.quantidadeRecebedores).toBe(2);
    expect(body.splitLiquidado.detalhesRepasses[0].statusRepassePix).toContain("LIQUIDADO_INSTANTANEO");
  });

  it("3. Deve consultar status do Cofre de Certificado Digital A1 protegido por KMS/HSM", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/erp/fiscal/cofre-certificado-a1/status",
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.cofreCertificadoA1.statusCofre).toBe("ATIVO_E_HOMOLOGADO");
    expect(body.cofreCertificadoA1.certificado.statusValidade).toBe("VIGENTE");
    expect(body.cofreCertificadoA1.operacoesAutorizadas.length).toBeGreaterThanOrEqual(4);
  });

  it("4. Deve criar pedido de e-commerce com cálculo de frete e cupom de desconto", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/erp/vendas/e-commerce/pedidos",
      payload: {
        clienteNome: "Luciana Martins",
        clienteCpf: "12345678900",
        cepDestino: "78300-000",
        cupomDesconto: "CASANOVA10",
        itens: [
          {
            produtoId: "LNT-MULTI-01",
            descricao: "Lente Multifocal Digital Premium",
            quantidade: 1,
            precoUnitarioCentavos: 85000,
          },
        ],
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.pedidoEcommerce.financeiro.descontoCupomCentavos).toBe(8500);
    expect(body.pedidoEcommerce.entrega.custoFreteCentavos).toBe(0);
    expect(body.pedidoEcommerce.pagamentoPix.chavePixCopiaECola).toContain("BR.GOV.BCB.PIX");
  });

  it("5. Deve retornar hub de marketplaces com estoques sincronizados em tempo real", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/erp/vendas/marketplaces/hub",
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.marketplacesConectados.length).toBe(3);
    expect(body.marketplacesConectados[0].canal).toContain("Mercado Livre");
  });

  it("6. Deve processar transação em hub multi-gateway com fallback", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/erp/financeiro/gateways-hub/processar",
      payload: {
        valorCentavos: 45000,
        formaPagamento: "cartao_credito",
        gatewayPrioritario: "asaas",
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.orquestracaoPagamento.statusTransacao).toBe("APROVADA_IMEDIATO");
    expect(body.orquestracaoPagamento.gatewayUtilizado).toBe("asaas");
  });

  it("7. Deve executar conferência 3-way match em recebimento de compras", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/erp/compras/recebimento-3way-match",
      payload: {
        pedidoCompraId: "PED-COMPRA-2026-881",
        chaveAcessoNfe: "51261134567890000112550010000100481004891234",
        quantidadeRecebidaFisica: 50.0,
        quantidadePedido: 50.0,
        valorUnitarioNfeCentavos: 3850,
        valorUnitarioPedidoCentavos: 3850,
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.conferencia3WayMatch.resultadoFinal).toBe("3WAY_MATCH_APROVADO");
  });
});

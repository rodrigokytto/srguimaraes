import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarOticaOnda33 } from "./otica-onda33.ts";

describe("Ótica Especializada - Onda v33", () => {
  const criarApp = async () => {
    const app = Fastify();
    await registrarOticaOnda33(app);
    await app.ready();
    return app;
  };

  it("1. Deve registrar venda balcão PDV com baixa no kardex de estoque e chave NFC-e", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/otica/vendas/pdv-balcao",
      payload: {
        lojaId: "otica-loja-01",
        vendedorNome: "Camila Vendedora",
        clienteNome: "Fernando Silva",
        clienteCpf: "12345678900",
        itensVenda: [
          {
            codigoEan: "7891234567890",
            descricao: "Armação Acetato Premium Tartaruga",
            tipo: "armacao",
            loteEstoque: "LOT-2026-ARM-01",
            quantidade: 1,
            valorUnitarioCentavos: 45000,
          },
          {
            codigoEan: "7899876543210",
            descricao: "Lentes Multifocais Digitais Antirreflexo",
            tipo: "lente_oftalmica",
            loteEstoque: "LOT-2026-LNT-05",
            quantidade: 1,
            valorUnitarioCentavos: 55000,
          },
        ],
        formaPagamento: "pix",
        parcelas: 1,
      },
    });

    if (resp.statusCode !== 200) {
      console.error("DEBUG TESTE 1 ERRO:", resp.body);
    }

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.venda.documentoFiscal.modelo).toContain("NFC-e");
    expect(body.venda.documentoFiscal.chaveAcesso.length).toBe(44);
    expect(body.venda.movimentacaoKardex.length).toBe(2);
    expect(body.venda.movimentacaoKardex[0].statusEstoque).toBe("BAIXA_CONFIRMADA");
  });

  it("rota antiga de receita responde 410 (dado sensível fora do módulo próprio)", async () => {
    const app = await criarApp();
    const resp = await app.inject({ method: "POST", url: "/api/otica/receitas/registro-sensivel-lgpd", payload: {} });
    expect(resp.statusCode).toBe(410);
  });

  it("3. Deve calcular probabilidade de recompra Weibull e formatar notificação WAHA", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/otica/relacionamento/regua-disparo-recompra-weibull",
      payload: {
        clienteNome: "Luciana Martins",
        clienteTelefone: "65998765432",
        diasDesdeUltimaReceita: 420,
        lojaPreferenciaId: "otica-loja-01",
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.reguaDisparada).toBe(true);
    expect(body.modeloWeibull.estagioCiclo).toBe("fadiga_visual_iminente");
    expect(body.canalDisparo).toContain("WAHA");
    expect(body.mensagemFormatadaWaha).toContain("Ótica Casa Nova");
  });

  it("4. Deve acionar especialista IA de estoque das 4 lojas de Tangará da Serra", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/otica/ia/especialista-estoque",
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.especialistaIaEstoque.lojasMonitoradas).toBe(4);
    expect(body.especialistaIaEstoque.alertasRessuprimento.length).toBeGreaterThanOrEqual(2);
    expect(body.especialistaIaEstoque.curvaAbcEstoque.classeA.percentualFaturamento).toBeGreaterThan(70);
  });

  it("5. Deve gerenciar OS de laboratório e disparar aviso 'óculos prontos' via WAHA ao concluir", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/otica/laboratorio/ordem-servico-os",
      payload: {
        ordemNumero: "OS-LAB-2026-0044",
        clienteNome: "Fernando Silva",
        clienteTelefone: "65998765432",
        lojaId: "otica-loja-01",
        armacaoModelo: "Acetato Tartaruga",
        lenteDescricao: "Multifocal 1.67",
        etapaLaboratorio: "concluido",
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.ordemServicoLaboratorio.statusGeral).toBe("PRONTO_PARA_RETIRADA");
    expect(body.ordemServicoLaboratorio.wahaNotificacaoCliente.disparada).toBe(true);
    expect(body.ordemServicoLaboratorio.wahaNotificacaoCliente.mensagem).toContain("já estão prontos para retirada");
  });

  it("6. Deve retornar indicadores reais consolidados das 4 lojas de Tangará da Serra", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/otica/gestao/indicadores-reais-lojas",
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.indicadoresConsolidados.desempenhoPorLoja.length).toBe(4);
    expect(body.indicadoresConsolidados.faturamentoTotalMensalCentavos).toBeGreaterThan(15000000);
  });
});

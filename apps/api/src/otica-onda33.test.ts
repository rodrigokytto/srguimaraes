import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import { type DepsOticaOnda33, registrarOticaOnda33 } from "./otica-onda33.ts";

describe("Ótica Especializada - Onda v33", () => {
  const criarApp = async (deps: DepsOticaOnda33 = {}) => {
    const app = Fastify();
    await registrarOticaOnda33(app, deps);
    await app.ready();
    return app;
  };
  const venda = {
    chave: "otica-venda-0001",
    lojaId: "otica-loja-01",
    clienteNome: "Consumidor Sintético",
    itensVenda: [
      {
        descricao: "Armação Acetato",
        tipo: "armacao",
        ncm: "9003.11.00",
        quantidade: 1,
        valorUnitarioCentavos: 45000,
      },
    ],
    formaPagamento: "pix",
  };

  it("1. Venda balcão sem emissor configurado responde 503 (nada de chave montada aqui)", async () => {
    const app = await criarApp();
    const resp = await app.inject({ method: "POST", url: "/api/otica/vendas/pdv-balcao", payload: venda });
    expect(resp.statusCode).toBe(503);
    expect(resp.json().erro).toContain("não configurado");
  });

  it("1b. Venda balcão chama emitirNfce e devolve a chave do provedor; item sem NCM é recusado", async () => {
    const chave = `51${"7".repeat(42)}`;
    const emitirNfce = vi.fn(async () => ({
      estado: "autorizada",
      numero: "15",
      serie: "1",
      chaveAcesso: chave,
      protocolo: "151260000000099",
      qrcodeUrl: "https://www.sefaz.mt.gov.br/nfce/consultanfce?p=x",
      urlConsulta: null,
      mensagem: null,
      ambiente: "homologacao",
      cnpjEmitente: "00000000000000",
    }));
    const app = await criarApp({ emitirNfce });
    const resp = await app.inject({
      method: "POST",
      url: "/api/otica/vendas/pdv-balcao",
      payload: venda,
      headers: { authorization: "Bearer x" },
    });
    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.venda.documentoFiscal.chaveAcesso).toBe(chave);
    expect(body.venda.documentoFiscal.protocoloAutorizacao).toBe("151260000000099");
    const [autorizacao, entrada] = emitirNfce.mock.calls[0] as unknown as [string, { itens: { ncm: string }[] }];
    expect(autorizacao).toBe("Bearer x");
    expect(entrada.itens[0]!.ncm).toBe("9003.11.00");
    const semNcm = await app.inject({
      method: "POST",
      url: "/api/otica/vendas/pdv-balcao",
      payload: { ...venda, itensVenda: [{ ...venda.itensVenda[0], ncm: undefined }] },
    });
    expect(semNcm.statusCode).toBe(400);
  });

  it("1c. Erro do emissor (sessão, permissão, Focus) sai com o status dele", async () => {
    const app = await criarApp({
      emitirNfce: async () => {
        throw Object.assign(new Error("Seu perfil não tem permissão para esta ação."), { status: 403 });
      },
    });
    const resp = await app.inject({ method: "POST", url: "/api/otica/vendas/pdv-balcao", payload: venda });
    expect(resp.statusCode).toBe(403);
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

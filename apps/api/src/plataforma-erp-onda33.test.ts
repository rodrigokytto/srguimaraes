import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarPlataformaErpOnda33 } from "./plataforma-erp-onda33.ts";

describe("Plataforma, Event-Driven Sync e ERP - Onda v33", () => {
  const criarApp = async () => {
    const app = Fastify();
    await registrarPlataformaErpOnda33(app);
    await app.ready();
    return app;
  };

  it("1. O barramento em memória saiu (eventos do ERP no outbox persistido)", async () => {
    const app = await criarApp();
    expect(
      (await app.inject({ method: "POST", url: "/api/eventos/barramento-interno/publicar", payload: {} })).statusCode,
    ).toBe(404);
    expect((await app.inject({ method: "GET", url: "/api/eventos/barramento-interno/eventos" })).statusCode).toBe(404);
  });

  it("2. Deve rotear mensagem SDR / Pós-Venda diretamente pelo proxy WAHA", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/plataforma/atendimento/waha-roteador-unificado",
      payload: {
        telefoneCliente: "65998765432",
        nomeCliente: "Juliana Andrade",
        frenteNegocio: "imobiliaria",
        mensagemTexto: "Seu contrato de locação está disponível para assinatura digital!",
        tipoAtendimento: "pos_venda",
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.despachoWaha.servico).toContain("WAHA");
    expect(body.despachoWaha.autenticacaoMetaCloudApiBypass).toBe(true);
    expect(body.despachoWaha.status).toBe("ENVIADO_SUCESSO");
  });

  it("3. Deve registrar 2º voto colegiado na Mesa de Crédito", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/credito/mesa/segundo-voto-colegiado",
      payload: {
        propostaId: "PROP-CRED-2026-99",
        clienteNome: "Carlos Eduardo Souza",
        valorSolicitadoCentavos: 35000000,
        scorePrimeiroVotoMotor: 820,
        parecerPrimeiroVoto: "APROVADO",
        diretorResponsavel: "Diretoria de Crédito do Grupo",
        decisaoSegundoVoto: "HOMOLOGADO_COMITE",
        justificativaTecnica:
          "Capacidade de pagamento comprovada com margem consignável e patrimônio imobiliário compatível.",
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.comiteCredito.statusFinalProposta).toBe("CREDITO_CONCEDIDO");
    expect(body.comiteCredito.segundoVotoDiretoria.decisao).toBe("HOMOLOGADO_COMITE");
  });

  it("4. Deve consultar base de documentos regulatórios com versão e página citada", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/plataforma/ia/base-conhecimento-documentos/consultar",
      payload: {
        termoBusca: "NBR 15575 desempenho acústico",
        categoriaDocumento: "nbr_15575_desempenho",
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.respostasCitadas.length).toBeGreaterThanOrEqual(1);
    expect(body.respostasCitadas[0].pagina).toBe(42);
    expect(body.respostasCitadas[0].norma).toContain("NBR 15575");
  });

  it("5. A frente de caixa que só ecoava saiu (PDV gravado em erp-pdv.ts)", async () => {
    const app = await criarApp();
    expect(
      (await app.inject({ method: "POST", url: "/api/erp/vendas/pdv-frente-caixa", payload: {} })).statusCode,
    ).toBe(404);
  });

  it("6. A conciliação que marcava tudo como conciliado saiu (vive no razão, com conferência)", async () => {
    const app = await criarApp();
    const resp = await app.inject({ method: "POST", url: "/api/erp/financeiro/conciliacao-ofx-cnab", payload: {} });
    expect(resp.statusCode).toBe(404);
  });

  it("7. A folha com alíquotas fixas saiu (folha gravada em erp-folha.ts)", async () => {
    const app = await criarApp();
    expect(
      (await app.inject({ method: "POST", url: "/api/erp/rh/folha-comissoes-esocial", payload: {} })).statusCode,
    ).toBe(404);
  });

  it("8. SPED com 7 linhas fixas e CNPJ fictício saiu (agora gerado do razão em fiscal-erp-rotas.ts)", async () => {
    const app = await criarApp();
    const resp = await app.inject({ method: "GET", url: "/api/erp/fiscal/exportar-sped-contador?mes=2026-11" });
    expect(resp.statusCode).toBe(404);
  });
});

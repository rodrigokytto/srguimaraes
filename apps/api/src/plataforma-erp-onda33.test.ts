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

  it("1. Deve publicar e consultar eventos no Barramento Interno (Nossa Gente ⇄ Ultra)", async () => {
    const app = await criarApp();
    const respPub = await app.inject({
      method: "POST",
      url: "/api/eventos/barramento-interno/publicar",
      payload: {
        origemSistema: "nossa_gente",
        destinoSistema: "ultra",
        tipoEvento: "COLABORADOR_ADMITIDO",
        dadosPayload: {
          colaboradorId: "colab-9921",
          nome: "Juliana Andrade",
          cargo: "Consultora Imobiliária",
        },
      },
    });

    expect(respPub.statusCode).toBe(200);
    const bodyPub = respPub.json();
    expect(bodyPub.ok).toBe(true);
    expect(bodyPub.padraoArquitetura).toContain("Event-Driven Internal Sync");
    expect(bodyPub.eventoPublicado.id).toContain("EVT-");

    const respGet = await app.inject({
      method: "GET",
      url: "/api/eventos/barramento-interno/eventos",
    });
    expect(respGet.statusCode).toBe(200);
    const bodyGet = respGet.json();
    expect(bodyGet.eventos.length).toBeGreaterThanOrEqual(2);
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

  it("5. Deve registrar operação de frente de caixa PDV no ERP", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/erp/vendas/pdv-frente-caixa",
      payload: {
        empresaId: "otica",
        operadorCaixaNome: "Marcos Operador",
        tipoOperacao: "venda_balcao",
        valorCentavos: 185000,
        historicoOuMotivo: "Venda de armação solar com cupom NFC-e",
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.operacaoPdv.protocoloPdv).toContain("PDV-OTI-");
    expect(body.operacaoPdv.valorCentavos).toBe(185000);
  });

  it("6. Deve processar conciliação bancária de extrato OFX/CNAB com lançamentos do razão", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/erp/financeiro/conciliacao-ofx-cnab",
      payload: {
        bancoCodigo: "748_sicredi",
        tipoArquivo: "ofx_extrato",
        nomeArquivo: "extrato_sicredi_novembro_2026.ofx",
        linhasLancamentos: [
          {
            dataTransacao: "2026-11-20",
            documentoOuNossoNumero: "DOC-88912",
            descricao: "RECEBIMENTO PIX CLIENTE ALUGUEL",
            valorCentavos: 250000,
            tipoMovimento: "credito",
          },
          {
            dataTransacao: "2026-11-21",
            documentoOuNossoNumero: "DOC-88913",
            descricao: "PAGAMENTO FORNECEDOR CIMENTO",
            valorCentavos: -120000,
            tipoMovimento: "debito",
          },
        ],
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.conciliacaoBancaria.taxaSucessoConciliacaoPct).toBe(100.0);
    expect(body.conciliacaoBancaria.totalLinhasConciliadas).toBe(2);
  });

  it("7. Deve processar folha de pagamento, apurar comissões e gerar evento eSocial S-1200", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/erp/rh/folha-comissoes-esocial",
      payload: {
        mesCompetencia: "2026-11",
        beneficiarios: [
          {
            cpf: "12345678900",
            nome: "Rodrigo Gonçalves",
            cargo: "corretor_imobiliario",
            salarioBaseCentavos: 0,
            comissoesVendasCentavos: 1250000,
          },
          {
            cpf: "98765432100",
            nome: "José Roberto Encanador",
            cargo: "tecnico_resolve",
            salarioBaseCentavos: 280000,
            comissoesVendasCentavos: 145000,
          },
        ],
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.folhaPagamentoComissoes.eventoEsocial).toContain("S-1200");
    expect(body.folhaPagamentoComissoes.totalColaboradores).toBe(2);
  });

  it("8. Deve exportar arquivo SPED Fiscal para envio ao contador", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/erp/fiscal/exportar-sped-contador?mes=2026-11",
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.exportacaoSped.layout).toContain("SPED Fiscal");
    expect(body.exportacaoSped.conteudoArquivoTxt).toContain("|0000|");
    expect(body.exportacaoSped.conteudoArquivoTxt).toContain("|9999|");
  });
});

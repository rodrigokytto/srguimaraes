import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarConstrutoraOnda33 } from "./construtora-onda33.ts";

describe("Construtora & Engenharia - Onda v33", () => {
  const criarApp = async () => {
    const app = Fastify();
    await registrarConstrutoraOnda33(app);
    await app.ready();
    return app;
  };

  it("1. Deve listar obras reais com orçamentos SINAPI em versões e cronograma físico-financeiro", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/construtora/obras-sinapi-cronograma/detalhes",
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.totalObras).toBeGreaterThanOrEqual(2);
    expect(body.bdiPadraoMatoGrosso).toBe(22.5);

    const obra1 = body.obras[0];
    expect(obra1.nome).toBe("Residencial Tangará das Palmeiras");
    expect(obra1.responsavelTecnico.crea).toContain("CREA-MT");
    expect(obra1.orcamentoVersoes.length).toBeGreaterThanOrEqual(2);
    expect(obra1.composicoesSinapi.length).toBeGreaterThanOrEqual(4);
    expect(obra1.cronogramaFisicoFinanceiro.length).toBeGreaterThanOrEqual(5);
  });

  it("2. Deve registrar medição física de campo e calcular valor financeiro liberado", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/construtora/obras-sinapi-cronograma/medicao",
      payload: {
        obraId: "obra-tga-01",
        etapa: "alvenaria",
        avancoMedidoPercentualEtapa: 75,
        engenheiroResponsavel: "Eng. Rodrigo Ribeiro Gonçalves",
        observacoes: "Alvenarias do bloco A concluídas conforme projeto executivo",
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.protocoloMedicao).toContain("MED-TGA-");
    expect(body.aprovacaoAutomaticaBanco).toBe(true);
    expect(body.valorLiberadoMedicao).toBeGreaterThan(0);
  });

  it("3. Deve retornar monitor real de índices econômicos da construção (INCC, CUB-MT, SINAPI, BACEN)", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/construtora/indices-economicos-reais",
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.dadosOficiais.inccM.variacaoAcumulada12MesesPct).toBe(5.18);
    expect(body.dadosOficiais.cubMt.cubMedioGeralM2).toBe(2748.9);
    expect(body.dadosOficiais.sinapiMt.bdiReferencialMatoGrossoPct).toBe(22.5);
    expect(body.dadosOficiais.commoditiesTangara.length).toBeGreaterThanOrEqual(5);
  });

  it("4. Deve calcular reajuste de parcela de venda na planta pelo INCC-M", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/construtora/reajuste-parcela-incc",
      payload: {
        valorParcelaBase: 2500.0,
        dataContratoBase: "2025-01",
        mesCompetenciaReajuste: "2026-10",
        inccBase: 1092.15,
        inccAtual: 1148.65,
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.calculoReajusteIncc.valorParcelaCorrigida).toBeGreaterThan(2500);
    expect(body.calculoReajusteIncc.variacaoInccAcumuladaPct).toBeCloseTo(5.173, 2);
  });

  it("5. Deve atender dúvidas de lançamentos com Guimaraes Construtora via WAHA", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/construtora/atendimento-lancamentos/waha-chat",
      payload: {
        clienteNome: "Luciana Martins",
        clienteTelefone: "65998765432",
        duvidaOuMensagem: "Qual a entrada do Tangará das Palmeiras e quando fica pronto?",
        empreendimentoId: "obra-tga-01",
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.canal).toContain("WAHA");
    expect(body.respostaGeradaWhatsApp).toContain("Guimaraes");
    expect(body.respostaGeradaWhatsApp).toContain("Tangará das Palmeiras");
  });

  it("6. Deve gerar roteiro audiovisual da obra a partir de dados 3D/SKP", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/construtora/marketing/roteiro-obra-skp",
      payload: {
        obraId: "obra-tga-01",
        formato: "reels_tiktok",
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.roteiroVideoObra.cenas.length).toBe(4);
    expect(body.roteiroVideoObra.resolucao).toBe("1080x1920");
  });
});

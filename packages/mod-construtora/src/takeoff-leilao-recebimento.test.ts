import { describe, expect, it } from "vitest";
import {
  executarTakeoffProjetoEngenharia,
  PROJETOS_TAKEOFF_PADRAO,
  RECEBIMENTOS_CANTEIRO_PADRAO,
  SESSOES_LEILAO_REVERSO_PADRAO,
  simularNovaRodadaLeilaoReverso,
  validarConferenciaCegaThreeWayMatch,
} from "./takeoff-leilao-recebimento.js";

describe("Onda 12: Takeoff BIM/CAD IA, Leilão Reverso e Recebimento Físico 3-Way Match", () => {
  it("deve listar projetos de engenharia de grande porte (IFC e DWG) com códigos SINAPI-MT e NCM", () => {
    expect(PROJETOS_TAKEOFF_PADRAO.length).toBeGreaterThanOrEqual(2);
    const ifc = PROJETOS_TAKEOFF_PADRAO[0];
    expect(ifc?.formato).toBe("IFC");
    expect(ifc?.tamanhoMb).toBeGreaterThan(100);
    expect(ifc?.precisaoExtracaoPercentual).toBeGreaterThan(98);
    expect(ifc?.itensExtraidos.length).toBeGreaterThanOrEqual(4);
    expect(ifc?.itensExtraidos[0]?.codigoSinapiMt).toBe("00001379");
  });

  it("deve recalcular quantitativos de takeoff aplicando escala de área construída e perda técnica TCPO", () => {
    const original = executarTakeoffProjetoEngenharia({ projetoId: "TAKEOFF-BIM-2026-01", fatorEscalaArea: 1 });
    const escalado = executarTakeoffProjetoEngenharia({ projetoId: "TAKEOFF-BIM-2026-01", fatorEscalaArea: 1.5 });

    expect(escalado.areaConstruidaM2).toBeGreaterThan(original.areaConstruidaM2);
    expect(escalado.totalEstimadoSinapiCentavos).toBeGreaterThan(original.totalEstimadoSinapiCentavos);
  });

  it("deve executar rodada extra de leilão reverso reduzindo o lance vencedor e aumentando a economia TCO", () => {
    const sessaoInicial = SESSOES_LEILAO_REVERSO_PADRAO[0];
    expect(sessaoInicial).toBeDefined();

    const sessaoAtualizada = simularNovaRodadaLeilaoReverso({
      leilaoId: "LEILAO-NC-2026-0041",
      descontoAdicionalPercentual: 3.0,
    });

    expect(sessaoAtualizada.rodadasNegociacao.length).toBe((sessaoInicial?.rodadasNegociacao.length ?? 0) + 1);
    expect(sessaoAtualizada.lanceVencedorFinalCentavos).toBeLessThan(sessaoInicial?.lanceVencedorFinalCentavos ?? 0);
    expect(sessaoAtualizada.economiaPercentual).toBeGreaterThan(sessaoInicial?.economiaPercentual ?? 0);
    expect(sessaoAtualizada.ataJulgamentoHashSha256).toHaveLength(64);
  });

  it("deve aprovar o 3-Way Match (OC x NF-e x Contagem Cega) quando quantidades e chave de 44 dígitos conferem", () => {
    const resultado = validarConferenciaCegaThreeWayMatch({
      ordemCompraId: "OC-2026-8812",
      chaveNfe44: "51261109432111000155550010000442191984210350",
      valorTotalCentavos: 509000,
      itens: [
        { sku: "CIM-CP2-50", qtdOrdemCompra: 60, qtdNotaFiscal: 60, qtdContadaCanteiro: 60 },
        { sku: "ACO-CA50-10", qtdOrdemCompra: 40, qtdNotaFiscal: 40, qtdContadaCanteiro: 40 },
      ],
    });

    expect(resultado.aprovadoThreeWayMatch).toBe(true);
    expect(resultado.statusThreeWayMatch).toBe("CONFERIDO_100_PORCENTO");
    expect(resultado.liberacaoFinanceiraPixAutorizada).toBe(true);
    expect(resultado.divergencias).toHaveLength(0);
    expect(resultado.comprovanteHash).toHaveLength(64);
  });

  it("deve bloquear a liberação financeira PIX quando houver divergência na contagem física de canteiro", () => {
    const resultado = validarConferenciaCegaThreeWayMatch({
      ordemCompraId: "OC-2026-8812",
      chaveNfe44: "51261109432111000155550010000442191984210350",
      valorTotalCentavos: 509000,
      itens: [{ sku: "CIM-CP2-50", qtdOrdemCompra: 60, qtdNotaFiscal: 60, qtdContadaCanteiro: 55 }],
    });

    expect(resultado.aprovadoThreeWayMatch).toBe(false);
    expect(resultado.statusThreeWayMatch).toBe("DIVERGENCIA_DETECTADA");
    expect(resultado.liberacaoFinanceiraPixAutorizada).toBe(false);
    expect(resultado.divergencias.length).toBeGreaterThan(0);
    expect(RECEBIMENTOS_CANTEIRO_PADRAO[0]?.liberacaoFinanceiraPixAutorizada).toBe(true);
  });
});

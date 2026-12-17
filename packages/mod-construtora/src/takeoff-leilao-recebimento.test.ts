import { describe, expect, it } from "vitest";
import { emitirOrdemCompraRealComPersistencia } from "./integracoes-compras-mcp-llm.js";
import { RepositorioPedidosCompra } from "./pedidos-compra.js";
import { RepositorioRequisicoesCompra } from "./requisicoes-compra.js";
import {
  emitirPedidoVencedorLeilaoReverso,
  executarTakeoffProjetoEngenharia,
  executarValidacaoThreeWayMatchReal,
  listarRecebimentosCanteiroAsync,
  PROJETOS_TAKEOFF_PADRAO,
  processarUploadArquivoTakeoffReal,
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
    expect(resultado.statusThreeWayMatch).toBe("CONFERIDO_SEM_DIVERGENCIA");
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
  });

  it("não semeia recebimento conferido: sem conferência gravada, a lista é vazia", async () => {
    expect(await listarRecebimentosCanteiroAsync("tenant-sem-conferencia")).toEqual([]);
  });

  it("deve processar upload real de arquivo IFC de engenharia, calcular SHA-256 e gerar RequisicaoCompra persistida", async () => {
    const tenant = "tenant-teste-onda13";
    const res = await processarUploadArquivoTakeoffReal(tenant, "empresa-guimaraes", {
      nomeArquivo: "ESTRUTURAL_RESIDENCIAL_TARUMA_BLOCO_B.ifc",
      tamanhoBytes: 42_500_000,
      conteudoAmostra: "ISO-10303-21; #10=IFCWALL('01'); #11=IFCWALL('02'); #12=IFCSLAB('03'); #13=IFCCOLUMN('04');",
      obraNome: "Residencial Tarumã - Bloco B",
      areaConstruidaM2: 240,
    });
    expect(res.projeto.formato).toBe("IFC");
    expect(res.projeto.hashIntegridadeArquivo).toHaveLength(64);
    expect(res.requisicaoCriada.numero).toMatch(/^RC-/);
    const reqs = await RepositorioRequisicoesCompra.listar(tenant);
    expect(reqs.some((r) => r.id === res.requisicaoCriada.id)).toBe(true);
  });

  it("deve emitir Ordem de Compra Real e Pedido de Leilão Reverso gravando em RepositorioPedidosCompra", async () => {
    const tenant = "tenant-teste-onda13-po";
    const { ordem, pedidoCriado } = await emitirOrdemCompraRealComPersistencia({
      tenantId: tenant,
      empresaId: "empresa-guimaraes",
      obraDestino: "Residencial Tarumã - Casa 12",
      fornecedorNome: "Distribuidora Regional Tangará de Materiais Ltda",
      fornecedorCnpj: "09.432.111/0001-41",
      canalOrigem: "distribuidor_local",
      itens: [
        {
          sku: "CIM-CP2-50",
          descricao: "Cimento CP II 50kg Votoran",
          quantidade: 60,
          unidade: "saco",
          precoUnitarioReais: 39.5,
          totalReais: 2370,
        },
      ],
      freteReais: 0,
      difalReais: 0,
      condicaoPagamento: "PIX_IMEDIATO",
    });
    expect(ordem.dadosFiscais.chaveAcessoNfe44).toHaveLength(44);
    expect(pedidoCriado.numero).toMatch(/^PC-/);

    const pedidoLeilao = await emitirPedidoVencedorLeilaoReverso(tenant, "empresa-guimaraes", "LEILAO-NC-2026-0041");
    expect(pedidoLeilao.status).toBe("emitido");

    const validacao = await executarValidacaoThreeWayMatchReal(tenant, "empresa-guimaraes", {
      ordemCompraId: pedidoCriado.numero,
      chaveNfe44: ordem.dadosFiscais.chaveAcessoNfe44,
      valorTotalCentavos: 237000,
      itens: [{ sku: "CIM-CP2-50", qtdOrdemCompra: 60, qtdNotaFiscal: 60, qtdContadaCanteiro: 60 }],
    });
    expect(validacao.aprovadoThreeWayMatch).toBe(true);
    const gravados = await listarRecebimentosCanteiroAsync(tenant, "empresa-guimaraes");
    expect(gravados).toHaveLength(1);
    expect(gravados[0]?.statusThreeWayMatch).toBe("CONFERIDO_SEM_DIVERGENCIA");
    expect(await listarRecebimentosCanteiroAsync(tenant, "outra-empresa")).toEqual([]);

    const listaPedidos = await RepositorioPedidosCompra.listar(tenant);
    expect(listaPedidos.length).toBeGreaterThanOrEqual(2);
  });

  it("sem pedido de compra da empresa, recusa a conferência e não libera pagamento", async () => {
    const tenant = "tenant-teste-onda13-sem-pedido";
    await expect(
      executarValidacaoThreeWayMatchReal(tenant, "empresa-guimaraes", {
        ordemCompraId: "PC-INEXISTENTE",
        chaveNfe44: "1".repeat(44),
        valorTotalCentavos: 100000,
        itens: [{ sku: "X", qtdOrdemCompra: 1, qtdNotaFiscal: 1, qtdContadaCanteiro: 1 }],
      }),
    ).rejects.toThrow(/Pedido de compra não encontrado/);
    expect(await listarRecebimentosCanteiroAsync(tenant, "empresa-guimaraes")).toEqual([]);
  });
});

import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import {
  aplicarPadraoGlobalObra,
  atualizarMarcaModeloItemProjeto,
  configurarRepositorioKyttoIaDetalhamento,
  executarDetalhamentoCotacaoKyttoIa,
  gerarRequisicoesComprasDeProjetoKyttoIa,
  listarProjetosDetalhamentoAsync,
  obterProjetoDetalhamentoAsync,
  salvarProjetoDetalhamentoAsync,
} from "./kytto-ia-detalhamento-cotacao.ts";

describe("KyttoIA Detalhamento de Projetos, Cotação de Materiais e Fretes Regionais", () => {
  it("deve processar projeto de engenharia com detalhamento completo por 12 etapas e cotação de materiais e fretes", () => {
    const projeto = executarDetalhamentoCotacaoKyttoIa({
      nomeProjeto: "Casa Contemporânea 150m² Tangará da Serra",
      areaConstruidaM2: 150.0,
      cidadeDestino: "Tangará da Serra",
      ufDestino: "MT",
      padraoConstrucao: "padrao",
      formatoArquivo: "IFC",
      nomeArquivoOrigem: "Casa_Contemporanea_150m2.ifc",
      conteudoArquivoTexto: "IFCWALL, IFCSLAB, IFCBEAM, IFCCOLUMN, IFCROOF",
    });

    expect(projeto.id).toMatch(/^KYTTO-PROJ-/);
    expect(projeto.nomeProjeto).toBe("Casa Contemporânea 150m² Tangará da Serra");
    expect(projeto.areaConstruidaM2).toBe(150.0);
    expect(projeto.itens.length).toBeGreaterThanOrEqual(12);

    // Verificar se todas as etapas principais da engenharia estão presentes
    const etapas = new Set(projeto.itens.map((i) => i.etapa));
    expect(etapas.has("PRELIMINARES")).toBe(true);
    expect(etapas.has("FUNDACAO")).toBe(true);
    expect(etapas.has("ESTRUTURA")).toBe(true);
    expect(etapas.has("ALVENARIA")).toBe(true);
    expect(etapas.has("COBERTURA")).toBe(true);
    expect(etapas.has("HIDRAULICA")).toBe(true);
    expect(etapas.has("ELETRICA")).toBe(true);
    expect(etapas.has("REVESTIMENTO")).toBe(true);
    expect(etapas.has("PISOS")).toBe(true);
    expect(etapas.has("LOUCAS_METAIS")).toBe(true);
    expect(etapas.has("ESQUADRIAS")).toBe(true);
    expect(etapas.has("PINTURA")).toBe(true);

    // Cada item deve ter detalhes técnicos, marcas disponíveis e cotação de frete
    for (const item of projeto.itens) {
      expect(item.codigoSinapi).toBeTruthy();
      expect(item.ncm).toBeTruthy();
      expect(item.quantidadeFinal).toBeGreaterThan(0);
      expect(item.pesoTotalKg).toBeGreaterThan(0);
      expect(item.precoUnitarioCentavos).toBeGreaterThan(0);
      expect(item.freteUnitarioCentavos).toBeGreaterThan(0);
      expect(item.subtotalMateriaisCentavos).toBeGreaterThan(0);
      expect(item.subtotalFreteCentavos).toBeGreaterThan(0);
      expect(item.totalGeralItemCentavos).toBe(item.subtotalMateriaisCentavos + item.subtotalFreteCentavos);
      expect(item.fornecedorCotado).toBeTruthy();
      expect(item.prazoEntregaDias).toBeGreaterThan(0);
      expect(item.opcoesDisponiveis.length).toBeGreaterThanOrEqual(2);
    }

    // Totais financeiros calculados
    expect(projeto.resumoFinanceiro.totalMateriaisCentavos).toBeGreaterThan(0);
    expect(projeto.resumoFinanceiro.totalFretesCentavos).toBeGreaterThan(0);
    expect(projeto.resumoFinanceiro.totalGeralCentavos).toBe(
      projeto.resumoFinanceiro.totalMateriaisCentavos + projeto.resumoFinanceiro.totalFretesCentavos,
    );
    expect(projeto.resumoFinanceiro.pesoTotalCargasKg).toBeGreaterThan(1000);
    expect(projeto.resumoFinanceiro.economiaEstimadaVsSinapiOficialCentavos).toBeGreaterThan(0);
  });

  it("deve permitir ajustar dinamicamente a marca e modelo de um item com recálculo instantâneo", () => {
    const projeto = executarDetalhamentoCotacaoKyttoIa({
      nomeProjeto: "Residencial Teste",
      areaConstruidaM2: 120.0,
      padraoConstrucao: "padrao",
    });

    const itemCimento = projeto.itens.find((i) => i.codigoSinapi === "88628")!;
    expect(itemCimento).toBeDefined();
    expect(itemCimento.marcaAtual).toBe("Votoran (Votorantim)");
    const totalInicial = projeto.resumoFinanceiro.totalGeralCentavos;

    // Encontrar a opção econômica (Ciplan)
    const opcaoEconomica = itemCimento.opcoesDisponiveis.find((o) => o.padrao === "economico")!;
    expect(opcaoEconomica.marca).toBe("Ciplan");

    // Ajustar marca e modelo do cimento
    const projetoAtualizado = atualizarMarcaModeloItemProjeto(projeto, itemCimento.id, opcaoEconomica.id);
    const itemAtualizado = projetoAtualizado.itens.find((i) => i.id === itemCimento.id)!;

    expect(itemAtualizado.marcaAtual).toBe("Ciplan");
    expect(itemAtualizado.modeloAtual).toBe(opcaoEconomica.modelo);
    expect(itemAtualizado.precoUnitarioCentavos).toBe(opcaoEconomica.precoUnitarioCentavos);
    expect(itemAtualizado.subtotalMateriaisCentavos).toBe(
      itemAtualizado.quantidadeFinal * opcaoEconomica.precoUnitarioCentavos,
    );

    // O total da obra deve ter diminuído com a opção mais barata
    expect(projetoAtualizado.resumoFinanceiro.totalGeralCentavos).toBeLessThan(totalInicial);
  });

  it("deve permitir aplicar padrão global (econômico, padrão, premium) em toda a obra de uma só vez", () => {
    const projeto = executarDetalhamentoCotacaoKyttoIa({
      nomeProjeto: "Sobrado Tangará",
      areaConstruidaM2: 200.0,
      padraoConstrucao: "padrao",
    });

    const totalPadrao = projeto.resumoFinanceiro.totalGeralCentavos;

    // Aplicar padrão Premium
    const projetoPremium = aplicarPadraoGlobalObra(projeto, "premium");
    expect(projetoPremium.padraoConstrucao).toBe("premium");
    expect(projetoPremium.resumoFinanceiro.totalGeralCentavos).toBeGreaterThan(totalPadrao);
    for (const item of projetoPremium.itens) {
      expect(item.padraoAtual).toBe("premium");
    }

    // Aplicar padrão Econômico
    const projetoEconomico = aplicarPadraoGlobalObra(projetoPremium, "economico");
    expect(projetoEconomico.padraoConstrucao).toBe("economico");
    expect(projetoEconomico.resumoFinanceiro.totalGeralCentavos).toBeLessThan(totalPadrao);
    for (const item of projetoEconomico.itens) {
      expect(item.padraoAtual).toBe("economico");
    }
  });

  it("deve persistir o projeto no repositório e permitir recuperar e listar", async () => {
    const repo = new RegistrosMemoria();
    configurarRepositorioKyttoIaDetalhamento(repo);

    const projeto = executarDetalhamentoCotacaoKyttoIa({
      nomeProjeto: "Edificação Homologação",
      areaConstruidaM2: 135.0,
    });

    await salvarProjetoDetalhamentoAsync("tenant-1", "empresa-1", projeto);

    const recuperado = await obterProjetoDetalhamentoAsync("tenant-1", "empresa-1", projeto.id);
    expect(recuperado).not.toBeNull();
    expect(recuperado?.id).toBe(projeto.id);
    expect(recuperado?.nomeProjeto).toBe("Edificação Homologação");

    const lista = await listarProjetosDetalhamentoAsync("tenant-1", "empresa-1");
    expect(lista.length).toBeGreaterThanOrEqual(1);
    expect(lista.some((p) => p.id === projeto.id)).toBe(true);
  });

  it("deve converter itens do projeto KyttoIA em Requisições de Compra reais", async () => {
    const repo = new RegistrosMemoria();
    configurarRepositorioKyttoIaDetalhamento(repo);

    const projeto = executarDetalhamentoCotacaoKyttoIa({
      nomeProjeto: "Residencial Florais",
      areaConstruidaM2: 180.0,
    });
    await salvarProjetoDetalhamentoAsync("tenant-1", "empresa-1", projeto);

    // Gerar requisições para 3 itens
    const itensIds = [projeto.itens[0]!.id, projeto.itens[1]!.id, projeto.itens[2]!.id];
    const resultado = await gerarRequisicoesComprasDeProjetoKyttoIa("tenant-1", "empresa-1", projeto.id, itensIds);

    expect(resultado.totalRequisicoesCriadas).toBe(3);
    expect(resultado.requisicoes.length).toBe(3);
    expect(resultado.requisicoes[0]!.obraNome).toBe(projeto.obraDestino);
  });
});

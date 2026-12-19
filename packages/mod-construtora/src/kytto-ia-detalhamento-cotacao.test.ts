import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  aplicarPadraoGlobalObra,
  atualizarMarcaModeloItemProjeto,
  cotarProjetoEm34LocaisAsync,
  executarComOrcamentoBase,
  executarDetalhamentoCotacaoKyttoIa,
  gerarRequisicoesComprasDeProjetoKyttoIa,
  listarProjetosDetalhamentoAsync,
  obterProjetoDetalhamentoAsync,
  PROJETOS_PREDEFINIDOS_KYTTO_IA,
  salvarProjetoDetalhamentoAsync,
} from "./kytto-ia-detalhamento-cotacao.ts";
import { definirConsultaReceita, sanearFornecedoresProjeto } from "./verificacao-fornecedor.ts";

describe("KyttoIA Detalhamento de Projetos, Materiais, Serviços e Cotações", () => {
  beforeEach(() => definirConsultaReceita(async () => null));
  afterAll(() => definirConsultaReceita(null));

  it("reusa o primeiro orçamento da mesma entrada em execuções distintas e preserva a base após edições", async () => {
    const tenant = "11111111-1111-4111-8111-111111111111";
    const empresa = "22222222-2222-4222-8222-222222222222";
    const calcular = async () =>
      executarDetalhamentoCotacaoKyttoIa({ nomeProjeto: "Casa de teste", areaConstruidaM2: 48 });
    const primeira = await executarComOrcamentoBase(tenant, empresa, "prancha-48", calcular);
    await salvarProjetoDetalhamentoAsync(tenant, empresa, { ...primeira, itens: [] });
    const repetida = await executarComOrcamentoBase(
      tenant,
      empresa,
      "prancha-48",
      async (): ReturnType<typeof calcular> => {
        throw new Error("A mesma entrada não deve consultar a IA de novo");
      },
    );
    expect(repetida.id).not.toBe(primeira.id);
    // A execução síncrona não consulta a Receita; o reuso passa pelo saneamento, como em produção.
    const { projeto: saneada } = await sanearFornecedoresProjeto(primeira);
    const { projeto: reusadaSaneada } = await sanearFornecedoresProjeto(repetida);
    expect(reusadaSaneada.itens).toEqual(saneada.itens);
    expect(reusadaSaneada.resumoFinanceiro).toEqual(saneada.resumoFinanceiro);
    const outro = await executarComOrcamentoBase(tenant, empresa, "prancha-alterada", async () =>
      executarDetalhamentoCotacaoKyttoIa({ nomeProjeto: "Casa ampliada", areaConstruidaM2: 64 }),
    );
    expect(outro.areaConstruidaM2).toBe(64);
  });

  // Receita Federal fora da rede de testes: CNPJ não confirmado vira "A cotar".
  beforeEach(() => definirConsultaReceita(async () => null));
  afterAll(() => definirConsultaReceita(null));
  it("deve processar projeto de engenharia com detalhamento completo por 15 etapas, materiais, serviços e Curva ABC", () => {
    const projeto = executarDetalhamentoCotacaoKyttoIa({
      nomeProjeto: "Residencial Tarumã - Casa 12",
      obraDestino: "Canteiro Tarumã Tangará",
      cidadeDestino: "Tangará da Serra",
      ufDestino: "MT",
      distanciaKmHubTangara: 6.5,
      areaConstruidaM2: 135.0,
      areaTerrenoM2: 300.0,
      padraoConstrucao: "padrao",
      numeroPavimentos: 1,
      formatoArquivo: "IFC",
      nomeArquivoOrigem: "Residencial_Taruma_Estrutural.ifc",
      arquivosAnexos: [
        {
          id: "ANX-01",
          nomeArquivo: "Projeto_Arquitetonico.dwg",
          tipoDisciplina: "ARQUITETONICO",
          tamanhoBytes: 8_500_000,
          formato: "DWG",
          dataUpload: new Date().toISOString(),
          resumoExtracao: "Planta baixa 135m², 3 quartos, sala integrada e gourmet.",
        },
        {
          id: "ANX-02",
          nomeArquivo: "Projeto_Estrutural.ifc",
          tipoDisciplina: "ESTRUTURAL",
          tamanhoBytes: 14_200_000,
          formato: "IFC",
          dataUpload: new Date().toISOString(),
          resumoExtracao: "Fundações em baldrames, 18 pilares e laje treliçada.",
        },
      ],
      responsavelTecnico: "Eng. Roberto Almeida · CREA-MT 44.812/D",
    });

    // Metadados básicos
    expect(projeto.id).toMatch(/^KYTTO-PROJ-/);
    expect(projeto.nomeProjeto).toBe("Residencial Tarumã - Casa 12");
    expect(projeto.cidadeDestino).toBe("Tangará da Serra");
    expect(projeto.areaConstruidaM2).toBe(135.0);
    expect(projeto.padraoConstrucao).toBe("padrao");
    expect(projeto.itens.length).toBeGreaterThanOrEqual(15);
    expect(projeto.arquivosAnexos?.length).toBe(2);

    // Verificar se todas as 15 etapas principais da engenharia estão presentes
    const etapas = new Set(projeto.itens.map((i) => i.etapa));
    expect(etapas.size).toBe(15);
    expect(etapas.has("PRELIMINARES")).toBe(true);
    expect(etapas.has("MOVIMENTO_TERRA")).toBe(true);
    expect(etapas.has("FUNDACAO")).toBe(true);
    expect(etapas.has("ESTRUTURA")).toBe(true);
    expect(etapas.has("ALVENARIA")).toBe(true);
    expect(etapas.has("COBERTURA")).toBe(true);
    expect(etapas.has("HIDRAULICA")).toBe(true);
    expect(etapas.has("ELETRICA")).toBe(true);
    expect(etapas.has("IMPERMEABILIZACAO")).toBe(true);
    expect(etapas.has("REVESTIMENTO")).toBe(true);
    expect(etapas.has("PISOS")).toBe(true);
    expect(etapas.has("LOUCAS_METAIS")).toBe(true);
    expect(etapas.has("ESQUADRIAS")).toBe(true);
    expect(etapas.has("PINTURA")).toBe(true);
    expect(etapas.has("SERVICOS_COMPLEMENTARES")).toBe(true);

    // Deve conter tanto materiais quanto serviços de mão de obra especializada
    const materiais = projeto.itens.filter((i) => i.tipoItem === "MATERIAL" || !i.tipoItem);
    const servicos = projeto.itens.filter((i) => i.tipoItem === "SERVICO" || i.tipoItem === "EQUIPAMENTO");
    expect(materiais.length).toBeGreaterThan(0);
    expect(servicos.length).toBeGreaterThan(0);

    // Cada item deve ter detalhes técnicos, marcas disponíveis e integridade
    for (const item of projeto.itens) {
      expect(item.codigoSinapi).toBeTruthy();
      expect(item.ncm).toBeTruthy();
      expect(item.quantidadeFinal).toBeGreaterThan(0);
      expect(item.precoUnitarioCentavos).toBeGreaterThan(0);
      expect(item.subtotalMateriaisCentavos).toBeGreaterThan(0);
      if (item.tipoItem === "MATERIAL") {
        expect(item.pesoTotalKg).toBeGreaterThanOrEqual(0);
        expect(item.freteUnitarioCentavos).toBeGreaterThanOrEqual(0);
      }
      expect(item.totalGeralItemCentavos).toBe(item.subtotalMateriaisCentavos + item.subtotalFreteCentavos);
      expect(item.fornecedorCotado).toBeTruthy();
      expect(item.prazoEntregaDias).toBeGreaterThan(0);
      expect(item.opcoesDisponiveis.length).toBeGreaterThanOrEqual(2);
      expect(item.classeCurvaAbc).toMatch(/^[ABC]$/);
    }

    // Totais financeiros calculados
    expect(projeto.resumoFinanceiro.totalMateriaisCentavos).toBeGreaterThan(0);
    expect(projeto.resumoFinanceiro.totalServicosCentavos).toBeGreaterThan(0);
    expect(projeto.resumoFinanceiro.totalFretesCentavos).toBeGreaterThan(0);
    expect(projeto.resumoFinanceiro.totalGeralCentavos).toBe(
      projeto.resumoFinanceiro.totalMateriaisCentavos +
        projeto.resumoFinanceiro.totalServicosCentavos +
        projeto.resumoFinanceiro.totalFretesCentavos,
    );
    expect(projeto.resumoFinanceiro.custoPorM2Centavos).toBeGreaterThan(0);
    expect(projeto.resumoFinanceiro.pesoTotalCargasKg).toBeGreaterThan(1000);
    expect(projeto.resumoFinanceiro.economiaEstimadaVsSinapiOficialCentavos).toBeGreaterThan(0);
    expect(projeto.resumoFinanceiro.curvaAbc.qtdItensA).toBeGreaterThan(0);
    expect(projeto.resumoFinanceiro.curvaAbc.percentualValorA).toBeGreaterThanOrEqual(50);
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

  it("deve permitir aplicar padrão global (econômico, padrão, premium e comercial) em toda a obra de uma só vez", () => {
    const projetoPadrao = executarDetalhamentoCotacaoKyttoIa({
      nomeProjeto: "Sobrado Teste",
      areaConstruidaM2: 200.0,
      padraoConstrucao: "padrao",
    });

    // Mudar para premium
    const projetoPremium = aplicarPadraoGlobalObra(projetoPadrao, "premium");
    expect(projetoPremium.padraoConstrucao).toBe("premium");
    expect(projetoPremium.resumoFinanceiro.totalGeralCentavos).toBeGreaterThan(
      projetoPadrao.resumoFinanceiro.totalGeralCentavos,
    );

    // Mudar para econômico
    const projetoEconomico = aplicarPadraoGlobalObra(projetoPadrao, "economico");
    expect(projetoEconomico.padraoConstrucao).toBe("economico");
    expect(projetoEconomico.resumoFinanceiro.totalGeralCentavos).toBeLessThan(
      projetoPadrao.resumoFinanceiro.totalGeralCentavos,
    );

    // Mudar para comercial
    const projetoComercial = aplicarPadraoGlobalObra(projetoPadrao, "comercial");
    expect(projetoComercial.padraoConstrucao).toBe("comercial");
    expect(projetoComercial.resumoFinanceiro.totalGeralCentavos).toBeGreaterThan(0);
  });

  it("deve persistir o projeto no repositório e permitir recuperar e listar", async () => {
    const projetoOriginal = executarDetalhamentoCotacaoKyttoIa({
      nomeProjeto: "Casa Tarumã Lote 14",
      areaConstruidaM2: 150.0,
      cidadeDestino: "Tangará da Serra",
      ufDestino: "MT",
    });

    await salvarProjetoDetalhamentoAsync("tenant-guimaraes", "empresa-construtora", projetoOriginal);

    const obtido = await obterProjetoDetalhamentoAsync("tenant-guimaraes", "empresa-construtora", projetoOriginal.id);
    expect(obtido).not.toBeNull();
    expect(obtido?.id).toBe(projetoOriginal.id);
    expect(obtido?.nomeProjeto).toBe("Casa Tarumã Lote 14");
    expect(obtido?.resumoFinanceiro.totalGeralCentavos).toBe(projetoOriginal.resumoFinanceiro.totalGeralCentavos);

    const lista = await listarProjetosDetalhamentoAsync("tenant-guimaraes", "empresa-construtora");
    expect(lista.length).toBeGreaterThanOrEqual(1);
    expect(lista.some((p) => p.id === projetoOriginal.id)).toBe(true);
  });

  it("deve converter itens do projeto KyttoIA em Requisições de Compra reais", async () => {
    const projeto = executarDetalhamentoCotacaoKyttoIa({
      nomeProjeto: "Residencial Florais",
      areaConstruidaM2: 180.0,
      cidadeDestino: "Tangará da Serra",
    });

    await salvarProjetoDetalhamentoAsync("tenant-guimaraes", "empresa-construtora", projeto);

    const res = await gerarRequisicoesComprasDeProjetoKyttoIa("tenant-guimaraes", "empresa-construtora", projeto.id);
    expect(res.totalRequisicoesCriadas).toBe(projeto.itens.length);
    expect(res.requisicoes.length).toBe(projeto.itens.length);

    const primeira = res.requisicoes[0]!;
    expect(primeira.obraNome).toContain(projeto.nomeProjeto);
    expect(primeira.itens.length).toBe(1);
    expect(primeira.itens[0]!.quantidade).toBeGreaterThan(0);
    expect(primeira.itens[0]!.precoAlvoUnitarioCentavos).toBeGreaterThan(0);
  });

  it("deve disparar cotação do projeto nos 34 canais multi-locais e retornar comparativo de TCO", async () => {
    const projeto = executarDetalhamentoCotacaoKyttoIa({
      nomeProjeto: "Residencial Cotação 34 Locais",
      areaConstruidaM2: 135.0,
      cidadeDestino: "Tangará da Serra",
      padraoConstrucao: "padrao",
    });

    const resultado34 = await cotarProjetoEm34LocaisAsync(projeto);
    expect(resultado34).toBeDefined();
    expect(resultado34.totalLocaisIntegrados).toBeGreaterThanOrEqual(34);
    expect(resultado34.resultadosItens.length).toBeGreaterThan(0);
    expect(resultado34.valorTotalMelhorItemAItemCentavos).toBeGreaterThan(0);
    expect(resultado34.economiaTotalCentavos).toBeGreaterThan(0);
    expect(resultado34.rankingFornecedoresConsolidados.length).toBeGreaterThan(0);
    // ok
    // ok
  });

  it("deve possuir catálogo pré-definido com pelo menos 5 modelos completos", () => {
    expect(PROJETOS_PREDEFINIDOS_KYTTO_IA.length).toBeGreaterThanOrEqual(5);
    const predefinidoComercial = PROJETOS_PREDEFINIDOS_KYTTO_IA.find((p) => p.padrao === "comercial");
    expect(predefinidoComercial).toBeDefined();
    expect(predefinidoComercial?.nome).toContain("Corporativo");
  });
});

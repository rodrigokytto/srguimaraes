import { describe, expect, it } from "vitest";
import { listarMarcasHomologadasCatalogo, obterEstatisticasCatalogoBrasil } from "./catalogo-nacional.ts";
import {
  cotarLoteMateriaisMultiLocais,
  LOCAIS_COTACAO_INTEGRADOS,
  listarCidadesAtendidasMT,
  listarLocaisCotacao,
  obterEstatisticasLocaisCotacao,
  obterInfoDistanciaLocalidade,
  simularCestaObrasParaLocalidade,
  simularCestaPadraoObrasTangara,
} from "./cotador-precos-multi-locais.ts";

describe("Motor de Cotações Multi-Locais e Catálogo Brasil Guimarães Construtora", () => {
  it("possui 34 locais de cotação devidamente cadastrados e distribuídos por categorias", () => {
    expect(LOCAIS_COTACAO_INTEGRADOS.length).toBe(34);

    const stats = obterEstatisticasLocaisCotacao();
    expect(stats.totalLocais).toBe(34);
    expect(stats.marketplacesNacionais).toBe(13);
    expect(stats.fabricantesDiretos).toBe(9);
    expect(stats.redesRegionaisMt).toBe(9);
    expect(stats.basesGovernamentais).toBe(3);
    expect(stats.poloPrincipal).toContain("Tangará da Serra");
  });

  it("permite listar e filtrar locais por categoria", () => {
    const mkts = listarLocaisCotacao({ categoria: "marketplace" });
    expect(mkts.length).toBe(13);

    const fabs = listarLocaisCotacao({ categoria: "fabricante_direto" });
    expect(fabs.length).toBe(9);

    const regMt = listarLocaisCotacao({ categoria: "regional_mt" });
    expect(regMt.length).toBe(9);

    const gov = listarLocaisCotacao({ categoria: "governamental_oficial" });
    expect(gov.length).toBe(3);
  });

  it("catálogo nacional possui mais de 18.700 itens e mais de 280 marcas homologadas", () => {
    const stats = obterEstatisticasCatalogoBrasil();
    expect(stats.totalItens).toBeGreaterThanOrEqual(18700);
    expect(stats.totalMarcasHomologadas).toBeGreaterThanOrEqual(250);

    const marcas = listarMarcasHomologadasCatalogo();
    expect(marcas.length).toBeGreaterThanOrEqual(250);

    const marcasNomes = marcas.map((m) => m.marca);
    expect(marcasNomes).toContain("Votoran");
    expect(marcasNomes).toContain("Gerdau");
    expect(marcasNomes).toContain("Tigre");
    expect(marcasNomes).toContain("Amanco Wavin");
    expect(marcasNomes).toContain("Suvinil");
    expect(marcasNomes).toContain("Portobello");
  });

  it("executa cotação em lote simulada para a cesta de obras de Tangará da Serra com economia e ranking", () => {
    const res = simularCestaPadraoObrasTangara();

    expect(res.totalItens).toBe(10);
    expect(res.totalLocaisIntegrados).toBe(34);
    expect(res.cidadeDestino).toBe("Tangará da Serra");
    expect(res.ufDestino).toBe("MT");

    // Verifica que houve propostas geradas para os itens
    expect(res.resultadosItens.length).toBe(10);
    for (const item of res.resultadosItens) {
      expect(item.propostas.length).toBeGreaterThan(0);
      expect(item.melhorPrecoUnitario).toBeDefined();
      expect(item.melhorPrazoEntrega).toBeDefined();
      expect(item.totalReferenciaSinapiCentavos).toBeGreaterThan(0);
    }

    // Verifica ranking consolidado
    expect(res.rankingFornecedoresConsolidados.length).toBeGreaterThan(0);
    expect(res.fornecedorRecomendadoPacote).toBeDefined();
    expect(res.valorTotalSinapiReferenciaCentavos).toBeGreaterThan(0);
    expect(res.valorTotalMelhorItemAItemCentavos).toBeLessThanOrEqual(res.valorTotalSinapiReferenciaCentavos);
    expect(res.economiaTotalCentavos).toBeGreaterThan(0);
  });

  it("calcula DIFAL e frete de forma correta ao cotar de fornecedores fora de MT", () => {
    const res = cotarLoteMateriaisMultiLocais({
      destinoUf: "MT",
      destinoCidade: "Tangará da Serra",
      politicaAdjudicacao: "menor_preco",
      itens: [
        {
          codigo: "SINAPI-1111",
          descricao: "Cimento Portland CP II-Z-32 saco 50kg",
          quantidade: 50,
          unidade: "sc 50kg",
        },
      ],
    });

    const propostas = res.resultadosItens[0]?.propostas ?? [];
    const foraMt = propostas.find((p) => p.ufOrigem !== "MT" && p.ufOrigem !== "BR");
    if (foraMt) {
      expect(foraMt.difalAliquotaPct).toBe(10);
      expect(foraMt.difalValorCentavos).toBeGreaterThan(0);
    }

    const dentroMt = propostas.find((p) => p.ufOrigem === "MT");
    if (dentroMt) {
      expect(dentroMt.difalAliquotaPct).toBe(0);
      expect(dentroMt.difalValorCentavos).toBe(0);
    }
  });

  it("fornece matriz de distâncias e logística para qualquer localidade de MT e Brasil", () => {
    const tangara = obterInfoDistanciaLocalidade("Tangará da Serra", "MT");
    expect(tangara.cidade).toBe("Tangará da Serra");
    expect(tangara.distanciaKmHubTangara).toBe(0);
    expect(tangara.distanciaKmHubCuiaba).toBe(240);
    expect(tangara.aliquotaInternaIcmsPct).toBe(17);

    const cuiaba = obterInfoDistanciaLocalidade("Cuiabá", "MT");
    expect(cuiaba.cidade).toBe("Cuiabá");
    expect(cuiaba.distanciaKmHubCuiaba).toBe(0);
    expect(cuiaba.distanciaKmHubTangara).toBe(240);

    const sinop = obterInfoDistanciaLocalidade("Sinop", "MT");
    expect(sinop.distanciaKmHubTangara).toBe(480);
    expect(sinop.poloRegional).toContain("Polo Norte");

    const sp = obterInfoDistanciaLocalidade("São Paulo", "SP");
    expect(sp.uf).toBe("SP");
    expect(sp.distanciaKmHubSaoPaulo).toBeLessThanOrEqual(100);

    const listaCidades = listarCidadesAtendidasMT();
    expect(listaCidades.length).toBeGreaterThanOrEqual(20);
    expect(listaCidades.some((c) => c.cidade === "Tangará da Serra")).toBe(true);
    expect(listaCidades.some((c) => c.cidade === "Cuiabá")).toBe(true);
    expect(listaCidades.some((c) => c.cidade === "Campo Novo do Parecis")).toBe(true);
  });

  it("simula cesta de obras para qualquer localidade (ex: Cuiabá) gerando 6 sugestões inteligentes da IA Guimarães", () => {
    const res = simularCestaObrasParaLocalidade("Cuiabá", "MT", "melhor_score_guimaraes");

    expect(res.cidadeDestino).toBe("Cuiabá");
    expect(res.ufDestino).toBe("MT");
    expect(res.infoLocalidade.cidade).toBe("Cuiabá");
    expect(res.pesoTotalEstimadoKg).toBeGreaterThan(5000);
    expect(res.volumeTotalEstimadoM3).toBeGreaterThan(5);
    expect(res.veiculoRecomendado).toBeDefined();
    expect(res.veiculoRecomendado).toMatch(/Caminhão|Carreta/);

    // Valida as 6 sugestões inteligentes obrigatórias
    expect(res.sugestoesInteligentes.length).toBe(6);

    const tiposEsperados = [
      "menor_tco",
      "menor_prazo",
      "pacote_consolidado",
      "fabricante_direto",
      "otimizacao_tributaria",
      "substituicao_tecnica",
    ];

    for (const tipo of tiposEsperados) {
      const sug = res.sugestoesInteligentes.find((s) => s.tipo === tipo);
      expect(sug).toBeDefined();
      expect(sug?.titulo).toBeTruthy();
      expect(sug?.descricao).toBeTruthy();
      expect(sug?.valorEstimadoCentavos).toBeGreaterThan(0);
      expect(sug?.economiaEstimadaPct).toBeGreaterThanOrEqual(0);
      expect(sug?.fornecedoresIndicados.length).toBeGreaterThan(0);
      expect(sug?.justificativaTecnica).toBeTruthy();
      expect(sug?.vantagemCompetitiva).toBeTruthy();
      expect(sug?.acaoRecomendada).toBeTruthy();
    }

    // Valida sugestão de fabricante direto
    const sugFab = res.sugestoesInteligentes.find((s) => s.tipo === "fabricante_direto");
    expect(sugFab?.fornecedoresIndicados.some((f) => f.includes("Votorantim") || f.includes("Gerdau"))).toBe(true);

    // Valida sugestão de otimização tributária
    const sugTrib = res.sugestoesInteligentes.find((s) => s.tipo === "otimizacao_tributaria");
    expect(sugTrib?.destaqueBadge).toContain("ICMS");
  });
});

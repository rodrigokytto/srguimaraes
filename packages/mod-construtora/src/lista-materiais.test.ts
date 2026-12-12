import { describe, expect, it } from "vitest";
import { calcularCurvaAbc, consolidarTotais, RepositorioListaMateriais } from "./lista-materiais.ts";

describe("Gestão da Lista de Materiais da Obra (BOM & Curva ABC)", () => {
  it("gera automaticamente a lista de materiais a partir de tipologia construtiva paramétrica", async () => {
    const tenantId = "tenant-teste-bom";
    const empresaId = "empresa-1";

    const lista = await RepositorioListaMateriais.gerarPorTipologia(tenantId, empresaId, {
      obraId: "obra-vila-moderna",
      obraNome: "Vila Moderna Guimarães",
      ufObra: "SP",
      cidadeObra: "Campinas",
      tipologia: "casa_padrao_medio",
      areaConstruidaM2: 200,
    });

    expect(lista).toBeDefined();
    expect(lista.obraId).toBe("obra-vila-moderna");
    expect(lista.itens.length).toBeGreaterThan(10);
    expect(lista.totais.custoTotalPrevistoCentavos).toBeGreaterThan(0);
    expect(lista.totais.totalClasseA).toBeGreaterThan(0);

    // Verifica item com fator de perda técnica
    const aco = lista.itens.find((i) => i.codigo.includes("00000034"));
    expect(aco).toBeDefined();
    expect(aco?.perdaTecnicaPct).toBe(8.0);
    expect(aco?.quantidadeTotalComPerda).toBeGreaterThan(aco!.quantidadePrevista);
  });

  it("calcula curva ABC corretamente separando itens de alto impacto financeiro (Classe A)", () => {
    const itensTeste: any[] = [
      { id: "1", totalPrevistoCentavos: 5000000 }, // R$ 50.000 (A)
      { id: "2", totalPrevistoCentavos: 3000000 }, // R$ 30.000 (A)
      { id: "3", totalPrevistoCentavos: 1500000 }, // R$ 15.000 (B)
      { id: "4", totalPrevistoCentavos: 400000 }, // R$ 4.000 (C)
      { id: "5", totalPrevistoCentavos: 100000 }, // R$ 1.000 (C)
    ];

    const comAbc = calcularCurvaAbc(itensTeste);
    expect(comAbc[0]!.classeCurvaAbc).toBe("A");
    expect(comAbc[1]!.classeCurvaAbc).toBe("A");
    expect(comAbc[4]!.classeCurvaAbc).toBe("C");

    const totais = consolidarTotais(comAbc);
    expect(totais.totalClasseA).toBe(2);
    expect(totais.custoTotalPrevistoCentavos).toBe(10000000);
  });

  it("converte itens selecionados da Lista de Materiais em Requisição de Compra", async () => {
    const tenantId = "tenant-req-teste";
    const empresaId = "empresa-1";

    const lista = await RepositorioListaMateriais.gerarPorTipologia(tenantId, empresaId, {
      obraId: "obra-residencial-alpha",
      obraNome: "Alpha Guimarães",
      ufObra: "MT",
      cidadeObra: "Tangará da Serra",
      tipologia: "casa_padrao_medio",
      areaConstruidaM2: 150,
    });

    const itensParaRequisitar = [lista.itens[0]!.id, lista.itens[1]!.id];

    const resultado = await RepositorioListaMateriais.converterParaRequisicao(tenantId, empresaId, {
      listaId: lista.id,
      itemIds: itensParaRequisitar,
      prioridade: "urgente",
    });

    expect(resultado.requisicao).toBeDefined();
    expect(resultado.requisicao.itens.length).toBe(2);
    expect(resultado.requisicao.prioridade).toBe("urgente");

    // Verifica que na lista o item foi marcado como requisição criada
    const item0Atualizado = resultado.listaAtualizada.itens.find((i) => i.id === itensParaRequisitar[0]);
    expect(item0Atualizado?.statusItem).toBe("requisicao_criada");
    expect(item0Atualizado?.requisicaoId).toBe(resultado.requisicao.id);
  });
});

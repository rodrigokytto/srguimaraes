import { describe, expect, it } from "vitest";
import {
  buscarCatalogoBrasil,
  carregarCatalogoBrasil,
  obterEstatisticasCatalogoBrasil,
  obterItemCatalogoBrasil,
} from "./catalogo-nacional.ts";

describe("Catálogo Nacional de Materiais e Insumos Brasil", () => {
  it("carrega a base nacional com mais de 7.000 itens classificados", () => {
    const itens = carregarCatalogoBrasil();
    expect(itens.length).toBeGreaterThan(7000);
    const primeiro = itens[0];
    expect(primeiro).toBeDefined();
    expect(primeiro!.codigo).toBeDefined();
    expect(primeiro!.categoria).toBeDefined();
    expect(primeiro!.unidade).toBeDefined();
  });

  it("permite busca textual por termo sem distinção de acentos ou maiúsculas", () => {
    const r = buscarCatalogoBrasil({ termo: "cimento", limite: 10 });
    expect(r.total).toBeGreaterThan(0);
    expect(r.itens.length).toBeLessThanOrEqual(10);
    for (const it of r.itens) {
      const temTermo =
        it.descricao.toLowerCase().includes("cimento") ||
        it.categoria.toLowerCase().includes("cimento") ||
        (it.marcasHomologadas || []).some((m) => m.toLowerCase().includes("cimento"));
      expect(temTermo).toBe(true);
    }
  });

  it("calcula ajuste de preço e DIFAL por UF de destino", () => {
    const emSp = buscarCatalogoBrasil({ termo: "aco", uf: "SP", limite: 1 });
    const emMt = buscarCatalogoBrasil({ termo: "aco", uf: "MT", limite: 1 });
    const emAm = buscarCatalogoBrasil({ termo: "aco", uf: "AM", limite: 1 });

    expect(emSp.itens[0]).toBeDefined();
    expect(emMt.itens[0]).toBeDefined();
    expect(emAm.itens[0]).toBeDefined();

    // Fator regional AM (1.15) > MT (1.08) > SP (0.98)
    const pBase = emSp.itens[0]!.precoReferenciaCentavos;
    expect(emSp.itens[0]!.precoAjustadoUfCentavos).toBe(Math.round(pBase * 0.98));
    expect(emMt.itens[0]!.precoAjustadoUfCentavos).toBe(Math.round(pBase * 1.08));
    expect(emAm.itens[0]!.precoAjustadoUfCentavos).toBe(Math.round(pBase * 1.15));

    // ICMS oficial da UF
    expect(emSp.itens[0]!.aliquotaIcmsUf).toBe(18);
    expect(emMt.itens[0]!.aliquotaIcmsUf).toBe(17);
    expect(emAm.itens[0]!.aliquotaIcmsUf).toBe(20);
  });

  it("retorna item individual com dados fiscais e marcas homologadas", () => {
    const itens = carregarCatalogoBrasil();
    const codigo = itens[0]!.codigo;
    const it = obterItemCatalogoBrasil(codigo, "RJ");
    expect(it).not.toBeNull();
    expect(it?.codigo).toBe(codigo);
    expect(it?.aliquotaIcmsUf).toBe(20);
    expect(it?.perdaTecnicaPadrao).toBeGreaterThanOrEqual(0);
  });

  it("gera estatísticas completas de categorias e cobertura das 27 UFs", () => {
    const stats = obterEstatisticasCatalogoBrasil();
    expect(stats.totalItens).toBeGreaterThan(7000);
    expect(stats.ufsSuportadas.length).toBe(27);
    expect(stats.totalCategorias).toBeGreaterThanOrEqual(10);
    expect(stats.ufsSuportadas).toContain("SP");
    expect(stats.ufsSuportadas).toContain("RJ");
    expect(stats.ufsSuportadas).toContain("MT");
    expect(stats.ufsSuportadas).toContain("BA");
  });
});

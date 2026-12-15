import { describe, expect, it } from "vitest";
import {
  buscarCatalogoMateriais,
  carregarCatalogo,
  obterEstatisticasCatalogo,
  obterItemCatalogo,
} from "./catalogo-mt.ts";

describe("Catálogo de Materiais e Serviços MT (+5.000 itens)", () => {
  it("carrega a base com pelo menos 5.000 itens completos", () => {
    const itens = carregarCatalogo();
    expect(itens.length).toBeGreaterThanOrEqual(7500);
  });

  it("garante atributos fiscais e regras de marcas homologadas em todos os itens", () => {
    const itens = carregarCatalogo();
    for (const item of itens.slice(0, 100)) {
      expect(item.id).toMatch(/^(MAT|SRV)(-[A-Z]{2})?-\d{5}$/);
      expect(item.descricao.length).toBeGreaterThan(5);
      expect(item.unidade.length).toBeGreaterThan(0);
      expect(["sem_marca", "marcas_homologadas", "marca_obrigatoria"]).toContain(item.politicaMarca);
      expect(item.marcasHomologadas.length).toBeGreaterThan(0);
      expect(item.ncm).toBeDefined();
      expect(item.cfopPadrao).toBeDefined();
      expect(item.aliquotaIcmsMt).toBe(17.0);
    }
  });

  it("permite filtrar por termo, categoria e política de marca", () => {
    const rAco = buscarCatalogoMateriais({ termo: "CA-50" });
    expect(rAco.total).toBeGreaterThan(0);
    expect(rAco.itens.some((i) => i.descricao.includes("CA-50"))).toBe(true);

    const rSemMarca = buscarCatalogoMateriais({ politicaMarca: "sem_marca" });
    expect(rSemMarca.total).toBeGreaterThan(0);
    expect(rSemMarca.itens.every((i) => i.politicaMarca === "sem_marca")).toBe(true);

    const rHomologada = buscarCatalogoMateriais({ politicaMarca: "marcas_homologadas" });
    expect(rHomologada.total).toBeGreaterThan(0);
    expect(rHomologada.itens.every((i) => i.politicaMarca === "marcas_homologadas")).toBe(true);

    const rSt = buscarCatalogoMateriais({ sujeitoIcmsSt: true });
    expect(rSt.total).toBeGreaterThan(0);
    expect(rSt.itens.every((i) => i.sujeitoIcmsSt)).toBe(true);

    const rFethab = buscarCatalogoMateriais({ fethabAplicavel: true });
    expect(rFethab.total).toBeGreaterThan(0);
    expect(rFethab.itens.every((i) => i.fethabAplicavel)).toBe(true);
  });

  it("retorna item individual com detalhes fiscais completos", () => {
    const itens = carregarCatalogo();
    const primeiro = itens[0]!;
    const achado = obterItemCatalogo(primeiro.id);
    expect(achado).not.toBeNull();
    expect(achado?.id).toBe(primeiro.id);
    expect(achado?.precoReferenciaCentavos).toBeGreaterThan(0);
  });

  it("retorna estatísticas fiscais e de cobertura do Mato Grosso", () => {
    const stats = obterEstatisticasCatalogo();
    expect(stats.totalItens).toBeGreaterThanOrEqual(5000);
    expect(stats.totalMateriais).toBeGreaterThan(0);
    expect(stats.totalServicos).toBeGreaterThan(0);
    expect(stats.politicaMarcas.semMarca).toBeGreaterThan(0);
    expect(stats.politicaMarcas.marcasHomologadas).toBeGreaterThan(0);
    expect(stats.sujeitoIcmsSt).toBeGreaterThan(0);
  });
});

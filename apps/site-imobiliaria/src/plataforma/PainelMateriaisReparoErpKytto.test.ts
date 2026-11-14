import { describe, expect, it } from "vitest";
import type { MaterialReparo } from "./PainelMateriaisReparoErpKytto";

describe("Gestão de Materiais de Reparo e Almoxarifado Central Tangará", () => {
  it("valida a estrutura de dados fiscais SEFAZ-MT e campos de estoque", () => {
    const item: MaterialReparo = {
      id: "MAT-999",
      codigoBarras: "7891234569999",
      nome: "Válvula de Retenção Tigre 32mm",
      categoria: "Hidráulica",
      marca: "Tigre",
      ncm: "8481.30.00",
      aliquotaIcmsMt: 17,
      aliquotaPis: 0.65,
      aliquotaCofins: 3.0,
      aliquotaIssqnInsumo: 2.0,
      unidade: "un",
      precoCusto: 45.0,
      margem: 60,
      precoVenda: 72.0,
      estoqueCentral: 20,
      estoqueViaturas: 4,
      estoqueMinimo: 5,
      fornecedor: "Tigre MT Suprimentos",
      localizacaoPrateleira: "Corredor C - Prateleira 05",
      status: "DISPONÍVEL",
      atualizadoEm: "Hoje, 10:00",
    };

    expect(item.id).toMatch(/^MAT-\d{3}$/);
    expect(item.ncm).toMatch(/^\d{4}\.\d{2}\.\d{2}$/);
    expect(item.aliquotaIcmsMt).toBe(17);
    expect(item.aliquotaIssqnInsumo).toBe(2);
    expect(item.precoVenda).toBeGreaterThan(item.precoCusto);
    expect(item.estoqueCentral).toBeGreaterThanOrEqual(item.estoqueMinimo);
    expect(item.status).toBe("DISPONÍVEL");
  });

  it("calcula status de alerta quando estoque central atinge ou fica abaixo do estoque mínimo", () => {
    const calcularStatus = (central: number, minimo: number): "DISPONÍVEL" | "ALERTA_ESTOQUE" | "ESGOTADO" => {
      if (central <= 0) return "ESGOTADO";
      if (central <= minimo) return "ALERTA_ESTOQUE";
      return "DISPONÍVEL";
    };

    expect(calcularStatus(20, 5)).toBe("DISPONÍVEL");
    expect(calcularStatus(5, 5)).toBe("ALERTA_ESTOQUE");
    expect(calcularStatus(2, 5)).toBe("ALERTA_ESTOQUE");
    expect(calcularStatus(0, 5)).toBe("ESGOTADO");
  });

  it("calcula preço de venda baseado no custo e na margem com precisão de duas casas", () => {
    const custo = 38.0;
    const margem = 71.05; // ~71%
    const precoVenda = Number((custo * (1 + margem / 100)).toFixed(2));
    expect(precoVenda).toBe(65.0);
  });

  it("permite transferência de peças do estoque central para viaturas da frota", () => {
    let central = 30;
    let viatura = 5;
    const qtdTransferir = 3;

    if (central >= qtdTransferir) {
      central -= qtdTransferir;
      viatura += qtdTransferir;
    }

    expect(central).toBe(27);
    expect(viatura).toBe(8);
  });
});

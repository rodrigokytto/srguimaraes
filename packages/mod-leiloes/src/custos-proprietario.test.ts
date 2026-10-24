import { describe, expect, it } from "vitest";
import {
  custoMensal,
  custoReposicao,
  custosAquisicao,
  emolumentoEscritura,
  emolumentoRegistro,
  itbi,
  parcelaPrice,
} from "./custos-proprietario.ts";

describe("custos do proprietário com fonte pública", () => {
  it("ITBI de Tangará: 2% geral e, no SFH, 1% sobre o financiado e 2% sobre o restante", () => {
    expect(itbi({ valor: 400_000, cidade: "Tangará da Serra" })).toMatchObject({
      valor: 8_000,
      aliquotaPct: 2,
      confirmado: true,
    });
    expect(itbi({ valor: 400_000, cidade: "Tangara da Serra", financiadoSfh: 320_000 })).toMatchObject({
      valor: 3_200 + 1_600,
      confirmado: true,
    });
    // Fora de Tangará a alíquota não foi conferida: usa 2% e diz que é referência.
    const fora = itbi({ valor: 300_000, cidade: "Barra do Bugres" });
    expect(fora).toMatchObject({ valor: 6_000, confirmado: false });
    expect(fora.fonte).toMatch(/confirme/i);
  });

  it("emolumentos MT 2026: faixa inicial, acréscimo por fração e teto", () => {
    expect(emolumentoEscritura(5_000)).toBe(300.65);
    // 5.353,45 + 1 fração de 1.338,53 → 300,65 + 29,50
    expect(emolumentoEscritura(6_000)).toBeCloseTo(330.15, 2);
    expect(emolumentoEscritura(5_000_000)).toBe(6_948.45);
    expect(emolumentoRegistro(2_000)).toBe(115.65);
    expect(emolumentoRegistro(4_000)).toBeCloseTo(145.15, 2);
    expect(emolumentoRegistro(10_000_000)).toBe(6_948.45);
  });

  it("parcela Price com taxa anual equivalente mensal", () => {
    // 320 mil, 11% a.a., 360 meses ≈ R$ 2.910 (sem seguros e TR)
    const p = parcelaPrice(320_000, 11, 360);
    expect(p).toBeGreaterThan(2_850);
    expect(p).toBeLessThan(2_950);
    expect(parcelaPrice(100_000, 0, 100)).toBe(1_000);
  });

  it("custos de aquisição somam ITBI, escritura e registro e citam a fonte de cada um", () => {
    const c = custosAquisicao({ preco: 500_000, cidade: "Tangará da Serra" });
    expect(c.itens.map((i) => i.id)).toEqual(["itbi", "escritura", "registro"]);
    expect(c.total).toBeCloseTo(
      c.itens.reduce((s, i) => s + i.valor, 0),
      2,
    );
    for (const i of c.itens) expect(i.fonte.length).toBeGreaterThan(10);
    expect(c.percentualDoPreco).toBeCloseTo((c.total / 500_000) * 100, 1);
  });

  it("custo mensal usa só o que foi informado e diz o que falta", () => {
    const m = custoMensal({ preco: 400_000, taxaAa: 11, condominioMensal: 350, iptuAnual: null });
    expect(m.parcela).toBeGreaterThan(0);
    expect(m.condominio).toBe(350);
    expect(m.iptu).toBeNull();
    expect(m.total).toBeCloseTo(m.parcela! + 350, 2);
    expect(m.avisos.join(" ")).toMatch(/IPTU não informado/);
    expect(custoMensal({ preco: 400_000, taxaAa: null, condominioMensal: null, iptuAnual: 1_200 })).toMatchObject({
      parcela: null,
      iptu: 100,
      total: 100,
    });
  });

  it("custo de reposição só para área construída e com custo do m² informado", () => {
    expect(custoReposicao({ area: 120, baseArea: "construida", tipo: "casa", custoM2: 2_137.17 })).toBeCloseTo(
      256_460.4,
      1,
    );
    expect(custoReposicao({ area: 300, baseArea: "terreno", tipo: "terreno", custoM2: 2_137.17 })).toBeNull();
    expect(custoReposicao({ area: 120, baseArea: "construida", tipo: "casa", custoM2: null })).toBeNull();
  });
});

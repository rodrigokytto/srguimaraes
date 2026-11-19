import { describe, expect, it } from "vitest";
import { ServicoGestaoFinanceiraMedicoes } from "./gestao-financeira-medicoes-cnd.ts";

describe("Gestão Financeira de Obras, Medições de Campo e Compliance CND (Onda 7)", () => {
  it("não presume CND: sem certidão anexada, nada é regular", () => {
    const resultado = ServicoGestaoFinanceiraMedicoes.auditarCnds("11.222.333/0001-81");
    expect(resultado).toMatchObject({ regular: false, certidoes: [] });
  });

  it("deve calcular medição de campo aplicando 5% de retenção técnica e retenções tributárias", () => {
    const valorBruto = 10000000; // R$ 100.000,00
    const calc = ServicoGestaoFinanceiraMedicoes.calcularMedicao(valorBruto, 5, 2, 3.5);

    expect(calc.valorBrutoCentavos).toBe(10000000);
    expect(calc.valorRetencaoCentavos).toBe(500000); // R$ 5.000,00 (5%)
    expect(calc.descontoIssqnCentavos).toBe(200000); // R$ 2.000,00 (2%)
    expect(calc.descontoInssCentavos).toBe(350000); // R$ 3.500,00 (3.5%)
    expect(calc.valorLiquidoCentavos).toBe(8950000); // R$ 89.500,00 líquido
  });

  it("sem medição de exemplo: lista e resumo começam zerados", () => {
    expect(ServicoGestaoFinanceiraMedicoes.listarMedicoes()).toEqual([]);
    const resumo = ServicoGestaoFinanceiraMedicoes.obterResumoFinanceiroObras();
    expect(resumo).toMatchObject({ totalComprasCentavos: 0, totalMedicoesPagasCentavos: 0, fornecedoresTotal: 0 });
  });
});

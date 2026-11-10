import { describe, expect, it } from "vitest";
import {
  type BoletimMedicao,
  type CndFiscal,
  ServicoGestaoFinanceiraMedicoes,
} from "./gestao-financeira-medicoes-cnd.ts";

describe("Gestão Financeira de Obras, Medições de Campo e Compliance CND (Onda 7)", () => {
  it("deve auditar CNDs de fornecedor e retornar regularidade nas 4 certidões essenciais", () => {
    const cnpj = "03.007.331/0001-41";
    const resultado = ServicoGestaoFinanceiraMedicoes.auditarCnds(cnpj);

    expect(resultado.regular).toBe(true);
    expect(resultado.certidoes).toHaveLength(4);
    const tipos = resultado.certidoes.map((c: CndFiscal) => c.tipo);
    expect(tipos).toContain("FEDERAL_PGFN");
    expect(tipos).toContain("ESTADUAL_SEFAZ_MT");
    expect(tipos).toContain("FGTS_CRF");
    expect(tipos).toContain("TRABALHISTA_CNDT");

    for (const certidao of resultado.certidoes) {
      expect(certidao.status).toBe("REGULAR_VALIDA");
      expect(certidao.autenticidadeCodigo).toBeDefined();
    }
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

  it("deve liquidar medição financeiramente e emitir comprovante PIX", async () => {
    const medicoes: BoletimMedicao[] = ServicoGestaoFinanceiraMedicoes.listarMedicoes();
    const medicaoAprovada = medicoes.find((m: BoletimMedicao) => m.status === "APROVADO_ENGENHARIA");
    expect(medicaoAprovada).toBeDefined();

    if (medicaoAprovada) {
      const liquidada = await ServicoGestaoFinanceiraMedicoes.liquidarMedicao(
        medicaoAprovada.id,
        "Rodrigo Gonçalves (Diretoria)",
      );

      expect(liquidada.status).toBe("PAGO_FINANCEIRO");
      expect(liquidada.aprovadorNome).toBe("Rodrigo Gonçalves (Diretoria)");
      expect(liquidada.comprovanteLiquidacaoPix).toContain("PIX-");
    }
  });

  it("deve consolidar o resumo executivo 360º com total de retenções e entregas em Tangará", () => {
    const resumo = ServicoGestaoFinanceiraMedicoes.obterResumoFinanceiroObras();

    expect(resumo.totalComprasCentavos).toBeGreaterThan(0);
    expect(resumo.economiaTcoCentavos).toBeGreaterThan(0);
    expect(resumo.totalRetencoesCustodiaCentavos).toBeGreaterThan(0);
    expect(resumo.indiceSlaTangara).toBeGreaterThanOrEqual(95);
    expect(resumo.fornecedoresRegularesCnd).toBe(resumo.fornecedoresTotal);
  });
});

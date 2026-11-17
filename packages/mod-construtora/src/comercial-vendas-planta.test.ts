import { describe, expect, it } from "vitest";
import {
  aplicarCorrecaoInccParcelas,
  gerarPlanoVendaPlanta,
  simularAmortizacaoExtraordinaria,
} from "./comercial-vendas-planta.ts";

describe("Módulo Comercial de Vendas na Planta e Carteira de Recebíveis", () => {
  it("deve gerar plano de venda na planta estruturado com sinal, mensais e chaves", () => {
    // Casa no Residencial Tarumã: R$ 300.000,00
    const plano = gerarPlanoVendaPlanta({
      unidadeId: "unid-taruma-12",
      unidadeCodigo: "Casa 12",
      valorVendaTotalCentavos: 30000000,
      dataVenda: "2026-11-20",
      dataPrevisaoChaves: "2028-11-20",
      percentualSinal: 10, // R$ 30k
      quantidadeMensais: 24,
      quantidadeBaloes: 4,
      percentualSaldoChaves: 70, // R$ 210k
    });

    expect(plano.valorVendaTotalCentavos).toBe(30000000);
    expect(plano.parcelas.length).toBe(1 + 24 + 4 + 1); // 1 sinal + 24 mensais + 4 baloes + 1 chaves = 30 parcelas

    const sinal = plano.parcelas.find((p) => p.tipo === "sinal_ato");
    expect(sinal?.valorBaseCentavos).toBe(3000000);

    const chaves = plano.parcelas.find((p) => p.tipo === "saldo_chaves_financiamento");
    expect(chaves?.valorBaseCentavos).toBe(21000000);
  });

  it("deve aplicar correção monetária de INCC nas parcelas a vencer", () => {
    const plano = gerarPlanoVendaPlanta({
      unidadeId: "unid-taruma-12",
      unidadeCodigo: "Casa 12",
      valorVendaTotalCentavos: 30000000,
      dataVenda: "2026-11-20",
      dataPrevisaoChaves: "2028-11-20",
    });

    // Supõe inflação acumulada do INCC de 5% (fator 1.05)
    const parcelasCorrigidas = aplicarCorrecaoInccParcelas(plano.parcelas, 1.05);

    const mensalCorrigida = parcelasCorrigidas.find((p) => p.tipo === "mensal_obra");
    expect(mensalCorrigida?.fatorInccAplicado).toBe(1.05);
    expect(mensalCorrigida?.valorCorrigidoCentavos).toBe(Math.round(mensalCorrigida!.valorBaseCentavos * 1.05));
  });

  it("deve simular amortização extraordinária reduzindo o valor da parcela", () => {
    // Saldo devedor de R$ 100.000,00 em 100 meses a 1% a.m.
    // Amortização extraordinária de R$ 20.000,00
    const sim = simularAmortizacaoExtraordinaria({
      saldoDevedorAtualCentavos: 10000000,
      valorAmortizacaoCentavos: 2000000,
      taxaJurosMensalPercentual: 1.0,
      parcelasRestantes: 100,
      tipoModalidade: "reducao_valor_parcela",
    });

    expect(sim.novoSaldoDevedorCentavos).toBe(8000000);
    expect(sim.novasParcelasRestantes).toBe(100);
    expect(sim.novoValorParcelaCentavos).toBeLessThan(sim.valorParcelaAnteriorCentavos);
    expect(sim.economiaJurosProjetadaCentavos).toBeGreaterThan(0);
  });

  it("deve simular amortização extraordinária reduzindo o prazo", () => {
    const sim = simularAmortizacaoExtraordinaria({
      saldoDevedorAtualCentavos: 10000000,
      valorAmortizacaoCentavos: 2000000,
      taxaJurosMensalPercentual: 1.0,
      parcelasRestantes: 100,
      tipoModalidade: "reducao_prazo",
    });

    expect(sim.novoSaldoDevedorCentavos).toBe(8000000);
    expect(sim.novasParcelasRestantes).toBeLessThan(100);
    expect(sim.novoValorParcelaCentavos).toBe(sim.valorParcelaAnteriorCentavos);
    expect(sim.economiaJurosProjetadaCentavos).toBeGreaterThan(0);
  });
});

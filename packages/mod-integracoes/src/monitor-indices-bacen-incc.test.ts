import { describe, expect, it } from "vitest";
import {
  buscarSerieBacenSgs,
  calcularReajusteContratoIncc,
  converterDataParaMesAno,
  obterCubMatoGrosso,
  type PontoIndice,
} from "./monitor-indices-bacen-incc.ts";

describe("Módulo de Monitor de Índices Oficiais (BACEN SGS 7456, CUB-MT, INCC)", () => {
  it("deve converter data do formato BACEN DD/MM/AAAA para AAAA-MM", () => {
    expect(converterDataParaMesAno("01/10/2026")).toBe("2026-10");
    expect(converterDataParaMesAno("15/04/2026")).toBe("2026-04");
  });

  it("deve consultar série histórica do BACEN SGS 7456 (ou retornar fallback homologado)", async () => {
    const dados = await buscarSerieBacenSgs(7456, 6, 2500);
    expect(dados.serieId).toBe("7456");
    expect(dados.pontos.length).toBeGreaterThanOrEqual(6);
    expect(dados.pontos[0]!.valorMensalPct).toBeDefined();
    expect(dados.pontos[0]!.mesAno).toMatch(/^\d{4}-\d{2}$/);
  }, 10000);

  it("deve obter dados consolidados do CUB-MT Sinduscon", () => {
    const cub = obterCubMatoGrosso();
    expect(cub.padraoResidencialR1N).toBeGreaterThan(2500);
    expect(cub.padraoPopularPIS).toBeGreaterThan(1800);
    expect(cub.variacao12MesesPct).toBeGreaterThan(0);
  });

  it("deve calcular reajuste financeiro acumulado de contrato por INCC", () => {
    const historicoMock: PontoIndice[] = [
      { data: "01/01/2026", mesAno: "2026-01", valorMensalPct: 1.0, fonte: "BACEN" },
      { data: "01/02/2026", mesAno: "2026-02", valorMensalPct: 1.0, fonte: "BACEN" },
    ];

    // R$ 100.000,00 corrigido em 2 meses a 1% cada: 100.000 * 1.01 * 1.01 = 102.010,00
    const calc = calcularReajusteContratoIncc({
      valorOriginalCentavos: 10000000,
      dataBaseContrato: "2026-01",
      dataReajuste: "2026-02",
      historicoIndices: historicoMock,
    });

    expect(calc.valorReajustadoCentavos).toBe(10201000);
    expect(calc.diferencaReajusteCentavos).toBe(201000);
    expect(calc.fatorMultiplicadorAcumulado).toBeCloseTo(1.0201, 4);
    expect(calc.memoriaCalculo.length).toBe(2);
  });
});

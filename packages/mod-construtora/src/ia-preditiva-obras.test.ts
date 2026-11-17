import { describe, expect, it } from "vitest";
import { analisarSaudeObraPreditivaIa, type MedicoesHistorico } from "./ia-preditiva-obras.ts";

describe("Módulo de IA Preditiva e Prescritiva de Canteiro de Obras", () => {
  it("deve calcular índices EVM (SPI, CPI, EAC, TCPI) e avaliar obra no prazo", () => {
    const historicoMedicoes: MedicoesHistorico[] = [
      {
        numeroMedicao: 1,
        dataMedicao: "2026-09-30",
        percentualPlanejadoAcumulado: 10,
        percentualRealizadoAcumulado: 10,
        custoOrcadoTrabalhoAgendadoCentavos: 10000000,
        custoOrcadoTrabalhoRealizadoCentavos: 10000000,
        custoRealTrabalhoRealizadoCentavos: 10000000,
      },
      {
        numeroMedicao: 2,
        dataMedicao: "2026-10-31",
        percentualPlanejadoAcumulado: 25,
        percentualRealizadoAcumulado: 25,
        custoOrcadoTrabalhoAgendadoCentavos: 25000000,
        custoOrcadoTrabalhoRealizadoCentavos: 25000000,
        custoRealTrabalhoRealizadoCentavos: 24500000, // Leve economia
      },
    ];

    const diag = analisarSaudeObraPreditivaIa({
      obraId: "obra-morada-sol",
      nomeObra: "Residencial Morada do Sol",
      orcamentoTotalObraCentavos: 100000000, // R$ 1.000.000,00
      prazoTotalDiasOriginal: 360,
      dataInicioObra: "2026-08-01",
      dataTerminoContratual: "2027-07-31",
      historicoMedicoes,
    });

    expect(diag.indicesEvm.spi).toBe(1.0);
    expect(diag.indicesEvm.cpi).toBeGreaterThanOrEqual(1.0);
    expect(diag.previsaoPrazo.statusRitmo).toBe("no_prazo");
    expect(diag.previsaoCusto.statusOrcamento).toBe("sob_controle");
  });

  it("deve detectar anomalia de atraso crítico e estouro orçamentário com recomendações da IA", () => {
    const historicoAtrasado: MedicoesHistorico[] = [
      {
        numeroMedicao: 1,
        dataMedicao: "2026-09-30",
        percentualPlanejadoAcumulado: 15,
        percentualRealizadoAcumulado: 12,
        custoOrcadoTrabalhoAgendadoCentavos: 15000000,
        custoOrcadoTrabalhoRealizadoCentavos: 12000000,
        custoRealTrabalhoRealizadoCentavos: 14000000,
      },
      {
        numeroMedicao: 2,
        dataMedicao: "2026-10-31",
        percentualPlanejadoAcumulado: 35,
        percentualRealizadoAcumulado: 20, // Grande desvio
        custoOrcadoTrabalhoAgendadoCentavos: 35000000,
        custoOrcadoTrabalhoRealizadoCentavos: 20000000, // EV = 20M, PV = 35M -> SPI = 0.571
        custoRealTrabalhoRealizadoCentavos: 28000000, // AC = 28M -> CPI = 0.714
      },
    ];

    const diag = analisarSaudeObraPreditivaIa({
      obraId: "obra-morada-sol",
      nomeObra: "Residencial Morada do Sol",
      orcamentoTotalObraCentavos: 100000000,
      prazoTotalDiasOriginal: 360,
      dataInicioObra: "2026-08-01",
      dataTerminoContratual: "2027-07-31",
      historicoMedicoes: historicoAtrasado,
    });

    expect(diag.indicesEvm.spi).toBeLessThan(0.8);
    expect(diag.indicesEvm.cpi).toBeLessThan(0.85);
    expect(diag.previsaoPrazo.statusRitmo).toBe("critico_atraso_grave");
    expect(diag.previsaoPrazo.diasAtrasoEstimados).toBeGreaterThan(100);
    expect(diag.anomaliasDetectadas.length).toBeGreaterThan(0);
    expect(diag.recomendacoesPrescritivasIa.length).toBeGreaterThan(0);
  });
});

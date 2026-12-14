/**
 * Fatores Regionais de Correção de Preços e Alíquotas de ICMS por UF
 * Guimarães Construtora & Engenharia
 */

export interface FatorRegionalInfo {
  fator: number; // Multiplicador relativo à base SP (1.00)
  icms: number; // Alíquota interna de ICMS (%)
  regiao: "Sudeste" | "Sul" | "Centro-Oeste" | "Nordeste" | "Norte";
}

export const FATORES_REGIONAL_UF: Record<string, FatorRegionalInfo> = {
  SP: { fator: 0.98, icms: 18, regiao: "Sudeste" },
  RJ: { fator: 1.03, icms: 20, regiao: "Sudeste" },
  MG: { fator: 0.99, icms: 18, regiao: "Sudeste" },
  ES: { fator: 1.01, icms: 17, regiao: "Sudeste" },
  PR: { fator: 0.97, icms: 19.5, regiao: "Sul" },
  SC: { fator: 0.99, icms: 17, regiao: "Sul" },
  RS: { fator: 1.02, icms: 17, regiao: "Sul" },
  DF: { fator: 1.04, icms: 20, regiao: "Centro-Oeste" },
  GO: { fator: 1.02, icms: 19, regiao: "Centro-Oeste" },
  MT: { fator: 1.08, icms: 17, regiao: "Centro-Oeste" },
  MS: { fator: 1.05, icms: 17, regiao: "Centro-Oeste" },
  BA: { fator: 1.01, icms: 20.5, regiao: "Nordeste" },
  PE: { fator: 1.02, icms: 20.5, regiao: "Nordeste" },
  CE: { fator: 1.03, icms: 20, regiao: "Nordeste" },
  RN: { fator: 1.04, icms: 18, regiao: "Nordeste" },
  PB: { fator: 1.03, icms: 18, regiao: "Nordeste" },
  AL: { fator: 1.05, icms: 19, regiao: "Nordeste" },
  SE: { fator: 1.04, icms: 19, regiao: "Nordeste" },
  PI: { fator: 1.06, icms: 21, regiao: "Nordeste" },
  MA: { fator: 1.07, icms: 22, regiao: "Nordeste" },
  PA: { fator: 1.12, icms: 19, regiao: "Norte" },
  AM: { fator: 1.15, icms: 20, regiao: "Norte" },
  RO: { fator: 1.09, icms: 19.5, regiao: "Norte" },
  TO: { fator: 1.06, icms: 20, regiao: "Norte" },
  AC: { fator: 1.18, icms: 19, regiao: "Norte" },
  AP: { fator: 1.16, icms: 18, regiao: "Norte" },
  RR: { fator: 1.2, icms: 20, regiao: "Norte" },
};

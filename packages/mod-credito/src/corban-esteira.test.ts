import { describe, expect, it } from "vitest";
import {
  BANCOS_CORBAN,
  criarPropostaCorban,
  NOMES_ETAPAS_CORBAN,
  simularFinanciamentoCorban,
} from "./corban-esteira.ts";

describe("Esteira Soberana de Correspondente Bancário (Casa Nova Corban)", () => {
  it("contém os 7 bancos oficiais com canais Corban regulados", () => {
    expect(BANCOS_CORBAN.caixa?.nome).toContain("Caixa Econômica");
    expect(BANCOS_CORBAN.bb?.nome).toContain("Banco do Brasil");
    expect(BANCOS_CORBAN.itau?.nome).toContain("Itaú");
    expect(BANCOS_CORBAN.bradesco?.nome).toContain("Bradesco");
    expect(BANCOS_CORBAN.santander?.nome).toContain("Santander");
    expect(BANCOS_CORBAN.sicoob?.nome).toContain("Sicoob");
    expect(BANCOS_CORBAN.sicredi?.nome).toContain("Sicredi");
  });

  it("simula financiamento SAC com amortização e seguros MIP/DFI", () => {
    const sim = simularFinanciamentoCorban({
      valorImovelCentavos: 50000000, // R$ 500.000
      valorEntradaCentavos: 10000000, // R$ 100.000 (20%)
      prazoMeses: 360,
      rendaBrutaMensalCentavos: 1800000, // R$ 18.000
      banco: "caixa",
      sistema: "SAC",
      fgtsCentavos: 2000000, // R$ 20.000 de FGTS
    });

    expect(sim.valorFinanciadoCentavos).toBe(38000000); // R$ 380.000
    expect(sim.parcelaInicialCentavos).toBeGreaterThan(sim.parcelaFinalCentavos);
    expect(sim.seguroMipMensalCentavos).toBeGreaterThan(0);
    expect(sim.seguroDfiMensalCentavos).toBeGreaterThan(0);
    expect(sim.comprometimentoRendaPct).toBeLessThanOrEqual(30);
    expect(sim.aprovacaoPrevia).toBe(true);
    expect(sim.comissaoCorbanEstimadaCentavos).toBe(570000); // 1.5% de R$ 380k = R$ 5.700
  });

  it("detecta reprovação quando parcela excede 30% da renda bruta", () => {
    const sim = simularFinanciamentoCorban({
      valorImovelCentavos: 50000000,
      valorEntradaCentavos: 10000000,
      prazoMeses: 360,
      rendaBrutaMensalCentavos: 600000, // R$ 6.000 (insuficiente para parcela de ~R$ 4.000)
      banco: "caixa",
      sistema: "SAC",
    });

    expect(sim.aprovacaoPrevia).toBe(false);
    expect(sim.comprometimentoRendaPct).toBeGreaterThan(30);
    expect(sim.motivoReprovacao).toContain("limite regulatório Bacen é de 30%");
  });

  it("cria proposta Corban com protocolo canônico e 9 etapas rastreáveis", () => {
    const prop = criarPropostaCorban({
      nomeProponente: "Ana Paula Mendonça",
      cpfProponente: "123.456.789-10",
      dataNascimento: "1988-05-14",
      telefoneWhatsApp: "65999223344",
      email: "ana.mendonca@gmail.com",
      rendaBrutaMensalCentavos: 1600000,
      codigoImovel: "CA2235",
      tituloImovel: "Casa com 3 quartos no Parque do Bosque",
      bairroImovel: "Parque do Bosque",
      valorImovelCentavos: 65000000,
      valorEntradaCentavos: 15000000,
      prazoMeses: 360,
      bancoEscolhido: "caixa",
      sistemaAmortizacao: "SAC",
    });

    expect(prop.protocoloCorban).toMatch(/^CORBAN-104-20\d\d-[A-Z0-9]+$/);
    expect(prop.etapaAtual).toBe("1_simulacao_qualificacao");
    expect(prop.valorFinanciadoCentavos).toBe(50000000);
    expect(prop.comissaoCorbanCentavos).toBe(750000); // 1.5% de R$ 500k = R$ 7.500
    expect(Object.keys(NOMES_ETAPAS_CORBAN).length).toBe(9);
    expect(prop.historicoEtapas.length).toBe(1);
    expect(prop.documentosChecklist.documento_identidade_cnh).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { ServicoConectoresCorban } from "./conectores-oficiais-corban.ts";
import type { PropostaFinanciamentoCorban } from "./corban-esteira.ts";
import { MotorAprovacaoAutonomaCorban } from "./motor-aprovacao-autonoma.ts";

describe("Módulo Soberano de Correspondente Bancário - Conectores & Aprovação Autônoma", () => {
  it("lista as 16 integrações do correspondente, todas como não conectadas", () => {
    const conexoes = ServicoConectoresCorban.obterStatusConexoes();
    expect(conexoes).toHaveLength(16);

    const codigos = conexoes.map((c) => c.codigo);
    expect(codigos).toContain("CAIXA_SIOPI_HAB");
    expect(codigos).toContain("OPEN_FINANCE_BR");
    expect(codigos).toContain("SERPRO_DATAVALID");
    expect(codigos).toContain("BACEN_SCR_REGISTRATO");
    expect(codigos).toContain("ONR_SERP_REGISTRO");
    expect(codigos).toContain("FGTS_DIGITAL_CAIXA");
    expect(codigos).toContain("QUOD_SERASA_BUREAU");
    expect(codigos).toContain("CENSEC_ENOTARIADO");
    expect(codigos).toContain("TST_CNDT_TRABALHISTA");
    expect(codigos).toContain("TJMT_PJE_CERTIDOES");
    expect(codigos).toContain("PREFEITURA_TANGARA_TRIBUTOS");
    expect(codigos).toContain("RECEITA_FEDERAL_CND_PGFN");
    expect(codigos).toContain("CNIB_INDISPONIBILIDADE");
    expect(codigos).toContain("SEFAZ_MT_CND_ESTADUAL");
    expect(codigos).toContain("TRF1_JUSTICA_FEDERAL");
    expect(codigos).toContain("CENPROT_PROTESTOS_BRASIL");

    // Nenhuma está ligada: até 26/11/2026 apareciam "ONLINE", com latência escrita no código.
    expect(conexoes.every((c) => c.status === "NAO_CONECTADO" && c.latenciaMs === null)).toBe(true);
    expect(ServicoConectoresCorban).not.toHaveProperty("consultarScrBacen");
    expect(ServicoConectoresCorban).not.toHaveProperty("consultarQuodBureau");
    expect(ServicoConectoresCorban).not.toHaveProperty("executarOcrDocumento");
    expect(ServicoConectoresCorban).not.toHaveProperty("transmitirParaBancoOficial");
  });

  it("deve simular comparativo multi-bancos (SAC e PRICE) para 7 instituicoes financeiras", () => {
    const simulacao = ServicoConectoresCorban.simularMultiBancosHabitacional({
      valorImovelCentavos: 50000000, // R$ 500.000
      valorEntradaCentavos: 10000000, // R$ 100.000 (20%)
      prazoMeses: 360,
      sistema: "SAC",
      rendaFamiliarTotalCentavos: 1500000, // R$ 15.000
    });

    expect(simulacao.valorFinanciadoCentavos).toBe(40000000);
    expect(simulacao.bancos.length).toBe(7);

    const caixa = simulacao.bancos.find((b) => b.bancoId === "caixa");
    expect(caixa).toBeDefined();
    expect(caixa?.taxaEfetivaAnualPct).toBe(9.99);
    expect(caixa?.primeiraParcelaCentavos).toBeGreaterThan(0);
    expect(caixa?.ultimaParcelaCentavos).toBeLessThan(caixa?.primeiraParcelaCentavos || 0);

    const sicredi = simulacao.bancos.find((b) => b.bancoId === "sicredi");
    expect(sicredi).toBeDefined();
    expect(sicredi?.destaque).toBe("COOPERATIVA_REGIONAL_MT");

    expect(simulacao.melhorOpcaoGeral).toBeDefined();
    expect(simulacao.hashComparativo).toContain("sha256_");
  });

  it("deve calcular análise autônoma de crédito 360 emitindo score, rating AAA/A e indicadores DTI/LTV", () => {
    const propostaMock: PropostaFinanciamentoCorban = {
      id: "prop_auto_1",
      protocoloCorban: "CORBAN-104-2026-ABCD",
      nomeProponente: "Marcos Vinicius Rezende",
      cpfProponente: "98765432100",
      dataNascimento: "1985-04-10",
      telefoneWhatsApp: "65999887766",
      email: "marcos@exemplo.com.br",
      rendaBrutaMensalCentavos: 1500000,
      fgtsDisponivelCentavos: 3000000,
      codigoImovel: "CASA-TARUMA",
      tituloImovel: "Casa Nova Alto Padrão - Tarumã",
      bairroImovel: "Tarumã",
      valorImovelCentavos: 60000000,
      valorEntradaCentavos: 12000000,
      valorFinanciadoCentavos: 45000000,
      prazoMeses: 420,
      bancoEscolhido: "caixa",
      sistemaAmortizacao: "SAC",
      enquadramento: "SBPE",
      parcelaInicialCentavos: 385000,
      parcelaFinalCentavos: 110000,
      taxaJurosNominalAa: 9.99,
      comprometimentoRendaPct: 25.6,
      etapaAtual: "2_cadastro_renda",
      comissaoCorbanCentavos: 450000,
      dataCriacao: new Date().toISOString(),
      dataUltimaAtualizacao: new Date().toISOString(),
      documentosChecklist: {
        documento_identidade_cnh: true,
        comprovante_renda_holerites: true,
        declaracao_irpf_recibo: true,
      },
      historicoEtapas: [],
    };

    const resultado = MotorAprovacaoAutonomaCorban.executarAnaliseAutonoma({
      proposta: propostaMock,
      analistaSoberano: "IA Soberana Casa Nova Corban",
    });

    expect(resultado.indicadores.scoreFinal360).toBeGreaterThanOrEqual(700);
    expect(resultado.indicadores.scoreFinal360).toBeLessThanOrEqual(1000);
    expect(["AAA", "AA", "A"]).toContain(resultado.indicadores.ratingInstitucional);
    expect(resultado.indicadores.decisaoMotor).toBe("APROVADO_AUTONOMO");
    expect(resultado.certificado.hashSha256Certificado).toMatch(/^sha256_[a-f0-9]{64}$/);
    expect(resultado.certificado.qrCodeValidacao).toBe("");
  });
});

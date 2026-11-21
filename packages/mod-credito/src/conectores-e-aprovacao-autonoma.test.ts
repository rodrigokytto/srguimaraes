import { describe, expect, it } from "vitest";
import { ServicoConectoresCorban } from "./conectores-oficiais-corban.ts";
import type { PropostaFinanciamentoCorban } from "./corban-esteira.ts";
import { MotorAprovacaoAutonomaCorban } from "./motor-aprovacao-autonoma.ts";

describe("Módulo Soberano de Correspondente Bancário - Conectores & Aprovação Autônoma", () => {
  it("deve listar os 6 conectores e APIs oficiais com status e autenticações corretas", () => {
    const conexoes = ServicoConectoresCorban.obterStatusConexoes();
    expect(conexoes).toHaveLength(6);

    const codigos = conexoes.map((c) => c.codigo);
    expect(codigos).toContain("CAIXA_SIOPI_HAB");
    expect(codigos).toContain("OPEN_FINANCE_BR");
    expect(codigos).toContain("SERPRO_DATAVALID");
    expect(codigos).toContain("BACEN_SCR_REGISTRATO");
    expect(codigos).toContain("ONR_SERP_REGISTRO");
    expect(codigos).toContain("FGTS_DIGITAL_CAIXA");

    const siopi = conexoes.find((c) => c.codigo === "CAIXA_SIOPI_HAB");
    expect(siopi?.status).toBe("ONLINE");
    expect(siopi?.autenticacao).toBe("CERTIFICADO_DIGITAL_ICP_BRASIL");
  });

  it("deve transmitir proposta habitacional para o SIOPI Caixa e devolver protocolo e recibo criptográfico", async () => {
    const resposta = await ServicoConectoresCorban.transmitirParaBancoOficial(
      {
        propostaId: "prop_123",
        protocoloCorban: "CORBAN-2026-TESTE",
        proponente: {
          nome: "Lucas Andrade Mendes",
          cpf: "12345678909",
          dataNascimento: "1990-05-12",
          rendaBrutaMensalCentavos: 1200000,
          email: "lucas@exemplo.com.br",
          telefone: "65999998888",
        },
        imovel: {
          codigo: "CASA-MANANCIAL",
          titulo: "Casa Térrea 3 Quartos - Residencial Manancial",
          bairro: "Residencial Manancial",
          municipio: "Tangará da Serra",
          uf: "MT",
          valorAvaliacaoCentavos: 45000000,
          matriculaRGI: "42.890",
        },
        financiamento: {
          valorFinanciadoCentavos: 33500000,
          valorEntradaCentavos: 9000000,
          prazoMeses: 360,
          sistemaAmortizacao: "SAC",
          enquadramento: "SBPE",
          usoFgtsCentavos: 2500000,
        },
      },
      "caixa",
    );

    expect(resposta.sucesso).toBe(true);
    expect(resposta.banco).toBe("Caixa Econômica Federal");
    expect(resposta.protocoloOficialBanco).toContain("CX-SIOPI-");
    expect(resposta.numeroPropostaSiopi).toContain("SIOPI-");
    expect(resposta.reciboTransmissaoHashSha256).toMatch(/^sha256_[0-9a-f]{64}$/);
    expect(resposta.statusEsteira).toBe("TRANSMITIDO_COM_SUCESSO");
  });

  it("deve consultar dados do Open Finance apurando DTI e pontualidade", () => {
    const of = ServicoConectoresCorban.consultarOpenFinance("12345678909", "Lucas Andrade Mendes");
    expect(of.cpf).toBe("12345678909");
    expect(of.dtiPercentual).toBeLessThan(30);
    expect(of.pontualidadeHistoricaPct).toBeGreaterThan(95);
    expect(of.instituicoesConectadas.length).toBeGreaterThan(0);
    expect(of.consentId).toContain("OF-CONSENT-");
  });

  it("deve consultar histórico do SCR Bacen comprovando ausência de prejuízos e rating elevado", () => {
    const scr = ServicoConectoresCorban.consultarScrBacen("12345678909");
    expect(scr.ratingBacen).toBe("AA");
    expect(scr.prejuizoBancarioRegistrado).toBe(false);
    expect(scr.operacoesVencidasCentavos).toBe(0);
    expect(scr.hashSha256TermoConsentimento).toMatch(/^sha256_[0-9a-f]{64}$/);
  });

  it("deve validar biometria facial e regularidade cadastral via Datavalid Serpro", () => {
    const bio = ServicoConectoresCorban.validarBiometriaDatavalid("12345678909", "Lucas Andrade Mendes");
    expect(bio.statusCpf).toBe("REGULAR");
    expect(bio.validacaoBiometricaFacial.scoreSimilaridadePct).toBeGreaterThan(90);
    expect(bio.validacaoBiometricaFacial.provaDeVidaLiveness).toBe("APROVADO");
  });

  it("deve consultar certidão eletrônica de matrícula no ONR / SERP para Tangará da Serra/MT", () => {
    const cert = ServicoConectoresCorban.consultarMatriculaOnr({
      numeroMatricula: "42.890",
      municipio: "Tangará da Serra",
      uf: "MT",
    });
    expect(cert.cartorioCompetente).toContain("1º Ofício de Registro de Imóveis e Anexos de Tangará da Serra/MT");
    expect(cert.statusMatricula).toBe("LIVRE_E_DESEMBARACADA");
    expect(cert.hashCertidaoDigital).toMatch(/^sha256_[0-9a-f]{64}$/);
  });

  it("deve calcular análise autônoma de crédito 360 emitindo score, rating AAA/A e indicadores DTI/LTV", () => {
    const propostaFake: PropostaFinanciamentoCorban = {
      id: "prop_999",
      protocoloCorban: "CORBAN-TGA-2026-999",
      nomeProponente: "Marcos Vinicius Silva",
      cpfProponente: "32165498700",
      dataNascimento: "1985-04-20",
      telefoneWhatsApp: "65999112233",
      email: "marcos@exemplo.com.br",
      rendaBrutaMensalCentavos: 1500000,
      fgtsDisponivelCentavos: 3000000,
      codigoImovel: "AP-102",
      tituloImovel: "Apartamento Residencial Manancial",
      bairroImovel: "Residencial Manancial",
      valorImovelCentavos: 45000000,
      valorEntradaCentavos: 11500000,
      valorFinanciadoCentavos: 33500000,
      prazoMeses: 360,
      bancoEscolhido: "caixa",
      sistemaAmortizacao: "SAC",
      enquadramento: "SBPE",
      parcelaInicialCentavos: 355069,
      parcelaFinalCentavos: 93783,
      taxaJurosNominalAa: 9.99,
      comprometimentoRendaPct: 23.67,
      etapaAtual: "1_simulacao_qualificacao",
      comissaoCorbanCentavos: 502500,
      dataCriacao: new Date().toISOString(),
      dataUltimaAtualizacao: new Date().toISOString(),
      documentosChecklist: {},
      historicoEtapas: [],
    };

    const indicadores = MotorAprovacaoAutonomaCorban.analisarProposta(propostaFake);
    expect(indicadores.scoreGeral).toBeGreaterThanOrEqual(800);
    expect(["AAA", "AA", "A"]).toContain(indicadores.rating);
    expect(indicadores.decisao).toBe("APROVADO_DIRETO");
    expect(indicadores.dtiPercentual).toBeLessThanOrEqual(30);
    expect(indicadores.ltvPercentual).toBeLessThanOrEqual(80);
    expect(indicadores.pontosFortes.length).toBeGreaterThan(0);

    const certificado = MotorAprovacaoAutonomaCorban.emitirCertificado(
      propostaFake,
      indicadores,
      "Caixa Econômica Federal",
    );
    expect(certificado.numeroCertificado).toContain("CERT-CORBAN-2026-");
    expect(certificado.validadeDias).toBe(90);
    expect(certificado.hashCriptograficoSha256).toMatch(/^sha256_[0-9a-f]{64}$/);
    expect(certificado.qrCodeValidacaoUrl).toContain("https://casanova.kytto.com.br/validar/credito");
  });
});

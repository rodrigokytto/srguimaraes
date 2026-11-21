import { describe, expect, it } from "vitest";
import { ServicoConectoresCorban } from "./conectores-oficiais-corban.ts";
import type { PropostaFinanciamentoCorban } from "./corban-esteira.ts";
import { MotorAprovacaoAutonomaCorban } from "./motor-aprovacao-autonoma.ts";

describe("Módulo Soberano de Correspondente Bancário - Conectores & Aprovação Autônoma", () => {
  it("deve listar os 16 conectores e APIs oficiais com status e autenticações corretas", () => {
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

    const siopi = conexoes.find((c) => c.codigo === "CAIXA_SIOPI_HAB");
    expect(siopi?.status).toBe("ONLINE");
    expect(siopi?.autenticacao).toBe("CERTIFICADO_DIGITAL_ICP_BRASIL");

    const cnib = conexoes.find((c) => c.codigo === "CNIB_INDISPONIBILIDADE");
    expect(cnib?.status).toBe("ONLINE");
    expect(cnib?.descricao).toContain("Prov. 39/2014 CNJ");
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
    expect(resposta.protocoloOficialBanco).toContain("CEF-HAB-");
    expect(resposta.reciboCriptograficoSha256).toMatch(/^sha256_[a-f0-9]{64}$/);
  });

  it("deve consultar dados do Open Finance apurando DTI e pontualidade", () => {
    const ofDados = ServicoConectoresCorban.consultarOpenFinance("12345678909", "Lucas Andrade Mendes");
    expect(ofDados.consentId).toContain("urn:banco:openfinance:");
    expect(ofDados.instituicoesConectadas.length).toBeGreaterThan(0);
    expect(ofDados.dtiPercentual).toBeLessThan(35);
  });

  it("deve consultar histórico do SCR Bacen comprovando ausência de prejuízos e rating elevado", () => {
    const scr = ServicoConectoresCorban.consultarScrBacen("12345678909");
    expect(scr.ratingBacen).toBe("AA");
    expect(scr.operacoesVencidasCentavos).toBe(0);
    expect(scr.prejuizoBancarioRegistrado).toBe(false);
  });

  it("deve validar biometria facial e regularidade cadastral via Datavalid Serpro", () => {
    const val = ServicoConectoresCorban.validarBiometriaDatavalid("12345678909", "Lucas Andrade Mendes");
    expect(val.statusCpf).toBe("REGULAR");
    expect(val.validacaoBiometricaFacial.provaDeVidaLiveness).toBe("APROVADO");
  });

  it("deve consultar certidão eletrônica de matrícula no ONR / SERP para Tangará da Serra/MT", () => {
    const onr = ServicoConectoresCorban.consultarMatriculaOnr({
      matricula: "42.890",
      municipio: "Tangará da Serra",
      uf: "MT",
      cartorio: "1º Ofício de Registro de Imóveis de Tangará da Serra",
    });
    expect(onr.statusMatricula).toBe("LIVRE_E_DESEMBARACADA");
    expect(onr.cartorioCompetente).toContain("Tangará da Serra");
  });

  it("deve consultar score positivo no Bureau Quod", () => {
    const quod = ServicoConectoresCorban.consultarQuodBureau("12345678909", "Lucas Andrade");
    expect(quod.scoreQuod).toBeGreaterThanOrEqual(800);
    expect(quod.faixaRisco).toBe("MUITO_BAIXO");
    expect(quod.ocorrenciasRestritivas).toBe(0);
  });

  it("deve consultar CENSEC e certidões notariais para due diligence", () => {
    const censec = ServicoConectoresCorban.consultarCensec("12345678909");
    expect(censec.statusSegurancaJuridica).toBe("CONFORME_SEM_APONTAMENTOS");
    expect(censec.protocoloBuscaCensec).toContain("CNB-CENSEC-");
  });

  it("deve emitir CNDT trabalhista e certidão de distribuição TJMT", () => {
    const cndt = ServicoConectoresCorban.consultarCndtTrabalhista("12345678909");
    expect(cndt.constaDebitos).toBe(false);
    expect(cndt.orgaoExpedidor).toContain("Tribunal Superior do Trabalho");

    const tjmt = ServicoConectoresCorban.consultarTjmtJudicial("12345678909", "Vendedor", "Tangará da Serra");
    expect(tjmt.situacao).toBe("NADA_CONSTA");
    expect(tjmt.comarca).toBe("Tangará da Serra");
  });

  it("deve consultar CND municipal de Tangará da Serra e CND Federal PGFN", () => {
    const tga = ServicoConectoresCorban.consultarTributosTangara("01.04.120.0340.001", 50000000);
    expect(tga.situacaoIptu).toBe("REGULAR_QUITADO");
    expect(tga.estimativaItbiCentavos).toBe(1000000); // 2% de 500k

    const pgfn = ServicoConectoresCorban.consultarCndFederalPgfn("12345678909");
    expect(pgfn.situacaoCadastral).toBe("REGULAR");
    expect(pgfn.debitoReceitaFederal).toBe(false);
  });

  it("deve consultar CNIB, SEFAZ-MT, TRF-1 e CENPROT com sucesso", () => {
    const cnib = ServicoConectoresCorban.consultarCnibIndisponibilidade("12345678909", "Vendedor Teste");
    expect(cnib.situacaoIndisponibilidade).toBe("NADA_CONSTA");
    expect(cnib.protocoloCnib).toContain("CNIB-");

    const sefaz = ServicoConectoresCorban.consultarSefazMtCndEstadual("12345678909");
    expect(sefaz.situacaoTributariaEstadual).toBe("NEGATIVA");
    expect(sefaz.debitoIcms).toBe(false);

    const trf1 = ServicoConectoresCorban.consultarTrf1Certidoes("12345678909");
    expect(trf1.situacao).toBe("NADA_CONSTA");
    expect(trf1.secaoJudiciaria).toContain("Mato Grosso");

    const cenprot = ServicoConectoresCorban.consultarCenprotProtestos("12345678909");
    expect(cenprot.situacao).toBe("REGULAR_SEM_PROTESTOS");
    expect(cenprot.totalProtestosNacionais).toBe(0);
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

  it("deve processar e extrair metadados via OCR inteligente de documentos", () => {
    const ocrCnh = ServicoConectoresCorban.executarOcrDocumento("cnh_proponente", "cnh_carlos_ferreira.pdf");
    expect(ocrCnh.categoria).toBe("pessoal");
    expect(ocrCnh.conformeNormaBancaria).toBe(true);
    expect(ocrCnh.dadosExtraidos.cpfIdentificado).toBe("555.444.333-22");

    const ocrHolerite = ServicoConectoresCorban.executarOcrDocumento("holerite_outubro", "contracheque_out_2026.pdf");
    expect(ocrHolerite.categoria).toBe("renda");
    expect(ocrHolerite.dadosExtraidos.salarioLiquidoCentavos).toBe(1040000);

    const ocrMatricula = ServicoConectoresCorban.executarOcrDocumento(
      "matricula_ri_tga",
      "certidao_matricula_42890.pdf",
    );
    expect(ocrMatricula.categoria).toBe("imovel");
    expect(ocrMatricula.dadosExtraidos.numeroMatricula).toBe("42.890");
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
    expect(resultado.certificado.qrCodeValidacao).toContain("casanova.kytto.com.br/validar-credito");
  });
});

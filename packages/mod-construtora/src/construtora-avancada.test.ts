import { describe, expect, it } from "vitest";
import {
  abrirChamadoGarantiaObra,
  analisarControleTecnologicoConcreto,
  apurarPocContabilERet,
  auditarMinutaContratualConstrutora,
  consultarPosicaoClienteObra,
  gerarCurvaSFisicoFinanceira,
  gerarTimelineEvolucaoObra,
  listarDiariosObraCampo,
  registrarDiarioObraCampo,
  simularVendaNaPlanta,
} from "./construtora-avancada.js";

describe("Módulo Construtora Avançada - Guimarães Kytto (Engenharia, Controladoria e Jurídico)", () => {
  // 1. Teste de Apropriação Contábil POC (CPC 17) e RET 4%
  it("1. Apura POC contábil e provisão de RET 4% (Patrimônio de Afetação)", () => {
    const resultado = apurarPocContabilERet({
      obraId: "OBRA-TARUMA-01",
      nomeEmpreendimento: "Residencial Tarumã Park",
      custoTotalOrcadoCentavos: 100000000, // R$ 1.000.000,00
      custoAcumuladoIncorridoCentavos: 40000000, // R$ 400.000,00 -> POC 40%
      valorTotalVendasContratadasCentavos: 150000000, // R$ 1.500.000,00
      receitaJaApropriadaAnteriorCentavos: 30000000, // R$ 300.000,00
      aderePatrimonioAfetacao: true,
    });

    expect(resultado.percentualAvancoFinanceiroPoc).toBe(40.0);
    // Receita acumulada = 1.500.000 * 40% = R$ 600.000,00 (60.000.000 centavos)
    expect(resultado.receitaLiquidaTotalApropriavelCentavos).toBe(60000000);
    // Receita competência = 600.000 - 300.000 = R$ 300.000,00
    expect(resultado.receitaCompetenciaAtualCentavos).toBe(30000000);
    expect(resultado.regimeTributario).toBe("RET_AFETACAO_4_PCT");
    expect(resultado.aliquotaTributariaEfetivaPct).toBe(4.0);
    // RET 4% sobre 300.000 = R$ 12.000,00 (1.200.000 centavos)
    expect(resultado.impostoDevidoCompetenciaCentavos).toBe(1200000);
    expect(resultado.detalhamentoTributosRet?.totalRet4PctCentavos).toBe(1200000);
    expect(resultado.partidasContabeis.length).toBe(2);
  });

  // 2. Teste do Simulador de Vendas na Planta (INCC e Tabela SAC vs Price)
  it("2. Simula vendas na planta com correção por INCC e amortização SAC", () => {
    const simSac = simularVendaNaPlanta({
      valorImovelCentavos: 50000000, // R$ 500.000,00
      valorEntradaCentavos: 10000000, // R$ 100.000,00
      mesesAteChaves: 24,
      projecaoInccAnualPct: 6.0,
      prazoFinanciamentoMeses: 240, // 20 anos
      taxaJurosAnualPosChavesPct: 10.5,
      sistemaAmortizacao: "SAC",
    });

    expect(simSac.valorImovelCentavos).toBe(50000000);
    expect(simSac.valorFinanciadoOriginalCentavos).toBe(40000000);
    expect(simSac.projecaoSaldoNaEntregaDasChavesCentavos).toBeGreaterThan(30000000);
    expect(simSac.primeiraParcelaPosChavesCentavos).toBeGreaterThan(simSac.ultimaParcelaPosChavesCentavos);
    expect(simSac.sistemaAmortizacao).toBe("SAC");
  });

  it("3. Simula vendas na planta com amortização Tabela Price", () => {
    const simPrice = simularVendaNaPlanta({
      valorImovelCentavos: 50000000,
      valorEntradaCentavos: 10000000,
      mesesAteChaves: 12,
      projecaoInccAnualPct: 5.0,
      prazoFinanciamentoMeses: 120,
      taxaJurosAnualPosChavesPct: 12.0,
      sistemaAmortizacao: "PRICE",
    });

    expect(simPrice.primeiraParcelaPosChavesCentavos).toBe(simPrice.ultimaParcelaPosChavesCentavos);
    expect(simPrice.sistemaAmortizacao).toBe("PRICE");
  });

  // 3. Teste de Auditoria Jurídica de Contratos da Construtora (Lei 13.786/2018)
  it("4. Audita minuta de contrato na planta aprovando requisitos da Lei do Distrato", () => {
    const minutaValida = `
      INSTRUMENTO PARTICULAR DE PROMESSA DE COMPRA E VENDA
      QUADRO-RESUMO
      Item 1: Do Imóvel e Preço.
      Item 2: Do Pagamento e Parcelas.
      Item 3: Da Cláusula de Tolerância de até 180 dias corridos conforme Art. 43-A da Lei 4.591/64.
      Item 4: Em caso de distrato pelo adquirente em patrimônio de afetação, fica convencionada a retenção de 50% dos valores pagos.
      Item 5: Fica resguardado o direito de arrependimento em até 7 dias corridos.
      Item 6: O empreendimento conta com Responsabilidade Técnica averbada no CREA-MT sob ART nº 2026/9871 e solidez legal.
    `;

    const parecer = auditarMinutaContratualConstrutora({
      textoContrato: minutaValida,
      aderePatrimonioAfetacao: true,
    });

    expect(parecer.scoreConformidadePct).toBe(100);
    expect(parecer.aptoParaAssinatura).toBe(true);
    expect(parecer.limiteRetencaoLegalPermitidoPct).toBe(50);
    expect(parecer.toleranciaAtrasoPrazoDias).toBe(180);
    expect(parecer.hashAuditoriaSha256.length).toBe(64);
  });

  it("5. Detecta inconformidades contratuais quando faltam cláusulas obrigatórias", () => {
    const minutaFalha = "Contrato de venda sem quadro resumo e tolerância de até 360 dias. Retenção de 70%.";

    const parecer = auditarMinutaContratualConstrutora({
      textoContrato: minutaFalha,
      aderePatrimonioAfetacao: false, // limite legal comum = 25%
    });

    expect(parecer.aptoParaAssinatura).toBe(false);
    expect(parecer.scoreConformidadePct).toBeLessThan(60);
    expect(parecer.limiteRetencaoLegalPermitidoPct).toBe(25);
  });

  // 4. Teste de Controle Tecnológico do Concreto (NBR 5739 / NBR 14931)
  it("6. Analisa resistência à compressão de concreto aos 7 e 28 dias e emite laudo", () => {
    // CP circular: d=100mm -> Raio=50mm -> Área = pi * 50^2 = 7853.98 mm²
    // Para 35 MPa -> Força necessária = 35 * 7853.98 N = 274.889 N -> ~275 kN
    const ensaio = analisarControleTecnologicoConcreto({
      loteUsina: "USINA-CONCRETO-TGA-LOTE-449",
      fckProjetoMegapascals: 30, // 30 MPa
      volumeLancadoMetrosCubicos: 32,
      dataLancamento: "2026-11-01",
      corposDeProva: [
        {
          identificador: "CP-01-7D",
          idadeDias: 7,
          diametroMilimetros: 100,
          alturaMilimetros: 200,
          cargaRupturaQuilonewtons: 190, // ~24.19 MPa -> > 70% de 30 MPa (21 MPa)
        },
        {
          identificador: "CP-02-28D",
          idadeDias: 28,
          diametroMilimetros: 100,
          alturaMilimetros: 200,
          cargaRupturaQuilonewtons: 275, // ~35 MPa -> > 30 MPa
        },
      ],
    });

    expect(ensaio.totalCorposDeProva).toBe(2);
    expect(ensaio.fckEstimado28DiasMpa).toBeGreaterThanOrEqual(30);
    expect(ensaio.loteAprovadoEstruturalmente).toBe(true);
    expect(ensaio.parecerEngenharia).toContain("aprovado conforme NBR 5739");
    expect(ensaio.hashCertificadoSha256.length).toBe(64);
  });

  // 5. Teste de Orçamento Analítico SINAPI-MT e Curva S
  it("7. Gera Curva S físico-financeira com base na tabela SINAPI-MT e BDI", () => {
    const curvaS = gerarCurvaSFisicoFinanceira({
      obraId: "OBRA-BURITIS-02",
      nomeObra: "Edifício Buritis Tower",
      bdiPct: 25.0,
      versaoOrcamento: "v1.2-Aprovada",
      itensEtapas: [
        {
          codigoSinapiMt: "SINAPI-98520",
          descricaoEtapa: "Fundações e Estacas",
          mesPlanejado: 1,
          custoPrevistoCentavos: 10000000,
          custoRealizadoCentavos: 10500000,
          percentualConclusaoFisicaPct: 100,
        },
        {
          codigoSinapiMt: "SINAPI-101230",
          descricaoEtapa: "Estrutura de Concreto Armado",
          mesPlanejado: 2,
          custoPrevistoCentavos: 20000000,
          custoRealizadoCentavos: 18000000,
          percentualConclusaoFisicaPct: 85,
        },
      ],
    });

    // Total sem BDI = 30.000.000. Com BDI 25% = 37.500.000
    expect(curvaS.totalOrcadoComBdiCentavos).toBe(37500000);
    expect(curvaS.cronogramaCurvaS.length).toBe(2);
    expect(curvaS.cronogramaCurvaS[0]!.avancoFisicoPlanejadoPct).toBeLessThan(
      curvaS.cronogramaCurvaS[1]!.avancoFisicoPlanejadoPct,
    );
  });

  // 6. Teste de App de Campo: Diário de Obras Digital
  it("8. Registra diário de obra com clima, mão de obra, equipamentos e ART do CREA", () => {
    const diario = registrarDiarioObraCampo({
      obraId: "OBRA-TARUMA-01",
      nomeEmpreendimento: "Residencial Tarumã Park",
      dataRegistroIso: "2026-11-20",
      engenheiroResponsavel: {
        nome: "Eng. Lucas Silveira",
        registroCreaCau: "CREA-MT 12345/D",
        artNumero: "ART-MT-2026-9988",
      },
      climaManha: "ENSOLARADO",
      climaTarde: "CHUVA_LEVE",
      maoDeObra: [
        { funcao: "Pedreiro", quantidadePropria: 4, quantidadeTerceirizada: 2, horasTrabalhadasDia: 8 },
        { funcao: "Servente", quantidadePropria: 6, quantidadeTerceirizada: 4, horasTrabalhadasDia: 8 },
      ],
      equipamentos: [{ descricao: "Betoneira 400L", horasOperando: 7, horasParado: 1 }],
      atividadesRealizadas: ["Concretagem da laje do 4º pavimento", "Levantamento de alvenaria no 2º pavimento"],
      ocorrenciasSegurancaNr18: ["Uso obrigatório de cinto tipo paraquedista em altura validado"],
      fotosGeorreferenciadas: [
        {
          descricao: "Concretagem de viga",
          latitude: -14.615,
          longitude: -57.482,
          fotoUrl: "/fotos/obra-01.jpg",
          timestampUtc: "2026-11-20T14:30:00Z",
        },
      ],
    });

    expect(diario.protocoloDiarioId).toBe("RDO-OBRA-TARUMA-01-20261120");
    expect(diario.totalTrabalhadoresPresentes).toBe(16); // 6 pedreiros + 10 serventes
    expect(diario.totalHorasHomemTrabalhadas).toBe(128); // 16 * 8
    expect(diario.situacaoDiaTrabalho).toBe("NORMAL");
    expect(diario.hashAutenticidadeSha256.length).toBe(64);

    const lista = listarDiariosObraCampo("OBRA-TARUMA-01");
    expect(lista.length).toBeGreaterThanOrEqual(1);
  });

  // 7. Teste de Timeline e Evolução Físico-Financeira da Obra
  it("9. Gera timeline de evolução físico-financeira e roteiro de vídeo para compradores", () => {
    const timeline = gerarTimelineEvolucaoObra({
      obraId: "OBRA-TARUMA-01",
      nomeEmpreendimento: "Residencial Tarumã Park",
      dataBaseMesAno: "2026-11",
      previsaoEntregaChaves: "Dezembro de 2027",
      etapas: [
        {
          nomeDisciplina: "Fundações e Contenções",
          pesoCronogramaPct: 20,
          avancoRealizadoPct: 100,
          statusFase: "CONCLUIDO",
          dataInicioEstimada: "2026-01-10",
          dataConclusaoEstimada: "2026-04-30",
        },
        {
          nomeDisciplina: "Estrutura de Concreto Armado",
          pesoCronogramaPct: 35,
          avancoRealizadoPct: 80,
          statusFase: "EM_ANDAMENTO",
          dataInicioEstimada: "2026-05-01",
          dataConclusaoEstimada: "2026-12-15",
        },
        {
          nomeDisciplina: "Alvenarias e Fechamentos",
          pesoCronogramaPct: 25,
          avancoRealizadoPct: 20,
          statusFase: "EM_ANDAMENTO",
          dataInicioEstimada: "2026-09-01",
          dataConclusaoEstimada: "2027-04-30",
        },
        {
          nomeDisciplina: "Instalações e Acabamentos",
          pesoCronogramaPct: 20,
          avancoRealizadoPct: 0,
          statusFase: "NAO_INICIADO",
          dataInicioEstimada: "2027-02-01",
          dataConclusaoEstimada: "2027-11-30",
        },
      ],
    });

    // 20*1.0 + 35*0.8 + 25*0.2 + 20*0.0 = 20 + 28 + 5 = 53%
    expect(timeline.percentualGlobalObraPct).toBe(53);
    expect(timeline.disciplinasConcluidas).toBe(1);
    expect(timeline.disciplinasEmAndamento).toBe(2);
    expect(timeline.roteiroNarracaoVideoPtBr).toContain("Residencial Tarumã Park");
    expect(timeline.roteiroNarracaoVideoPtBr).toContain("53%");
    expect(timeline.hashTimelineSha256.length).toBe(64);
  });

  // 8. Teste de Portal do Cliente da Obra
  it("10. Consulta posição do adquirente no portal com medição POC e Pix copia e cola", () => {
    const posicao = consultarPosicaoClienteObra({
      cpfCnpjCliente: "123.456.789-00",
    });

    expect(posicao.clienteNome).toBeDefined();
    expect(posicao.unidadeContratada).toContain("Apartamento");
    expect(posicao.saldoDevedorCentavos).toBeGreaterThan(0);
    expect(posicao.proximaParcela.valorTotalCentavos).toBeGreaterThan(0);
    expect(posicao.proximaParcela.pixCopiaECola).toContain("BR.GOV.BCB.PIX");
    expect(posicao.historicoMedicoesPoc.length).toBeGreaterThanOrEqual(1);
    expect(posicao.hashPosicaoSha256.length).toBe(64);
  });

  // 9. Teste de Assistência Técnica e Garantia (ABNT NBR 15575)
  it("11. Abre chamado de garantia com enquadramento de SLA e parecer NBR 15575", () => {
    const chamado = abrirChamadoGarantiaObra({
      obraId: "OBRA-TARUMA-01",
      unidadeContratada: "Apto 703",
      cpfCliente: "12345678900",
      nomeCliente: "Roberto Mendonça",
      telefoneCliente: "65999887766",
      categoriaProblema: "IMPERMEABILIZACAO_INFILTRACAO",
      descricaoOcorrencia: "Infiltração no teto do banheiro social após chuva intensa.",
      ambienteAfetado: "Banheiro Social",
    });

    expect(chamado.numeroChamadoProtocolo).toContain("ASSIST-OBRA-TARUMA-01");
    expect(chamado.prazoGarantiaLegalAnos).toBe(5);
    expect(chamado.slaAtendimentoHoras).toBe(24); // Emergencial de infiltração
    expect(chamado.statusChamado).toBe("RECEBIDO_TRIAGEM");
    expect(chamado.hashProtocoloSha256.length).toBe(64);
  });
});

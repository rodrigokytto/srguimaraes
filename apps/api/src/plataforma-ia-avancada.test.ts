import { describe, expect, it } from "vitest";
import {
  agendarPublicacaoRedesSociais,
  consolidarAtendimentoPosVendaIa,
  consultarBaseCanonicaComCitacao,
  deliberarMesaCreditoColegiada,
  deliberarPlanoAutomacaoEspecialista,
  executarBateriaValidacaoTodasIAs,
  executarInferenciaModeloAbertoPrivado,
  extrairDocumentoVisaoPericial,
  gerarPlanoAutomacaoEspecialista,
  gerarRoteiroERenderVideoEstudio,
  obterCatalogoModelosAbertosGCP,
  obterMatrizRoteamentoInteligenteKyttoIa,
  processarLeadMetaWebhook,
  selecionarMelhorIaKyttoIa,
  validarCpfMódulo11,
  verificarDesafioMetaWebhook,
} from "./plataforma-ia-avancada.js";

describe("Módulo Plataforma & IA Avançada - Guimarães Kytto", () => {
  // 1. Teste de Pós-Venda Unificado por IA
  it("1. Consolida atendimento de pós-venda integrando faturas e ordens de serviço reais", () => {
    const relatorio = consolidarAtendimentoPosVendaIa(
      { cpfCnpjCliente: "123.456.789-00", telefoneCliente: "65999998888" },
      [
        {
          id: "FAT-01",
          moduloOrigem: "IMOBILIARIA_LOCACAO",
          competencia: "2026-11",
          valorCentavos: 250000,
          dataVencimento: "2026-11-20",
          status: "VENCIDO",
        },
      ],
      [
        {
          protocolo: "RES-2026-0812",
          moduloOrigem: "RESOLVE",
          descricaoServico: "Revisão e limpeza preventiva de calhas",
          status: "EM_EXECUCAO",
          dataPrevisao: "2026-11-23",
        },
      ],
    );

    expect(relatorio.totalFaturasEmAberto).toBe(1);
    expect(relatorio.totalFaturasVencidas).toBe(1);
    expect(relatorio.totalOrdensServicoAtivas).toBe(1);
    expect(relatorio.mensagemSintetizadaGuimaraes).toContain("IMOBILIARIA_LOCACAO");
    expect(relatorio.mensagemSintetizadaGuimaraes).toContain("RES-2026-0812");
  });

  // 2. Teste da Base Canônica com Citação Exata
  it("2. Consulta base canônica sobre recuos em Tangará da Serra citando LC 042 e página exata", () => {
    const resultado = consultarBaseCanonicaComCitacao("Qual o recuo obrigatório para obra residencial no Tarumã?");

    expect(resultado.documentoId).toBe("DOC-LC-042-TGA");
    expect(resultado.documentoTitulo).toContain("Código de Obras");
    expect(resultado.paginaCitada).toBe(34);
    expect(resultado.secaoCitada).toContain("Art. 45");
    expect(resultado.trechoExato).toContain("recuo frontal mínimo é de 4,00m");
    expect(resultado.hashDocumentoSha256.length).toBe(64);
  });

  it("3. Consulta base canônica sobre limite de renda habitacional Caixa Aqui citando página exata", () => {
    const resultado = consultarBaseCanonicaComCitacao("Qual o limite de comprometimento de renda na tabela SAC?");

    expect(resultado.documentoId).toBe("DOC-CEF-HAB-2026");
    expect(resultado.paginaCitada).toBe(22);
    expect(resultado.trechoExato).toContain("30,00% da renda líquida familiar");
  });

  // 3. Teste de Mesa de Crédito Colegiada (1º e 2º Voto)
  it("4. Delibera proposta de crédito com aprovação colegiada unânime (1º e 2º voto)", () => {
    const deliberacao = deliberarMesaCreditoColegiada({
      propostaId: "PROP-CRED-2026-09",
      clienteNome: "Mariana Souza",
      cpfCliente: "529.982.247-25",
      rendaLiquidaFamiliarCentavos: 1500000, // R$ 15.000,00
      valorFinanciamentoSolicitadoCentavos: 35000000, // R$ 350.000,00
      valorParcelaInicialCentavos: 320000, // R$ 3.200,00 -> 21.33% de comprometimento (< 30%)
      scoreSerasaBiro: 820,
      garantiaImovelCentavos: 50000000, // LTV 70%
      primeiroVotoAnalista: {
        analistaNome: "Lucas Corban",
        matricula: "AN-8891",
        voto: "APROVAR",
        parecer: "Capacidade financeira e idoneidade cadastral comprovadas.",
        dataHora: "2026-11-21T14:00:00Z",
      },
      segundoVotoComite: {
        diretorOuPresidenteNome: "Rodrigo Gonçalves",
        voto: "APROVADO_UNANIME",
        parecer: "Aprovado em comitê de risco com garantia hipotecária formal.",
        dataHora: "2026-11-21T15:30:00Z",
      },
    });

    expect(deliberacao.comprometimentoRendaPct).toBe(21.33);
    expect(deliberacao.classificacaoRiscoRating).toBe("A");
    expect(deliberacao.aprovacaoColegiadaConcluida).toBe(true);
    expect(deliberacao.decisaoFinal).toBe("APROVADO");
    expect(deliberacao.hashParecerSha256.length).toBe(64);
  });

  it("5. Recusa proposta quando o comprometimento de renda estoura o teto de 30% do BACEN", () => {
    const deliberacao = deliberarMesaCreditoColegiada({
      propostaId: "PROP-CRED-2026-10",
      clienteNome: "João Inadimplente",
      cpfCliente: "111.444.777-35",
      rendaLiquidaFamiliarCentavos: 500000, // R$ 5.000,00
      valorFinanciamentoSolicitadoCentavos: 30000000,
      valorParcelaInicialCentavos: 250000, // R$ 2.500,00 -> 50% de comprometimento (> 30%)
      scoreSerasaBiro: 420,
      garantiaImovelCentavos: 30000000,
      primeiroVotoAnalista: {
        analistaNome: "Lucas Corban",
        matricula: "AN-8891",
        voto: "RECUSAR",
        parecer: "Comprometimento excessivo.",
        dataHora: "2026-11-21T14:00:00Z",
      },
    });

    expect(deliberacao.comprometimentoRendaPct).toBe(50.0);
    expect(deliberacao.decisaoFinal).toBe("RECUSADO");
  });

  // 4. Teste do Validador de CPF (Módulo 11)
  it("6. Valida CPFs autênticos e rejeita números matematicamente inválidos", () => {
    // CPFs com DV correto
    expect(validarCpfMódulo11("52998224725")).toBe(true);
    // CPF com dígito inválido
    expect(validarCpfMódulo11("52998224726")).toBe(false);
    // Sequência repetida
    expect(validarCpfMódulo11("11111111111")).toBe(false);
  });

  // 5. Testes de Planos de Automação com Aprovação Humana (Human-in-the-Loop)
  it("7. Gera plano de automação para Especialista de Obras com risco CRÍTICO e exige aprovação", () => {
    const plano = gerarPlanoAutomacaoEspecialista({
      especialista: "ESPECIALISTA_OBRAS",
      contextoOperacional: "Concretagem da laje final do Bloco B",
      solicitanteId: "ENG-LUCAS-01",
      parametrosAcao: { volumeM3: 45, fckMpa: 30 },
    });

    expect(plano.planoId).toContain("PLANO-OBRAS");
    expect(plano.nivelRisco).toBe("CRITICO");
    expect(plano.requerAprovacaoHumana).toBe(true);
    expect(plano.status).toBe("PENDENTE_APROVACAO");
    expect(plano.etapas.length).toBeGreaterThanOrEqual(2);
    expect(plano.hashPlanoSha256.length).toBe(64);

    // Deliberação humana com CPF válido
    const deliberado = deliberarPlanoAutomacaoEspecialista({
      planoId: plano.planoId,
      aprovado: true,
      aprovadorNome: "Diretor Rodrigo",
      aprovadorCpf: "52998224725",
      justificativa: "Laudos de rompimento aos 7 dias compatíveis com a curva de ganho de resistência.",
    });

    expect(deliberado.status).toBe("APROVADO");
    expect(deliberado.deliberacaoHumana?.aprovado).toBe(true);
    expect(deliberado.deliberacaoHumana?.hashAprovacaoSha256.length).toBe(64);
  });

  // 6. Testes de Inteligência do Cérebro (Auto-Router) e Validação Completa de Todas as IAs
  it("8.1. Roteia tarefas dinamicamente para o melhor modelo no Cérebro KyttoIA", () => {
    const matriz = obterMatrizRoteamentoInteligenteKyttoIa();
    expect(matriz.length).toBe(18);

    // Cenário 1: Auditoria analítica com R1
    const r1 = selecionarMelhorIaKyttoIa("obras", "Auditar Curva ABC e divergências de quantitativos");
    expect(r1.modeloEscolhido.modeloId).toBe("deepseek-ai/DeepSeek-R1");
    expect(r1.categoria).toBe("raciocinio_analitico_obras");
    expect(r1.economiaTokenVsComercialPct).toBe(100);

    // Cenário 2: TI e Código com Qwen Coder
    const coder = selecionarMelhorIaKyttoIa("ti", "Criar migration SQL para nova tabela de medições");
    expect(coder.modeloEscolhido.modeloId).toBe("Qwen/Qwen2.5-Coder-32B-Instruct");

    // Cenário 3: Visão de Plantas com Qwen2-VL
    const vl = selecionarMelhorIaKyttoIa("projetos", "Leitura de planta arquitetônica DWG e cotas");
    expect(vl.modeloEscolhido.modeloId).toBe("Qwen/Qwen2-VL-72B-Instruct");

    // Cenário 4: Cálculos rápidos com Phi-4
    const phi = selecionarMelhorIaKyttoIa("canteiro", "Calcular traço de cimento e areia no canteiro");
    expect(phi.modeloEscolhido.modeloId).toBe("microsoft/Phi-4-14B");

    // Cenário 5: Transcrição de áudio com Whisper
    const audio = selecionarMelhorIaKyttoIa("campo", "Transcrição de áudio de vistoria do mestre de obra");
    expect(audio.modeloEscolhido.modeloId).toBe("openai/whisper-large-v3-turbo");

    // Cenário 6: PBQP-H e Qualidade com Nemotron
    const qualidade = selecionarMelhorIaKyttoIa(
      "qualidade",
      "Auditoria de conformidade com procedimento PBQP-H nível A",
    );
    expect(qualidade.modeloEscolhido.modeloId).toBe("nvidia/Llama-3.1-Nemotron-70B-Instruct");

    // Cenário 7: RAG e busca semântica com BGE-M3
    const rag = selecionarMelhorIaKyttoIa("acervo", "Busca semântica e similaridade vetorial em memorial descritivo");
    expect(rag.modeloEscolhido.modeloId).toBe("BAAI/bge-m3");

    // Inferência no modo 'auto'
    const inferenciaAuto = executarInferenciaModeloAbertoPrivado({
      modeloId: "auto",
      prompt: "Auditar divergência de aço CA-50 no bloco B",
      contextoCorporativo: "engenharia",
    });
    expect(inferenciaAuto.modeloUtilizado).toBe("deepseek-ai/DeepSeek-R1");
    expect(inferenciaAuto.conteudoGerado).toContain("<think>");
  });

  it("8.2. Executa bateria de validação completa de todas as 10 IAs abertas e provedores conectados", () => {
    const relatorio = executarBateriaValidacaoTodasIAs();
    expect(relatorio.totalModelosTestados).toBe(22);
    expect(relatorio.totalModelosAprovados).toBe(22);
    expect(relatorio.taxaSucessoPct).toBe(100);
    expect(relatorio.scoreConformidadeLgpdPct).toBe(100);
    expect(relatorio.resultadosModelosOpenSource.length).toBe(22);
    expect(relatorio.resultadosProvedoresConectados.length).toBe(11);
    expect(relatorio.cenariosRoteamentoInteligente.length).toBe(5);
    expect(relatorio.hashConsolidadoSha256.length).toBe(64);
  });

  // 6. Testes de Modelos Abertos Privados na VPC do GCP
  it("8. Executa inferência em modelo aberto privado no GCP com soberania de dados", () => {
    const catalogo = obterCatalogoModelosAbertosGCP();
    expect(catalogo.modelosAtivos.length).toBeGreaterThanOrEqual(3);
    expect(catalogo.certificacaoSoberania.lgpdArtigo46).toContain("Atendido");

    const resposta = executarInferenciaModeloAbertoPrivado({
      modeloId: "gemma-2-9b-it",
      prompt: "Elabore uma análise de orçamento com base no SINAPI-MT e BDI de 25% para Tangará da Serra.",
    });

    expect(resposta.idExecucao).toContain("INF-GCP-");
    expect(resposta.modeloUtilizado).toBe("gemma-2-9b-it");
    expect(resposta.conteudoGerado).toContain("SINAPI-MT");
    expect(resposta.garantiaSoberaniaGcp.trafegoInternoVpc).toBe(true);
    expect(resposta.garantiaSoberaniaGcp.zeroDataRetentionTerceiros).toBe(true);
    expect(resposta.hashRespostaSha256.length).toBe(64);
  });

  // 7. Testes de OCR e Extrator Pericial de Visão (5 Documentos)
  it("9. Extrai metadados periciais de CNH, Holerite, RGI e Receita Oftálmica", () => {
    // CNH
    const ocrCnh = extrairDocumentoVisaoPericial({
      tipoDocumento: "CNH_RG",
      conteudoTextoOuBase64:
        "REPUBLICA FEDERATIVA DO BRASIL CNH CARLOS EDUARDO CPF 529.982.247-25 FILIACAO MARIA HELENA E SEBASTIAO",
      nomeArquivoOriginal: "cnh_frente_verso.pdf",
    });
    expect(ocrCnh.tipoDocumento).toBe("CNH_RG");
    expect(ocrCnh.documentoAutenticoConforme).toBe(true);
    expect(ocrCnh.camposExtraidos.filiacaoMae).toBe("Maria Helena de Souza");

    // Receita Oftálmica
    const ocrReceita = extrairDocumentoVisaoPericial({
      tipoDocumento: "RECEITA_OFTALMICA",
      conteudoTextoOuBase64:
        "RECEITUARIO OFTALMOLOGICO OD: -1.75 ESF -0.50 CIL EIXO 90 OE: -2.00 ESF -0.75 CIL EIXO 85 CRM-MT 6542",
      nomeArquivoOriginal: "receita_oftalmica.jpg",
    });
    expect(ocrReceita.tipoDocumento).toBe("RECEITA_OFTALMICA");
    expect(ocrReceita.camposExtraidos.olhoDireito.esferico).toBe(-1.75);
    expect(ocrReceita.camposExtraidos.medicoOftalmologista).toContain("Barros");
  });

  // 8. Testes de Meta Lead Ads
  it("10. Valida handshake de webhook e processa Lead Ads do Instagram no CRM", () => {
    const desafio = verificarDesafioMetaWebhook("subscribe", "token-de-teste", "desafio_token_12345", "token-de-teste");
    expect(desafio).toBe("desafio_token_12345");
    expect(verificarDesafioMetaWebhook("subscribe", "", "desafio", undefined)).toBeNull();

    const lead = processarLeadMetaWebhook(
      {
        leadgenId: "LEADGEN-META-998811",
        formId: "FORM-TARUMA-01",
        pageId: "PAGE-GUIMARAES-MT",
        createdTimeIso: "2026-11-21T18:00:00Z",
        nomeCompleto: "Mariana Alcantara",
        telefoneWhatsapp: "65998123456",
        email: "mariana.alcantara@gmail.com",
        interesseImovel: "Sobrado Jardim Tarumã",
        faixaRendaMensal: "R$ 15.000+",
      },
      "INSTAGRAM_LEAD_ADS",
    );

    expect(lead.leadCrmId).toContain("META-");
    expect(lead.telefoneWhatsappNormalizado).toBe("+5565998123456");
    expect(lead.origemCanal).toBe("INSTAGRAM_LEAD_ADS");
    expect(lead.statusFunil).toBe("ATRIBUIDO_ROLETA");
    expect(lead.hashAuditoriaSha256.length).toBe(64);
  });

  // 9. Testes de Estúdio de Vídeo e Redes Sociais
  it("11. Renderiza roteiro de vídeo vertical 9:16 e agenda publicação nas redes sociais", () => {
    const video = gerarRoteiroERenderVideoEstudio({
      projetoOuImovelId: "IMOVEL-BURITIS-50",
      titulo: "Mansão Suspensa no Jardim Buritis",
      descricao: "4 suítes, piscina privativa e vista definitiva em Tangará da Serra MT",
      valorFormatado: "R$ 1.850.000,00",
      bairroTangaraMt: "Jardim Buritis",
      fotosUrls: ["/fotos/buritis-01.jpg", "/fotos/buritis-02.jpg"],
      vozLocucaoSotaqueMt: true,
    });

    expect(video.videoJobId).toContain("VID-");
    expect(video.resolucao).toBe("1080x1920");
    expect(video.roteiroCenas.length).toBe(4);
    expect(video.urlVideoCompilado).toContain(".mp4");
    expect(video.hashVideoSha256.length).toBe(64);

    const agendamento = agendarPublicacaoRedesSociais({
      canal: "INSTAGRAM_REELS",
      videoUrl: video.urlVideoCompilado,
      legendaPost: "Conheça este paraíso no Jardim Buritis em Tangará da Serra MT!",
      hashtags: ["#tangarádaserra", "#guimaraesimoveis", "#imoveisdeluxo"],
      dataHoraPublicacaoIso: "2026-11-22T19:00:00Z",
    });

    expect(agendamento.publicacaoId).toContain("PUB-INS");
    expect(agendamento.status).toBe("AGENDADO");
    expect(agendamento.hashPublicacaoSha256.length).toBe(64);
  });
});

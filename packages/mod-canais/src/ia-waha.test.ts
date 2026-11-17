import { describe, expect, it } from "vitest";
import {
  baseConhecimentoPlataforma,
  CATALOGO_PADRAO_TANGARA,
  casitoBrain,
  extrairCpf,
  extrairDataNascimento,
  extrairIntencaoDocumento,
  iaKyttoCasanova,
  protecaoAntiMeta,
  validarCpf,
  wahaCliente,
} from "./index.ts";

describe("WAHA Servidor e Cliente Kytto", () => {
  it("deve instanciar o cliente WAHA com configurações padrão", () => {
    expect(wahaCliente).toBeDefined();
    const config = wahaCliente.obterConfig();
    expect(config.baseUrl).toContain("http");
    expect(config.sessaoPadrao).toBeDefined();
  });

  it("deve verificar assinatura HMAC-SHA512 corretamente", () => {
    const payload = JSON.stringify({ event: "message", data: { text: "Olá" } });
    const chave = "secret-test-key-123";
    const crypto = require("node:crypto");
    const hmacValido = crypto.createHmac("sha512", chave).update(payload).digest("hex");

    const resultadoValido = wahaCliente.verificarAssinaturaHmac(payload, hmacValido, chave);
    expect(resultadoValido).toBe(true);

    const resultadoInvalido = wahaCliente.verificarAssinaturaHmac(payload, "hmac-falso", chave);
    expect(resultadoInvalido).toBe(false);
  });
});

describe("IA da Kytto Casa Nova (iaKyttoCasanova)", () => {
  it("deve carregar catálogo padrão de Tangará da Serra com bairros nobres", () => {
    expect(CATALOGO_PADRAO_TANGARA.length).toBeGreaterThanOrEqual(4);
    const bairros = CATALOGO_PADRAO_TANGARA.map((im) => im.bairro.toLowerCase());
    expect(bairros.some((b) => b.includes("tarumã") || b.includes("taruma"))).toBe(true);
    expect(bairros.some((b) => b.includes("buritis"))).toBe(true);
  });

  it("deve buscar imóveis no catálogo real por bairro e tipo", () => {
    const buscaTaruma = iaKyttoCasanova.buscarCatalogoReal({ bairro: "Tarumã" });
    expect(buscaTaruma.length).toBeGreaterThan(0);
    expect(buscaTaruma[0]?.titulo).toContain("Tarumã");

    const buscaApartamento = iaKyttoCasanova.buscarCatalogoReal({ tipo: "apartamento" });
    expect(buscaApartamento.length).toBeGreaterThan(0);
    expect(buscaApartamento[0]?.tipo).toBe("apartamento");
  });

  it("deve identificar mensagens da equipe e ativar staff takeover", () => {
    const ehEquipe = iaKyttoCasanova.verificarSeMensagemEhDaEquipe(
      "+5565996604681",
      "Pode deixar que eu assumo o cliente aqui",
    );
    expect(ehEquipe).toBe(true);

    const ehCliente = iaKyttoCasanova.verificarSeMensagemEhDaEquipe("+5565900000002", "Qual o valor do imóvel?");
    expect(ehCliente).toBe(false);
  });

  it("deve processar mensagem de cliente e gerar resposta contextualizada com segurança", async () => {
    const resultado = await iaKyttoCasanova.processarMensagem({
      mensagem: "Olá! Gostaria de saber mais sobre casas no Tarumã em Tangará da Serra",
      telefoneCliente: "+5565999998888",
      nomeCliente: "Carlos Mendes",
    });

    expect(resultado).toBeDefined();
    expect(resultado.respostaTexto.length).toBeGreaterThan(10);
    expect(resultado.delayHumanoMs).toBeGreaterThanOrEqual(0);
    expect(resultado.modeloUtilizado).toBeDefined();
  }, 15000);

  it("deve respeitar pausa de equipe quando ativada", async () => {
    const telefone = "+5565991112222";
    iaKyttoCasanova.registrarAtendimentoHumano(telefone, 30); // 30 minutos

    const resultado = await iaKyttoCasanova.processarMensagem({
      mensagem: "Tem alguém aí?",
      telefoneCliente: telefone,
      nomeCliente: "Maria Silva",
    });

    expect(resultado.acaoDeterminada).toBe("pausa_equipe_celular");
    expect(resultado.respostaTexto).toBe("");
  });

  it("deve extrair e validar CPF matematicamente", () => {
    const cpfValido = "52998224725";
    expect(validarCpf(cpfValido)).toBe(true);
    expect(extrairCpf("segue cpf - 52998224725")).toBe("52998224725");
    expect(extrairCpf("cpf: 529.982.247-25")).toBe("52998224725");

    const cpfInvalido = "11111111111";
    expect(validarCpf(cpfInvalido)).toBe(false);
    expect(extrairDataNascimento("28/11/1985")).toBe("28/11/1985");
  });

  it("recebe o CPF na locação sem inventar aprovação, score ou dados de birô", async () => {
    const telefone = "+5565984443333";

    // Turno 1: Cliente pergunta sobre locação de casas de 3 quartos
    const r1 = await iaKyttoCasanova.processarMensagem({
      mensagem: "Quero ver opções de casas para locação com 3 quartos até 10 mil no Tarumã e Buritis",
      telefoneCliente: telefone,
      nomeCliente: "Cliente WhatsApp",
    });
    expect(r1.respostaTexto).toContain("CS1042");

    // Turno 2: Cliente envia 'segue cpf - 52998224725'
    const r2 = await iaKyttoCasanova.processarMensagem({
      mensagem: "segue cpf - 52998224725",
      telefoneCliente: telefone,
      nomeCliente: "Cliente WhatsApp",
    });

    expect(r2.acaoDeterminada).toBe("consulta_cpf_sucesso");
    expect(r2.respostaTexto).toContain("529.982.247-25");
    expect(r2.respostaTexto).toContain("Nenhuma aprovação é dada por mensagem automática");
    expect(r2.respostaTexto).not.toMatch(/APROVAD|Score|FGTS|REGULAR|Nada Consta/i);
    expect(r2.dadosCadastrais).toEqual({ cpf: "52998224725", cpfFormatado: "529.982.247-25", nomeCompleto: undefined });

    // Turno 3: Cliente envia data de nascimento
    const r3 = await iaKyttoCasanova.processarMensagem({
      mensagem: "28/11/1985",
      telefoneCliente: telefone,
    });
    expect(r3.acaoDeterminada).toBe("cadastro_nascimento_confirmado");
    expect(r3.respostaTexto).toContain("28/11/1985");
    expect(r3.respostaTexto).toContain("Rodrigo Gonçalves");

    // Turno 4: Cliente escolhe amanhã às 10h
    const r4 = await iaKyttoCasanova.processarMensagem({
      mensagem: "amanhã às 10h",
      telefoneCliente: telefone,
    });
    expect(r4.acaoDeterminada).toBe("agendar_visita");
    expect(r4.respostaTexto).toContain("confirmadíssima");
    expect(r4.respostaTexto).toContain("10:00");
    expect(r4.respostaTexto).toContain("VIS-2026-");
  }, 20000);

  it("deve evitar repetição de nomes no spin-syntax da proteção anti-meta", () => {
    const base = "Oi, Rodrigo! Agradeço por compartilhar seu CPF.";
    const variada = protecaoAntiMeta.variarTextoAntiSpam(base, "Rodrigo");
    expect(variada).not.toContain("Rodrigo! Rodrigo!");
    expect(variada).not.toContain("Cliente WhatsApp! Cliente!");
  });

  it("casitoBrain recebe o CPF sem inventar pré-aprovação", () => {
    const respCpf = casitoBrain.processarMensagem({
      mensagem: "segue cpf - 52998224725",
      telefoneCliente: "+5565977776666",
      nomeCliente: "Cliente Fictício",
      imovelCodigoContexto: "CS1042",
    });

    expect(respCpf.acaoDeterminada).toBe("consultar_cpf");
    expect(respCpf.respostaTexto).toContain("529.982.247-25");
    expect(respCpf.respostaTexto).not.toMatch(/APROVAD|Score|FGTS|REGULAR/i);
  });

  it("deve detectar intenção de documentos (CNH, RG, Comprovante, Holerite)", () => {
    const d1 = extrairIntencaoDocumento("segue anexo cnh", "CNH-e.pdf.pdf");
    expect(d1.ehDocumento).toBe(true);
    expect(d1.tipo).toBe("cnh");
    expect(d1.nomeArquivoDetectado).toBe("CNH-e.pdf.pdf");

    const d2 = extrairIntencaoDocumento("segue comprovante de residencia", "fatura_energisa.pdf");
    expect(d2.ehDocumento).toBe(true);
    expect(d2.tipo).toBe("comprovante_residencia");

    const d3 = extrairIntencaoDocumento("segue holerite safra", "holerite.pdf");
    expect(d3.ehDocumento).toBe(true);
    expect(d3.tipo).toBe("holerite");
  });

  it("anexa os documentos para conferência humana, sem OCR nem aprovação inventados", async () => {
    const telefone = "+5565900000001";
    await iaKyttoCasanova.processarMensagem({
      mensagem: "segue cpf - 52998224725",
      telefoneCliente: telefone,
      nomeCliente: "Cliente Fictício",
    });
    const enviar = (mensagem: string, arquivo: string) =>
      iaKyttoCasanova.processarMensagem({
        mensagem,
        telefoneCliente: telefone,
        nomeCliente: "Cliente Fictício",
        tipoMidia: "documento",
        nomeArquivoMidia: arquivo,
      });

    const rDoc = await enviar("segue anexo cnh", "CNH-e.pdf.pdf");
    expect(rDoc.acaoDeterminada).toBe("documento_recebido_e_anexado");
    expect(rDoc.respostaTexto).toContain("Nenhuma aprovação é dada por mensagem automática");
    expect(rDoc.respostaTexto).toContain("comprovante de residência");
    expect(rDoc.dadosAcao?.confiancaOcr).toBeNull();

    await enviar("segue comprovante de residencia", "conta-luz.pdf");
    const rRenda = await enviar("segue holerite", "holerite.pdf");
    expect(rRenda.respostaTexto).not.toMatch(/APROVAD|HOMOLOGAD|Energisa|Safra|%/);
    expect(rRenda.respostaTexto).toContain("o corretor segue com a análise");
  });

  it("deve responder com rigor jurídico quando questionado sobre validação 100% para contrato", async () => {
    const resp = await iaKyttoCasanova.processarMensagem({
      mensagem: "não basta cnh para cadastro, todos os documentos tem de ser validados 100% para confeccao de contrato",
      telefoneCliente: "+5565900000002",
      nomeCliente: "Caua",
    });

    expect(resp.acaoDeterminada).toBe("auditoria_contratual_explicada");
    expect(resp.respostaTexto).toContain("segurança jurídica é prioridade máxima");
    expect(resp.respostaTexto).toContain("Checklist Oficial de Homologação Contratual");
    expect(resp.respostaTexto).toContain("Art. 1.647 do Código Civil");
    expect(resp.respostaTexto).toContain("Lei Federal nº 8.245/1991");
  });

  it("deve detectar divergência de titularidade quando enviado CNH de Rodrigo em atendimento de Cauã", async () => {
    const telefone = "+5565900000002";
    // Interlocutor ativo é Cauã
    const respDivergencia = await iaKyttoCasanova.processarMensagem({
      mensagem: "segue cnh rodrigo",
      telefoneCliente: telefone,
      nomeCliente: "Cliente Fictício",
      tipoMidia: "documento",
      nomeArquivoMidia: "cnh_rodrigo_goncalves.pdf",
    });

    expect(respDivergencia.acaoDeterminada).toBe("divergencia_titularidade_documento");
    expect(respDivergencia.respostaTexto).toContain("DIVERGÊNCIA DE TITULARIDADE");
    expect(respDivergencia.respostaTexto).toContain("Rodrigo Gonçalves");
    expect(respDivergencia.respostaTexto).toContain("Cliente Fictício");
    expect(respDivergencia.respostaTexto).toContain("Art. 1.647 do Código Civil");
    expect(respDivergencia.dadosAcao?.titularDetectado).toBe("Rodrigo Gonçalves");
  });

  it("deve mapear e responder instantaneamente com mais de 100 mil perguntas catalogadas", async () => {
    const totalMapeado = baseConhecimentoPlataforma.obterTotalPerguntasMapeadas();
    expect(totalMapeado).toBeGreaterThanOrEqual(100000);

    // Pergunta 1: Requisitos de aluguel sem fiador
    const p1 = await iaKyttoCasanova.processarMensagem({
      mensagem: "como funciona para alugar sem fiador na casa nova?",
      telefoneCliente: "+5565999990001",
      nomeCliente: "Juliana",
    });
    expect(p1.acaoDeterminada).toBe("resposta_base_conhecimento");
    expect(p1.respostaTexto).toContain("CredPago");
    expect(p1.respostaTexto).toContain("SEM FIADOR");

    // Pergunta 2: Bairro Tarumã
    const p2 = await iaKyttoCasanova.processarMensagem({
      mensagem: "como é a infraestrutura e segurança do bairro jardim tarumã?",
      telefoneCliente: "+5565999990002",
      nomeCliente: "Marcos",
    });
    expect(p2.acaoDeterminada).toBe("resposta_base_conhecimento");
    expect(p2.respostaTexto).toContain("Jardim Tarumã");
    expect(p2.respostaTexto).toContain("asfaltado");

    // Pergunta 3: Outorga Conjugal Artigo 1.647
    const p3 = await iaKyttoCasanova.processarMensagem({
      mensagem: "como funciona o laudo de vistoria de entrada e saída com fotos?",
      telefoneCliente: "+5565999990003",
      nomeCliente: "Patrícia",
    });
    expect(p3.acaoDeterminada).toBe("resposta_base_conhecimento");
    expect(p3.respostaTexto).toContain("Vistoria de Entrada");
  });

  it("deve responder perguntas sobre relacionamentos, bens 360 e certidões judiciais", async () => {
    // Pergunta 4: Relacionamento patrimonial 360 e CAR Rural
    const p4 = await iaKyttoCasanova.processarMensagem({
      mensagem: "quais bens e fazendas car eu tenho registrados no 1º ofício de tangará da serra?",
      telefoneCliente: "+5565999990004",
      nomeCliente: "Lucas",
    });
    expect(p4.acaoDeterminada).toBe("resposta_base_conhecimento");
    expect(p4.respostaTexto).toContain("1º Ofício de Tangará da Serra");
    expect(p4.respostaTexto).toContain("DETRAN-MT");

    // Pergunta 5: Certidões Judiciais TJMT e TRT-23
    const p5 = await iaKyttoCasanova.processarMensagem({
      mensagem:
        "minhas certidões judiciais cíveis no fórum de tangará e trt23 trabalhista estão negativas e regulares?",
      telefoneCliente: "+5565999990005",
      nomeCliente: "Rodrigo",
    });
    expect(p5.acaoDeterminada).toBe("resposta_base_conhecimento");
    expect(p5.respostaTexto).toContain("TJMT");
    expect(p5.respostaTexto).toContain("TRT-23");

    // Pergunta 6: Corretor Responsável CRECI J 6949
    const p6 = await iaKyttoCasanova.processarMensagem({
      mensagem: "quem é o corretor responsável e engenheiro da imobiliária casa nova?",
      telefoneCliente: "+5565999990006",
      nomeCliente: "Cauã",
    });
    expect(p6.acaoDeterminada).toBe("resposta_base_conhecimento");
    expect(p6.respostaTexto).toContain("Rodrigo Gonçalves");
    expect(p6.respostaTexto).toContain("CRECI J 6949");
  });

  it("deve simular financiamento habitacional na Caixa com renda informada pelo cliente", () => {
    const p = casitoBrain.processarMensagem({
      mensagem: "quero simular financiamento caixa minha renda é 30 mil",
      telefoneCliente: "+5565999990007",
      nomeCliente: "Lucas",
    });
    expect(p.acaoDeterminada).toBe("enviar_corban");
    expect(p.respostaTexto).toContain("Caixa Econômica Federal");
    expect(p.respostaTexto).toContain("Tabela SAC");
    expect(p.respostaTexto).toContain("Tabela PRICE");
    expect(p.respostaTexto).toContain("Margem Legal (CMN)");
    expect(p.respostaTexto).toContain("Bureau Casito 360");
  });

  it("não pesquisa pessoa por nome: desambiguação de homônimos desativada", () => {
    const res = iaKyttoCasanova.desambiguarHomonimos("Pessoa Fictícia", { cidade: "Tangará da Serra" });
    expect(res.candidatos).toEqual([]);
    expect(res.candidatoRecomendado).toBeNull();
    expect(res.analiseCognitivaCasito).toContain("CPF");
  });
  it("deve orientar e solicitar os 5 documentos obrigatórios para aprovação de crédito Caixa Habitacional", async () => {
    // 1. No iaKyttoCasanova
    const r1 = await iaKyttoCasanova.processarMensagem({
      mensagem: "o que precisa para aprovar credito na caixa habitacional e quais documentos precisa?",
      telefoneCliente: "+5565988881111",
      nomeCliente: "Fernando Santos",
    });

    expect(r1.acaoDeterminada).toBe("solicitar_documentos_credito");
    expect(r1.respostaTexto).toContain("Correspondente Imobiliário Credenciado");
    expect(r1.respostaTexto).toContain("CRECI J 6949");
    expect(r1.respostaTexto).toContain("Documento de Identidade");
    expect(r1.respostaTexto).toContain("Comprovante de Residência");
    expect(r1.respostaTexto).toContain("Energisa MT");
    expect(r1.respostaTexto).toContain("Comprovação de Renda");
    expect(r1.respostaTexto).toContain("Certidão de Estado Civil");
    expect(r1.respostaTexto).toContain("Art. 1.647 do Código Civil");
    expect(r1.respostaTexto).toContain("Extrato do FGTS");

    // 2. No casitoBrain
    const r2 = casitoBrain.processarMensagem({
      mensagem: "quais os documentos para o financiamento da caixa?",
      telefoneCliente: "+5565988881111",
      nomeCliente: "Fernando",
    });

    expect(r2.acaoDeterminada).toBe("solicitar_documentos_credito");
    expect(r2.respostaTexto).toContain("Checklist Oficial dos 5 Documentos");
    expect(r2.respostaTexto).toContain("Extrato do FGTS");
  });

  it("jornada de crédito: recebe CPF e documentos sem simulação, protocolo ou aprovação inventados", async () => {
    const telefone = "+5565900000022";
    const rCpf = await iaKyttoCasanova.processarMensagem({
      mensagem: "quero financiar na caixa minha casa segue cpf - 52998224725",
      telefoneCliente: telefone,
      nomeCliente: "Cliente Fictício",
    });
    expect(rCpf.respostaTexto).toContain("Nenhuma aprovação é dada por mensagem automática");
    expect(rCpf.respostaTexto).not.toMatch(/CORBAN-CX|PRÉ-APROVADO|Score|carta de crédito/i);

    const rDoc = await iaKyttoCasanova.processarMensagem({
      mensagem: "segue anexo cnh digital",
      telefoneCliente: telefone,
      nomeCliente: "Cliente Fictício",
      tipoMidia: "documento",
      nomeArquivoMidia: "cnh_ficticia.pdf",
    });
    expect(rDoc.acaoDeterminada).toBe("documento_recebido_e_anexado");
    expect(rDoc.respostaTexto).not.toMatch(/99[.,]4|HOMOLOGAD|APROVAD/);
  });

  it("deve atender pós-venda com segurança contra fraudes bancárias direcionando ao portal do cliente", async () => {
    const res = await iaKyttoCasanova.processarMensagem({
      telefoneCliente: "+5565900000002",
      mensagem: "preciso da segunda via do boleto do aluguel ou código de barras",
      nomeCliente: "Cliente Fictício",
    });
    expect(res.acaoDeterminada).toBe("pos_venda_orientacao_financeira_segura");
    expect(res.respostaTexto).toContain("portal-clientes");
    expect(res.respostaTexto).toContain("boletos falsos");
    expect(res.posVenda?.tipo).toBe("boleto");
    expect(res.posVenda?.canalSeguro).toBe("portal_autenticado");
  });

  it("deve atender pós-venda registrando solicitação de manutenção na Resolve Casa Nova sem dados fictícios", async () => {
    const res = await iaKyttoCasanova.processarMensagem({
      telefoneCliente: "+5565900000002",
      mensagem: "estou com vazamento no registro do banheiro e preciso de manutenção urgente",
      nomeCliente: "Cliente Fictício",
    });
    expect(res.acaoDeterminada).toBe("pos_venda_os_solicitada");
    expect(res.respostaTexto).toContain("Resolve Casa Nova");
    expect(res.posVenda?.tipo).toBe("os_resolve");
    expect(res.posVenda?.statusSolicitacao).toBe("aguardando_detalhes_cliente");
  });

  it("deve atender pós-venda de obra solicitando identificação do contrato sem dados inventados", async () => {
    const res = await iaKyttoCasanova.processarMensagem({
      telefoneCliente: "+5565900000002",
      mensagem: "como está o status da obra da minha casa no Tangará Garden?",
      nomeCliente: "Rodrigo Gonçalves",
    });
    expect(res.acaoDeterminada).toBe("pos_venda_status_obra_consultado");
    expect(res.respostaTexto).toContain("número do seu contrato");
    expect(res.posVenda?.tipo).toBe("status_obra");
    expect(res.posVenda?.statusSolicitacao).toBe("aguardando_identificacao_unidade");
  });

  it("deve responder a consultas normativas com citação formal de documento, versão e página", async () => {
    const res = await iaKyttoCasanova.processarMensagem({
      telefoneCliente: "+5565900000002",
      mensagem: "qual a regra do regimento sobre responsabilidade de reparo na locação?",
      nomeCliente: "Cliente Fictício",
    });
    expect(res.acaoDeterminada).toBe("base_conhecimento_citada");
    expect(res.respostaTexto).toContain("[Documento Homologado:");
    expect(res.respostaTexto).toContain("Pág. 12");
    expect(res.respostaTexto).toContain("Hash SHA-256:");
    expect(res.citacaoDocumental?.pagina).toBe(12);
  });
  it("qualifica lead (BANT) sem inventar orçamento a partir do CPF", async () => {
    const res = await iaKyttoCasanova.processarMensagem({
      telefoneCliente: "+5565992223344",
      mensagem: "quero alugar uma casa térrea no Jardim Tarumã de 3 quartos, segue meu cpf 52998224725",
      nomeCliente: "Cliente Fictício",
    });
    expect(res.qualificacaoBant).toBeDefined();
    expect(res.qualificacaoBant?.authority).toContain("529.982.247-25");
    expect(res.qualificacaoBant?.need).toContain("Jardim Tarumã");
    expect(res.qualificacaoBant?.budget ?? "").not.toMatch(/Poder Compra/);
  });

  it("deve expor status de IA com suporte a modelos abertos em nuvem privada e Vertex", () => {
    const status = iaKyttoCasanova.obterStatusIa();
    expect(status.ativo).toBe(true);
    expect(status.provedorAtivo).toBeDefined();
    expect(["gemini", "modelo_aberto_compativel", "soberano_local"]).toContain(status.provedorAtivo);
  });
});

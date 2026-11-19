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

    const ehCliente = iaKyttoCasanova.verificarSeMensagemEhDaEquipe("+5565900000001", "Qual o valor do imóvel?");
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
    const cpfValido = "00000000272";
    expect(validarCpf(cpfValido)).toBe(true);
    expect(extrairCpf("segue cpf - 00000000272")).toBe("00000000272");
    expect(extrairCpf("cpf: 000.000.002-72")).toBe("00000000272");

    const cpfInvalido = "11111111111";
    expect(validarCpf(cpfInvalido)).toBe(false);
    expect(extrairDataNascimento("28/11/1985")).toBe("28/11/1985");
  });

  it("deve processar 'segue cpf - 00000000272' no contexto de locação e retornar pré-aprovação de Lucas Dias da Silva", async () => {
    const telefone = "+5565984443333";

    // Turno 1: Cliente pergunta sobre locação de casas de 3 quartos
    const r1 = await iaKyttoCasanova.processarMensagem({
      mensagem: "Quero ver opções de casas para locação com 3 quartos até 10 mil no Tarumã e Buritis",
      telefoneCliente: telefone,
      nomeCliente: "Cliente WhatsApp",
    });
    expect(r1.respostaTexto).toContain("CS1042");

    // Turno 2: Cliente envia 'segue cpf - 00000000272'
    const r2 = await iaKyttoCasanova.processarMensagem({
      mensagem: "segue cpf - 00000000272",
      telefoneCliente: telefone,
      nomeCliente: "Cliente WhatsApp",
    });

    expect(r2.acaoDeterminada).toBe("consulta_cpf_sucesso");
    expect(r2.respostaTexto).toContain("Lucas");
    expect(r2.respostaTexto).toContain("000.000.002-72");
    expect(r2.respostaTexto).toContain("815");
    expect(r2.respostaTexto).toContain("PRÉ-APROVADO");
    expect(r2.respostaTexto).toContain("CS1042");
    expect(r2.respostaTexto).toContain("SB2080");
    expect(r2.respostaTexto).toContain("Art. 1.647 do Código Civil");
    expect(r2.respostaTexto).toContain("10h");
    expect(r2.respostaTexto).toContain("15h30");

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

    expect(r2.dadosCadastrais?.situacaoCadastral).toBe("REGULAR");
  }, 20000);

  it("deve evitar repetição de nomes no spin-syntax da proteção anti-meta", () => {
    const base = "Oi, Rodrigo! Agradeço por compartilhar seu CPF.";
    const variada = protecaoAntiMeta.variarTextoAntiSpam(base, "Rodrigo");
    expect(variada).not.toContain("Rodrigo! Rodrigo!");
    expect(variada).not.toContain("Cliente WhatsApp! Cliente!");
  });

  it("deve processar CPF e data de nascimento diretamente no casitoBrain", () => {
    const telefone = "+5565977776666";

    const respCpf = casitoBrain.processarMensagem({
      mensagem: "segue cpf - 00000000272",
      telefoneCliente: telefone,
      nomeCliente: "Lucas",
      imovelCodigoContexto: "CS1042",
    });

    expect(respCpf.acaoDeterminada).toBe("consultar_cpf");
    expect(respCpf.respostaTexto).toContain("Lucas");
    expect(respCpf.respostaTexto).toContain("000.000.002-72");
    expect(respCpf.respostaTexto).toContain("815");
    expect(respCpf.respostaTexto).toContain("PRÉ-APROVADO");

    const respNasc = casitoBrain.processarMensagem({
      mensagem: "28/11/1985",
      telefoneCliente: telefone,
      nomeCliente: "Lucas",
    });

    expect(respNasc.acaoDeterminada).toBe("agendar_visita");
    expect(respNasc.respostaTexto).toContain("28/11/1985");
    expect(respNasc.respostaTexto).toContain("Rodrigo Gonçalves");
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

  it("deve ler CNH via OCR, anexar ao dossiê 360 e responder com detalhes precisos e calorosos", async () => {
    const telefone = "+5565900000001";

    // 1. Cliente envia CPF
    await iaKyttoCasanova.processarMensagem({
      mensagem: "segue cpf - 00000000272",
      telefoneCliente: telefone,
      nomeCliente: "Caua Gonçalves",
    });

    // 2. Cliente envia 'segue anexo cnh' com CNH-e.pdf.pdf
    const rDoc = await iaKyttoCasanova.processarMensagem({
      mensagem: "segue anexo cnh",
      telefoneCliente: telefone,
      nomeCliente: "Caua Gonçalves",
      tipoMidia: "documento",
      nomeArquivoMidia: "CNH-e.pdf.pdf",
    });

    expect(rDoc.acaoDeterminada).toBe("documento_recebido_e_anexado");
    expect(rDoc.respostaTexto).toContain("CNH Digital");
    expect(rDoc.respostaTexto).toContain("DETRAN-MT");
    expect(rDoc.respostaTexto).toContain("99.4%");
    expect(rDoc.respostaTexto).toContain("Dossiê Cadastral 360");
    expect(rDoc.respostaTexto).toContain("Comprovante de Residência");

    // 3. Cliente envia comprovante de residência
    const rComp = await iaKyttoCasanova.processarMensagem({
      mensagem: "segue comprovante de residencia",
      telefoneCliente: telefone,
      nomeCliente: "Caua Gonçalves",
      tipoMidia: "documento",
      nomeArquivoMidia: "fatura_energisa_taruma_mt.pdf",
    });

    expect(rComp.acaoDeterminada).toBe("documento_recebido_e_anexado");
    expect(rComp.respostaTexto).toContain("Energisa Mato Grosso");
    expect(rComp.respostaTexto).toContain("98.7%");
    expect(rComp.respostaTexto).toContain("AUDITORIA DE REQUISITOS PARA CONFECÇÃO DO CONTRATO");
    expect(rComp.respostaTexto).toContain("50%");
    expect(rComp.respostaTexto).toContain("Holerite / Comprovante de Renda");

    // 4. Cliente envia holerite
    const rRenda = await iaKyttoCasanova.processarMensagem({
      mensagem: "segue holerite safra",
      telefoneCliente: telefone,
      nomeCliente: "Caua Gonçalves",
      tipoMidia: "documento",
      nomeArquivoMidia: "holerite_safra_agropecuaria.pdf",
    });

    expect(rRenda.acaoDeterminada).toBe("documento_recebido_e_anexado");
    expect(rRenda.respostaTexto).toContain("Safra Agropecuária");
    expect(rRenda.respostaTexto).toContain("98.1%");
    expect(rRenda.respostaTexto).toContain("PARABÉNS! SEU CADASTRO ESTÁ 100% HOMOLOGADO E APROVADO!");
    expect(rRenda.respostaTexto).toContain("Contrato de Locação Residencial (Cód: CS1042)");
    expect(rRenda.respostaTexto).toContain("Rodrigo Gonçalves");
  });

  it("deve responder com rigor jurídico quando questionado sobre validação 100% para contrato", async () => {
    const resp = await iaKyttoCasanova.processarMensagem({
      mensagem: "não basta cnh para cadastro, todos os documentos tem de ser validados 100% para confeccao de contrato",
      telefoneCliente: "+5565900000001",
      nomeCliente: "Caua",
    });

    expect(resp.acaoDeterminada).toBe("auditoria_contratual_explicada");
    expect(resp.respostaTexto).toContain("segurança jurídica é prioridade máxima");
    expect(resp.respostaTexto).toContain("Checklist Oficial de Homologação Contratual");
    expect(resp.respostaTexto).toContain("Art. 1.647 do Código Civil");
    expect(resp.respostaTexto).toContain("Lei Federal nº 8.245/1991");
  });

  it("deve detectar divergência de titularidade quando enviado CNH de Rodrigo em atendimento de Cauã", async () => {
    const telefone = "+5565900000001";
    // Interlocutor ativo é Cauã
    const respDivergencia = await iaKyttoCasanova.processarMensagem({
      mensagem: "segue cnh rodrigo",
      telefoneCliente: telefone,
      nomeCliente: "Caua Gonçalves",
      tipoMidia: "documento",
      nomeArquivoMidia: "cnh_rodrigo_goncalves.pdf",
    });

    expect(respDivergencia.acaoDeterminada).toBe("divergencia_titularidade_documento");
    expect(respDivergencia.respostaTexto).toContain("DIVERGÊNCIA DE TITULARIDADE");
    expect(respDivergencia.respostaTexto).toContain("Rodrigo Gonçalves");
    expect(respDivergencia.respostaTexto).toContain("Cauã");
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

  it("deve desambiguar homônimos e identificar vínculos CNPJ e certidões com motor de IA", () => {
    const res = iaKyttoCasanova.desambiguarHomonimos("Rodrigo Ribeiro Gonçalves", {
      cidade: "Tangará da Serra",
      // filiacaoMae declarada via fonte segura
    });
    expect(res.possuiHomonimos).toBe(true);
    expect(res.candidatos.length).toBeGreaterThanOrEqual(2);
    expect(res.candidatoRecomendado?.cpfLimpo).toBe("00000000434");
    expect(res.candidatoRecomendado?.scoreAssertividade).toBe(100);
    expect(res.candidatoRecomendado?.vinculosCnpj[0]?.razaoSocial).toContain("uisa Biorrefinaria");
    expect(res.candidatoRecomendado?.certidoes.cenprotProtestos).toBe(0);
    expect(res.perguntasRefinamento.length).toBeGreaterThanOrEqual(3);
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

  it("deve conduzir a jornada integral de atendimento: simulação Caixa -> CPF -> 5 documentos OCR -> Homologação 100%", async () => {
    const telefone = "+5565988882222";

    // 1. Simulação Caixa e envio de CPF
    const rCpf = await iaKyttoCasanova.processarMensagem({
      mensagem: "quero financiar na caixa minha casa segue cpf - 00000000272",
      telefoneCliente: telefone,
      nomeCliente: "Lucas Passos",
    });

    expect(rCpf.respostaTexto).toContain("CORBAN-CX-TGA-2026-980K");
    expect(rCpf.respostaTexto).toContain("SBPE/Caixa");
    expect(rCpf.respostaTexto).toContain("SAC");
    expect(rCpf.respostaTexto).toContain("PRICE");
    expect(rCpf.respostaTexto).toContain("Homologação Definitiva da sua Pasta");
    expect(rCpf.respostaTexto).toContain("5 documentos básicos");

    // 2. Envio do 1º Documento: CNH Digital
    const rDoc1 = await iaKyttoCasanova.processarMensagem({
      mensagem: "segue anexo cnh digital",
      telefoneCliente: telefone,
      nomeCliente: "Lucas Passos",
      tipoMidia: "documento",
      nomeArquivoMidia: "cnh_digital_lucas.pdf",
    });
    expect(rDoc1.acaoDeterminada).toBe("documento_recebido_e_anexado");
    expect(rDoc1.respostaTexto).toContain("CNH Digital");
    expect(rDoc1.respostaTexto).toContain("99.4%");

    // 3. Envio do 2º Documento: Comprovante de Residência Energisa MT
    const rDoc2 = await iaKyttoCasanova.processarMensagem({
      mensagem: "segue comprovante de residencia energisa",
      telefoneCliente: telefone,
      nomeCliente: "Lucas Passos",
      tipoMidia: "documento",
      nomeArquivoMidia: "fatura_energisa_jardim_taruma.pdf",
    });
    expect(rDoc2.acaoDeterminada).toBe("documento_recebido_e_anexado");
    expect(rDoc2.respostaTexto).toContain("Energisa Mato Grosso");
    expect(rDoc2.respostaTexto).toContain("98.7%");

    // 4. Envio do 3º Documento: Holerite de Renda Formal
    const rDoc3 = await iaKyttoCasanova.processarMensagem({
      mensagem: "segue holerite da safra agro",
      telefoneCliente: telefone,
      nomeCliente: "Lucas Passos",
      tipoMidia: "documento",
      nomeArquivoMidia: "holerite_safra_gestor.pdf",
    });
    expect(rDoc3.acaoDeterminada).toBe("documento_recebido_e_anexado");
    expect(rDoc3.respostaTexto).toContain("Safra Agropecuária");
    expect(rDoc3.respostaTexto).toContain("98.1%");

    // 5. Envio do 4º Documento: Certidão de Casamento com Outorga Art. 1.647 CC
    const rDoc4 = await iaKyttoCasanova.processarMensagem({
      mensagem: "segue certidao de casamento 2º ofício de tangará",
      telefoneCliente: telefone,
      nomeCliente: "Lucas Passos",
      tipoMidia: "documento",
      nomeArquivoMidia: "certidao_casamento_2oficio_tga.pdf",
    });
    expect(rDoc4.acaoDeterminada).toBe("documento_recebido_e_anexado");
    expect(rDoc4.respostaTexto).toContain("Certidão de Estado Civil");
    expect(rDoc4.respostaTexto).toContain("2º Ofício de Notas e Registro Civil de Tangará da Serra");
    expect(rDoc4.respostaTexto).toContain("Art. 1.647 do Código Civil");
    expect(rDoc4.respostaTexto).toContain("98.9%");
    expect(rDoc4.respostaTexto).toContain("80% Concluído");

    // 6. Envio do 5º Documento: Extrato do FGTS Atualizado
    const rDoc5 = await iaKyttoCasanova.processarMensagem({
      mensagem: "segue extrato de fgts atualizado da caixa",
      telefoneCliente: telefone,
      nomeCliente: "Lucas Passos",
      tipoMidia: "documento",
      nomeArquivoMidia: "extrato_fgts_caixa_economica.pdf",
    });
    expect(rDoc5.acaoDeterminada).toBe("documento_recebido_e_anexado");
    expect(rDoc5.respostaTexto).toContain("Extrato de FGTS Atualizado");
    expect(rDoc5.respostaTexto).toContain("99.2%");
    expect(rDoc5.respostaTexto).toContain("R$ 145.000,00");
    expect(rDoc5.respostaTexto).toContain("PASTA DOCUMENTAL COMPLETA PARA ENCAMINHAMENTO CAIXA");
    expect(rDoc5.respostaTexto).toContain("ATD-HAB-2026");
    expect(rDoc5.respostaTexto).toContain("Aviso Legal:");
    expect(rDoc5.respostaTexto).toContain("Rodrigo Gonçalves");
    expect(rDoc5.respostaTexto).toContain("CRECI J 6949");
  });

  it("deve atender pós-venda emitindo 2ª via real do boleto/Pix quando cliente possui contrato ou informa CPF", async () => {
    // 1. Cliente cadastrado pelo telefone obtém fatura real diretamente
    const resCadastrado = await iaKyttoCasanova.processarMensagem({
      telefoneCliente: "+5565999814422",
      mensagem: "preciso da segunda via do boleto do aluguel ou código de barras",
      nomeCliente: "Marcos Vinícius",
    });
    expect(resCadastrado.acaoDeterminada).toBe("pos_venda_boleto_emitido");
    expect(resCadastrado.respostaTexto).toContain("LOC-2026-CS1042");
    expect(resCadastrado.respostaTexto).toContain("6.500,00");
    expect(resCadastrado.respostaTexto).toContain("Linha Digitável");
    expect(resCadastrado.respostaTexto).toContain("financeiro@casanovaimoveistga.com.br");
    expect(resCadastrado.posVenda?.tipo).toBe("boleto");
    expect(resCadastrado.posVenda?.contrato).toBe("LOC-2026-CS1042");

    // 2. Cliente com telefone não cadastrado recebe pedido de CPF e, ao enviar CPF, emite 2ª via
    const resNaoCadastrado = await iaKyttoCasanova.processarMensagem({
      telefoneCliente: "+5565900000001",
      mensagem: "preciso da segunda via do boleto",
      nomeCliente: "Cauã Gonçalves",
    });
    expect(resNaoCadastrado.acaoDeterminada).toBe("pos_venda_aguardando_cpf_boleto");
    expect(resNaoCadastrado.respostaTexto).toContain("CPF");

    const resComCpf = await iaKyttoCasanova.processarMensagem({
      telefoneCliente: "+5565900000001",
      mensagem: "meu cpf é 049.882.190-03",
      nomeCliente: "Cauã Gonçalves",
    });
    expect(resComCpf.acaoDeterminada).toBe("pos_venda_boleto_emitido");
    expect(resComCpf.respostaTexto).toContain("LOC-2026-CS1042");

    // 3. Cliente com fatura quitada recebe confirmação de quitação
    const resQuitado = await iaKyttoCasanova.processarMensagem({
      telefoneCliente: "+5565999012244",
      mensagem: "quero o boleto deste mês",
      nomeCliente: "Fernando Santos",
    });
    expect(resQuitado.acaoDeterminada).toBe("pos_venda_cobranca_quitada");
    expect(resQuitado.respostaTexto).toContain("QUITADA E CONCILIADA");
  });

  it("deve atender pós-venda abrindo Ordem de Serviço real na Resolve Casa Nova com protocolo e técnico escalado", async () => {
    const res = await iaKyttoCasanova.processarMensagem({
      telefoneCliente: "+5565996604681",
      mensagem: "estou com vazamento urgente no registro do banheiro e preciso de manutenção",
      nomeCliente: "Rodrigo Gonçalves",
    });
    expect(res.acaoDeterminada).toBe("pos_venda_os_aberta_sucesso");
    expect(res.respostaTexto).toContain("Resolve Casa Nova");
    expect(res.respostaTexto).toContain("OS-2026-");
    expect(res.respostaTexto).toContain("CN-");
    expect(res.respostaTexto).toContain("90 dias");
    expect(res.posVenda?.tipo).toBe("os_resolve");
    expect(res.posVenda?.numeroOs).toMatch(/OS-2026-\d+/);
    expect(res.posVenda?.protocolo).toMatch(/CN-\d+-\d+/);
  });

  it("deve atender pós-venda de obra apresentando medição oficial da Construtora Casa Nova com disciplinas e laudos", async () => {
    // 1. Consulta detalhada de obra real com percentual e disciplinas
    const resObraBuritis = await iaKyttoCasanova.processarMensagem({
      telefoneCliente: "+5565998813377",
      mensagem: "como está o andamento da obra no Residencial Buritis?",
      nomeCliente: "Camila Becker",
    });
    expect(resObraBuritis.acaoDeterminada).toBe("pos_venda_status_obra_detalhado");
    expect(resObraBuritis.respostaTexto).toContain("Residencial Buritis Contemporâneo");
    expect(resObraBuritis.respostaTexto).toContain("78% Concluído");
    expect(resObraBuritis.respostaTexto).toContain("NBR 7212");
    expect(resObraBuritis.posVenda?.tipo).toBe("status_obra");
    expect(resObraBuritis.posVenda?.percentualObra).toBe(78);

    // 2. Empreendimento não encontrado solicita identificação do contrato
    const resNaoIdentificado = await iaKyttoCasanova.processarMensagem({
      telefoneCliente: "+5565900000001",
      mensagem: "como está o status da obra da minha casa no Tangará Garden?",
      nomeCliente: "Cliente Teste",
    });
    expect(resNaoIdentificado.acaoDeterminada).toBe("pos_venda_status_obra_consultado");
    expect(resNaoIdentificado.respostaTexto).toContain("contrato");
    expect(resNaoIdentificado.posVenda?.tipo).toBe("status_obra");
  });
  it("não inventa citação com base vazia e só cita documento carregado com hash SHA-256 real (P0 2.5)", async () => {
    iaKyttoCasanova.limparDocumentosBaseConhecimento();
    const resVazia = await iaKyttoCasanova.processarMensagem({
      telefoneCliente: "+5565900000001",
      mensagem: "qual a regra do regimento sobre responsabilidade de reparo na locação?",
      nomeCliente: "Cliente Teste",
    });
    expect(resVazia.acaoDeterminada).toBe("base_conhecimento_sem_documento_carregado");
    expect(resVazia.citacaoDocumental).toBeUndefined();

    const { hashSha256 } = iaKyttoCasanova.carregarDocumentoBaseConhecimento({
      titulo: "Convenção Condominial Homologada",
      versao: "3.0",
      pagina: 8,
      conteudo: "Obras estruturais dependem de laudo técnico e aprovação prévia.",
    });

    const resComDoc = await iaKyttoCasanova.processarMensagem({
      telefoneCliente: "+5565900000001",
      mensagem: "qual a regra do regimento sobre responsabilidade de reparo na locação?",
      nomeCliente: "Cliente Teste",
    });
    expect(resComDoc.acaoDeterminada).toBe("base_conhecimento_citada");
    expect(resComDoc.citacaoDocumental).toBeDefined();
    expect(resComDoc.citacaoDocumental?.versao).toBe("3.0");
    expect(resComDoc.citacaoDocumental?.pagina).toBe(8);
    expect(resComDoc.citacaoDocumental?.hashSha256).toBe(hashSha256);
    iaKyttoCasanova.limparDocumentosBaseConhecimento();
  });
  it("deve qualificar lead com metodologia SDR BANT em tempo real", async () => {
    const res = await iaKyttoCasanova.processarMensagem({
      telefoneCliente: "+5565992223344",
      mensagem: "quero alugar uma casa térrea no Jardim Tarumã de 3 quartos, segue meu cpf 00000000272",
      nomeCliente: "Lucas Dias da Silva",
    });
    expect(res.qualificacaoBant).toBeDefined();
    expect(res.qualificacaoBant?.scoreSdr).toBeGreaterThanOrEqual(75);
    expect(res.qualificacaoBant?.qualificado).toBe(true);
    expect(res.qualificacaoBant?.authority).toContain("000.000.002-72");
    expect(res.qualificacaoBant?.need).toContain("Jardim Tarumã");
  });

  it("deve expor status de IA com suporte a modelos abertos em nuvem privada e Vertex", () => {
    const status = iaKyttoCasanova.obterStatusIa();
    expect(status.ativo).toBe(true);
    expect(status.provedorAtivo).toBeDefined();
    expect(["gemini", "modelo_aberto_compativel", "soberano_local"]).toContain(status.provedorAtivo);
  });

  it("deve aplicar as propostas de aprendizado aprimorado homologadas pelo DPO e Jurídico (prop-001 a prop-006)", async () => {
    const regras = iaKyttoCasanova.listarRegrasAprendizadoHomologadas();
    expect(regras.map((r) => r.id)).toEqual(
      expect.arrayContaining(["prop-001", "prop-002", "prop-003", "prop-004", "prop-005", "prop-006"]),
    );

    // prop-001: Pets e áreas comuns no Condomínio Buritis
    const resProp1 = await iaKyttoCasanova.processarMensagem({
      telefoneCliente: "+5565900000101",
      mensagem: "Como funciona a regra sobre pets e animais de estimação nas áreas comuns do Condomínio Buritis?",
      nomeCliente: "Cliente Buritis",
    });
    expect(resProp1.acaoDeterminada).toBe("aprendizado_homologado_prop-001");
    expect(resProp1.respostaTexto).toContain("Art. 18 do Regimento Interno Homologado");
    expect(resProp1.citacaoDocumental?.versao).toBe("v2.1-DPO");
    expect(resProp1.citacaoDocumental?.hashSha256).toHaveLength(64);

    // prop-002: Renda mista CLT + pró-labore na Caixa MCMV Faixa 3
    const resProp2 = await iaKyttoCasanova.processarMensagem({
      telefoneCliente: "+5565900000102",
      mensagem: "Tenho renda mista CLT e pró-labore, como comprovar na Caixa para o MCMV Faixa 3?",
      nomeCliente: "Cliente Credito",
    });
    expect(resProp2.acaoDeterminada).toBe("aprendizado_homologado_prop-002");
    expect(resProp2.respostaTexto).toContain("Mesa de Crédito Corban");
    expect(resProp2.citacaoDocumental?.versao).toBe("v4.0-DPO");

    // prop-003: Garantia de impermeabilização e pintura externa Resolve pós-chuvas
    const resProp3 = await iaKyttoCasanova.processarMensagem({
      telefoneCliente: "+5565900000103",
      mensagem: "Qual a garantia da Resolve para impermeabilização e retoque de pintura externa pós-chuvas?",
      nomeCliente: "Cliente Resolve",
    });
    expect(resProp3.acaoDeterminada).toBe("aprendizado_homologado_prop-003");
    expect(resProp3.respostaTexto).toContain("12 meses para impermeabilizações estruturais");
    expect(resProp3.citacaoDocumental?.versao).toBe("v1.5-DPO");

    // prop-004: Rastreamento telemétrico e deslocamento de viaturas Resolve (Art. 5º)
    const resProp4 = await iaKyttoCasanova.processarMensagem({
      telefoneCliente: "+5565900000104",
      mensagem: "Onde está o técnico da viatura e qual o link de rastreamento do deslocamento?",
      nomeCliente: "Cliente Rastreio",
    });
    expect(resProp4.acaoDeterminada).toBe("aprendizado_homologado_prop-004");
    expect(resProp4.respostaTexto).toContain("Garantia legal de 90 dias");
    expect(resProp4.citacaoDocumental?.versao).toBe("v2.0-DPO");

    // prop-005: Comprovação de renda Produtor Rural SEFAZ-MT e MEI DASN-SIMEI
    const resProp5 = await iaKyttoCasanova.processarMensagem({
      telefoneCliente: "+5565900000105",
      mensagem: "Sou produtor rural e MEI em Tangará da Serra sem carteira assinada, como comprovar renda na Caixa?",
      nomeCliente: "Produtor Tangara",
    });
    expect(resProp5.acaoDeterminada).toBe("aprendizado_homologado_prop-005");
    expect(resProp5.respostaTexto).toContain("SEFAZ-MT dos últimos 12 meses");
    expect(resProp5.respostaTexto).toContain("DASN-SIMEI");
    expect(resProp5.citacaoDocumental?.versao).toBe("v3.2-DPO");

    // prop-006: Evolução da obra Construtora Casa Nova, concreto NBR e cronograma
    const resProp6 = await iaKyttoCasanova.processarMensagem({
      telefoneCliente: "+5565900000106",
      mensagem: "Como posso acompanhar as fotos e evolução da obra da construção com laudo de concreto nbr?",
      nomeCliente: "Comprador Planta",
    });
    expect(resProp6.acaoDeterminada).toBe("aprendizado_homologado_prop-006");
    expect(resProp6.respostaTexto).toContain("Portal do Cliente");
    expect(resProp6.respostaTexto).toContain("NBR 7212");
    expect(resProp6.citacaoDocumental?.versao).toBe("v1.8-DPO");
  });

  it("deve atender ativamente agendamentos da Loja Resolve Casa Nova pelo WhatsApp (CN-1811-6490 / OS-2026-914)", async () => {
    const resStatus = await iaKyttoCasanova.processarMensagem({
      telefoneCliente: "211570307129588@lid",
      mensagem: "Olá, Casito! Fiz o agendamento na Resolve Casa Nova — Protocolo CN-1811-6490 (OS OS-2026-914).",
      nomeCliente: "Rodrigo",
    });
    expect(resStatus.acaoDeterminada).toBe("resolve_agendamento_atendimento_ativo");
    expect(resStatus.respostaTexto).toContain("CN-1811-6490");
    expect(resStatus.respostaTexto).toContain("OS-2026-914");
    expect(resStatus.respostaTexto).toContain("Lucas Silveira");

    const resConfirma = await iaKyttoCasanova.processarMensagem({
      telefoneCliente: "211570307129588@lid",
      mensagem: "1",
      nomeCliente: "Rodrigo",
    });
    expect(resConfirma.acaoDeterminada).toBe("resolve_agendamento_presenca_confirmada");
    expect(resConfirma.respostaTexto).toContain("Presença confirmada");
    expect(resConfirma.posVenda?.statusSolicitacao).toBe("presenca_confirmada_cliente");

    const resDeslocamento = await iaKyttoCasanova.processarMensagem({
      telefoneCliente: "211570307129588@lid",
      mensagem: "2",
      nomeCliente: "Rodrigo",
    });
    expect(resDeslocamento.acaoDeterminada).toBe("resolve_agendamento_status_deslocamento");
    expect(resDeslocamento.respostaTexto).toContain("Status em tempo real da sua viatura");
    expect(resDeslocamento.respostaTexto).toContain("https://casanova.kytto.com.br/loja-resolve?rastreio=");
    expect(resDeslocamento.posVenda?.statusSolicitacao).toBe("tecnico_a_caminho");
  });
});

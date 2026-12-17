import { describe, expect, it } from "vitest";
import { guimaraesBrain } from "../../../packages/mod-canais/src/guimaraes-brain-orchestrator.ts";
import { servicoCuponsErpKytto } from "./erp-cupons-servico.ts";

describe("ERP Kytto - Módulo Completo de Cupons Promocionais & Integração WhatsApp/IA", () => {
  it("1. Lista cupons cadastrados e ativos com métricas de desempenho", () => {
    const lista = servicoCuponsErpKytto.listarCupons();
    expect(lista.length).toBeGreaterThanOrEqual(4);

    const resolve10 = lista.find((c) => c.codigo === "RESOLVE10");
    expect(resolve10).toBeDefined();
    expect(resolve10?.status).toBe("ativo");
    expect(resolve10?.tipoDesconto).toBe("porcentagem");
    expect(resolve10?.valorDesconto).toBe(10);
    expect(resolve10?.regras.valorMinimoPedidoCentavos).toBe(15000);
  });

  it("2. Cria novo cupom promocional com regras estritas e validação de código", () => {
    const novo = servicoCuponsErpKytto.criarCupom({
      empresaId: "resolve_tga",
      codigo: "TANGARASETE25",
      titulo: "25% OFF em Elétrica e Padrão Energisa",
      descricao: "Campanha especial para modernização de quadros de disjuntores em Tangará da Serra.",
      tipoDesconto: "porcentagem",
      valorDesconto: 25,
      status: "ativo",
      regras: {
        valorMinimoPedidoCentavos: 30000, // R$ 300,00
        valorMaximoDescontoCentavos: 10000, // R$ 100,00 teto
        limiteUsoGlobal: 50,
        usosAtuais: 0,
        limitePorCpf: 1,
        apenasPrimeiraCompra: false,
        bairrosPermitidos: ["Centro Comercial (Av. Brasil / Av. Tancredo Neves)", "Jardim Europa"],
        categoriasPermitidas: ["eletrica_energisa"],
        dataInicioIso: new Date().toISOString(),
        dataFimIso: new Date(Date.now() + 15 * 86400000).toISOString(),
      },
    });

    expect(novo.id).toBeDefined();
    expect(novo.codigo).toBe("TANGARASETE25");
    expect(novo.regras.valorMinimoPedidoCentavos).toBe(30000);
    expect(novo.regras.bairrosPermitidos).toContain("Jardim Europa");

    // Tentar criar duplicado deve falhar
    expect(() => {
      servicoCuponsErpKytto.criarCupom({ codigo: "TANGARASETE25" });
    }).toThrow("Já existe um cupom cadastrado");
  });

  it("3. Atualiza e modifica regras de negócio de um cupom", () => {
    const cupom = servicoCuponsErpKytto.obterPorIdOuCodigo("TANGARASETE25");
    expect(cupom).toBeDefined();

    const atualizado = servicoCuponsErpKytto.atualizarCupom(cupom!.id, {
      titulo: "25% OFF em Elétrica Energisa & Iluminação",
      regras: {
        ...cupom!.regras,
        valorMinimoPedidoCentavos: 25000, // Reduziu o mínimo para R$ 250,00
        limiteUsoGlobal: 80,
      },
    });

    expect(atualizado.titulo).toBe("25% OFF em Elétrica Energisa & Iluminação");
    expect(atualizado.regras.valorMinimoPedidoCentavos).toBe(25000);
    expect(atualizado.regras.limiteUsoGlobal).toBe(80);
  });

  it("4. Publica, pausa e altera o ciclo de vida do cupom", () => {
    const cupom = servicoCuponsErpKytto.obterPorIdOuCodigo("TANGARASETE25");
    expect(cupom).toBeDefined();

    const pausado = servicoCuponsErpKytto.alterarStatus(cupom!.id, "pausado");
    expect(pausado.status).toBe("pausado");

    // Validação deve recusar cupom pausado
    const valPausado = servicoCuponsErpKytto.validarCupom("TANGARASETE25", {
      valorPedidoCentavos: 50000,
    });
    expect(valPausado.valido).toBe(false);
    expect(valPausado.motivoRecusa).toContain("pausado");

    // Reativar / publicar
    const ativo = servicoCuponsErpKytto.alterarStatus(cupom!.id, "ativo");
    expect(ativo.status).toBe("ativo");
  });

  it("5. Valida regras de negócio em tempo real (mínimo, teto, bairros, primeira compra)", () => {
    // 5.1. Recusa se abaixo do valor mínimo (Mínimo R$ 250,00 = 25000 centavos)
    const valAbaixoMin = servicoCuponsErpKytto.validarCupom("TANGARASETE25", {
      valorPedidoCentavos: 20000, // R$ 200,00
      bairro: "Jardim Europa",
      categoria: "eletrica_energisa",
    });
    expect(valAbaixoMin.valido).toBe(false);
    expect(valAbaixoMin.motivoRecusa).toContain("Valor mínimo");

    // 5.2. Recusa se bairro não for elegível
    const valBairroInvalido = servicoCuponsErpKytto.validarCupom("TANGARASETE25", {
      valorPedidoCentavos: 30000,
      bairro: "Distrito de São Joaquim / Fazendas", // Fora da lista permitida
      categoria: "eletrica_energisa",
    });
    expect(valBairroInvalido.valido).toBe(false);
    expect(valBairroInvalido.motivoRecusa).toContain("restrito aos bairros");

    // 5.3. Recusa categoria não permitida
    const valCatInvalida = servicoCuponsErpKytto.validarCupom("TANGARASETE25", {
      valorPedidoCentavos: 30000,
      bairro: "Jardim Europa",
      categoria: "pintura", // Não é elétrica
    });
    expect(valCatInvalida.valido).toBe(false);
    expect(valCatInvalida.motivoRecusa).toContain("não é válido para a categoria");

    // 5.4. Aprova com cálculo exato e teto de desconto (25% de R$ 500,00 = R$ 125,00, mas com teto de R$ 100,00)
    const valSucesso = servicoCuponsErpKytto.validarCupom("TANGARASETE25", {
      valorPedidoCentavos: 50000, // R$ 500,00
      bairro: "Jardim Europa",
      categoria: "eletrica_energisa",
      ehPrimeiraCompra: true,
    });
    expect(valSucesso.valido).toBe(true);
    expect(valSucesso.valorDescontoCentavos).toBe(10000); // R$ 100,00 (limitado pelo teto)
    expect(valSucesso.valorFinalCentavos).toBe(40000); // R$ 400,00 final

    // 5.5. Validação de Primeira Compra no cupom PRIMEIRAOBRA
    const valSegundaCompra = servicoCuponsErpKytto.validarCupom("PRIMEIRAOBRA", {
      valorPedidoCentavos: 30000,
      ehPrimeiraCompra: false,
    });
    expect(valSegundaCompra.valido).toBe(false);
    expect(valSegundaCompra.motivoRecusa).toContain("exclusivo para novos clientes");

    const valPrimeiraCompraOk = servicoCuponsErpKytto.validarCupom("PRIMEIRAOBRA", {
      valorPedidoCentavos: 30000,
      ehPrimeiraCompra: true,
    });
    expect(valPrimeiraCompraOk.valido).toBe(true);
    expect(valPrimeiraCompraOk.valorDescontoCentavos).toBe(5000); // R$ 50,00
    expect(valPrimeiraCompraOk.valorFinalCentavos).toBe(25000);
  });

  it("6. Registra utilização e abate limites de uso por CPF e global", () => {
    const cupom = servicoCuponsErpKytto.obterPorIdOuCodigo("TANGARASETE25");
    expect(cupom).toBeDefined();

    const cpfTeste = "045.882.119-40";
    servicoCuponsErpKytto.registrarUso(cupom!.id, 10000, 50000, cpfTeste);

    // Como o limite por CPF é 1, nova tentativa para o mesmo CPF deve ser bloqueada
    const valLimiteCpf = servicoCuponsErpKytto.validarCupom("TANGARASETE25", {
      valorPedidoCentavos: 50000,
      bairro: "Jardim Europa",
      categoria: "eletrica_energisa",
      cpf: cpfTeste,
    });
    expect(valLimiteCpf.valido).toBe(false);
    expect(valLimiteCpf.motivoRecusa).toContain("atingiu o limite de 1 utilização");
  });

  it("7. IA Guimaraes gera copies persuasivas para WhatsApp com links e gatilhos", () => {
    const copyAmigavel = servicoCuponsErpKytto.gerarCopyIaGuimaraes("cup-resolve10", "amigavel");
    expect(copyAmigavel.copyPrincipal).toContain("RESOLVE10");
    expect(copyAmigavel.copyPrincipal).toContain("https://guimaraes.kytto.com.br/loja-resolve?cupom=RESOLVE10");
    expect(copyAmigavel.copyPrincipal).toContain("Guimaraes");
    expect(copyAmigavel.variacoes.length).toBeGreaterThan(0);
    expect(copyAmigavel.estimativaJitterMs).toBeGreaterThan(0);

    const copyUrgencia = servicoCuponsErpKytto.gerarCopyIaGuimaraes("cup-resolve10", "urgencia");
    expect(copyUrgencia.copyPrincipal).toContain("TEMPO LIMITADO");
    expect(copyUrgencia.copyPrincipal).toContain("RESOLVE10");

    const copyCorporativa = servicoCuponsErpKytto.gerarCopyIaGuimaraes("cup-resolve10", "corporativo");
    expect(copyCorporativa.copyPrincipal).toContain("INSTITUCIONAL");
    expect(copyCorporativa.copyPrincipal).toContain("Nota Fiscal");
  });

  it("8. Distribui campanha de cupons via Servidor WhatsApp com proteção Anti-Ban", async () => {
    const resultado = await servicoCuponsErpKytto.distribuirCupomWhatsApp("cup-resolve10", {
      telefones: ["65996604681", "65999883320"],
      tom: "amigavel",
      nomeCampanha: "Disparo Teste WhatsApp",
    });

    expect(resultado.sucesso).toBe(true);
    expect(resultado.totalEnviados).toBe(2);
    expect(resultado.servidorUtilizado).toBeDefined();
    expect(resultado.detalhes.length).toBe(2);
    expect(resultado.detalhes[0]?.delayMs).toBeGreaterThan(0);
    expect(resultado.detalhes[0]?.textoMensagem).toContain("RESOLVE10");
  });

  it("9. IA Guimaraes reconhece ativamente o pedido de cupom no WhatsApp oficial", () => {
    const resposta = guimaraesBrain.processarMensagem({
      mensagem: "Olá, vocês têm algum cupom de desconto para reforma?",
      telefoneCliente: "+55 65 99660-4681",
      nomeCliente: "Juliana Santos",
    });

    expect(resposta.respostaTexto).toContain("RESOLVE10");
    expect(resposta.respostaTexto).toContain("10% de desconto");
    expect(resposta.respostaTexto).toContain("loja-resolve?cupom=RESOLVE10");
    expect(resposta.acaoDeterminada).toBe("aplicar_cupom");
  });

  it("10. Exclui o cupom de teste com sucesso", () => {
    const cupom = servicoCuponsErpKytto.obterPorIdOuCodigo("TANGARASETE25");
    expect(cupom).toBeDefined();

    const resultadoExclusao = servicoCuponsErpKytto.excluirCupom(cupom!.id);
    expect(resultadoExclusao.sucesso).toBe(true);

    const posExclusao = servicoCuponsErpKytto.obterPorIdOuCodigo("TANGARASETE25");
    expect(posExclusao).toBeNull();
  });
});

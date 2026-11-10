import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import { AgenteCompradorAutonomo } from "./agente-comprador-autonomo.ts";
import { AnalisadorPropostasIa } from "./analisador-propostas-ia.ts";
import { AvaliadorFornecedores } from "./avaliador-fornecedores.ts";
import { GeradorMinutasContratos } from "./gerador-minutas-contratos.ts";
import { RepositorioCotacoesRfq } from "./integracao-marketplaces-regionais.ts";
import { RepositorioPedidosCompra } from "./pedidos-compra.ts";
import { RepositorioRequisicoesCompra } from "./requisicoes-compra.ts";

describe("Comprador Inteligente & Pedidos de Compra Autônomos", () => {
  const tenantId = "tenant-teste-nossacasa-01";
  const empresaId = "empresa-casanova-tga";

  it("salva, lista e atualiza o ciclo de vida de pedidos de compra", async () => {
    const pedido = await RepositorioPedidosCompra.salvar(tenantId, {
      tenantId,
      empresaId,
      obraId: "obra-taruma-01",
      obraNome: "Residencial Tarumã - Casa 12",
      fornecedorNome: "Mercado Livre Oficial",
      fornecedorDocumento: "03.007.331/0001-41",
      fornecedorTipo: "mercadolivre",
      reputacaoFornecedor: "MercadoLíder Platinum",
      itens: [
        {
          id: "item-01",
          sku: "CIM-CP2",
          descricao: "Cimento CP-II 50kg Votoran",
          categoria: "Estrutural",
          quantidade: 50,
          unidade: "saco",
          precoUnitarioCentavos: 3850,
          freteItemCentavos: 150,
          totalCentavos: 200000,
          lojaOrigem: "mercadolivre",
        },
      ],
      valorProdutosCentavos: 192500,
      valorFreteCentavos: 7500,
      descontoCentavos: 0,
      valorTotalCentavos: 200000,
      cepDestino: "78300000",
      prazoEntregaDias: 3,
      dataPrevisaoEntrega: "2026-11-15",
      condicaoPagamento: "boleto_faturado_28d",
      status: "emitido",
      alcada: {
        limiteAlcadaCentavos: 500000,
        aprovadoAutomaticamente: true,
        aprovadoPor: "Agente IA",
        dataAprovacao: new Date().toISOString(),
      },
    });

    expect(pedido.numero).toMatch(/^PC-\d{4}-\d{4}$/);
    expect(pedido.status).toBe("emitido");

    // Lista por obra
    const lista = await RepositorioPedidosCompra.listar(tenantId, { obraId: "obra-taruma-01" });
    expect(lista.length).toBeGreaterThanOrEqual(1);

    // Atualiza status para em_transito e depois entregue_obra
    const atualizado = await RepositorioPedidosCompra.atualizarStatus(tenantId, pedido.id, "em_transito");
    expect(atualizado?.status).toBe("em_transito");

    const entregue = await RepositorioPedidosCompra.atualizarStatus(tenantId, pedido.id, "entregue_obra");
    expect(entregue?.status).toBe("entregue_obra");
  });

  it("executa cotação autônoma multi-canal com TCO e frete real para Tangará da Serra", async () => {
    type EventoTipo = { tipo: string; dados: unknown };
    let eventoPublicado: EventoTipo | null = null;

    const resultado = await AgenteCompradorAutonomo.executarCotacao(
      tenantId,
      empresaId,
      {
        obraId: "obra-taruma-01",
        obraNome: "Residencial Tarumã - Casa 12",
        cepDestino: "78300000",
        itens: [
          {
            termo: "Cimento CP-II 50kg Votoran",
            quantidade: 60,
            unidade: "saco",
            categoria: "Estrutural",
          },
          {
            termo: "Cabo Flexível 2.5mm 750V",
            quantidade: 6,
            unidade: "rolo",
            categoria: "Elétrica",
          },
        ],
        limiteAlcadaAutoAprovacaoCentavos: 500000, // R$ 5.000,00
        priorizar: "tco",
      },
      async (tipo, _tId, dados) => {
        eventoPublicado = { tipo, dados };
      },
    );

    expect(resultado.cidadeUf).toBe("Tangará da Serra - MT");
    expect(resultado.itens.length).toBe(2);
    expect(resultado.economiaTotalCentavos).toBeGreaterThan(0);
    expect(resultado.pedidoCriado).toBeDefined();
    expect(resultado.pedidoCriado.numero).toMatch(/^PC-\d{4}-\d{4}$/);
    expect(resultado.pedidoCriado.opcoesCotadas.length).toBeGreaterThanOrEqual(3);
    expect(resultado.pedidoCriado.opcoesCotadas.some((op) => op.prazoDias > 0)).toBe(true);
    expect(resultado.parecerIa).toContain("Comprador Inteligente analisou");
    expect(resultado.recomendacoes.length).toBeGreaterThanOrEqual(2);

    // Verifica se publicou evento de integração interno (preferência do usuário)
    const ev = eventoPublicado as EventoTipo | null;
    expect(ev).not.toBeNull();
    expect(ev?.tipo).toBe("construtora.compras.pedido_emitido");
  });

  it("avalia e pontua fornecedores com matriz de risco multidimensional", () => {
    const scoreHiperliga = AvaliadorFornecedores.calcularScore({
      tipo: "hiperliga",
      nomeFornecedor: "Hiperliga Atacado da Construção",
      documento: "12.890.123/0001-90",
      prazoDias: 4,
      insumo: "Cimento CP II 50kg Votoran",
      reputacaoDeclarada: "Atacadista Homologado",
      entregaFullOuLocal: false,
    });

    expect(scoreHiperliga.scoreGlobal).toBeGreaterThanOrEqual(85);
    expect(scoreHiperliga.classificacaoRisco).toBe("excelente");
    expect(scoreHiperliga.homologado).toBe(true);
    expect(scoreHiperliga.motivosPontuacao.length).toBeGreaterThanOrEqual(3);

    const scoreMercadoLivre = AvaliadorFornecedores.calcularScore({
      tipo: "mercadolivre",
      nomeFornecedor: "Mercado Livre Oficial (Distribuidor Certificado MT)",
      documento: "03.007.331/0001-41",
      prazoDias: 2,
      insumo: "Cabo Flexível 2.5mm Sil",
      reputacaoDeclarada: "MercadoLíder Platinum · Envio FULL",
      entregaFullOuLocal: true,
    });

    expect(scoreMercadoLivre.scoreGlobal).toBeGreaterThanOrEqual(90);
    expect(scoreMercadoLivre.scorePontualidadeSla).toBeGreaterThanOrEqual(95);
    expect(scoreMercadoLivre.scoreReclameAqui).toBeGreaterThanOrEqual(9.0);
    expect(scoreMercadoLivre.seloReclameAqui).toBe("RA1000");
    expect(scoreMercadoLivre.aptoCompraAutonoma).toBe(true);

    // Valida regra: NOTA 100 reservada exclusivamente para Fornecedores TOP de Excelência
    const scoreTopExcelencia = AvaliadorFornecedores.calcularScore({
      tipo: "distribuidor_local",
      nomeFornecedor: "Distribuidora Regional Tangará de Materiais",
      documento: "09.432.111/0001-55",
      prazoDias: 1, // SLA imediato no mesmo dia
      insumo: "Cimento CP II 50kg Votoran",
      reputacaoDeclarada: "Parceiro Local Tangará da Serra - MT",
      entregaFullOuLocal: true,
      scoreReclameAqui: 9.8,
      seloReclameAqui: "Excelente Local",
    });
    expect(scoreTopExcelencia.scoreGlobal).toBe(100);
    expect(scoreTopExcelencia.motivosPontuacao.some((m) => m.includes("TOP EXCELÊNCIA"))).toBe(true);

    // Valida regra: Fornecedores com score < 80 NÃO realizam compras automáticas
    const scoreRisco = AvaliadorFornecedores.calcularScore({
      tipo: "magalu",
      nomeFornecedor: "Fornecedor Sem Histórico",
      documento: "Não informado", // sem CNPJ
      prazoDias: 8, // prazo elevado com atraso
      insumo: "Insumo Genérico",
      reputacaoDeclarada: "Novo Vendedor",
      entregaFullOuLocal: false,
      scoreReclameAqui: 6.0,
      seloReclameAqui: "Regular",
    });
    expect(scoreRisco.scoreGlobal).toBeLessThan(80);
    expect(scoreRisco.aptoCompraAutonoma).toBe(false);
    expect(scoreRisco.alertasRisco.some((a) => a.includes("Compra automática BLOQUEADA"))).toBe(true);
  });

  it("abre requisição de compra no canteiro e executa compra autônoma com score de fornecedor", async () => {
    const req = RepositorioRequisicoesCompra.criar(tenantId, empresaId, {
      obraId: "obra-taruma-01",
      obraNome: "Residencial Tarumã - Casa 12",
      cepDestino: "78300000",
      solicitanteNome: "Sebastião Morais",
      solicitanteCargo: "Mestre de Obras",
      prioridade: "urgente",
      dataNecessidadeCanteiro: "2026-11-14",
      itens: [
        {
          descricao: "Cimento CP II 50kg Votoran",
          categoria: "Estrutural",
          quantidade: 60,
          unidade: "saco",
          precoAlvoUnitarioCentavos: 4100,
          especificacaoTecnica: "Cimento Portland composto Votoran NBR 16697",
        },
      ],
      justificativa: "Concretagem da laje programada para sábado.",
    });

    expect(req.numero).toMatch(/^RC-\d{4}-\d{4}$/);
    expect(req.status).toBe("aberta");
    expect(req.prioridade).toBe("urgente");

    // Executa a compra autônoma a partir da requisição
    const resultado = await AgenteCompradorAutonomo.cotarEComprarRequisicao(
      tenantId,
      empresaId,
      req.id,
      500000, // Limite R$ 5.000,00
    );

    expect(resultado.requisicaoId).toBe(req.id);
    expect(resultado.scoreFornecedorPrincipal).toBeDefined();
    expect(resultado.scoreFornecedorPrincipal.scoreGlobal).toBeGreaterThanOrEqual(70);
    expect(resultado.pedidoCriado.status).toBe("emitido");

    // Verifica se a requisição foi atualizada para convertida_pedido
    const reqAtualizada = RepositorioRequisicoesCompra.obterPorId(tenantId, req.id);
    expect(reqAtualizada?.status).toBe("convertida_pedido");
    expect(reqAtualizada?.pedidoCompraNumero).toBe(resultado.pedidoCriado.numero);
  });

  it("traz opções de compras avaliadas nos pedidos e permite alternar fornecedor por prazo ou custo", async () => {
    const lista = await RepositorioPedidosCompra.listar(tenantId);
    const pedido = lista[0];
    expect(pedido).toBeDefined();
    expect(pedido?.opcoesCotadas.length).toBeGreaterThanOrEqual(3);

    // Localiza opção mais rápida
    const opcaoMaisRapida = pedido?.opcoesCotadas.find((op) => op.prazoDias === 1);
    expect(opcaoMaisRapida).toBeDefined();
    if (pedido && opcaoMaisRapida) {
      const pedidoModificado = await RepositorioPedidosCompra.trocarOpcaoFornecedor(
        tenantId,
        pedido.id,
        opcaoMaisRapida.nomeFornecedor,
      );
      expect(pedidoModificado).not.toBeNull();
      expect(pedidoModificado?.fornecedorNome).toBe(opcaoMaisRapida.nomeFornecedor);
      expect(pedidoModificado?.prazoEntregaDias).toBe(1);
      expect(pedidoModificado?.opcoesCotadas.find((op) => op.eleito)?.nomeFornecedor).toBe(
        opcaoMaisRapida.nomeFornecedor,
      );
    }
  });
});

describe("Central de Minutas & Contratos em Minutos com Auditoria IA", () => {
  const tenantId = "tenant-teste-nossacasa-02";

  it("gera contrato de compra e venda de lote em Tangará da Serra com parecer IA", async () => {
    type EventoTipo = { tipo: string; dados: unknown };
    let eventoContrato: EventoTipo | null = null;

    const minuta = await GeradorMinutasContratos.gerarMinuta(
      tenantId,
      {
        tipo: "compra_venda_imovel",
        obraNome: "Residencial Tarumã - Casa 12",
        imovelDescricao: "Lote demonstrativo <img src=x onerror=alert(1)>",
        partes: {
          contratante: {
            nome: "João da Silva Sauro",
            documento: "111.222.333-44",
            rg: "12.345.678 SSP-MT",
            estadoCivil: "Casado",
            profissao: "Comerciante",
            endereco: "Av. Tancredo Neves, 100, Tangará da Serra - MT",
          },
          contratada: {
            nome: "CASA NOVA EMPREENDIMENTOS & CONSTRUTORA LTDA",
            documento: "12.345.678/0001-90",
            representante: "Rodrigo Gonçalves",
            cargo: "Diretor Executivo",
            creciCrea: "CRECI-MT J 6949",
            endereco: "Av. Brasil, Tangará da Serra - MT",
          },
        },
        valores: {
          valorTotalCentavos: 35000000, // R$ 350.000,00
          sinalEntradaCentavos: 5000000,
          saldoFinanciamentoCentavos: 30000000,
          quantidadeParcelas: 1,
          valorParcelaCentavos: 30000000,
          condicaoPagamento: "Financiamento Habitacional Caixa",
        },
        prazos: {
          prazoExecucaoDias: 120,
          indiceReajuste: "INCC-DI / FGV",
        },
        cidadeComarca: "Tangará da Serra - MT",
      },
      async (tipo, _tId, dados) => {
        eventoContrato = { tipo, dados };
      },
    );

    expect(minuta.numeroContrato).toMatch(/^CTR-\d{4}-\d{4}$/);
    expect(minuta.clausulas.length).toBeGreaterThanOrEqual(4);
    expect(minuta.conteudoHtml).toContain("CASA NOVA · PLATAFORMA DE GESTÃO");
    expect(minuta.conteudoHtml).toContain("Tangará da Serra - MT");
    expect(minuta.conteudoHtml).toContain("&lt;img src=x onerror=alert(1)&gt;");
    expect(minuta.conteudoHtml).not.toContain("<img src=x");
    expect(minuta.conteudoHtml).toContain("MINUTA DEMONSTRATIVA");
    expect(minuta.parecerIa.aprovadoSegurancaJuridica).toBe(true);
    expect(minuta.parecerIa.scoreConformidade).toBeGreaterThanOrEqual(95);

    const evCtr = eventoContrato as EventoTipo | null;
    expect(evCtr).not.toBeNull();
    expect(evCtr?.tipo).toBe("construtora.contratos.minuta_gerada");
  });

  it("gera contrato de construção civil e empreitada com garantia legal de 5 anos (Art. 618 CC)", async () => {
    const minuta = await GeradorMinutasContratos.gerarMinuta(tenantId, {
      tipo: "construcao_empreitada",
      obraNome: "Jardim São Paulo - Casa 08",
      partes: {
        contratante: {
          nome: "Mariana Souza e Silva",
          documento: "222.333.444-55",
          rg: "98.765.432 SSP-MT",
          estadoCivil: "Solteira",
          profissao: "Arquiteta",
          endereco: "Rua 26, Tangará da Serra - MT",
        },
        contratada: {
          nome: "CASA NOVA CONSTRUTORA LTDA",
          documento: "12.345.678/0001-90",
          representante: "Rodrigo Gonçalves",
          cargo: "Diretor",
          creciCrea: "CREA-MT 12345",
          endereco: "Tangará da Serra - MT",
        },
      },
      valores: {
        valorTotalCentavos: 28000000,
        sinalEntradaCentavos: 3000000,
        saldoFinanciamentoCentavos: 25000000,
        quantidadeParcelas: 1,
        valorParcelaCentavos: 25000000,
        condicaoPagamento: "Medições quinzenais com retenção técnica de 5%",
      },
      prazos: {
        prazoExecucaoDias: 180,
        indiceReajuste: "INCC-DI",
      },
      cidadeComarca: "Tangará da Serra - MT",
    });

    // Verifica presença da cláusula essencial de garantia de 5 anos do Código Civil
    const temArt618 = minuta.clausulas.some((c) => c.conteudo.includes("618"));
    expect(temArt618).toBe(true);
  });

  it("integra marketplaces e empresas de MT, criando RFQ e analisando propostas com IA", async () => {
    const tenantRfq = "tenant-rfq-teste-01";
    const rfq = RepositorioCotacoesRfq.criarRfq(tenantRfq, "empresa-01", {
      obraId: "obra-manaca-03",
      obraNome: "Residencial Manacá - Casa 03",
      cepDestino: "78300000",
      cidadeUf: "Tangará da Serra - MT",
      prioridade: "urgente",
      dataLimiteDias: 3,
      canaisDestino: ["distribuidor_local", "usina_parecis", "hiperliga", "mercadolivre"],
      itens: [
        {
          descricao: "Cimento CP II-Z-32 50kg Votoran",
          categoria: "Alvenaria",
          quantidade: 100,
          unidade: "saco",
          especificacaoTecnica: "NBR 16697",
        },
      ],
    });

    expect(rfq.numero).toMatch(/^RFQ-\d{4}-\d{4}$/);
    expect(rfq.status).toBe("enviada_parceiros");
    expect(rfq.canaisNotificados.length).toBe(4);

    // Ingestão de proposta de empresa regional
    const propostaRegional = AnalisadorPropostasIa.ingerirProposta(tenantRfq, "empresa-01", {
      rfqId: rfq.id,
      fornecedorNome: "Distribuidora Regional Tangará de Materiais",
      tipoFornecedor: "empresa_regional",
      canal: "distribuidor_local",
      cidadeOrigem: "Tangará da Serra - MT",
      prazoEntregaDias: 1,
      tipoFrete: "CIF",
      condicaoPagamento: "Boleto 28 dias",
      validadeDias: 10,
      itens: [
        {
          descricao: "Cimento CP II-Z-32 50kg Votoran",
          quantidade: 100,
          unidade: "saco",
          marcaOfertada: "Votoran",
          precoUnitarioCentavos: 3950,
          freteUnitarioCentavos: 50,
          normaAbntAtendida: true,
        },
      ],
    });

    expect(propostaRegional.status).toBe("analisada_ia");
    expect(propostaRegional.parecerIa).toBeDefined();
    expect(propostaRegional.parecerIa?.scorePrazoSla).toBe(100); // 1 dia = nota máxima em SLA
    expect(propostaRegional.parecerIa?.classificacao).toBe("RECOMENDADA_VENCEDORA");

    // Adjudicação da proposta vencedora
    const adjudicacao = await AnalisadorPropostasIa.adjudicarProposta(tenantRfq, "empresa-01", propostaRegional.id);
    expect(adjudicacao.proposta.status).toBe("adjudicada");
    expect(adjudicacao.pedido).toBeDefined();
    expect(adjudicacao.pedido.status).toBe("emitido");
    expect(adjudicacao.pedido.prazoEntregaDias).toBe(1);
    expect(adjudicacao.pedido.fornecedorNome).toBe("Distribuidora Regional Tangará de Materiais");

    // RFQ deve estar marcada como adjudicada
    const rfqFinal = RepositorioCotacoesRfq.obterPorId(tenantRfq, rfq.id);
    expect(rfqFinal?.status).toBe("adjudicada");
    expect(rfqFinal?.pedidoCompraGeradoId).toBe(adjudicacao.pedido.id);
  });

  it("valida persistência real em RepositorioRegistros e sincronização por eventos de domínio", async () => {
    const repo = new RegistrosMemoria();
    RepositorioPedidosCompra.configurarRepositorio(repo);
    RepositorioRequisicoesCompra.configurarRepositorio(repo);
    RepositorioCotacoesRfq.configurarRepositorio(repo);
    AnalisadorPropostasIa.configurarRepositorio(repo);
    GeradorMinutasContratos.configurarRepositorio(repo);

    const tenantP = "a0000000-0000-0000-0000-000000000001";
    const empresaP = "empresa-casanova-real";

    // 1. Cria requisição real persistida
    const req = RepositorioRequisicoesCompra.criar(tenantP, empresaP, {
      obraId: "obra-01",
      obraNome: "Obra Real",
      cepDestino: "78300000",
      solicitanteNome: "Eng. Rodrigo",
      solicitanteCargo: "Engenheiro Responsável",
      prioridade: "urgente",
      dataNecessidadeCanteiro: "2026-11-20",
      itens: [{ descricao: "Aço CA-50 10mm", categoria: "Estrutural", quantidade: 50, unidade: "barra" }],
    });
    expect(req.id).toBeDefined();

    // 2. Cria RFQ real persistida
    const rfq = RepositorioCotacoesRfq.criarRfq(tenantP, empresaP, {
      obraId: "obra-01",
      obraNome: "Obra Real",
      cepDestino: "78300000",
      cidadeUf: "Tangará da Serra - MT",
      prioridade: "urgente",
      dataLimiteDias: 3,
      canaisDestino: ["distribuidor_local"],
      itens: [{ descricao: "Aço CA-50 10mm", categoria: "Estrutural", quantidade: 50, unidade: "barra" }],
    });
    expect(rfq.id).toBeDefined();

    // 3. Ingestão de Proposta Real persistida
    const proposta = AnalisadorPropostasIa.ingerirProposta(tenantP, empresaP, {
      rfqId: rfq.id,
      fornecedorNome: "Aço & Metais Centro-Oeste",
      tipoFornecedor: "empresa_regional",
      canal: "distribuidor_local",
      cidadeOrigem: "Cuiabá - MT",
      prazoEntregaDias: 2,
      tipoFrete: "CIF",
      condicaoPagamento: "28 dias",
      validadeDias: 7,
      itens: [
        {
          descricao: "Aço CA-50 10mm",
          quantidade: 50,
          unidade: "barra",
          marcaOfertada: "Gerdau",
          precoUnitarioCentavos: 5200,
          freteUnitarioCentavos: 100,
          normaAbntAtendida: true,
        },
      ],
    });

    // 4. Adjudicação real gerando pedido persistido no banco
    const adj = await AnalisadorPropostasIa.adjudicarProposta(tenantP, empresaP, proposta.id);
    expect(adj.pedido.status).toBe("emitido");

    // 5. Verifica se os registros existem fisicamente na transação do repositório
    await repo.transacao(tenantP, async (tx) => {
      const pedidoBanco = await tx.obter("compras_pedido", adj.pedido.id, empresaP);
      expect(pedidoBanco).not.toBeNull();
    });
  });

  it("executa emissão automática de pedido de compra após aprovação por WhatsApp com validação facial do gestor", async () => {
    type EventoTipo = { tipo: string; dados: unknown };
    let eventoAprovacao: EventoTipo | null = null;

    const tenantW = "a0000000-0000-0000-0000-000000000002";
    const empresaW = "empresa-casanova-whatsapp";

    // 1. Cria pedido pendente de alçada
    const pedido = await RepositorioPedidosCompra.salvar(tenantW, {
      tenantId: tenantW,
      empresaId: empresaW,
      obraId: "obra-taruma-02",
      obraNome: "Residencial Tarumã - Casa 14",
      fornecedorNome: "Distribuidora Regional Tangará de Materiais",
      fornecedorTipo: "distribuidor_local",
      itens: [
        {
          id: "item-w1",
          sku: "CIM-50",
          descricao: "Cimento CP II 50kg Votoran",
          categoria: "Estrutural",
          quantidade: 100,
          unidade: "saco",
          precoUnitarioCentavos: 4000,
          freteItemCentavos: 50,
          totalCentavos: 405000,
          lojaOrigem: "distribuidor_local",
        },
      ],
      valorProdutosCentavos: 400000,
      valorFreteCentavos: 5000,
      descontoCentavos: 0,
      valorTotalCentavos: 405000,
      cepDestino: "78300000",
      prazoEntregaDias: 1,
      dataPrevisaoEntrega: "2026-11-12",
      status: "aguardando_aprovacao",
      alcada: {
        limiteAlcadaCentavos: 300000, // Menor que o valor do pedido para exigir aprovação
        aprovadoAutomaticamente: false,
      },
    });

    expect(pedido.status).toBe("aguardando_aprovacao");

    // 2. Aprovação do Gestor Rodrigo Gonçalves via WhatsApp com Validação Facial (Apple Face ID / WebAuthn)
    const pedidoEmitido = await RepositorioPedidosCompra.aprovarComValidacaoFacialWhatsApp(
      tenantW,
      pedido.id,
      {
        gestorNome: "Rodrigo Gonçalves",
        gestorCargo: "Diretor Executivo",
        gestorTelefone: "(65) 99988-7766",
        tipoBiometria: "Apple Face ID / WebAuthn",
      },
      async (tipo, _tId, dados) => {
        eventoAprovacao = { tipo, dados };
      },
    );

    expect(pedidoEmitido?.status).toBe("emitido");
    expect(pedidoEmitido?.alcada.aprovadoAutomaticamente).toBe(true);
    expect(pedidoEmitido?.alcada.aprovadoPor).toContain("Rodrigo Gonçalves");
    expect(pedidoEmitido?.alcada.aprovadoPor).toContain("Validação Facial WhatsApp");
    expect(pedidoEmitido?.aprovacaoWhatsAppFacial?.aprovada).toBe(true);
    expect(pedidoEmitido?.aprovacaoWhatsAppFacial?.tipoBiometria).toBe("Apple Face ID / WebAuthn");

    // 3. Evento de integração publicado com sucesso
    const ev = eventoAprovacao as EventoTipo | null;
    expect(ev).not.toBeNull();
    expect(ev?.tipo).toBe("construtora.compras.pedido_emitido");
  });
});

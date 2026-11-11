import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, type ContextoPlataforma, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { criarModuloConstrutora, EVENTOS_CONSTRUTORA, PERMISSOES_CONSTRUTORA, SinapiMemoria } from "./index.ts";

const T = "00000000-0000-4000-8000-000000000001";
const E = "00000000-0000-4000-8000-0000000000e1";
const agora = () => new Date("2026-10-21T15:00:00Z");
const TODAS = [...PERMISSOES_CONSTRUTORA];

function montar(exemplo = false) {
  const eventos = new BarramentoMemoria();
  const repositorio = new RegistrosMemoria();
  const m = criarModuloConstrutora({
    repositorio,
    sinapi: new SinapiMemoria(),
    resolverEmpresa: async () => ({ id: E, nome: "Construtora" }),
    exemplo,
    agora,
  });
  const ctx = (
    permissoes: string[],
    usuarioId: string | null = "usuario-a",
    tenantId: string | null = T,
  ): ContextoPlataforma => ({
    tenantId,
    usuarioId,
    permissoes: new Set(permissoes),
    db: null,
    eventos,
    servicos: new RegistroServicos(),
  });
  return {
    m,
    repositorio,
    eventos,
    ctx,
    chamar: (p: string[], usuario?: string | null, tenant?: string | null) =>
      m.router.createCaller(ctx(p, usuario, tenant)),
  };
}

const obraBase = (clientePessoaId: string) => ({
  codigo: "OB-10",
  nome: "Casa do cliente",
  tipo: "encomenda" as const,
  endereco: { logradouro: "Rua A", numero: "1", bairro: "Centro", cidade: "Cuiabá", uf: "MT" as const },
  clientePessoaId,
  inicioPrevisto: "2026-09-01",
  fimPrevisto: "2027-03-01",
  responsavelTecnico: { nome: "Responsável", registro: "CAU A000000" },
});

describe("módulo construtora (router, permissões, eventos e ferramentas)", () => {
  it("mostra no dossiê somente registros da construtora da sessão", async () => {
    const { repositorio, chamar } = montar();
    const outraEmpresa = faker.string.uuid();
    const outroTenant = faker.string.uuid();
    const pedido = {
      id: faker.string.uuid(),
      numero: "PED-TESTE",
      obraNome: "Obra de teste",
      fornecedorNome: "Fornecedor de teste",
      valorTotalCentavos: 1234,
      status: "em_transito",
      atualizadoEm: agora().toISOString(),
    };
    const requisicao = {
      id: faker.string.uuid(),
      numero: "REQ-TESTE",
      obraNome: "Obra de teste",
      status: "aberta",
      criadoEm: agora().toISOString(),
    };
    await expect(chamar(["construtora.ler"]).compras.dossieOperacional()).resolves.toMatchObject({
      pedidos: [],
      requisicoes: [],
    });
    await repositorio.transacao(T, async (tx) => {
      await tx.salvar("compras_pedido", pedido.id, E, pedido);
      await tx.salvar("compras_requisicao", requisicao.id, E, requisicao);
      await tx.salvar("compras_pedido", faker.string.uuid(), outraEmpresa, { ...pedido, numero: "FORA-DA-EMPRESA" });
      await tx.salvar("compras_pedido", faker.string.uuid(), null, { ...pedido, numero: "SEM-EMPRESA" });
    });
    await repositorio.transacao(outroTenant, async (tx) => {
      await tx.salvar("compras_requisicao", faker.string.uuid(), E, { ...requisicao, numero: "FORA-DO-TENANT" });
    });

    await expect(chamar(["construtora.ler"]).compras.dossieOperacional()).resolves.toMatchObject({
      pedidos: [pedido],
      requisicoes: [requisicao],
    });
    await expect(chamar([]).compras.dossieOperacional()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("restringe operações demonstrativas no ambiente operacional", async () => {
    const operacional = montar().chamar(TODAS);
    await expect(operacional.compras.pedidos()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(operacional.compras.listarMinutas()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(operacional.compras.obterStatusInfraestruturaGcp()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      operacional.compras.gerarSignedUrlUploadGcs({
        nomeArquivo: "planta-ficticia.pdf",
        tamanhoBytes: 100,
        tipoMime: "application/pdf",
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(operacional.compras.auditarContratoJuridico({})).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(operacional.compras.assinarMinutaContrato({ minutaId: "minuta-teste" })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(operacional.compras.listarAprovacoes()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      operacional.compras.aprovarIndividualAprovacao({
        id: "aprovacao-ficticia",
        autor: { nome: "Gestor demonstrativo", cargo: "Demonstração" },
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(operacional.compras.rfqs()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(operacional.compras.adjudicarProposta({ propostaId: "exemplo" })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(operacional.compras.requisicoes()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      operacional.compras.trocarOpcaoPedido({ id: "pedido-teste", nomeFornecedor: "Fornecedor fictício" }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      operacional.compras.aprovarPedidoWhatsAppFacial({ id: "pedido-teste", gestorNome: "Gestor demonstrativo" }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(operacional.compras.fornecedoresHomologados()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      operacional.compras.comprarAutonomoRequisicao({ requisicaoId: "requisicao-teste" }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      montar(true).chamar(TODAS, "teste", faker.string.uuid()).compras.requisicoes(),
    ).resolves.toBeInstanceOf(Array);
    await expect(montar(true).chamar(TODAS, "teste", faker.string.uuid()).compras.pedidos()).resolves.toBeInstanceOf(
      Array,
    );
  });
  it("bloqueia assinatura sem evidência e atalhos de dados demonstrativos", async () => {
    const c = montar().chamar(TODAS);
    const consultas = [
      () => c.compras.projetosTakeoff(),
      () => c.compras.processarUploadTakeoffReal({ nomeArquivo: "projeto-ficticio.ifc", tamanhoBytes: 100 }),
      () => c.compras.gerarRequisicaoDeTakeoff({ projetoId: "inexistente" }),
      () => c.compras.emitirPedidoLeilaoReverso({ leilaoId: "inexistente" }),
      () => c.compras.homologarFornecedorPorCnpjReal({ cnpj: "00000000000000" }),
      () => c.compras.gerarDesafioWebAuthn({}),
      () =>
        c.compras.verificarAssinaturaWebAuthn({
          desafioId: "exemplo",
          credentialId: "exemplo",
          clientDataJSON: "A".repeat(16),
          authenticatorData: "A".repeat(32),
          signature: "A".repeat(16),
        }),
      () => c.compras.executarTakeoff({}),
      () => c.compras.sessoesLeilaoReverso(),
      () => c.compras.simularRodadaLeilaoReverso({ leilaoId: "exemplo" }),
      () => c.compras.recebimentosCanteiro(),
      () =>
        c.compras.validarThreeWayMatch({
          ordemCompraId: "exemplo",
          chaveNfe44: "exemplo",
          valorTotalCentavos: 100,
          itens: [],
        }),
      () => c.compras.consultarEnvelopeAssinatura({ envelopeId: "exemplo" }),
      () =>
        c.compras.assinarEletronicaAvancada({
          numeroContrato: "exemplo",
          tituloContrato: "Contrato exemplo",
          conteudoMinuta: "Conteúdo de exemplo para teste sem assinatura.",
          signatarioNome: "Pessoa Exemplo",
          signatarioDocumento: "00000000000",
          signatarioEmail: "teste@example.test",
        }),
      () => c.resumoFinanceiroObras(),
      () => c.listarMedicoesCampo(),
      () => c.liquidarMedicaoCampo({ medicaoId: "exemplo" }),
      () => c.auditarCndsFornecedor({ cnpj: "00000000000000" }),
      () => c.extrairRequisicaoVozIa({ textoOuTranscricao: "exemplo" }),
      () => c.obterCurvaSObras(),
      () => c.gerarDossieExecutivo({} as never),
      () => c.financeiro.resumoObras(),
      () => c.financeiro.listarMedicoes(),
      () => c.financeiro.liquidarMedicao({ medicaoId: "exemplo" }),
      () => c.financeiro.auditarCnds({ cnpj: "00000000000000" }),
      () => c.dossie.obterCurvaS(),
      () => c.dossie.extrairVoz({ textoOuTranscricao: "exemplo" }),
      () => c.dossie.gerarDossie({} as never),
    ];
    for (const consultar of consultas) await expect(consultar()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("restringe compras e minutas simuladas ao ambiente de demonstração", async () => {
    const operacional = montar().chamar(TODAS);
    await expect(operacional.compras.catalogoExpandidoLlms()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(operacional.compras.benchmarkingLlm({ modeloId: "exemplo", prompt: "exemplo" })).rejects.toMatchObject(
      { code: "FORBIDDEN" },
    );
    await expect(operacional.compras.servidoresMcp()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      operacional.compras.executarMcp({ servidorId: "exemplo", ferramentaNome: "exemplo", parametros: {} }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      operacional.compras.emitirOrdemCompra({
        obraDestino: "exemplo",
        fornecedorNome: "exemplo",
        fornecedorCnpj: "00000000000000",
        canalOrigem: "exemplo",
        itens: [],
        condicaoPagamento: "PIX_IMEDIATO",
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      operacional.compras.gerarPixCopiaECola({
        chavePix: "exemplo",
        nomeRecebedor: "exemplo",
        cidadeRecebedor: "exemplo",
        valorReais: 1,
        txid: "exemplo",
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    await expect(operacional.compras.auditarCndsFornecedor({ cnpj: "00000000000000" })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(operacional.compras.listarMedicoesCampo()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(operacional.compras.resumoFinanceiroObras()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(operacional.compras.obterCurvaSObras()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      operacional.compras.extrairRequisicaoVozIa({ textoOuTranscricao: "80 sacos de cimento" }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(operacional.compras.liquidarMedicaoCampo({ medicaoId: "teste" })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(operacional.compras.pedidos()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(operacional.compras.listarMinutas()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(operacional.compras.auditarContratoJuridico({})).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      operacional.compras.aprovarMinutaContrato({ minutaId: "exemplo", aprovadorNome: "Pessoa fictícia" }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(operacional.compras.assinarMinutaContrato({ minutaId: "exemplo" })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(
      operacional.compras.atualizarRastreamentoPedido({
        pedidoId: "exemplo",
        statusLogistico: "nf_emitida",
        descricaoEvento: "Simulação",
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      operacional.compras.confirmarRecebimentoCanteiro({ pedidoId: "exemplo", recebidoPorNome: "Pessoa fictícia" }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(operacional.compras.rfqs()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(operacional.compras.adjudicarProposta({ propostaId: "exemplo" })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(operacional.compras.requisicoes()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      operacional.compras.trocarOpcaoPedido({ id: "pedido-teste", nomeFornecedor: "Fornecedor fictício" }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(operacional.compras.fornecedoresHomologados()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      operacional.compras.comprarAutonomoRequisicao({ requisicaoId: "requisicao-teste" }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      montar(true).chamar(TODAS, "teste", faker.string.uuid()).compras.requisicoes(),
    ).resolves.toBeInstanceOf(Array);
    await expect(
      operacional.compras.atualizarStatusPedido({ id: "pedido-teste", status: "emitido" }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(montar(true).chamar(TODAS, "teste", faker.string.uuid()).compras.pedidos()).resolves.toBeInstanceOf(
      Array,
    );
  });

  it("impede leitura, exportação e alteração do calendário de exemplo no ambiente operacional", async () => {
    const compras = montar().chamar(TODAS).compras;
    await expect(compras.listarAgendaGoogle()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(compras.exportarIcsAgenda()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      compras.atualizarStatusCompromissoAgenda({ id: "exemplo", status: "confirmado" }),
    ).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });

  it("declara permissões e eventos; nega chamada sem permissão ou sem tenant", async () => {
    const { m, chamar } = montar();
    expect(m.modulo.permissoes).toEqual(TODAS);
    expect(m.modulo.eventosPublicados).toEqual([...EVENTOS_CONSTRUTORA]);
    await expect(chamar([]).resumo()).rejects.toThrow("Permissão necessária: construtora.ler");
    await expect(chamar(["construtora.ler"], "u", null).resumo()).rejects.toThrow("Tenant");
    const leitura = chamar(["construtora.ler"]);
    await expect(leitura.obras.salvar(obraBase(faker.string.uuid()))).rejects.toThrow("construtora.planejar");
    // Mestre de obras: diário e medição, sem aprovar nem orçar nem vender.
    const mestre = chamar(["construtora.ler", "construtora.diario", "construtora.medir"]);
    await expect(mestre.orcamento.novaVersao({ obraId: faker.string.uuid() })).rejects.toThrow("construtora.orcar");
    await expect(mestre.medicoes.aprovar({ id: faker.string.uuid() })).rejects.toThrow("construtora.aprovar_medicao");
    await expect(mestre.diario.assinar({ id: faker.string.uuid() })).rejects.toThrow("construtora.aprovar_medicao");
    await expect(mestre.vendas.informarIncc({ mes: "2026-09", indice: 1000 })).rejects.toThrow("construtora.vender");
    await expect(mestre.cronograma.linhaBase({ obraId: faker.string.uuid() })).rejects.toThrow("construtora.planejar");
    const r = await chamar(["construtora.ler", "construtora.medir"]).resumo();
    expect(r.permissoes).toEqual({
      orcar: false,
      planejar: false,
      diario: false,
      medir: true,
      aprovarMedicao: false,
      vender: false,
    });
  });

  it("fluxo completo: evento de medição sai uma vez, com aprovador diferente, sem dado pessoal", async () => {
    const { m, chamar, eventos, ctx } = montar();
    const clientePessoaId = faker.string.uuid();
    const eng = chamar(TODAS, "engenheiro");
    const mestre = chamar(["construtora.ler", "construtora.medir", "construtora.diario"], "mestre");
    const obra = await eng.obras.salvar(obraBase(clientePessoaId));
    const v = await eng.orcamento.novaVersao({ obraId: obra.id });
    const cot = { tipo: "cotacao" as const, fornecedor: "Fornecedor", data: "2026-08-01" };
    await eng.orcamento.salvar({
      orcamentoId: v.id,
      bdi: v.bdi,
      etapas: [
        {
          id: v.etapas[0]?.id,
          nome: "Fundação",
          itens: [
            {
              tipo: "insumo",
              descricao: "Sapatas",
              unidade: "M3",
              quantidade: 5,
              precoUnitarioCentavos: 200_000,
              origem: cot,
            },
          ],
        },
      ],
    });
    const aprovado = await eng.orcamento.aprovar({ id: v.id });
    await eng.orcamento.aprovar({ id: v.id });
    const etapa = aprovado.etapas[0]!;
    await eng.obras.status({ id: obra.id, para: "em_andamento" });
    await eng.cronograma.salvarTarefa({ obraId: obra.id, nome: "Fundação", etapaId: etapa.id, duracaoDias: 20 });
    await eng.cronograma.linhaBase({ obraId: obra.id });

    const medicao = await mestre.medicoes.salvar({
      obraId: obra.id,
      periodoInicio: "2026-10-01",
      periodoFim: "2026-10-20",
      itens: [{ itemId: etapa.itens[0]!.id, percentualAcumulado: 50 }],
    });
    await mestre.medicoes.enviar({ id: medicao.id });
    await expect(chamar(TODAS, "mestre").medicoes.aprovar({ id: medicao.id })).rejects.toThrow("Quem mediu");
    await expect(chamar(TODAS, null).medicoes.aprovar({ id: medicao.id })).rejects.toThrow("usuário identificado");
    const aprovada = await eng.medicoes.aprovar({ id: medicao.id });
    expect(aprovada.valorCentavos).toBe(500_000);
    await expect(eng.medicoes.aprovar({ id: medicao.id })).rejects.toMatchObject({
      code: "BAD_REQUEST",
      message: "Medição já aprovada.",
    });
    await eng.compras.registrar({
      chave: "compra-modulo-01",
      obraId: obra.id,
      etapaId: etapa.id,
      fornecedor: { pessoaId: faker.string.uuid() },
      descricao: "Concreto",
      valorCentavos: 450_000,
      data: "2026-10-05",
      documento: { tipo: "nf", numero: "77" },
      recebida: true,
    });
    const diario = await mestre.diario.registrar({
      obraId: obra.id,
      data: "2026-10-20",
      clima: { manha: "bom", tarde: "chuva" },
      equipe: [{ funcao: "Pedreiro", quantidade: 3 }],
      atividades: "Concretagem das sapatas",
      fotos: [{ url: "documentos://obra/foto1.jpg", legenda: "Sapatas" }],
    });
    await expect(mestre.diario.registrar({ ...diario, id: undefined, data: "2026-10-22" } as never)).rejects.toThrow();
    const assinado = await eng.diario.assinar({ id: diario.id });
    expect(assinado.assinatura).toMatchObject({ usuario: "engenheiro", responsavelRegistro: "CAU A000000" });
    await expect(
      mestre.diario.registrar({
        obraId: obra.id,
        data: "2026-10-20",
        clima: diario.clima,
        equipe: [],
        atividades: "Mudança",
      }),
    ).rejects.toThrow("assinado");

    const tipos = eventos.historico.map((e) => e.tipo);
    expect(tipos).toEqual([
      "construtora.obra.salva",
      "construtora.orcamento.aprovado",
      "construtora.obra.status_alterado",
      "construtora.medicao.aprovada",
      "construtora.custo.lancado",
    ]);
    const texto = JSON.stringify(eventos.historico);
    for (const proibido of [clientePessoaId, "Responsável", "Rua A", "pessoaId", "CAU"])
      expect(texto).not.toContain(proibido);
    const ev = eventos.historico.find((e) => e.tipo === "construtora.medicao.aprovada");
    expect(ev?.dados).toEqual({
      empresaId: E,
      obraId: obra.id,
      medicaoId: medicao.id,
      numero: 1,
      valorCentavos: 500_000,
      valorComBdiCentavos: aprovada.valorComBdiCentavos,
    });

    const painel = await chamar(["construtora.ler"]).painel();
    expect(painel[0]).toMatchObject({ idc: 1.1111, semaforoCusto: "verde" });

    // Ferramentas de agente.
    const [status, atrasadas, simular] = m.modulo.ferramentas ?? [];
    const c = { ...ctx(["construtora.ler"]), tenantId: T };
    const st = await status?.executar(c, { codigo: "OB-10", pessoaId: clientePessoaId });
    expect(st).toMatchObject({
      encontrada: true,
      status: "em_andamento",
      percentualConcluido: 50,
      ultimoDiarioAssinado: "2026-10-20",
    });
    expect(JSON.stringify(st)).not.toMatch(/Centavos|custo|idc|medi/i);
    expect(await status?.executar(c, { codigo: "OB-10", pessoaId: faker.string.uuid() })).toEqual({
      encontrada: false,
    });
    await expect(
      status?.executar({ ...ctx([]), tenantId: T }, { codigo: "OB-10", pessoaId: clientePessoaId }),
    ).rejects.toThrow("construtora.ler");
    const lista = (await atrasadas?.executar(c, { obraCodigo: "OB-10", diasAFrente: 7 })) as { itens: unknown[] };
    // A fundação começa hoje (início real da obra): aparece como próxima, sem atraso.
    expect(lista.itens).toEqual([
      expect.objectContaining({ tarefa: "Fundação", situacao: "a_iniciar", diasAtraso: 0, critica: true }),
    ]);
    expect(
      await simular?.executar(c, {
        obraCodigo: "OB-10",
        unidadeCodigo: "X",
        condicoes: {
          entradaCentavos: 0,
          entradaVencimento: "2026-11-01",
          parcelas: { quantidade: 0, valorCentavos: 0, primeiroVencimento: "2026-11-01" },
          vencimentoChaves: "2027-03-01",
        },
      }),
    ).toEqual({ disponivel: false });
    expect(m.modulo.ferramentas?.every((f) => f.permissao === "construtora.ler" && !f.efeitoColateral)).toBe(true);
  });

  it("venda fechada publica evento sem o comprador e a ferramenta simula parcela da unidade disponível", async () => {
    const { m, chamar, eventos, ctx } = montar();
    const com = chamar(["construtora.ler", "construtora.vender", "construtora.planejar"], "comercial");
    const obra = await com.obras.salvar({
      ...obraBase(faker.string.uuid()),
      codigo: "OB-20",
      tipo: "casa_venda",
      clientePessoaId: null,
    });
    const casa1 = await com.vendas.salvarUnidade({
      obraId: obra.id,
      codigo: "Casa 1",
      descricao: "Casa térrea",
      areaM2: 70,
      precoTabelaCentavos: 30_000_000,
      mesBaseIncc: "2026-09",
    });
    await com.vendas.salvarUnidade({
      obraId: obra.id,
      codigo: "Casa 2",
      descricao: "Casa térrea",
      areaM2: 70,
      precoTabelaCentavos: 31_000_000,
      mesBaseIncc: "2026-09",
    });
    const condicoes = {
      valorCentavos: 30_000_000,
      entradaCentavos: 3_000_000,
      entradaVencimento: "2026-10-25",
      parcelas: { quantidade: 3, valorCentavos: 300_000, primeiroVencimento: "2026-11-25" },
      vencimentoChaves: "2027-03-01",
      financiamento: { sistema: "sac" as const, taxaAnualPercentual: 10, prazoMeses: 360 },
    };
    const comprador = faker.string.uuid();
    const p = await com.vendas.criarProposta({
      chave: "proposta-mod-01",
      unidadeId: casa1.id,
      pessoaId: comprador,
      condicoes,
    });
    await com.vendas.aprovarProposta({ id: p.id });
    await com.vendas.aprovarProposta({ id: p.id });
    const vendas = eventos.historico.filter((e) => e.tipo === "construtora.venda.fechada");
    expect(vendas).toHaveLength(1);
    expect(vendas[0]?.dados).toEqual({
      empresaId: E,
      obraId: obra.id,
      unidadeId: casa1.id,
      propostaId: p.id,
      valorCentavos: 30_000_000,
      recebiveis: 5,
    });
    expect(JSON.stringify(eventos.historico)).not.toContain(comprador);

    const simular = m.modulo.ferramentas?.find((f) => f.nome === "construtora_simular_parcela");
    const c = { ...ctx(["construtora.ler"]), tenantId: T };
    const { valorCentavos: _v, ...semValor } = condicoes;
    expect(await simular?.executar(c, { obraCodigo: "OB-20", unidadeCodigo: "casa 1", condicoes: semValor })).toEqual({
      disponivel: false,
    });
    const s = (await simular?.executar(c, { obraCodigo: "OB-20", unidadeCodigo: "Casa 2", condicoes: semValor })) as {
      saldoChavesCentavos: number;
      financiamento: { primeiraParcelaCentavos: number };
    };
    expect(s.saldoChavesCentavos).toBe(27_100_000);
    expect(s.financiamento.primeiraParcelaCentavos).toBeGreaterThan(27_100_000 / 360);
    // Comprador vê o andamento da obra pela ferramenta de status.
    const status = m.modulo.ferramentas?.find((f) => f.nome === "construtora_status_obra");
    expect(await status?.executar(c, { codigo: "OB-20", pessoaId: comprador })).toMatchObject({
      encontrada: true,
      status: "planejada",
    });
  });

  it("isola tenants no mesmo processo", async () => {
    const { chamar } = montar();
    const B = "00000000-0000-4000-8000-00000000000b";
    await chamar(TODAS).obras.salvar(obraBase(faker.string.uuid()));
    expect((await chamar(TODAS, "u", B).resumo()).obras).toEqual([]);
    expect(await chamar(TODAS, "u", B).painel()).toEqual([]);
  });

  it("dados de exemplo só em memória, identificados, com obra atrasada e medição aguardando aprovação", async () => {
    const { chamar } = montar(true);
    const c = chamar(["construtora.ler"]);
    const [r] = await Promise.all([c.resumo(), c.resumo()]);
    expect(r.exemplo).toBe(true);
    expect(r.obras).toHaveLength(2);
    expect(r.obras.every((o) => o.nome.includes("(exemplo)"))).toBe(true);
    const painel = await c.painel();
    const ob1 = painel.find((p) => p.obra.codigo === "OB-01");
    expect(ob1?.tarefasAtrasadas).toBeGreaterThan(0);
    expect(ob1?.semaforoPrazo).not.toBe("verde");
    expect(ob1?.semaforoCusto).toBe("verde");
    const meds = await c.medicoes.listar({ obraId: ob1!.obra.id });
    expect(meds.map((x) => x.status)).toEqual(["enviada", "paga"]);
    const cron = await c.cronograma.ver({ obraId: ob1!.obra.id });
    expect(cron.historico.some((h) => h.tipo === "tarefa")).toBe(true);
    const ind = await c.indicadores({ obraId: ob1!.obra.id });
    expect(ind.curva.length).toBeGreaterThan(5);
    expect(ind.evm.idc).not.toBeNull();
    expect((await c.vendas.recebiveis({})).length).toBe(8);
    expect((await c.sinapi.referencias()).length).toBe(1);
  });
});

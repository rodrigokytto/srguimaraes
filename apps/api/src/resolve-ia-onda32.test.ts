import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import {
  calcularRepassesPixPrestadores,
  despacharTecnicoGeointeligente,
  emitirNfseTangaraDaSerra,
  gerarOrcamentoExpressIa,
  integrarVistoriaImobiliariaResolve,
  registrarRotasResolveIa,
  triarMensagemClienteIa,
} from "./resolve-ia-onda32.ts";

describe("Resolve IA Avançada - Onda v32", () => {
  it("deve gerar orçamento express com decomposição SINAPI-MT e BDI de Tangará da Serra (22,50%)", () => {
    const orc = gerarOrcamentoExpressIa({
      clienteNome: "Mariana Costa",
      clienteTelefone: "65996602001",
      bairro: "Jardim Europa",
      descricaoPatologia: "Vazamento forte no cano embaixo da pia da cozinha inundando o armário",
    });

    expect(orc.protocolo).toMatch(/^ORC-EXP-/);
    expect(orc.patologiaDetectada).toContain("Vazamento");
    expect(orc.severidade).toBe("Alta");
    expect(orc.itensOrcamento.length).toBeGreaterThan(0);
    expect(orc.itensOrcamento[0]?.codigoSinapiMt).toMatch(/^SINAPI-/);
    expect(orc.deslocamentoBairroCentavos).toBe(0); // Jardim Europa é central/isento
    expect(orc.totalOrcamentoCentavos).toBeGreaterThan(0);
    expect(orc.mensagemFormatadaWhatsApp).toContain("RESOLVE CASA NOVA · ORÇAMENTO EXPRESS");
    expect(orc.mensagemFormatadaWhatsApp).toContain("SINAPI-MT");
    expect(orc.pixCopiaEColaEmv).toContain("000201");
  });

  it("deve aplicar taxa de deslocamento para bairros periféricos de Tangará da Serra", () => {
    const orc = gerarOrcamentoExpressIa({
      clienteNome: "João da Silva",
      clienteTelefone: "65996602002",
      bairro: "Distrito Industrial",
      descricaoPatologia: "Trocar fechadura que emperrou na porta principal",
    });

    expect(orc.deslocamentoBairroCentavos).toBe(2500); // R$ 25,00
    expect(orc.mensagemFormatadaWhatsApp).toContain("Taxa de Deslocamento");
  });

  it("deve despachar técnico geointeligente combinando especialidade, viatura e SLA de urgência", () => {
    const despacho = despacharTecnicoGeointeligente({
      chamadoId: "CH-100",
      bairroDestino: "Jardim Tarumã",
      categoriaServico: "hidraulica",
      urgencia: "emergencia",
    });

    expect(despacho.sucesso).toBe(true);
    expect(despacho.tecnicoAtribuido.especialidades).toContain("hidraulica");
    expect(despacho.slaMaximoHoras).toBe(2); // Emergência = 2 horas
    expect(despacho.distanciaEstimadaKm).toBeGreaterThan(0);
    expect(despacho.tecnicoAtribuido.viaturaPlaca).toBeDefined();
  });

  it("deve integrar vistoria de locação gerando chamados de reparo com atribuição de responsabilidade legal", () => {
    const chamado = integrarVistoriaImobiliariaResolve({
      contratoLocacaoId: "LOC-2026-99",
      imovelCodigo: "CA-1020",
      locatarioNome: "Carlos Alberto",
      proprietarioNome: "Eduardo Fonseca",
      enderecoImovel: "Rua 15, Jardim Europa, Tangará da Serra - MT",
      tipoVistoria: "saida",
      avarias: [
        {
          comodo: "Cozinha",
          item: "Torneira",
          descricao: "Vedação gasta pingando",
          responsavel: "inquilino",
          categoria: "hidraulica",
        },
        {
          comodo: "Sala",
          item: "Paredes",
          descricao: "Manchas e furos sem repintura",
          responsavel: "inquilino",
          categoria: "pintura",
        },
      ],
    });

    expect(chamado.protocoloOrdem).toMatch(/^RES-LOC-CA-1020-/);
    expect(chamado.itensAvariasIdentificadas.length).toBe(2);
    expect(chamado.itensAvariasIdentificadas[0]?.responsavelCusteio).toBe("inquilino");
    expect(chamado.valorTotalReparosCentavos).toBeGreaterThan(20000);
    expect(chamado.linkAprovacaoDigital).toContain("casanova.kytto.com.br/resolve");
  });

  it("deve triar mensagem de emergência no WhatsApp instruindo corte de energia imediato", () => {
    const triagem = triarMensagemClienteIa(
      "Socorro, começou a sair faísca e cheiro de queimado no quadro de luz da sala!",
      "Dona Rosa",
    );

    expect(triagem.alertaRiscoCritico).toBe(true);
    expect(triagem.urgenciaClassificada).toBe("emergencia");
    expect(triagem.instrucaoSegurancaImediata).toContain("DESLIGUE A CHAVE GERAL");
    expect(triagem.categoriaSugerida).toBe("eletrica");
    expect(triagem.respostaBotWhatsApp).toContain("DISJUNTOR GERAL");
  });

  it("deve calcular repasses Pix com retenção da taxa da plataforma (18%) e ISSQN Tangará (3%)", () => {
    const repasses = calcularRepassesPixPrestadores([
      {
        ordemProtocolo: "RES-01",
        prestadorId: "prest-01",
        prestadorNome: "Marcos Eletricista",
        chavePix: "marcos@pix.com",
        valorMaoObraCentavos: 100000,
      },
      {
        ordemProtocolo: "RES-02",
        prestadorId: "prest-01",
        prestadorNome: "Marcos Eletricista",
        chavePix: "marcos@pix.com",
        valorMaoObraCentavos: 50000,
      },
    ]);

    expect(repasses.length).toBe(1);
    const r = repasses[0]!;
    expect(r.totalServicosCentavos).toBe(150000); // R$ 1.500,00
    expect(r.taxaPlataformaResolvePct).toBe(18.0);
    expect(r.valorTaxaPlataformaCentavos).toBe(27000); // 18% = R$ 270,00
    expect(r.issqnRetidoCentavos).toBe(4500); // 3% = R$ 45,00
    expect(r.valorLiquidoRepasseCentavos).toBe(118500); // R$ 1.185,00
    expect(r.hashOperacaoSha256.length).toBe(64);
  });

  it("deve emitir NFS-e padrão Tangará da Serra com RPS e alíquota de ISSQN municipal", () => {
    const nfse = emitirNfseTangaraDaSerra({
      ordemProtocolo: "RES-2026-99",
      tomadorNome: "Paulo Ricardo",
      tomadorCpfCnpj: "09876543210",
      tomadorEmail: "paulo@email.com",
      descricaoServico: "Manutenção de instalações elétricas e substituição de disjuntores",
      valorServicoCentavos: 45000,
    });

    expect(nfse.numeroRps).toMatch(/^RPS-/);
    expect(nfse.numeroNfse).toMatch(/^NFS-2026-/);
    expect(nfse.servico.aliquotaIssqnPct).toBe(3.0);
    expect(nfse.servico.valorIssqnCentavos).toBe(1350);
    expect(nfse.xmlRpsAssinado).toContain("<Rps xmlns=");
    expect(nfse.xmlRpsAssinado).toContain("5107958"); // Código IBGE de Tangará da Serra
    expect(nfse.linkDanfsePdf).toContain("tangaradaserra");
  });

  it("deve responder corretamente pelas rotas HTTP Fastify do Resolve IA", async () => {
    const app = Fastify();
    registrarRotasResolveIa(app);

    // Teste 1: Orçamento Express
    const respOrc = await app.inject({
      method: "POST",
      url: "/api/erp/resolve/ia/orcamento-express",
      payload: {
        clienteNome: "Carla Mendes",
        clienteTelefone: "65999998888",
        bairro: "Jardim Europa",
        descricaoPatologia: "Cano quebrado vazando na lavanderia",
      },
    });
    expect(respOrc.statusCode).toBe(200);
    expect(respOrc.json().orcamentoExpress.patologiaDetectada).toContain("Vazamento");

    // Teste 2: Despacho Geointeligente
    const respDesp = await app.inject({
      method: "POST",
      url: "/api/erp/resolve/ia/despacho-geointeligente",
      payload: {
        bairroDestino: "Centro",
        categoriaServico: "eletrica",
        urgencia: "alta",
      },
    });
    expect(respDesp.statusCode).toBe(200);
    expect(respDesp.json().despacho.sucesso).toBe(true);

    // Teste 3: Triagem Chat
    const respChat = await app.inject({
      method: "POST",
      url: "/api/erp/resolve/ia/chat-diagnostico",
      payload: {
        mensagemCliente: "Tem água jorrando no banheiro e alagando tudo!",
        clienteNome: "Fábio",
      },
    });
    expect(respChat.statusCode).toBe(200);
    expect(respChat.json().triagem.alertaRiscoCritico).toBe(true);

    // Teste 4: Repasses Pix
    const respPix = await app.inject({
      method: "POST",
      url: "/api/erp/resolve/financeiro/repasses-pix",
      payload: {
        ordensConcluidas: [
          {
            ordemProtocolo: "RES-10",
            prestadorId: "tec-01",
            prestadorNome: "Marcos Vinicius",
            chavePix: "marcos@pix.com",
            valorMaoObraCentavos: 50000,
          },
        ],
      },
    });
    expect(respPix.statusCode).toBe(200);
    expect(respPix.json().totalLoteRepasses).toBe(1);

    // Teste 5: Emissão NFS-e
    const respNfse = await app.inject({
      method: "POST",
      url: "/api/erp/resolve/fiscal/emitir-nfse",
      payload: {
        ordemProtocolo: "RES-10",
        tomadorNome: "Consumidor Final",
        tomadorCpfCnpj: "11122233344",
        tomadorEmail: "cliente@teste.com",
        descricaoServico: "Troca de fiação e lâmpadas LED",
        valorServicoCentavos: 25000,
      },
    });
    expect(respNfse.statusCode).toBe(200);
    expect(respNfse.json().nfse.servico.aliquotaIssqnPct).toBe(3.0);
  });
});

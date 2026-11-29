import { fakerPT_BR } from "@faker-js/faker";
import { describe, expect, it } from "vitest";
import {
  calcularRepassesPixPrestadores,
  despacharTecnicoGeointeligente,
  emitirNfseTangaraDaSerra,
  gerarOrcamentoExpressIa,
  integrarVistoriaImobiliariaResolve,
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
    expect(orc).not.toHaveProperty("pixCopiaEColaEmv");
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

  it("monta só o rascunho do RPS da NFS-e, sem número nem link inventado", () => {
    const nfse = emitirNfseTangaraDaSerra({
      ordemProtocolo: "RES-2026-99",
      tomadorNome: fakerPT_BR.person.fullName(),
      tomadorCpfCnpj: fakerPT_BR.string.numeric(11),
      tomadorEmail: fakerPT_BR.internet.email(),
      descricaoServico: "Manutenção de instalações elétricas e substituição de disjuntores",
      valorServicoCentavos: 45000,
    });

    expect(nfse.situacao).toBe("rps_rascunho");
    expect(nfse.transmitida).toBe(false);
    expect(nfse.numeroNfse).toBeNull();
    expect(nfse.numeroRps).toMatch(/^RPS-/);
    expect(nfse.servico.aliquotaIssqnPct).toBe(3.0);
    expect(nfse.servico.valorIssqnCentavos).toBe(1350);
    expect(nfse.xmlRpsSemAssinatura).toContain("5107958"); // código IBGE de Tangará da Serra
    expect(nfse.tomador.documentoMascarado).toMatch(/^\*\*\*\d{4}$/);
    expect(nfse.comoEmitir).toContain("/plataforma/fiscal");
  });
});

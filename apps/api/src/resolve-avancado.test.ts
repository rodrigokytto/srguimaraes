import { describe, expect, it } from "vitest";
import {
  type AvaliacaoResolve,
  acionarSinistroGarantia,
  COORDENADAS_TANGARA,
  calcularRepasseTecnico,
  calcularReputacaoPrestador,
  consolidarDreResolve,
  converterVistoriaEmChamadoResolve,
  emitirNfseResolve,
  gerarCertificadoGarantia,
  gerarDiagnosticoPreditivo,
  gerarOrcamentoExpress,
  otimizarRotaTecnico,
  PLANOS_CATALOGO_RESOLVE,
  type PontoParadaResolve,
  registrarChecklistViatura,
  type ViaturaFrotaResolve,
} from "./resolve-avancado.ts";

describe("Módulo Avançado Resolve - Homologação Pericial e Competitiva", () => {
  it("1. deve gerar certificado de garantia legal CDC 90 dias com hash SHA-256 e acionar sinistro com SLA 48h a custo zero", () => {
    const cert = gerarCertificadoGarantia({
      protocoloOrdem: "RES-2026-000842",
      clienteNome: "Dr. Marcelo Paes",
      endereco: "Rua Antonio Hortolani, 450 - Centro, Tangará da Serra MT",
      servicosExecutados: ["Instalação de Chuveiro Blindado", "Troca de Disjuntor DIN 32A"],
    });

    expect(cert.id).toMatch(/^GAR-/);
    expect(cert.protocoloOrdem).toBe("RES-2026-000842");
    expect(cert.ativa).toBe(true);
    expect(cert.diasGarantiaRestantes).toBeGreaterThanOrEqual(89);
    expect(cert.hashAutenticidadeSha256).toHaveLength(64);
    expect(cert.apoliceSeguroOperacional.limiteCoberturaCentavos).toBe(5000000); // R$ 50.000

    const sinistro = acionarSinistroGarantia({
      garantia: cert,
      motivo: "Vazamento no niple do chuveiro",
      descricaoDefeito: "Gotejamento contínuo após 1 semana de uso",
    });

    expect(sinistro.id).toMatch(/^SIN-/);
    expect(sinistro.prazoSlaHoras).toBe(48);
    expect(sinistro.custoZeroCliente).toBe(true);
    expect(sinistro.status).toBe("pericia_agendada");
  });

  it("2. deve calcular reputação pública de prestador com critérios e selo de excelência", () => {
    const avaliacoes: AvaliacaoResolve[] = [
      {
        id: "av-1",
        protocoloOrdem: "RES-2026-000101",
        clienteNome: "Luciana Alves",
        tecnicoId: "tec-carlos",
        tecnicoNome: "Carlos Eletricista",
        notaGeral: 5,
        notasCriterios: { pontualidade: 5, limpezaOrganizacao: 5, qualidadeExecucao: 5, cordialidade: 5 },
        comentario: "Excelente profissional! Muito limpo e pontual.",
        dataAvaliacao: "2026-11-15",
        publicada: true,
      },
      {
        id: "av-2",
        protocoloOrdem: "RES-2026-000102",
        clienteNome: "Roberto Dias",
        tecnicoId: "tec-carlos",
        tecnicoNome: "Carlos Eletricista",
        notaGeral: 4,
        notasCriterios: { pontualidade: 4, limpezaOrganizacao: 5, qualidadeExecucao: 5, cordialidade: 4 },
        comentario: "Serviço perfeito, recomendo.",
        dataAvaliacao: "2026-11-16",
        publicada: true,
      },
    ];

    const rep = calcularReputacaoPrestador("tec-carlos", "Carlos Eletricista", avaliacoes);
    expect(rep.totalAvaliacoes).toBe(2);
    expect(rep.mediaGeral).toBe(4.5);
    expect(rep.mediasDetalhadas.limpeza).toBe(5.0);
    expect(rep.taxaRecomendacaoPct).toBe(100);
    expect(rep.nivelSelo).toBe("Ouro");
  });

  it("3. deve gerar orçamento express com composição SINAPI-MT e link público de aceite", () => {
    const orc = gerarOrcamentoExpress({
      clienteNome: "Mariana Souza",
      clienteTelefone: "(65) 90000-0001",
      bairro: "Jardim Tarumã",
      itens: [
        {
          descricao: "Substituição de Torneira Monocomando",
          codigoSinapiMt: "SINAPI-86906",
          quantidade: 2,
          unidade: "UN",
          valorUnitarioCentavos: 8500,
        },
      ],
      bdiPct: 20, // 20% BDI
    });

    expect(orc.id).toMatch(/^ORC-/);
    // 8500 * 1.2 = 10200 unitario * 2 = 20400 subtotal
    expect(orc.subtotalServicosCentavos).toBe(20400);
    expect(orc.taxaDeslocamentoCentavos).toBe(0); // Bairro central
    expect(orc.totalGeralCentavos).toBe(20400);
    expect(orc.mensagemFormatadaWhatsApp).toContain("SINAPI-86906");
    expect(orc.mensagemFormatadaWhatsApp).toContain("https://casanova.kytto.com.br/resolve/aceite-orcamento");
  });

  it("4. deve otimizar roteirização de múltiplos atendimentos em Tangará da Serra MT economizando quilometragem", () => {
    const paradas: PontoParadaResolve[] = [
      {
        protocoloOrdem: "RES-2026-001",
        clienteNome: "Cliente Morumbi",
        endereco: "Rua 26, Jardim Morumbi",
        bairro: "Jardim Morumbi",
        lat: COORDENADAS_TANGARA["jardim morumbi"]!.lat,
        lon: COORDENADAS_TANGARA["jardim morumbi"]!.lon,
        turno: "manha",
        tempoEstimadoMinutos: 45,
      },
      {
        protocoloOrdem: "RES-2026-002",
        clienteNome: "Cliente Tarumã",
        endereco: "Av. Brasil, Jardim Tarumã",
        bairro: "Jardim Tarumã",
        lat: COORDENADAS_TANGARA["jardim taruma"]!.lat,
        lon: COORDENADAS_TANGARA["jardim taruma"]!.lon,
        turno: "manha",
        tempoEstimadoMinutos: 30,
      },
      {
        protocoloOrdem: "RES-2026-003",
        clienteNome: "Cliente Shangri-lá",
        endereco: "Rua 19, Jardim Shangri-lá",
        bairro: "Jardim Shangri-lá",
        lat: COORDENADAS_TANGARA["jardim shangri-la"]!.lat,
        lon: COORDENADAS_TANGARA["jardim shangri-la"]!.lon,
        turno: "manha",
        tempoEstimadoMinutos: 40,
      },
    ];

    const rota = otimizarRotaTecnico({
      tecnicoId: "tec-joao",
      tecnicoNome: "João Encanador",
      data: "2026-11-23",
      paradas,
    });

    expect(rota.totalParadas).toBe(3);
    expect(rota.ordemParadas).toHaveLength(3);
    expect(rota.distanciaTotalKmEstimada).toBeGreaterThan(0);
    expect(rota.ordemParadas[0]!.horarioPrevistoChegada).toMatch(/^[0-9]{2}:[0-9]{2}$/);
    expect(rota.ordemParadas[0]!.sequencia).toBe(1);
  });

  it("5. deve gerar diagnóstico preventivo preditivo baseado no clima de MT e idade do imóvel", () => {
    const diag = gerarDiagnosticoPreditivo({
      imovelId: "IMO-TG-994",
      tipoImovel: "sobrado",
      idadeAnos: 8,
      mesAtual: 10, // Novembro (início de chuvas fortes)
    });

    expect(diag.climaEstacaoAtual).toBe("chuvas_intensas_verao");
    const alertaCalha = diag.alertas.find((a) => a.categoria === "telhado_calhas");
    expect(alertaCalha).toBeDefined();
    expect(alertaCalha?.nivelRisco).toBe("critico");
    expect(diag.indiceSaudePredialPct).toBeLessThan(100);
    expect(diag.economiaPreventivaVsCorretivaPct).toBe(68);
  });

  it("6. deve validar checklist diário veicular da frota antes de liberar para rota", () => {
    const viatura: ViaturaFrotaResolve = {
      id: "VIA-01",
      placa: "RRN-4E21",
      modelo: "Fiat Strada Endurance 1.4",
      ano: 2024,
      tecnicoResponsavelId: "tec-1",
      kmAtual: 28400,
      nivelCombustivelPct: 80,
      mediaConsumoKmL: 12.5,
      statusManutencao: "em_dia",
      checklistDiarioRealizado: false,
    };

    const res = registrarChecklistViatura({
      viatura,
      tecnicoId: "tec-1",
      kmInicial: 28410,
      itens: {
        pressaoPneus: true,
        nivelOleoFreio: true,
        aguaRadiador: true,
        luzesFaroisSetas: true,
        estepeMacacoChave: true,
        limpezaExternaInterna: true,
      },
    });

    expect(res.checklist.aprovadoParaRodar).toBe(true);
    expect(res.viaturaAtualizada.kmAtual).toBe(28410);
    expect(res.viaturaAtualizada.checklistDiarioRealizado).toBe(true);
  });

  it("7. deve conter planos recorrentes catalogados com carência e coberturas", () => {
    expect(PLANOS_CATALOGO_RESOLVE.length).toBeGreaterThanOrEqual(3);
    const planoRes = PLANOS_CATALOGO_RESOLVE.find((p) => p.tipo === "residencial_total");
    expect(planoRes).toBeDefined();
    expect(planoRes?.mensalidadeCentavos).toBe(14990);
    expect(planoRes?.descontoServicosAvulsosPct).toBe(25);
  });

  it("8. deve calcular split automático de comissões e gerar repasse Pix para técnico parceiro", () => {
    const rep = calcularRepasseTecnico({
      protocoloOrdem: "RES-2026-000450",
      tecnicoId: "tec-marcos",
      tecnicoNome: "Marcos Pintor",
      chavePix: "marcos.pintor@gmail.com",
      tipoChavePix: "email",
      vinculoTecnico: "parceiro_pj", // 80% do valor da mão de obra
      valorTotalCentavos: 100000, // R$ 1.000,00
      custoPecasMateriaisCentavos: 20000, // R$ 200,00 em tintas
    });

    // Base: 1000 - 200 = 800. 80% de 800 = 640 (64000 centavos)
    expect(rep.baseCalculoComissaoCentavos).toBe(80000);
    expect(rep.percentualRepassePct).toBe(80);
    expect(rep.valorRepasseLiquidoCentavos).toBe(64000);
    expect(rep.taxaPlataformaCentavos).toBe(16000);
    expect(rep.comprovanteLiquidacaoEmv).toContain("br.gov.bcb.pix");
    expect(rep.status).toBe("liquidado_pix");
  });

  it("9. deve emitir NFS-e padrão ABRASF Tangará da Serra MT com alíquota de 3%", () => {
    const nfse = emitirNfseResolve({
      numeroRps: 104,
      tomadorNome: "Condomínio Residencial Tangará",
      tomadorCpfCnpj: "04.888.777/0001-22",
      endereco: "Av. Tancredo Neves, 1200",
      bairro: "Centro",
      servicosExecutados: "Manutenção do barrilete e bombas de recalque",
      valorServicosCentavos: 150000, // R$ 1.500,00
      deducaoMateriaisCentavos: 30000, // R$ 300,00 de canos PVC
    });

    // Base: 1500 - 300 = 1200. Alíquota 3% = 36 (3600 centavos)
    expect(nfse.servico.baseCalculoIssCentavos).toBe(120000);
    expect(nfse.servico.aliquotaIssPct).toBe(3.0);
    expect(nfse.servico.valorIssCentavos).toBe(3600);
    expect(nfse.prestador.municipioIbge).toBe("5107958");
    expect(nfse.xmlRpsGerado).toContain("<ItemListaServico>07.02</ItemListaServico>");
    expect(nfse.codigoVerificacaoAutenticidade).toHaveLength(8);
  });

  it("10. deve consolidar DRE operacional com cálculo de EBITDA e margem de contribuição", () => {
    const dre = consolidarDreResolve({
      ordensConcluidas: [
        { valorTotalCentavos: 50000, valorRepasseCentavos: 35000, custoMateriaisCentavos: 5000 },
        { valorTotalCentavos: 80000, valorRepasseCentavos: 56000, custoMateriaisCentavos: 10000 },
      ],
      receitaPlanosCentavos: 20000,
      despesasFrotaCentavos: 6000,
    });

    // Receita Bruta: 130.000. Deduções ISS (3%): 3.900. Receita Liq: 130000 + 20000 - 3900 = 146.100.
    expect(dre.receitaBrutaServicosCentavos).toBe(130000);
    expect(dre.lucroBrutoCentavos).toBeGreaterThan(0);
    expect(dre.ebitdaOperacionalCentavos).toBeGreaterThan(0);
    expect(dre.metas.totalOrdensExecutadas).toBe(2);
    expect(dre.metas.ticketMedioCentavos).toBe(65000); // 130000 / 2 = 65000
  });

  it("11. deve converter laudo de vistoria de locação imobiliária em chamado oficial Resolve", () => {
    const chamado = converterVistoriaEmChamadoResolve({
      contratoLocacaoId: "LOC-2026-9912",
      imovelCodigo: "AP-402",
      locatarioNome: "Ana Carolina Meireles",
      locatarioTelefone: "(65) 90000-0001",
      endereco: "Rua 7, Edifício Alvorada, Apto 402",
      bairro: "Centro",
      itensAvariados: [
        {
          comodo: "Banheiro Social",
          item: "Torneira da Pia",
          descricaoAvaria: "Gotejamento persistente e vedação rompida",
          responsavelReparo: "locatario",
          categoriaServico: "hidraulica",
          precoEstimadoCentavos: 8000,
        },
        {
          comodo: "Quarto Casal",
          item: "Interruptor Paralelo",
          descricaoAvaria: "Tecla quebrada sem acionamento",
          responsavelReparo: "locatario",
          categoriaServico: "eletrica",
          precoEstimadoCentavos: 4500,
        },
      ],
    });

    expect(chamado.protocoloOrdem).toMatch(/^RES-LOC-AP-402-/);
    expect(chamado.itensServico).toHaveLength(2);
    expect(chamado.valorTotalCentavos).toBe(12500); // 8000 + 4500
    expect(chamado.origem).toBe("vistoria_locacao_imobiliaria");
  });
});

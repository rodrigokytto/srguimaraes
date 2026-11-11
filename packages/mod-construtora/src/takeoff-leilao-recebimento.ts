import { createHash } from "node:crypto";

export interface ItemQuantitativoTakeoff {
  codigoSinapiMt: string;
  ncm: string;
  descricaoTecnica: string;
  etapaObra: "FUNDACAO" | "ESTRUTURA" | "ALVENARIA" | "INSTALACOES" | "ACABAMENTO";
  unidade: string;
  quantidadeProjetoLiquida: number;
  perdaTecnicaTcpoPercentual: number;
  quantidadeFinalCompra: number;
  custoUnitarioSinapiCentavos: number;
  subtotalEstimadoCentavos: number;
  normaAbnt: string;
}

export interface ProjetoTakeoffEngenharia {
  id: string;
  nomeArquivo: string;
  formato: "IFC" | "DWG" | "RVT" | "PDF";
  tamanhoMb: number;
  obraDestino: string;
  areaConstruidaM2: number;
  engenheiroResponsavel: string;
  artRrtNumero: string;
  modeloIaUtilizado: string;
  precisaoExtracaoPercentual: number;
  totalEstimadoSinapiCentavos: number;
  processadoEm: string;
  hashIntegridadeArquivo: string;
  itensExtraidos: ItemQuantitativoTakeoff[];
}

export interface RodadaLanceLeilao {
  numeroRodada: number;
  horario: string;
  fornecedor: string;
  cnpj: string;
  canal: "REGIONAL_MT" | "MARKETPLACE_NACIONAL" | "DISTRIBUIDOR_DIRETO";
  valorLanceCentavos: number;
  prazoEntregaDiasUteis: number;
  argumentoIaContraproposta: string;
  statusLance: "LIDER_ATUAL" | "SUPERADO" | "CONTRA_OFERTA_IA";
}

export interface SessaoLeilaoReverso {
  id: string;
  tituloLote: string;
  obraDestino: string;
  orcamentoReferenciaSinapiCentavos: number;
  melhorPropostaInicialCentavos: number;
  lanceVencedorFinalCentavos: number;
  economiaTotalCentavos: number;
  economiaPercentual: number;
  fornecedorVencedor: string;
  cnpjVencedor: string;
  scoreVencedor: number;
  statusLeilao: "CONCLUIDO_ADJUDICADO" | "EM_DISPUTA_TEMPO_REAL";
  rodadasNegociacao: RodadaLanceLeilao[];
  ataJulgamentoHashSha256: string;
}

export interface ItemConferenciaCega {
  sku: string;
  descricao: string;
  unidade: string;
  qtdOrdemCompra: number;
  qtdNotaFiscal: number;
  qtdContadaCanteiro: number;
  loteFabricacao: string;
  conformidadeAbnt: boolean;
}

export interface RecebimentoFisicoCanteiro {
  id: string;
  ordemCompraId: string;
  chaveNfe44: string;
  fornecedor: string;
  cnpjFornecedor: string;
  obraDestino: string;
  responsavelConferencia: string;
  dataHoraRecebimento: string;
  coordenadasGpsCanteiro: string;
  statusThreeWayMatch: "CONFERIDO_100_PORCENTO" | "DIVERGENCIA_DETECTADA" | "AGUARDANDO_DESCARGA";
  itensConferidos: ItemConferenciaCega[];
  liberacaoFinanceiraPixAutorizada: boolean;
  valorLiquidoLiberadoCentavos: number;
  retencaoTecnica5PorcentoCentavos: number;
  comprovanteRecebimentoHash: string;
}

export const PROJETOS_TAKEOFF_PADRAO: ProjetoTakeoffEngenharia[] = [
  {
    id: "TAKEOFF-BIM-2026-01",
    nomeArquivo: "PRANCHA_ESTRUTURAL_RES_TARUMA_CASA12_REV04.ifc",
    formato: "IFC",
    tamanhoMb: 214.8,
    obraDestino: "Residencial Tarumã - Casa 12 (Tangará da Serra / MT)",
    areaConstruidaM2: 185.0,
    engenheiroResponsavel: "Eng. Civil Marcos Vinícius Almeida · CREA-MT 48.912/D",
    artRrtNumero: "ART-MT-2026094812",
    modeloIaUtilizado: "Google Gemini 2.5 Pro (2M Context) + Qwen 2.5 Coder 32B",
    precisaoExtracaoPercentual: 99.1,
    totalEstimadoSinapiCentavos: 4289500,
    processadoEm: "2026-11-10T14:20:00Z",
    hashIntegridadeArquivo: createHash("sha256")
      .update("PRANCHA_ESTRUTURAL_RES_TARUMA_CASA12_REV04.ifc-214.8MB")
      .digest("hex"),
    itensExtraidos: [
      {
        codigoSinapiMt: "00001379",
        ncm: "2523.29.10",
        descricaoTecnica: "Cimento Portland Composto CP II-E-32 50kg (Saco)",
        etapaObra: "ESTRUTURA",
        unidade: "saco",
        quantidadeProjetoLiquida: 140,
        perdaTecnicaTcpoPercentual: 5.0,
        quantidadeFinalCompra: 147,
        custoUnitarioSinapiCentavos: 4250,
        subtotalEstimadoCentavos: 624750,
        normaAbnt: "ABNT NBR 16697",
      },
      {
        codigoSinapiMt: "00000034",
        ncm: "7214.20.00",
        descricaoTecnica: 'Aço CA-50 10,0 mm (3/8") Vergalhão Nervurado Barra 12m',
        etapaObra: "ESTRUTURA",
        unidade: "barra",
        quantidadeProjetoLiquida: 90,
        perdaTecnicaTcpoPercentual: 10.0,
        quantidadeFinalCompra: 99,
        custoUnitarioSinapiCentavos: 7200,
        subtotalEstimadoCentavos: 712800,
        normaAbnt: "ABNT NBR 7480",
      },
      {
        codigoSinapiMt: "00001524",
        ncm: "6810.99.00",
        descricaoTecnica: "Concreto Usinado Bombeável FCK 30 MPa Brita 0/1 Slump 12+-2",
        etapaObra: "FUNDACAO",
        unidade: "m3",
        quantidadeProjetoLiquida: 28,
        perdaTecnicaTcpoPercentual: 5.0,
        quantidadeFinalCompra: 30,
        custoUnitarioSinapiCentavos: 54000,
        subtotalEstimadoCentavos: 1620000,
        normaAbnt: "ABNT NBR 8953 / NBR 12655",
      },
      {
        codigoSinapiMt: "00007258",
        ncm: "6907.21.00",
        descricaoTecnica: "Porcelanato Esmaltado Retificado Acetinado 84x84cm Piso Interno",
        etapaObra: "ACABAMENTO",
        unidade: "m2",
        quantidadeProjetoLiquida: 135,
        perdaTecnicaTcpoPercentual: 8.0,
        quantidadeFinalCompra: 146,
        custoUnitarioSinapiCentavos: 9123,
        subtotalEstimadoCentavos: 1331950,
        normaAbnt: "ABNT NBR ISO 13006",
      },
    ],
  },
  {
    id: "TAKEOFF-CAD-2026-02",
    nomeArquivo: "PROJETO_HIDROSSANITARIO_JARDIM_SP_LOTE08.dwg",
    formato: "DWG",
    tamanhoMb: 118.4,
    obraDestino: "Jardim São Paulo - Lote 08 (Tangará da Serra / MT)",
    areaConstruidaM2: 142.0,
    engenheiroResponsavel: "Eng. Civil Fernanda Siqueira · CREA-MT 52.104/D",
    artRrtNumero: "ART-MT-2026095108",
    modeloIaUtilizado: "Google Gemini 2.5 Flash (1M Context) + DeepSeek-R1",
    precisaoExtracaoPercentual: 98.4,
    totalEstimadoSinapiCentavos: 846200,
    processadoEm: "2026-11-10T15:10:00Z",
    hashIntegridadeArquivo: createHash("sha256")
      .update("PROJETO_HIDROSSANITARIO_JARDIM_SP_LOTE08.dwg-118.4MB")
      .digest("hex"),
    itensExtraidos: [
      {
        codigoSinapiMt: "00009836",
        ncm: "3917.23.00",
        descricaoTecnica: 'Tubo PVC Rígido Soldável Marrom Água Fria DN 25mm (3/4") Barra 6m',
        etapaObra: "INSTALACOES",
        unidade: "barra",
        quantidadeProjetoLiquida: 42,
        perdaTecnicaTcpoPercentual: 5.0,
        quantidadeFinalCompra: 45,
        custoUnitarioSinapiCentavos: 3480,
        subtotalEstimadoCentavos: 156600,
        normaAbnt: "ABNT NBR 5648",
      },
      {
        codigoSinapiMt: "00009868",
        ncm: "3917.23.00",
        descricaoTecnica: 'Tubo PVC Série Normal Esgoto Predial Branco DN 100mm (4") Barra 6m',
        etapaObra: "INSTALACOES",
        unidade: "barra",
        quantidadeProjetoLiquida: 28,
        perdaTecnicaTcpoPercentual: 5.0,
        quantidadeFinalCompra: 30,
        custoUnitarioSinapiCentavos: 7920,
        subtotalEstimadoCentavos: 237600,
        normaAbnt: "ABNT NBR 5688",
      },
      {
        codigoSinapiMt: "00001042",
        ncm: "8544.49.00",
        descricaoTecnica: "Cabo de Cobre Flexível Isolado 750V 2,5mm² Antichama Rolo 100m",
        etapaObra: "INSTALACOES",
        unidade: "rolo",
        quantidadeProjetoLiquida: 18,
        perdaTecnicaTcpoPercentual: 5.0,
        quantidadeFinalCompra: 20,
        custoUnitarioSinapiCentavos: 22600,
        subtotalEstimadoCentavos: 452000,
        normaAbnt: "ABNT NBR NM 247-3",
      },
    ],
  },
];

export const SESSOES_LEILAO_REVERSO_PADRAO: SessaoLeilaoReverso[] = [
  {
    id: "LEILAO-NC-2026-0041",
    tituloLote: "Lote Estrutural #41: 60 sc Cimento CP II Votoran + 40 br Aço CA-50 Gerdau",
    obraDestino: "Residencial Tarumã - Casa 12",
    orcamentoReferenciaSinapiCentavos: 604500,
    melhorPropostaInicialCentavos: 558000,
    lanceVencedorFinalCentavos: 509000,
    economiaTotalCentavos: 95500,
    economiaPercentual: 15.8,
    fornecedorVencedor: "Distribuidora Regional Tangará de Materiais Ltda",
    cnpjVencedor: "09.432.111/0001-55",
    scoreVencedor: 98.4,
    statusLeilao: "CONCLUIDO_ADJUDICADO",
    rodadasNegociacao: [
      {
        numeroRodada: 1,
        horario: "09:15:10",
        fornecedor: "Mercado Livre Oficial (Distribuidor Votoran MT)",
        cnpj: "03.007.331/0001-41",
        canal: "MARKETPLACE_NACIONAL",
        valorLanceCentavos: 558000,
        prazoEntregaDiasUteis: 3,
        argumentoIaContraproposta: "Lance de abertura registrado. Frete CIF incluso via transportadora parceira.",
        statusLance: "SUPERADO",
      },
      {
        numeroRodada: 2,
        horario: "09:18:45",
        fornecedor: "Hiperliga Atacado da Construção",
        cnpj: "14.882.901/0001-72",
        canal: "DISTRIBUIDOR_DIRETO",
        valorLanceCentavos: 534000,
        prazoEntregaDiasUteis: 4,
        argumentoIaContraproposta:
          "Agente IA (DeepSeek-R1) notificou distribuidores locais sobre oferta de R$ 5.340,00 para estimular cobertura regional com entrega em 24h.",
        statusLance: "SUPERADO",
      },
      {
        numeroRodada: 3,
        horario: "09:22:30",
        fornecedor: "Distribuidora Regional Tangará de Materiais Ltda",
        cnpj: "09.432.111/0001-55",
        canal: "REGIONAL_MT",
        valorLanceCentavos: 509000,
        prazoEntregaDiasUteis: 1,
        argumentoIaContraproposta:
          "Proposta final com pagamento à vista via PIX EMV imediato após conferência física no canteiro. Isenção total de DIFAL (operação interna MT) e frete próprio CIF em 24h.",
        statusLance: "LIDER_ATUAL",
      },
    ],
    ataJulgamentoHashSha256: createHash("sha256").update("LEILAO-NC-2026-0041-509000-09.432.111/0001-55").digest("hex"),
  },
];

export const RECEBIMENTOS_CANTEIRO_PADRAO: RecebimentoFisicoCanteiro[] = [
  {
    id: "REC-TGA-2026-0812",
    ordemCompraId: "OC-2026-8812",
    chaveNfe44: "51261109432111000155550010000442191984210350",
    fornecedor: "Distribuidora Regional Tangará de Materiais Ltda",
    cnpjFornecedor: "09.432.111/0001-55",
    obraDestino: "Residencial Tarumã - Casa 12 (Tangará da Serra / MT)",
    responsavelConferencia: "Mestre de Obras José Carlos ('Mestre Zé') · Matrícula NC-042",
    dataHoraRecebimento: "2026-11-10T15:45:00Z",
    coordenadasGpsCanteiro: "-14.6229, -57.4933 (Tangará da Serra / MT)",
    statusThreeWayMatch: "CONFERIDO_100_PORCENTO",
    itensConferidos: [
      {
        sku: "CIM-CP2-50",
        descricao: "Cimento Portland CP II-E-32 50kg Votoran (NBR 16697)",
        unidade: "saco",
        qtdOrdemCompra: 60,
        qtdNotaFiscal: 60,
        qtdContadaCanteiro: 60,
        loteFabricacao: "LOTE-VOT-202611A",
        conformidadeAbnt: true,
      },
      {
        sku: "ACO-CA50-10",
        descricao: 'Aço CA-50 10mm (3/8") Barra 12m Gerdau (ABNT NBR 7480)',
        unidade: "barra",
        qtdOrdemCompra: 40,
        qtdNotaFiscal: 40,
        qtdContadaCanteiro: 40,
        loteFabricacao: "LOTE-GER-88412MT",
        conformidadeAbnt: true,
      },
    ],
    liberacaoFinanceiraPixAutorizada: true,
    valorLiquidoLiberadoCentavos: 509000,
    retencaoTecnica5PorcentoCentavos: 0,
    comprovanteRecebimentoHash: createHash("sha256")
      .update("REC-TGA-2026-0812-OC-2026-8812-CONFERIDO_100_PORCENTO")
      .digest("hex"),
  },
];

export function executarTakeoffProjetoEngenharia(input: {
  projetoId?: string;
  fatorEscalaArea?: number;
}): ProjetoTakeoffEngenharia {
  const base = PROJETOS_TAKEOFF_PADRAO.find((p) => p.id === input.projetoId) ?? PROJETOS_TAKEOFF_PADRAO[0];
  if (!base) throw new Error("Nenhum projeto de takeoff configurado.");
  const escala = input.fatorEscalaArea && input.fatorEscalaArea > 0 ? input.fatorEscalaArea : 1;

  if (escala === 1) {
    return base;
  }

  const itensEscalados = base.itensExtraidos.map((item) => {
    const qtdLiquida = Math.ceil(item.quantidadeProjetoLiquida * escala);
    const qtdFinal = Math.ceil(qtdLiquida * (1 + item.perdaTecnicaTcpoPercentual / 100));
    const subtotal = qtdFinal * item.custoUnitarioSinapiCentavos;
    return {
      ...item,
      quantidadeProjetoLiquida: qtdLiquida,
      quantidadeFinalCompra: qtdFinal,
      subtotalEstimadoCentavos: subtotal,
    };
  });

  const totalCentavos = itensEscalados.reduce((acc, i) => acc + i.subtotalEstimadoCentavos, 0);

  return {
    ...base,
    areaConstruidaM2: Math.round(base.areaConstruidaM2 * escala * 10) / 10,
    totalEstimadoSinapiCentavos: totalCentavos,
    itensExtraidos: itensEscalados,
  };
}

export function simularNovaRodadaLeilaoReverso(input: {
  leilaoId: string;
  descontoAdicionalPercentual?: number;
}): SessaoLeilaoReverso {
  const base = SESSOES_LEILAO_REVERSO_PADRAO.find((l) => l.id === input.leilaoId) ?? SESSOES_LEILAO_REVERSO_PADRAO[0];
  if (!base) throw new Error("Nenhuma sessao de leilao reverso configurada.");

  const percentual = Math.min(Math.max(input.descontoAdicionalPercentual ?? 2.5, 0.5), 10);
  const novoLanceVencedor = Math.round(base.lanceVencedorFinalCentavos * (1 - percentual / 100));
  const novaEconomiaTotal = base.orcamentoReferenciaSinapiCentavos - novoLanceVencedor;
  const novaEconomiaPct = Math.round((novaEconomiaTotal / base.orcamentoReferenciaSinapiCentavos) * 1000) / 10;

  const novaRodada: RodadaLanceLeilao = {
    numeroRodada: base.rodadasNegociacao.length + 1,
    horario: "09:26:00",
    fornecedor: base.fornecedorVencedor,
    cnpj: base.cnpjVencedor,
    canal: "REGIONAL_MT",
    valorLanceCentavos: novoLanceVencedor,
    prazoEntregaDiasUteis: 1,
    argumentoIaContraproposta: `Rodada extra negociada pelo Agente IA (DeepSeek-R1): desconto adicional de ${percentual.toFixed(1)}% concedido mediante liquidação PIX instantânea no ato da conferência física.`,
    statusLance: "LIDER_ATUAL",
  };

  const rodadasAnteriores = base.rodadasNegociacao.map((r) => ({
    ...r,
    statusLance: "SUPERADO" as const,
  }));

  return {
    ...base,
    lanceVencedorFinalCentavos: novoLanceVencedor,
    economiaTotalCentavos: novaEconomiaTotal,
    economiaPercentual: novaEconomiaPct,
    rodadasNegociacao: [...rodadasAnteriores, novaRodada],
    ataJulgamentoHashSha256: createHash("sha256")
      .update(`${base.id}-${novoLanceVencedor}-${novaRodada.numeroRodada}`)
      .digest("hex"),
  };
}

export function validarConferenciaCegaThreeWayMatch(input: {
  ordemCompraId: string;
  chaveNfe44: string;
  itens: Array<{
    sku: string;
    qtdOrdemCompra: number;
    qtdNotaFiscal: number;
    qtdContadaCanteiro: number;
  }>;
  valorTotalCentavos: number;
}): {
  aprovadoThreeWayMatch: boolean;
  statusThreeWayMatch: "CONFERIDO_100_PORCENTO" | "DIVERGENCIA_DETECTADA";
  liberacaoFinanceiraPixAutorizada: boolean;
  divergencias: string[];
  comprovanteHash: string;
} {
  const divergencias: string[] = [];

  if (input.chaveNfe44.replace(/\D/g, "").length !== 44) {
    divergencias.push("Chave de acesso NF-e inválida (deve conter 44 dígitos numéricos).");
  }

  for (const item of input.itens) {
    if (item.qtdOrdemCompra !== item.qtdNotaFiscal) {
      divergencias.push(
        `SKU ${item.sku}: Quantidade na NF-e (${item.qtdNotaFiscal}) diverge da Ordem de Compra (${item.qtdOrdemCompra}).`,
      );
    }
    if (item.qtdContadaCanteiro !== item.qtdOrdemCompra) {
      divergencias.push(
        `SKU ${item.sku}: Contagem física cega no canteiro (${item.qtdContadaCanteiro}) diverge da Ordem de Compra (${item.qtdOrdemCompra}).`,
      );
    }
  }

  const aprovado = divergencias.length === 0;
  const status = aprovado ? "CONFERIDO_100_PORCENTO" : "DIVERGENCIA_DETECTADA";

  return {
    aprovadoThreeWayMatch: aprovado,
    statusThreeWayMatch: status,
    liberacaoFinanceiraPixAutorizada: aprovado,
    divergencias,
    comprovanteHash: createHash("sha256")
      .update(`${input.ordemCompraId}-${input.chaveNfe44}-${status}-${input.valorTotalCentavos}`)
      .digest("hex"),
  };
}

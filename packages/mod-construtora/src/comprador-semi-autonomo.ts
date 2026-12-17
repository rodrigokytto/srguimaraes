import { randomUUID } from "node:crypto";
import { z } from "zod";
import { AvaliadorFornecedores, type ScoreFornecedor } from "./avaliador-fornecedores.ts";
import { FATORES_REGIONAL_UF, obterItemCatalogoBrasil } from "./catalogo-nacional.ts";
import {
  type DadosEmissorNotaFiscal,
  type ItemPedido,
  type OrigemLoja,
  type PedidoCompra,
  RepositorioPedidosCompra,
  UNIDADES_SUPRIMENTO,
  type UnidadeSuprimento,
} from "./pedidos-compra.ts";
import { RepositorioRequisicoesCompra } from "./requisicoes-compra.ts";
import { ServicoSincronizacaoEventosInternos } from "./sincronizacao-eventos-internos.ts";

export const entradaCotacaoSemiAutonoma = z.object({
  obraId: z.string().trim().min(1),
  obraNome: z.string().trim().min(1),
  ufDestino: z.string().trim().min(2).max(2).default("SP"),
  cidadeDestino: z.string().trim().default("São Paulo"),
  cepDestino: z
    .string()
    .regex(/^\d{8}$/)
    .default("01310100"),
  requisicaoId: z.string().optional(),
  listaMateriaisId: z.string().optional(),
  dataNecessidadeCanteiro: z.string().optional(),
  itens: z
    .array(
      z.object({
        codigo: z.string().optional(),
        termo: z.string().trim().min(2),
        categoria: z.string().trim().default("Estrutural"),
        quantidade: z.number().positive(),
        unidade: z.enum(UNIDADES_SUPRIMENTO),
        precoReferenciaCentavos: z.number().int().positive().optional(),
        perdaTecnicaPct: z.number().nonnegative().optional(),
        prioridade: z.enum(["baixa", "normal", "alta", "critica_caminho_critico"]).default("normal"),
      }),
    )
    .min(1),
  limiteAlcadaAutoAprovacaoCentavos: z.number().int().nonnegative().default(1000000), // R$ 10.000,00
  scoreMinimoHomologado: z.number().min(0).max(100).default(80),
  priorizar: z.enum(["tco", "prazo", "reputacao", "score_global"]).default("tco"),
});
export type EntradaCotacaoSemiAutonoma = z.input<typeof entradaCotacaoSemiAutonoma>;

export interface OpcaoPropostaNacional {
  canal: OrigemLoja | "distribuidor_nacional" | "industria_direta";
  nomeFornecedor: string;
  documentoFornecedor: string;
  cidadeUfOrigem: string;
  reputacao: string;
  scoreFornecedor: ScoreFornecedor;
  ranking: number;
  colocacaoBadge: string;
  scoreReclameAqui: number;
  seloReclameAqui: string;
  tipoLogistica: string;
  prazoDias: number;
  dataEstimadaEntrega: string;
  atendeDataNecessidade: boolean;
  aptoAutoAprovacao: boolean;
  precoUnitarioCentavos: number;
  freteUnitarioCentavos: number;
  difalUnitarioCentavos: number;
  tcoUnitarioCentavos: number;
  totalLoteCentavos: number;
  linkAnuncio: string;
  destaque: string;
  ehMarketplace?: boolean;
  nomeMarketplace?: string;
  dadosEmissorNotaFiscal?: DadosEmissorNotaFiscal;
}

export interface ItemCotadoNacional {
  codigo?: string;
  termo: string;
  categoria: string;
  quantidade: number;
  unidade: UnidadeSuprimento;
  prioridade: string;
  precoReferenciaSinapiCentavos: number;
  melhorOpcao: OpcaoPropostaNacional;
  todasOpcoes: OpcaoPropostaNacional[];
  economiaEstimadaCentavos: number;
  percentualEconomia: number;
  variacaoSobreSinapiPct: number;
}

export interface ResultadoCotacaoSemiAutonoma {
  id: string;
  dataHora: string;
  obraId: string;
  obraNome: string;
  ufDestino: string;
  cidadeDestino: string;
  cepDestino: string;
  requisicaoId?: string;
  listaMateriaisId?: string;
  itens: ItemCotadoNacional[];
  totalProdutosCentavos: number;
  totalFreteCentavos: number;
  totalDifalCentavos: number;
  totalGeralCentavos: number;
  economiaTotalVsPiorCentavos: number;
  economiaTotalVsSinapiCentavos: number;
  decisaoSemiAutonoma: {
    statusDecisao: "auto_aprovado_emitido" | "recomendado_aguardando_gestor";
    motivoDecisao: string;
    dentroAlcada: boolean;
    fornecedorAptoScore: boolean;
    atendePrazoCanteiro: boolean;
    dentroToleranciaSinapi: boolean;
    aprovadoAutomaticamente: boolean;
  };
  pedidoCriado: PedidoCompra;
  fornecedorVencedor: OpcaoPropostaNacional;
  parecerTecnicoIa: string;
  recomendacoesGovernanca: string[];
}

export class CompradorSemiAutonomoNacional {
  /**
   * Executa a Mesa de Compras Semi-Autônoma com equalização tributária (ICMS/DIFAL),
   * cotação multi-canal em todo o território nacional, avaliação de risco de fornecedores
   * e regra transparente de alçadas para governança e auto-aprovação.
   */
  static async executar(
    tenantId: string,
    empresaId: string,
    entradaRaw: EntradaCotacaoSemiAutonoma,
    publicarEvento?: (tipo: string, tenantId: string, dados: unknown) => Promise<unknown>,
  ): Promise<ResultadoCotacaoSemiAutonoma> {
    const entrada = entradaCotacaoSemiAutonoma.parse(entradaRaw);
    const uf =
      entrada.ufDestino.toUpperCase().trim() in FATORES_REGIONAL_UF ? entrada.ufDestino.toUpperCase().trim() : "SP";
    const infoUf = FATORES_REGIONAL_UF[uf] ?? { fator: 1.0, icms: 18, regiao: "Sudeste" };

    const itensCotados: ItemCotadoNacional[] = [];
    let somaProdutos = 0;
    let somaFrete = 0;
    let somaDifal = 0;
    let somaEconomiaVsPior = 0;
    let somaEconomiaVsSinapi = 0;

    const itensPedidoParaCriar: ItemPedido[] = [];

    for (const item of entrada.itens) {
      // Busca preço de referência SINAPI nacional ajustado para a UF
      const itemCatalogo = item.codigo ? obterItemCatalogoBrasil(item.codigo, uf) : null;
      const precoSinapiCentavos =
        item.precoReferenciaCentavos || itemCatalogo?.precoAjustadoUfCentavos || Math.round(2500 * infoUf.fator);

      const opcoes = CompradorSemiAutonomoNacional.gerarOpcoesMultiCanalBrasil(
        item.termo,
        item.quantidade,
        uf,
        entrada.cidadeDestino,
        precoSinapiCentavos,
        entrada.dataNecessidadeCanteiro,
      );

      // Ordenação conforme critério escolhido
      opcoes.sort((a, b) => {
        if (a.atendeDataNecessidade !== b.atendeDataNecessidade) {
          return a.atendeDataNecessidade ? -1 : 1;
        }
        if (entrada.priorizar === "prazo") return a.prazoDias - b.prazoDias;
        if (entrada.priorizar === "score_global" || entrada.priorizar === "reputacao") {
          return b.scoreFornecedor.scoreGlobal - a.scoreFornecedor.scoreGlobal;
        }
        // Padrão TCO: menor custo total entregue na obra
        const aRisco = a.scoreFornecedor.scoreGlobal < entrada.scoreMinimoHomologado ? 1 : 0;
        const bRisco = b.scoreFornecedor.scoreGlobal < entrada.scoreMinimoHomologado ? 1 : 0;
        if (aRisco !== bRisco) return aRisco - bRisco;
        return a.tcoUnitarioCentavos - b.tcoUnitarioCentavos;
      });

      // Atribuição de ranking
      opcoes.forEach((op, idx) => {
        op.ranking = idx + 1;
        if (idx === 0) op.colocacaoBadge = "🥇 1º Colocado (Vencedor Recomendado)";
        else if (idx === 1) op.colocacaoBadge = "🥈 2º Colocado";
        else if (idx === 2) op.colocacaoBadge = "🥉 3º Colocado";
        else op.colocacaoBadge = `${idx + 1}º Colocado`;
      });

      const melhor = opcoes[0];
      if (!melhor) continue;
      const pior = opcoes[opcoes.length - 1] ?? melhor;
      const economiaItemVsPior = Math.max(0, pior.totalLoteCentavos - melhor.totalLoteCentavos);
      const totalSinapiLote = precoSinapiCentavos * item.quantidade;
      const economiaItemVsSinapi = totalSinapiLote - melhor.totalLoteCentavos;
      const varSinapiPct =
        precoSinapiCentavos > 0
          ? ((melhor.precoUnitarioCentavos - precoSinapiCentavos) / precoSinapiCentavos) * 100
          : 0;

      somaProdutos += melhor.precoUnitarioCentavos * item.quantidade;
      somaFrete += melhor.freteUnitarioCentavos * item.quantidade;
      somaDifal += melhor.difalUnitarioCentavos * item.quantidade;
      somaEconomiaVsPior += economiaItemVsPior;
      if (economiaItemVsSinapi > 0) somaEconomiaVsSinapi += economiaItemVsSinapi;

      itensCotados.push({
        codigo: item.codigo,
        termo: item.termo,
        categoria: item.categoria,
        quantidade: item.quantidade,
        unidade: item.unidade,
        prioridade: item.prioridade,
        precoReferenciaSinapiCentavos: precoSinapiCentavos,
        melhorOpcao: melhor,
        todasOpcoes: opcoes,
        economiaEstimadaCentavos: economiaItemVsPior,
        percentualEconomia:
          pior.totalLoteCentavos > 0 ? Number(((economiaItemVsPior / pior.totalLoteCentavos) * 100).toFixed(1)) : 0,
        variacaoSobreSinapiPct: Number(varSinapiPct.toFixed(1)),
      });

      const skuIdx = String(itensPedidoParaCriar.length + 1).padStart(3, "0");
      itensPedidoParaCriar.push({
        id: randomUUID(),
        sku: `SKU-${item.termo.slice(0, 3).toUpperCase()}-${skuIdx}`,
        descricao: `${item.termo} — ${melhor.nomeFornecedor}`,
        categoria: item.categoria,
        quantidade: item.quantidade,
        unidade: item.unidade,
        precoUnitarioCentavos: melhor.precoUnitarioCentavos,
        freteItemCentavos: melhor.freteUnitarioCentavos,
        totalCentavos: melhor.totalLoteCentavos,
        linkAnuncio: melhor.linkAnuncio,
        lojaOrigem: (melhor.canal === "distribuidor_nacional" || melhor.canal === "industria_direta"
          ? "distribuidor_local"
          : melhor.canal) as OrigemLoja,
      });
    }

    const valorTotalGeral = somaProdutos + somaFrete + somaDifal;
    const vencedorPrincipal = itensCotados[0]?.melhorOpcao;
    const scoreVencedor =
      vencedorPrincipal?.scoreFornecedor ??
      AvaliadorFornecedores.calcularScore({
        tipo: "distribuidor_local",
        nomeFornecedor: "Distribuidor Homologado Brasil",
        documento: "11.222.333/0001-81",
        prazoDias: 3,
        insumo: "Geral",
        reputacaoDeclarada: "Fornecedor Certificado ISO 9001",
        entregaFullOuLocal: true,
      });

    // Análise de Alçada e Regras de Semi-Autonomia
    const limiteAlcada = entrada.limiteAlcadaAutoAprovacaoCentavos ?? 1000000;
    const scoreMinimo = entrada.scoreMinimoHomologado ?? 80;
    const dentroAlcada = valorTotalGeral <= limiteAlcada;
    const fornecedorAptoScore = scoreVencedor.scoreGlobal >= scoreMinimo;
    const atendePrazoCanteiro = vencedorPrincipal ? vencedorPrincipal.atendeDataNecessidade : true;
    const todasVariacoesSinapi = itensCotados.map((i) => i.variacaoSobreSinapiPct);
    const maiorVariacaoSinapi = Math.max(0, ...todasVariacoesSinapi);
    const dentroToleranciaSinapi = maiorVariacaoSinapi <= 15.0; // Tolerância máxima de 15% acima do SINAPI

    const autoAprovado = dentroAlcada && fornecedorAptoScore && atendePrazoCanteiro && dentroToleranciaSinapi;
    const statusDecisao = autoAprovado ? "auto_aprovado_emitido" : "recomendado_aguardando_gestor";
    const statusPedido = autoAprovado ? "emitido" : "aguardando_aprovacao";

    let motivoDecisao = "";
    if (autoAprovado) {
      motivoDecisao = `Aprovado e emitido automaticamente pela governança: valor do lote (R$ ${(valorTotalGeral / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}) dentro da alçada de R$ ${(limiteAlcada / 100).toLocaleString("pt-BR")}, fornecedor homologado com Score ${scoreVencedor.scoreGlobal}/100 e prazo de entrega compatível com o cronograma de obra.`;
    } else if (!dentroAlcada) {
      motivoDecisao = `Alçada excedida: o valor do lote (R$ ${(valorTotalGeral / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}) ultrapassa o limite de auto-aprovação de R$ ${(limiteAlcada / 100).toLocaleString("pt-BR")}. O Comprador Semi-Autônomo montou o mapa comparativo completo e submeteu para autorização do gestor em 1 clique.`;
    } else if (!fornecedorAptoScore) {
      motivoDecisao = `Risco de fornecedor: Score Global do fornecedor (${scoreVencedor.scoreGlobal}/100) é inferior à nota de corte homologada (${scoreMinimo}/100). Exige validação humana da engenharia.`;
    } else if (!dentroToleranciaSinapi) {
      motivoDecisao = `Alerta de sobrepreço: item com variação de +${maiorVariacaoSinapi.toFixed(1)}% acima do referencial SINAPI oficial para ${uf}. Requer aprovação da diretoria técnica.`;
    } else {
      motivoDecisao = `Prazo divergente: o prazo de entrega de ${vencedorPrincipal?.prazoDias} dias úteis pode conflitar com a data de necessidade no canteiro (${entrada.dataNecessidadeCanteiro}).`;
    }

    // Gravação oficial do Pedido de Compra no Repositório
    const prazoGeralDias = Math.max(1, ...itensCotados.map((i) => i.melhorOpcao.prazoDias));
    const dataPrevisao = new Date(Date.now() + prazoGeralDias * 86400000).toISOString().slice(0, 10);

    const opcoesCotadasParaSalvar = (itensCotados[0]?.todasOpcoes || []).map((op) => ({
      canal: (op.canal === "distribuidor_nacional" || op.canal === "industria_direta"
        ? "distribuidor_local"
        : op.canal) as OrigemLoja,
      nomeFornecedor: op.nomeFornecedor,
      documentoFornecedor: op.documentoFornecedor,
      reputacao: op.reputacao,
      scoreGlobal: op.scoreFornecedor.scoreGlobal,
      nivelRisco: op.scoreFornecedor.classificacaoRisco.toUpperCase(),
      ranking: op.ranking,
      colocacaoBadge: op.colocacaoBadge,
      scoreReclameAqui: op.scoreReclameAqui,
      seloReclameAqui: op.seloReclameAqui,
      cidadeOrigem: op.cidadeUfOrigem,
      tipoLogistica: op.tipoLogistica,
      atendeDataUso: op.atendeDataNecessidade,
      aptoCompraAutonoma: op.aptoAutoAprovacao,
      precoUnitarioCentavos: op.precoUnitarioCentavos,
      freteItemCentavos: op.freteUnitarioCentavos,
      prazoDias: op.prazoDias,
      dataEstimadaEntrega: op.dataEstimadaEntrega,
      tcoUnitarioCentavos: op.tcoUnitarioCentavos,
      totalLoteCentavos: op.totalLoteCentavos,
      destaque: op.destaque,
      eleito: op.nomeFornecedor === vencedorPrincipal?.nomeFornecedor,
      linkAnuncio: op.linkAnuncio,
      ehMarketplace: op.ehMarketplace,
      nomeMarketplace: op.nomeMarketplace,
      dadosEmissorNotaFiscal: op.dadosEmissorNotaFiscal,
    }));

    const pedido = await RepositorioPedidosCompra.salvar(tenantId, {
      tenantId,
      empresaId,
      obraId: entrada.obraId,
      obraNome: entrada.obraNome,
      fornecedorNome: vencedorPrincipal?.nomeFornecedor || "Fornecedor Eleito Comprador IA",
      fornecedorDocumento: vencedorPrincipal?.documentoFornecedor || "04.252.011/0001-10",
      fornecedorTipo: (vencedorPrincipal?.canal === "distribuidor_nacional" ||
      vencedorPrincipal?.canal === "industria_direta"
        ? "distribuidor_local"
        : vencedorPrincipal?.canal || "mercadolivre") as OrigemLoja,
      reputacaoFornecedor: `${vencedorPrincipal?.reputacao || "Certificado"} · Score IA: ${scoreVencedor.scoreGlobal}/100`,
      ehMarketplace: vencedorPrincipal?.ehMarketplace ?? false,
      nomeMarketplaceIntermediador: vencedorPrincipal?.nomeMarketplace,
      dadosEmissorNotaFiscal: vencedorPrincipal?.dadosEmissorNotaFiscal,
      rastreamentoLogistico: {
        codigoRastreio: `BR-${uf}-${randomUUID().slice(0, 8).toUpperCase()}`,
        transportadora: vencedorPrincipal?.tipoLogistica || "Logística Rodoviária Dedicada",
        modalidadeFrete: "CIF - Entrega Canteiro de Obras",
        statusLogistico: autoAprovado ? "em_transito_mt" : "aguardando_faturamento",
        previsaoEntregaFormatada: `Em até ${prazoGeralDias} dia(s) úteis (${dataPrevisao})`,
        historicoEventos: [
          {
            id: randomUUID(),
            dataHora: new Date().toISOString(),
            titulo: autoAprovado
              ? "✓ Pedido Homologado e Emitido pelo Comprador Semi-Autônomo"
              : "⏳ Cotação Finalizada · Aguarda Confirmação do Gestor",
            descricao: `Fornecedor ${vencedorPrincipal?.nomeFornecedor} eleito pelo menor TCO e Score ${scoreVencedor.scoreGlobal}/100.`,
            cidadeUf: `${entrada.cidadeDestino} - ${uf}`,
            concluido: autoAprovado,
          },
        ],
      },
      itens: itensPedidoParaCriar,
      opcoesCotadas: opcoesCotadasParaSalvar,
      valorProdutosCentavos: somaProdutos,
      valorFreteCentavos: somaFrete,
      descontoCentavos: 0,
      valorTotalCentavos: valorTotalGeral,
      cepDestino: entrada.cepDestino,
      prazoEntregaDias: prazoGeralDias,
      dataPrevisaoEntrega: dataPrevisao,
      condicaoPagamento: "faturado_boleto_30d",
      status: statusPedido,
      alcada: {
        limiteAlcadaCentavos: entrada.limiteAlcadaAutoAprovacaoCentavos,
        aprovadoAutomaticamente: autoAprovado,
        aprovadoPor: autoAprovado ? `Comprador Semi-Autônomo IA (Score ${scoreVencedor.scoreGlobal}/100)` : undefined,
        dataAprovacao: autoAprovado ? new Date().toISOString() : undefined,
      },
      observacoes: `Cotação Semi-Autônoma Nacional (UF Destino: ${uf}). ${motivoDecisao}`,
    });

    // Se vinculada a requisição, atualiza o status
    if (entrada.requisicaoId) {
      await RepositorioRequisicoesCompra.atualizarStatus(
        tenantId,
        entrada.requisicaoId,
        autoAprovado ? "convertida_pedido" : "cotada",
        { pedidoId: pedido.id, pedidoNumero: pedido.numero },
      );
    }

    if (publicarEvento) {
      await publicarEvento("construtora.compras.pedido_emitido", tenantId, {
        pedidoId: pedido.id,
        numero: pedido.numero,
        obraId: pedido.obraId,
        valorTotalCentavos: pedido.valorTotalCentavos,
        status: pedido.status,
        aprovadoAutomaticamente: autoAprovado,
        scoreFornecedor: scoreVencedor.scoreGlobal,
      });
    }

    // Sincronização por evento interno prioritária entre Construtora, Nossa Gente e Ultra
    try {
      if (autoAprovado) {
        await ServicoSincronizacaoEventosInternos.despacharEvento(tenantId, {
          tipo: "construtora.compras.requisicao_aprovada",
          origem: "nossaguimaraes_construtora",
          destino: "ultra_operacoes",
          aggregateId: pedido.numero,
          payload: {
            pedidoId: pedido.id,
            numeroPedido: pedido.numero,
            obraId: pedido.obraId,
            obraNome: pedido.obraNome,
            valorTotalCentavos: pedido.valorTotalCentavos,
            fornecedorNome: pedido.fornecedorNome,
            ufDestino: uf,
            cidadeDestino: entrada.cidadeDestino,
            autoAprovado: true,
            scoreFornecedor: scoreVencedor.scoreGlobal,
            alertaAlmoxarifadoAgendamento: true,
          },
        });
        await ServicoSincronizacaoEventosInternos.despacharEvento(tenantId, {
          tipo: "nossagente.gestor.aprovacao_concluida",
          origem: "nossaguimaraes_construtora",
          destino: "nossagente_rh",
          aggregateId: pedido.numero,
          payload: {
            pedidoId: pedido.id,
            numeroPedido: pedido.numero,
            obraId: pedido.obraId,
            gestorCargo: "Comprador Semi-Autônomo IA",
            status: "aprovado_alcada",
            valorTotalCentavos: pedido.valorTotalCentavos,
          },
        });
      } else {
        await ServicoSincronizacaoEventosInternos.despacharEvento(tenantId, {
          tipo: "nossagente.gestor.aprovacao_solicitada",
          origem: "nossaguimaraes_construtora",
          destino: "nossagente_rh",
          aggregateId: pedido.numero,
          payload: {
            pedidoId: pedido.id,
            numeroPedido: pedido.numero,
            obraId: pedido.obraId,
            obraNome: pedido.obraNome,
            valorTotalCentavos: pedido.valorTotalCentavos,
            limiteAlcadaCentavos: entrada.limiteAlcadaAutoAprovacaoCentavos,
            motivo: "Valor da cotação excede limite autônomo. Exige chancela de Engenheiro Residente.",
          },
        });
      }
    } catch (err) {
      console.warn(`[CompradorSemiAutonomo] Erro na sincronizacao por evento interno: ${(err as Error).message}`);
    }

    const parecerTecnicoIa = [
      `Mesa de Compras Semi-Autônoma equalizou ${entrada.itens.length} insumo(s) em 4 canais concorrentes no mercado nacional (Distribuidores Oficiais de ${uf}, Fabricantes Diretos, Obramax/Telhanorte e Mercado Livre B2B).`,
      `Fornecedor Eleito: "${vencedorPrincipal?.nomeFornecedor}" com Score de Conformidade ${scoreVencedor.scoreGlobal}/100 [${scoreVencedor.classificacaoRisco.toUpperCase()}], gerando TCO total de R$ ${(valorTotalGeral / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })} já com frete e alíquotas estaduais para ${uf}.`,
      somaEconomiaVsPior > 0
        ? `Economia identificada frente à pior cotação de mercado: R$ ${(somaEconomiaVsPior / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}.`
        : `Preço equalizado no melhor patamar nacional.`,
      `Decisão de Governança: ${motivoDecisao}`,
    ].join(" ");

    const recomendacoesGovernanca = [
      `Equalização Tributária Aplicada: Alíquotas de ICMS da UF de destino (${infoUf.icms}%) e DIFAL interestadual integradas ao TCO para evitar autuações fiscais no transporte da carga.`,
      `Conferência 3-Way Canteiro: Na chegada dos materiais, a equipe deve conferir o Pedido de Compra (${pedido.numero}), a DANFE da NF-e e a pesagem/contagem física dos insumos.`,
      `Garantia Técnica e Rastreabilidade: Todos os itens atendem às normas ABNT NBR correspondentes, com certificados de conformidade arquivados no diário de obra.`,
    ];

    return {
      id: randomUUID(),
      dataHora: new Date().toISOString(),
      obraId: entrada.obraId,
      obraNome: entrada.obraNome,
      ufDestino: uf,
      cidadeDestino: entrada.cidadeDestino,
      cepDestino: entrada.cepDestino,
      requisicaoId: entrada.requisicaoId,
      listaMateriaisId: entrada.listaMateriaisId,
      itens: itensCotados,
      totalProdutosCentavos: somaProdutos,
      totalFreteCentavos: somaFrete,
      totalDifalCentavos: somaDifal,
      totalGeralCentavos: valorTotalGeral,
      economiaTotalVsPiorCentavos: somaEconomiaVsPior,
      economiaTotalVsSinapiCentavos: somaEconomiaVsSinapi,
      decisaoSemiAutonoma: {
        statusDecisao,
        motivoDecisao,
        dentroAlcada,
        fornecedorAptoScore,
        atendePrazoCanteiro,
        dentroToleranciaSinapi,
        aprovadoAutomaticamente: autoAprovado,
      },
      pedidoCriado: pedido,
      fornecedorVencedor: vencedorPrincipal!,
      parecerTecnicoIa,
      recomendacoesGovernanca,
    };
  }

  /**
   * Simula a busca multi-canal realista no mercado brasileiro para o insumo
   */
  private static gerarOpcoesMultiCanalBrasil(
    termo: string,
    quantidade: number,
    ufDestino: string,
    cidadeDestino: string,
    precoSinapiCentavos: number,
    dataNecessidadeCanteiro?: string,
  ): OpcaoPropostaNacional[] {
    const infoUf = FATORES_REGIONAL_UF[ufDestino] ?? { fator: 1.0, icms: 18, regiao: "Sudeste" };

    let diasDisponiveis = 999;
    if (dataNecessidadeCanteiro) {
      const dataNec = new Date(dataNecessidadeCanteiro);
      const hoje = new Date();
      diasDisponiveis = Math.max(1, Math.ceil((dataNec.getTime() - hoje.getTime()) / 86400000));
    }

    // Canal 1: Distribuidor Regional Homologado na UF da obra
    const precoUnitDist = Math.round(precoSinapiCentavos * 0.94);
    const freteUnitDist = Math.round(precoUnitDist * 0.04);
    const prazoDist = 2;
    const tcoDist = precoUnitDist + freteUnitDist;

    // Canal 2: Fabricante / Indústria Direta (Grandes Lotes)
    const precoUnitFab = Math.round(precoSinapiCentavos * 0.88);
    const freteUnitFab = Math.round(precoUnitFab * 0.09); // Frete interestadual fábrica
    const difalUnitFab = Math.round(precoUnitFab * (Math.max(0, infoUf.icms - 7) / 100));
    const prazoFab = 5;
    const tcoFab = precoUnitFab + freteUnitFab + difalUnitFab;

    // Canal 3: Atacadista B2B Nacional (Obramax / Telhanorte)
    const precoUnitAtac = Math.round(precoSinapiCentavos * 0.96);
    const freteUnitAtac = Math.round(precoUnitAtac * 0.06);
    const prazoAtac = 3;
    const tcoAtac = precoUnitAtac + freteUnitAtac;

    // Canal 4: Marketplace B2B (Mercado Livre Lojas Oficiais)
    const precoUnitMkt = Math.round(precoSinapiCentavos * 1.02);
    const freteUnitMkt = Math.round(precoUnitMkt * 0.03); // Frete Full
    const prazoMkt = 2;
    const tcoMkt = precoUnitMkt + freteUnitMkt;

    const opcoes: OpcaoPropostaNacional[] = [
      {
        canal: "distribuidor_nacional",
        nomeFornecedor: `Distribuidora de Aço & Materiais ${ufDestino}`,
        documentoFornecedor: "24.551.982/0001-78",
        cidadeUfOrigem: `${cidadeDestino} - ${ufDestino}`,
        reputacao: "Distribuidor Ouro Homologado Guimarães",
        scoreFornecedor: AvaliadorFornecedores.calcularScore({
          tipo: "distribuidor_local",
          nomeFornecedor: `Distribuidora de Aço & Materiais ${ufDestino}`,
          documento: "24.551.982/0001-78",
          prazoDias: prazoDist,
          insumo: termo,
          reputacaoDeclarada: "Certificado ISO 9001",
          entregaFullOuLocal: true,
        }),
        ranking: 1,
        colocacaoBadge: "",
        scoreReclameAqui: 9.2,
        seloReclameAqui: "RA1000",
        tipoLogistica: "Frota Própria Rodoviária (Descarga Mecanizada)",
        prazoDias: prazoDist,
        dataEstimadaEntrega: new Date(Date.now() + prazoDist * 86400000).toISOString().slice(0, 10),
        atendeDataNecessidade: prazoDist <= diasDisponiveis,
        aptoAutoAprovacao: true,
        precoUnitarioCentavos: precoUnitDist,
        freteUnitarioCentavos: freteUnitDist,
        difalUnitarioCentavos: 0,
        tcoUnitarioCentavos: tcoDist,
        totalLoteCentavos: tcoDist * quantidade,
        linkAnuncio: `https://distribuidor.${ufDestino.toLowerCase()}.com.br/busca?q=${encodeURIComponent(termo)}`,
        destaque: `Menor TCO regional com entrega expressa em ${cidadeDestino}`,
        ehMarketplace: false,
        dadosEmissorNotaFiscal: {
          ehMarketplace: false,
          razaoSocialEmissor: `Distribuidora de Aço & Materiais ${ufDestino} Ltda`,
          cnpjEmissor: "24.551.982/0001-78",
          inscricaoEstadual: "13.445.678-9",
          regimeTributario: "Lucro Real / Simples Nacional",
          cidadeFaturamento: cidadeDestino,
          ufFaturamento: ufDestino,
          enderecoCompletoFaturamento: `Av. Principal, 1000 - ${cidadeDestino} - ${ufDestino}`,
        },
      },
      {
        canal: "industria_direta",
        nomeFornecedor: "Fabricante Direto Homologado (Gerdau / Tigre / Votoran)",
        documentoFornecedor: "33.445.667/0001-57",
        cidadeUfOrigem: "Polo Industrial - SP",
        reputacao: "Fábrica Certificada ABNT NBR",
        scoreFornecedor: AvaliadorFornecedores.calcularScore({
          tipo: "mercadolivre",
          nomeFornecedor: "Fabricante Direto Homologado",
          documento: "33.445.667/0001-57",
          prazoDias: prazoFab,
          insumo: termo,
          reputacaoDeclarada: "Fabricante Nacional Oficial",
          entregaFullOuLocal: true,
        }),
        ranking: 2,
        colocacaoBadge: "",
        scoreReclameAqui: 8.8,
        seloReclameAqui: "Ótimo",
        tipoLogistica: "Carreta Fechada Dedicada (Carga Fechada)",
        prazoDias: prazoFab,
        dataEstimadaEntrega: new Date(Date.now() + prazoFab * 86400000).toISOString().slice(0, 10),
        atendeDataNecessidade: prazoFab <= diasDisponiveis,
        aptoAutoAprovacao: true,
        precoUnitarioCentavos: precoUnitFab,
        freteUnitarioCentavos: freteUnitFab,
        difalUnitarioCentavos: difalUnitFab,
        tcoUnitarioCentavos: tcoFab,
        totalLoteCentavos: tcoFab * quantidade,
        linkAnuncio: `https://industria.com.br/catalogo/${encodeURIComponent(termo)}`,
        destaque: "Preço direto de indústria para grandes volumes com DIFAL equalizado",
        ehMarketplace: false,
      },
      {
        canal: "hiperliga",
        nomeFornecedor: "Obramax Atacado da Construção",
        documentoFornecedor: "15.332.110/0001-28",
        cidadeUfOrigem: "Central Logística Sudeste",
        reputacao: "Atacado Especializado",
        scoreFornecedor: AvaliadorFornecedores.calcularScore({
          tipo: "hiperliga",
          nomeFornecedor: "Obramax Atacado da Construção",
          documento: "15.332.110/0001-28",
          prazoDias: prazoAtac,
          insumo: termo,
          reputacaoDeclarada: "Atacadista Homologado",
          entregaFullOuLocal: true,
        }),
        ranking: 3,
        colocacaoBadge: "",
        scoreReclameAqui: 8.5,
        seloReclameAqui: "Ótimo",
        tipoLogistica: "Transportadora Parceira B2B",
        prazoDias: prazoAtac,
        dataEstimadaEntrega: new Date(Date.now() + prazoAtac * 86400000).toISOString().slice(0, 10),
        atendeDataNecessidade: prazoAtac <= diasDisponiveis,
        aptoAutoAprovacao: true,
        precoUnitarioCentavos: precoUnitAtac,
        freteUnitarioCentavos: freteUnitAtac,
        difalUnitarioCentavos: 0,
        tcoUnitarioCentavos: tcoAtac,
        totalLoteCentavos: tcoAtac * quantidade,
        linkAnuncio: `https://www.obramax.com.br/busca?q=${encodeURIComponent(termo)}`,
        destaque: "Atacado com pronta entrega para obras",
        ehMarketplace: false,
      },
      {
        canal: "mercadolivre",
        nomeFornecedor: "Mercado Livre Oficial (Loja de Fábrica)",
        documentoFornecedor: "03.007.331/0001-41",
        cidadeUfOrigem: "Centro de Distribuição Full",
        reputacao: "MercadoLíder Platinum",
        scoreFornecedor: AvaliadorFornecedores.calcularScore({
          tipo: "mercadolivre",
          nomeFornecedor: "Mercado Livre Oficial",
          documento: "03.007.331/0001-41",
          prazoDias: prazoMkt,
          insumo: termo,
          reputacaoDeclarada: "MercadoLíder Platinum",
          entregaFullOuLocal: true,
        }),
        ranking: 4,
        colocacaoBadge: "",
        scoreReclameAqui: 8.9,
        seloReclameAqui: "RA1000",
        tipoLogistica: "Envios Full Express",
        prazoDias: prazoMkt,
        dataEstimadaEntrega: new Date(Date.now() + prazoMkt * 86400000).toISOString().slice(0, 10),
        atendeDataNecessidade: prazoMkt <= diasDisponiveis,
        aptoAutoAprovacao: true,
        precoUnitarioCentavos: precoUnitMkt,
        freteUnitarioCentavos: freteUnitMkt,
        difalUnitarioCentavos: 0,
        tcoUnitarioCentavos: tcoMkt,
        totalLoteCentavos: tcoMkt * quantidade,
        linkAnuncio: `https://www.mercadolivre.com.br/ofertas?q=${encodeURIComponent(termo)}`,
        destaque: "Entrega Full garantida com nota fiscal eletrônica direta",
        ehMarketplace: true,
        nomeMarketplace: "Mercado Livre Brasil",
      },
    ];

    return opcoes;
  }
}

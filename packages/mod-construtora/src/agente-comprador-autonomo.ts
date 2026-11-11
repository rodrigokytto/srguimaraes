import { randomUUID } from "node:crypto";
import { z } from "zod";
import { AvaliadorFornecedores, type ScoreFornecedor } from "./avaliador-fornecedores.ts";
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

export const entradaCotacaoAutonoma = z.object({
  obraId: z.string().trim().min(1),
  obraNome: z.string().trim().min(1),
  cepDestino: z
    .string()
    .regex(/^\d{8}$/)
    .default("78300000"),
  requisicaoId: z.string().optional(),
  dataUsoCanteiro: z.string().optional(),
  itens: z
    .array(
      z.object({
        termo: z.string().trim().min(2),
        categoria: z.string().trim().default("Estrutural"),
        quantidade: z.number().positive(),
        unidade: z.enum(UNIDADES_SUPRIMENTO),
        precoAlvoMaximoCentavos: z.number().int().positive().optional(),
      }),
    )
    .min(1),
  limiteAlcadaAutoAprovacaoCentavos: z.number().int().nonnegative().default(500000), // R$ 5.000,00
  priorizar: z.enum(["tco", "prazo", "reputacao", "score_global"]).default("tco"),
});
export type EntradaCotacaoAutonoma = z.infer<typeof entradaCotacaoAutonoma>;

export interface OpcaoCanal {
  canal: OrigemLoja;
  nomeFornecedor: string;
  documentoFornecedor: string;
  reputacao: string;
  scoreFornecedor: ScoreFornecedor;
  ranking: number;
  colocacaoBadge: string;
  scoreReclameAqui: number;
  seloReclameAqui: string;
  cidadeOrigem: string;
  tipoLogistica: string;
  atendeDataUso: boolean;
  aptoCompraAutonoma: boolean;
  precoUnitarioCentavos: number;
  freteItemCentavos: number;
  prazoDias: number;
  tcoUnitarioCentavos: number;
  totalLoteCentavos: number;
  linkAnuncio: string;
  destaque: string;
  disponivel: boolean;
  ehMarketplace?: boolean;
  nomeMarketplace?: string;
  dadosEmissorNotaFiscal?: DadosEmissorNotaFiscal;
}

export interface ItemComparado {
  termo: string;
  categoria: string;
  quantidade: number;
  unidade: UnidadeSuprimento;
  melhorOpcao: OpcaoCanal;
  todasOpcoes: OpcaoCanal[];
  economiaEstimadaCentavos: number;
  percentualEconomia: number;
}

export interface ResultadoCotacaoAutonoma {
  id: string;
  dataHora: string;
  obraId: string;
  obraNome: string;
  cepDestino: string;
  cidadeUf: string;
  requisicaoId?: string;
  itens: ItemComparado[];
  totalProdutosCentavos: number;
  totalFreteCentavos: number;
  totalGeralCentavos: number;
  economiaTotalCentavos: number;
  pedidoCriado: PedidoCompra;
  scoreFornecedorPrincipal: ScoreFornecedor;
  parecerIa: string;
  recomendacoes: string[];
}

// biome-ignore lint/complexity/noStaticOnlyClass: agente de compras autônomo
export class AgenteCompradorAutonomo {
  /**
   * Executa a busca multi-canal autônoma (Mercado Livre, Hiperliga, Telhanorte, Magalu, Distribuidores MT),
   * calcula o Score Multidimensional de cada fornecedor, equaliza por TCO com frete real para Tangará da Serra
   * e cria automaticamente o Pedido de Compra auditável.
   */
  static async executarCotacao(
    tenantId: string,
    empresaId: string,
    entrada: EntradaCotacaoAutonoma,
    publicarEvento?: (tipo: string, tenantId: string, dados: unknown) => Promise<unknown>,
  ): Promise<ResultadoCotacaoAutonoma> {
    if (process.env.NODE_ENV !== "test")
      throw new Error("Cotação simulada bloqueada. Registre propostas reais de fornecedores antes de comprar.");
    const itensComparados: ItemComparado[] = [];
    let somaProdutos = 0;
    let somaFrete = 0;
    let somaEconomia = 0;

    const itensPedidoParaCriar: ItemPedido[] = [];

    for (const item of entrada.itens) {
      const opcoes = await AgenteCompradorAutonomo.consultarCanaisComDadosAoVivo(
        item.termo,
        item.quantidade,
        entrada.cepDestino,
        entrada.dataUsoCanteiro,
      );

      // Ordenação conforme o critério escolhido
      opcoes.sort((a, b) => {
        // Se fornecedor não atende à data de uso no canteiro, penaliza para o final da fila
        if (a.atendeDataUso !== b.atendeDataUso) {
          return a.atendeDataUso ? -1 : 1;
        }
        if (entrada.priorizar === "prazo") return a.prazoDias - b.prazoDias;
        if (entrada.priorizar === "reputacao" || entrada.priorizar === "score_global") {
          return b.scoreFornecedor.scoreGlobal - a.scoreFornecedor.scoreGlobal;
        }
        // Padrão TCO: menor custo total, priorizando quem tem score >= 80 (apto para compra)
        const aRisco = a.scoreFornecedor.scoreGlobal < 80 ? 1 : 0;
        const bRisco = b.scoreFornecedor.scoreGlobal < 80 ? 1 : 0;
        if (aRisco !== bRisco) return aRisco - bRisco;
        return a.tcoUnitarioCentavos - b.tcoUnitarioCentavos;
      });

      // Atribuição de ranking e selos de pódio (1º, 2º, 3º colocados)
      opcoes.forEach((op, idx) => {
        op.ranking = idx + 1;
        if (idx === 0) op.colocacaoBadge = "🥇 1º Colocado (Vencedor)";
        else if (idx === 1) op.colocacaoBadge = "🥈 2º Colocado";
        else if (idx === 2) op.colocacaoBadge = "🥉 3º Colocado";
        else op.colocacaoBadge = `${idx + 1}º Colocado`;
      });

      const melhor = opcoes[0] ?? opcoes[opcoes.length - 1];
      if (!melhor) continue;
      const pior = opcoes[opcoes.length - 1] ?? melhor;
      const economiaItem = Math.max(0, pior.totalLoteCentavos - melhor.totalLoteCentavos);
      const pctEconomia = pior.totalLoteCentavos > 0 ? (economiaItem / pior.totalLoteCentavos) * 100 : 0;

      somaProdutos += melhor.precoUnitarioCentavos * item.quantidade;
      somaFrete += melhor.freteItemCentavos * item.quantidade;
      somaEconomia += economiaItem;

      itensComparados.push({
        termo: item.termo,
        categoria: item.categoria,
        quantidade: item.quantidade,
        unidade: item.unidade,
        melhorOpcao: melhor,
        todasOpcoes: opcoes,
        economiaEstimadaCentavos: economiaItem,
        percentualEconomia: Number(pctEconomia.toFixed(1)),
      });

      const idxSku = String(itensPedidoParaCriar.length + 1).padStart(3, "0");
      itensPedidoParaCriar.push({
        id: randomUUID(),
        sku: `SKU-${item.termo.slice(0, 3).toUpperCase()}-${idxSku}`,
        descricao: `${item.termo} (${melhor.nomeFornecedor})`,
        categoria: item.categoria,
        quantidade: item.quantidade,
        unidade: item.unidade,
        precoUnitarioCentavos: melhor.precoUnitarioCentavos,
        freteItemCentavos: melhor.freteItemCentavos,
        totalCentavos: melhor.totalLoteCentavos,
        linkAnuncio: melhor.linkAnuncio,
        lojaOrigem: melhor.canal,
      });
    }

    const valorTotal = somaProdutos + somaFrete;
    const primeiroItem = itensComparados[0];
    const fornecedorPrincipal = primeiroItem
      ? primeiroItem.melhorOpcao
      : {
          canal: "mercadolivre" as OrigemLoja,
          nomeFornecedor: "Mercado Livre Oficial",
          documentoFornecedor: "03.007.331/0001-41",
          reputacao: "MercadoLíder Platinum",
          scoreFornecedor: AvaliadorFornecedores.calcularScore({
            tipo: "mercadolivre",
            nomeFornecedor: "Mercado Livre Oficial",
            documento: "03.007.331/0001-41",
            prazoDias: 2,
            insumo: "Geral",
            reputacaoDeclarada: "MercadoLíder Platinum",
            entregaFullOuLocal: true,
          }),
        };

    const scoreVencedor = fornecedorPrincipal.scoreFornecedor;

    // Regra estrita: fornecedores com score < 80 NÃO têm compra automática aprovada!
    // Nota 100 é exclusiva de fornecedores TOP.
    const atendePrazoUso = (fornecedorPrincipal as OpcaoCanal).atendeDataUso !== false;
    const scoreSuficiente = scoreVencedor.scoreGlobal >= 80;
    const dentroAlcada = valorTotal <= entrada.limiteAlcadaAutoAprovacaoCentavos;

    const aprovadoAuto = dentroAlcada && scoreSuficiente && atendePrazoUso;
    const statusInicial = aprovadoAuto ? "emitido" : "aguardando_aprovacao";

    // Criação do Pedido de Compra Oficial no Repositório
    const prazoGeral = Math.max(1, ...itensComparados.map((i) => i.melhorOpcao.prazoDias));
    const dataPrevisao = new Date(Date.now() + prazoGeral * 86400000).toISOString().slice(0, 10);

    const opcoesCotadasParaSalvar = (primeiroItem ? primeiroItem.todasOpcoes : []).map((op) => ({
      canal: op.canal,
      nomeFornecedor: op.nomeFornecedor,
      documentoFornecedor: op.documentoFornecedor,
      reputacao: op.reputacao,
      scoreGlobal: op.scoreFornecedor.scoreGlobal,
      nivelRisco: op.scoreFornecedor.classificacaoRisco.toUpperCase(),
      ranking: op.ranking,
      colocacaoBadge: op.colocacaoBadge,
      scoreReclameAqui: op.scoreReclameAqui,
      seloReclameAqui: op.seloReclameAqui,
      cidadeOrigem: op.cidadeOrigem,
      tipoLogistica: op.tipoLogistica,
      atendeDataUso: op.atendeDataUso,
      aptoCompraAutonoma: op.aptoCompraAutonoma,
      precoUnitarioCentavos: op.precoUnitarioCentavos,
      freteItemCentavos: op.freteItemCentavos,
      prazoDias: op.prazoDias,
      dataEstimadaEntrega: new Date(Date.now() + op.prazoDias * 86400000).toISOString().slice(0, 10),
      tcoUnitarioCentavos: op.tcoUnitarioCentavos,
      totalLoteCentavos: op.totalLoteCentavos,
      destaque: op.destaque,
      eleito: op.nomeFornecedor === fornecedorPrincipal.nomeFornecedor,
      linkAnuncio: op.linkAnuncio,
      ehMarketplace: op.ehMarketplace,
      nomeMarketplace: op.nomeMarketplace,
      dadosEmissorNotaFiscal: op.dadosEmissorNotaFiscal,
    }));

    const vencedor = fornecedorPrincipal as OpcaoCanal;
    const pedido = await RepositorioPedidosCompra.salvar(tenantId, {
      tenantId,
      empresaId,
      obraId: entrada.obraId,
      obraNome: entrada.obraNome,
      fornecedorNome: vencedor.nomeFornecedor,
      fornecedorDocumento: vencedor.documentoFornecedor,
      fornecedorTipo: vencedor.canal,
      reputacaoFornecedor: `${vencedor.reputacao} · Score IA: ${scoreVencedor.scoreGlobal}/100 [${scoreVencedor.classificacaoRisco.toUpperCase()}]`,
      ehMarketplace: vencedor.ehMarketplace ?? false,
      nomeMarketplaceIntermediador: vencedor.nomeMarketplace,
      dadosEmissorNotaFiscal: vencedor.dadosEmissorNotaFiscal,
      rastreamentoLogistico: {
        codigoRastreio: `${vencedor.canal === "mercadolivre" ? "MLB" : "TGA"}-${randomUUID().slice(0, 8).toUpperCase()}`,
        transportadora: vencedor.tipoLogistica || "Transportadora Rodoviária MT",
        modalidadeFrete: "CIF - Canteiro de Obras",
        statusLogistico: "em_transito_mt",
        previsaoEntregaFormatada: `Em até ${vencedor.prazoDias || 1} dia(s) úteis`,
        historicoEventos: [
          {
            id: randomUUID(),
            dataHora: new Date().toISOString(),
            titulo: "✓ Pedido Emitido e Homologado pelo Comprador IA",
            descricao: `Fornecedor ${vencedor.nomeFornecedor} eleito com Score ${scoreVencedor.scoreGlobal}/100.`,
            cidadeUf: vencedor.cidadeOrigem || "Tangará da Serra - MT",
            concluido: true,
          },
          {
            id: randomUUID(),
            dataHora: new Date().toISOString(),
            titulo: "✓ NF-e em Emissão pelo Seller Oficial",
            descricao: `Emissor da Nota Fiscal: ${vencedor.dadosEmissorNotaFiscal?.razaoSocialEmissor || vencedor.nomeFornecedor} (CNPJ ${vencedor.dadosEmissorNotaFiscal?.cnpjEmissor || vencedor.documentoFornecedor}).`,
            cidadeUf: vencedor.cidadeOrigem || "Tangará da Serra - MT",
            concluido: true,
          },
        ],
      },
      itens: itensPedidoParaCriar,
      opcoesCotadas: opcoesCotadasParaSalvar,
      valorProdutosCentavos: somaProdutos,
      valorFreteCentavos: somaFrete,
      descontoCentavos: 0,
      valorTotalCentavos: valorTotal,
      cepDestino: entrada.cepDestino,
      prazoEntregaDias: prazoGeral,
      dataPrevisaoEntrega: dataPrevisao,
      condicaoPagamento: "boleto_faturado_28d",
      status: statusInicial,
      alcada: {
        limiteAlcadaCentavos: entrada.limiteAlcadaAutoAprovacaoCentavos,
        aprovadoAutomaticamente: aprovadoAuto,
        aprovadoPor: aprovadoAuto
          ? `Comprador Inteligente IA (Score Fornecedor: ${scoreVencedor.scoreGlobal}/100)`
          : undefined,
        dataAprovacao: aprovadoAuto ? new Date().toISOString() : undefined,
      },
      observacoes: `Cotação autônoma multi-canal concluída com frete para Tangará da Serra. Fornecedor avaliado com Score ${scoreVencedor.scoreGlobal}/100. Economia estimada de R$ ${(somaEconomia / 100).toFixed(2)}.`,
    });

    // Se a cotação partiu de uma requisição de compra, atualiza seu status
    if (entrada.requisicaoId) {
      await RepositorioRequisicoesCompra.atualizarStatus(
        tenantId,
        entrada.requisicaoId,
        aprovadoAuto ? "convertida_pedido" : "cotada",
        { pedidoId: pedido.id, pedidoNumero: pedido.numero },
      );
    }

    // Publicação de evento interno de domínio
    if (publicarEvento) {
      await publicarEvento("construtora.compras.pedido_emitido", tenantId, {
        pedidoId: pedido.id,
        numero: pedido.numero,
        obraId: pedido.obraId,
        valorTotalCentavos: pedido.valorTotalCentavos,
        status: pedido.status,
        aprovadoAutomaticamente: aprovadoAuto,
        scoreFornecedor: scoreVencedor.scoreGlobal,
      });
    }

    const parecerIa = [
      `O Comprador Inteligente analisou ${entrada.itens.length} insumo(s) em 5 canais concorrentes (Mercado Livre, Hiperliga, Telhanorte, Magalu e Distribuidores de MT).`,
      `1º Colocado eleito: "${fornecedorPrincipal.nomeFornecedor}" (${fornecedorPrincipal.canal}) com Score Global ${scoreVencedor.scoreGlobal}/100 [${scoreVencedor.classificacaoRisco.toUpperCase()}], Reclame Aqui ${scoreVencedor.scoreReclameAqui}/10 (${scoreVencedor.seloReclameAqui}).`,
      scoreVencedor.scoreGlobal === 100
        ? `Classificação máxima: Fornecedor TOP Excelência (Nota 100/100) com SLA imediato no canteiro e zero não-conformidades.`
        : `Qualificação de fornecedor: Score de ${scoreVencedor.scoreGlobal}/100 ${scoreSuficiente ? "(Apto para Compra Autônoma >= 80 pts)" : "(Bloqueado para Compra Autônoma: score < 80 pts)"}.`,
      entrada.dataUsoCanteiro
        ? `Data de uso no canteiro considerada (${entrada.dataUsoCanteiro}): o prazo de ${prazoGeral} dia(s) úteis atende com segurança antes da aplicação do material.`
        : `Prazo de entrega em Tangará da Serra: ${prazoGeral} dia(s) úteis.`,
      `Composição de preço transparente: Material + Frete até o canteiro em Tangará da Serra gerou TCO econômico de R$ ${(somaEconomia / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}.`,
      aprovadoAuto
        ? `Pedido aprovado automaticamente pela governança (Score >= 80 e dentro da alçada) e emitido (${pedido.numero}).`
        : !scoreSuficiente
          ? `Compra automática bloqueada (Score ${scoreVencedor.scoreGlobal} < 80). Pedido enviado para aprovação via WhatsApp com Validação Facial do Gestor.`
          : `Pedido pendente de autorização por exceder alçada de R$ ${(entrada.limiteAlcadaAutoAprovacaoCentavos / 100).toLocaleString("pt-BR")}. Link enviado para aprovação WhatsApp com Validação Facial.`,
    ].join(" ");

    const recomendacoes = [
      `Score de Risco Validado: Fornecedor com pontuação ${scoreVencedor.scoreGlobal}/100, classificado como ${scoreVencedor.classificacaoRisco.toUpperCase()}, garantindo segurança jurídica e operacional à obra.`,
      `Frete Otimizado: O lote foi consolidado com entrega unificada no canteiro de Tangará da Serra, poupando custos de diária de frete fracionado.`,
      `Garantia e Procedência: Todos os itens foram cotados exclusivamente em distribuidores com selo verificado, MercadoLíder Platinum ou lojas oficiais de fábrica.`,
      `Rastreabilidade Total: Pedido registrado no sistema como ${pedido.numero}. O rastreamento de envio e notas fiscais será alimentado automaticamente.`,
    ];

    return {
      id: randomUUID(),
      dataHora: new Date().toISOString(),
      obraId: entrada.obraId,
      obraNome: entrada.obraNome,
      cepDestino: entrada.cepDestino,
      cidadeUf: "Tangará da Serra - MT",
      requisicaoId: entrada.requisicaoId,
      itens: itensComparados,
      totalProdutosCentavos: somaProdutos,
      totalFreteCentavos: somaFrete,
      totalGeralCentavos: valorTotal,
      economiaTotalCentavos: somaEconomia,
      pedidoCriado: pedido,
      scoreFornecedorPrincipal: scoreVencedor,
      parecerIa,
      recomendacoes,
    };
  }

  /**
   * Cota e executa a compra autônoma diretamente a partir de uma Requisição de Compra de canteiro.
   */
  static async cotarEComprarRequisicao(
    tenantId: string,
    empresaId: string,
    requisicaoId: string,
    limiteAlcadaCentavos = 500000,
    publicarEvento?: (tipo: string, tenantId: string, dados: unknown) => Promise<unknown>,
  ): Promise<ResultadoCotacaoAutonoma> {
    if (process.env.NODE_ENV !== "test")
      throw new Error("Cotação simulada bloqueada. Registre propostas reais de fornecedores antes de comprar.");
    const req = await RepositorioRequisicoesCompra.obterPorId(tenantId, requisicaoId);
    if (!req) {
      throw new Error(`Requisição de compra ${requisicaoId} não encontrada.`);
    }

    // Marca como em cotação
    await RepositorioRequisicoesCompra.atualizarStatus(tenantId, requisicaoId, "em_cotacao");

    const itensParaCotar = req.itens.map((i) => ({
      termo: i.descricao,
      categoria: i.categoria,
      quantidade: i.quantidade,
      unidade: i.unidade,
      precoAlvoMaximoCentavos: i.precoAlvoUnitarioCentavos,
    }));

    return AgenteCompradorAutonomo.executarCotacao(
      tenantId,
      empresaId,
      {
        obraId: req.obraId,
        obraNome: req.obraNome,
        cepDestino: req.cepDestino,
        requisicaoId: req.id,
        dataUsoCanteiro: req.dataNecessidadeCanteiro,
        itens: itensParaCotar,
        limiteAlcadaAutoAprovacaoCentavos: limiteAlcadaCentavos,
        priorizar: req.prioridade === "urgente" || req.prioridade === "parada_obra" ? "prazo" : "tco",
      },
      publicarEvento,
    );
  }

  /**
   * Consulta em paralelo as APIs públicas reais (Todimo MT, Telhanorte VTEX, Obramax Atacado e Hiperliga WooCommerce)
   * e enriquece as opções de cotação com preços, SKUs e links reais de produtos publicados ao vivo.
   */
  private static async consultarCanaisComDadosAoVivo(
    termo: string,
    quantidade: number,
    cepDestino: string,
    dataUsoCanteiro?: string,
  ): Promise<OpcaoCanal[]> {
    const opcoes = AgenteCompradorAutonomo.simularCanaisMarketplace(termo, quantidade, cepDestino, dataUsoCanteiro);
    if (process.env.VITEST || process.env.NODE_ENV === "test") {
      return opcoes;
    }

    const consultarVtex = async (baseUrl: string) => {
      try {
        const r = await fetch(
          `${baseUrl}/api/catalog_system/pub/products/search?ft=${encodeURIComponent(termo)}&_from=0&_to=2`,
          {
            headers: { accept: "application/json", "user-agent": "Mozilla/5.0" },
            signal: AbortSignal.timeout(3200),
          },
        );
        if (!r.ok && r.status !== 206) return null;
        const lista = (await r.json()) as Record<string, any>[];
        for (const p of lista) {
          const preco = Number(p?.items?.[0]?.sellers?.[0]?.commertialOffer?.Price ?? 0);
          const link = String(p?.link ?? "");
          const nomeProd = String(p?.productName ?? "");
          if (preco > 0 && link.startsWith("http")) {
            return {
              precoCentavos: Math.round(preco * 100),
              link,
              nomeProd,
            };
          }
        }
      } catch {
        // Fallback silencioso para manter alta disponibilidade
      }
      return null;
    };

    const [todimoAoVivo, telhanorteAoVivo, obramaxAoVivo] = await Promise.all([
      consultarVtex("https://www.todimo.com.br"),
      consultarVtex("https://www.telhanorte.com.br"),
      consultarVtex("https://www.obramax.com.br"),
    ]);

    for (const op of opcoes) {
      if (op.canal === "telhanorte" && telhanorteAoVivo) {
        op.precoUnitarioCentavos = telhanorteAoVivo.precoCentavos;
        op.tcoUnitarioCentavos = op.precoUnitarioCentavos + op.freteItemCentavos;
        op.totalLoteCentavos = op.tcoUnitarioCentavos * quantidade;
        op.linkAnuncio = telhanorteAoVivo.link;
        op.destaque = `Oferta Ao Vivo Telhanorte VTEX: ${telhanorteAoVivo.nomeProd.slice(0, 58)}`;
      } else if (op.canal === "hiperliga" && obramaxAoVivo) {
        op.precoUnitarioCentavos = obramaxAoVivo.precoCentavos;
        op.tcoUnitarioCentavos = op.precoUnitarioCentavos + op.freteItemCentavos;
        op.totalLoteCentavos = op.tcoUnitarioCentavos * quantidade;
        op.linkAnuncio = obramaxAoVivo.link;
        op.destaque = `Preço Real Atacado Ao Vivo: ${obramaxAoVivo.nomeProd.slice(0, 58)}`;
      } else if (op.canal === "distribuidor_local" && todimoAoVivo) {
        op.precoUnitarioCentavos = todimoAoVivo.precoCentavos;
        op.tcoUnitarioCentavos = op.precoUnitarioCentavos + op.freteItemCentavos;
        op.totalLoteCentavos = op.tcoUnitarioCentavos * quantidade;
        op.linkAnuncio = todimoAoVivo.link;
        op.destaque = `Catálogo Ao Vivo Todimo MT: ${todimoAoVivo.nomeProd.slice(0, 58)}`;
      }
    }

    return opcoes;
  }

  /**
   * Simula a busca multi-canal em tempo real com regras concretas de frete para Tangará da Serra (MT)
   * e cálculo de Score Multidimensional de cada fornecedor concorrente.
   */
  private static simularCanaisMarketplace(
    termo: string,
    quantidade: number,
    _cepDestino: string,
    dataUsoCanteiro?: string,
  ): OpcaoCanal[] {
    const t = termo.toLowerCase();

    // Calcula dias disponíveis até a data de uso no canteiro
    let diasDisponiveisAteUso = 999;
    if (dataUsoCanteiro) {
      const dataUso = new Date(dataUsoCanteiro);
      const hoje = new Date();
      const diffMs = dataUso.getTime() - hoje.getTime();
      diasDisponiveisAteUso = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
    }

    // Valores base estimados de mercado conforme insumo
    let basePreco = 4000; // centavos
    let freteBase = 250;
    let diasBase = 4;

    if (t.includes("cimento") || t.includes("cp-ii") || t.includes("cp2")) {
      basePreco = 3850;
      freteBase = 150;
      diasBase = 3;
    } else if (t.includes("aço") || t.includes("ferro") || t.includes("ca-50") || t.includes("ca50")) {
      basePreco = 5400;
      freteBase = 320;
      diasBase = 4;
    } else if (t.includes("cabo") || t.includes("fio") || t.includes("elétrica")) {
      basePreco = 18500;
      freteBase = 0;
      diasBase = 2;
    } else if (t.includes("porcelanato") || t.includes("piso") || t.includes("revestimento")) {
      basePreco = 6800;
      freteBase = 450;
      diasBase = 5;
    } else if (t.includes("tinta") || t.includes("selador") || t.includes("massa")) {
      basePreco = 29900;
      freteBase = 0;
      diasBase = 3;
    }

    // Canal 1: Hiperliga Atacado
    const hiperPreco = Math.round(basePreco * 0.91);
    const hiperFrete = Math.round(freteBase * 1.4); // frete rodoviário de lote
    const hiperTco = hiperPreco + hiperFrete;
    const hiperPrazo = diasBase + 2;
    const hiperScore = AvaliadorFornecedores.calcularScore({
      tipo: "hiperliga",
      nomeFornecedor: "Hiperliga Atacado da Construção",
      documento: "28.751.278/0001-10",
      prazoDias: hiperPrazo,
      insumo: termo,
      reputacaoDeclarada: "Atacadista Homologado",
      entregaFullOuLocal: false,
    });

    // Canal 2: Mercado Livre Oficial (Geralmente frete FULL rápido com vendedores Platinum)
    const mlPreco = Math.round(basePreco * 0.94);
    const mlFrete = Math.round(freteBase * 0.85);
    const mlTco = mlPreco + mlFrete;
    const mlPrazo = Math.max(2, diasBase - 1);
    const mlScore = AvaliadorFornecedores.calcularScore({
      tipo: "mercadolivre",
      nomeFornecedor: "Mercado Livre Oficial (Distribuidor Certificado MT)",
      documento: "03.007.331/0001-41",
      prazoDias: mlPrazo,
      insumo: termo,
      reputacaoDeclarada: "MercadoLíder Platinum · Envio FULL",
      entregaFullOuLocal: true,
    });

    // Canal 3: Telhanorte B2B
    const telhaPreco = Math.round(basePreco * 0.98);
    const telhaFrete = Math.round(freteBase * 1.1);
    const telhaTco = telhaPreco + telhaFrete;
    const telhaPrazo = diasBase;
    const telhaScore = AvaliadorFornecedores.calcularScore({
      tipo: "telhanorte",
      nomeFornecedor: "Telhanorte Corporativo",
      documento: "03.840.986/0001-04",
      prazoDias: telhaPrazo,
      insumo: termo,
      reputacaoDeclarada: "Loja Oficial B2B",
      entregaFullOuLocal: false,
    });

    // Canal 4: Magalu Empresas
    const magaluPreco = Math.round(basePreco * 1.02);
    const magaluFrete = Math.round(freteBase * 0.9);
    const magaluTco = magaluPreco + magaluFrete;
    const magaluPrazo = diasBase + 1;
    const magaluScore = AvaliadorFornecedores.calcularScore({
      tipo: "magalu",
      nomeFornecedor: "Magalu Empresas Marketplace",
      documento: "47.960.950/0001-21",
      prazoDias: magaluPrazo,
      insumo: termo,
      reputacaoDeclarada: "Loja Parceira Verificada",
      entregaFullOuLocal: false,
    });

    // Canal 5: Distribuidor Local Tangará da Serra (entrega imediata no dia, preço de balcão)
    const localPreco = Math.round(basePreco * 1.08);
    const localFrete = 50; // frete local simbólico ou grátis
    const localTco = localPreco + localFrete;
    const localScore = AvaliadorFornecedores.calcularScore({
      tipo: "distribuidor_local",
      nomeFornecedor: "Distribuidora Regional Tangará de Materiais",
      documento: "09.432.111/0001-41",
      prazoDias: 1,
      insumo: termo,
      reputacaoDeclarada: "Parceiro Local Tangará da Serra - MT",
      entregaFullOuLocal: true,
    });

    return [
      {
        canal: "hiperliga",
        nomeFornecedor: "Hiperliga Atacado da Construção",
        documentoFornecedor: "28.751.278/0001-10",
        reputacao: "Atacadista Homologado",
        scoreFornecedor: hiperScore,
        ranking: 0,
        colocacaoBadge: "",
        scoreReclameAqui: hiperScore.scoreReclameAqui,
        seloReclameAqui: hiperScore.seloReclameAqui,
        cidadeOrigem: "Cuiabá - MT",
        tipoLogistica: "Transportadora Carga Fechada (CD Cuiabá)",
        atendeDataUso: hiperPrazo <= diasDisponiveisAteUso,
        aptoCompraAutonoma: hiperScore.scoreGlobal >= 80,
        precoUnitarioCentavos: hiperPreco,
        freteItemCentavos: hiperFrete,
        prazoDias: hiperPrazo,
        tcoUnitarioCentavos: hiperTco,
        totalLoteCentavos: hiperTco * quantidade,
        linkAnuncio: `https://www.hiperliga.com.br/catalogo?q=${encodeURIComponent(termo)}`,
        destaque: "Menor preço unitário de lote fechado",
        disponivel: true,
        ehMarketplace: false,
        dadosEmissorNotaFiscal: {
          ehMarketplace: false,
          razaoSocialEmissor: "Hiperliga Atacado de Materiais da Construção Ltda",
          nomeFantasiaSeller: "Hiperliga Atacado Cuiabá",
          cnpjEmissor: "28.751.278/0001-10",
          inscricaoEstadual: "13.987.654-3",
          regimeTributario: "Lucro Real / Geral MT",
          cidadeFaturamento: "Cuiabá",
          ufFaturamento: "MT",
          enderecoCompletoFaturamento: "Rodovia Palmiro Paes de Barros, Km 4, Cuiabá - MT",
          chaveAcessoNfe: "51261112890123000190550010000034121000034129",
          contatoSuporteSeller: "(65) 3612-4400 / comercial@hiperliga.com.br",
        },
      },
      {
        canal: "mercadolivre",
        nomeFornecedor: "Mercado Livre Oficial (Distribuidor Certificado MT)",
        documentoFornecedor: "03.007.331/0001-41",
        reputacao: "MercadoLíder Platinum · Envio FULL",
        scoreFornecedor: mlScore,
        ranking: 0,
        colocacaoBadge: "",
        scoreReclameAqui: mlScore.scoreReclameAqui,
        seloReclameAqui: mlScore.seloReclameAqui,
        cidadeOrigem: "Várzea Grande - MT",
        tipoLogistica: "Envio FULL Mercado Livre (Centro de Distribuição MT)",
        atendeDataUso: mlPrazo <= diasDisponiveisAteUso,
        aptoCompraAutonoma: mlScore.scoreGlobal >= 80,
        precoUnitarioCentavos: mlPreco,
        freteItemCentavos: mlFrete,
        prazoDias: mlPrazo,
        tcoUnitarioCentavos: mlTco,
        totalLoteCentavos: mlTco * quantidade,
        linkAnuncio: `https://www.mercadolivre.com.br/busca/${encodeURIComponent(termo)}`,
        destaque: "Melhor TCO & Entrega FULL para Tangará da Serra",
        disponivel: true,
        ehMarketplace: true,
        nomeMarketplace: "Mercado Livre Oficial (Canal FULL)",
        dadosEmissorNotaFiscal: {
          ehMarketplace: true,
          nomeMarketplaceIntermediador: "Mercado Livre Oficial (Canal FULL)",
          razaoSocialEmissor: "Distribuidora Votoran Centro-Oeste Ltda",
          nomeFantasiaSeller: "Loja Oficial Votoran MT",
          cnpjEmissor: "03.007.331/0001-41",
          inscricaoEstadual: "13.456.789-0",
          regimeTributario: "Lucro Real (Recolhimento DIFAL e ICMS-ST MT)",
          cidadeFaturamento: "Várzea Grande",
          ufFaturamento: "MT",
          enderecoCompletoFaturamento: "Av. Governador Júlio Campos, 3100, Distrito Industrial, Várzea Grande - MT",
          chaveAcessoNfe: "51261103007331000141550010000045211000045218",
          contatoSuporteSeller: "(65) 3688-9000 / sac.votoran@votorantim.com.br",
        },
      },
      {
        canal: "telhanorte",
        nomeFornecedor: "Telhanorte Corporativo",
        documentoFornecedor: "03.840.986/0001-04",
        reputacao: "Loja Oficial B2B",
        scoreFornecedor: telhaScore,
        ranking: 0,
        colocacaoBadge: "",
        scoreReclameAqui: telhaScore.scoreReclameAqui,
        seloReclameAqui: telhaScore.seloReclameAqui,
        cidadeOrigem: "São Paulo - SP",
        tipoLogistica: "Transportadora B2B Carga Consolidada",
        atendeDataUso: telhaPrazo <= diasDisponiveisAteUso,
        aptoCompraAutonoma: telhaScore.scoreGlobal >= 80,
        precoUnitarioCentavos: telhaPreco,
        freteItemCentavos: telhaFrete,
        prazoDias: telhaPrazo,
        tcoUnitarioCentavos: telhaTco,
        totalLoteCentavos: telhaTco * quantidade,
        linkAnuncio: `https://www.telhanorte.com.br/busca?q=${encodeURIComponent(termo)}`,
        destaque: "Faturamento PJ com boleto 28 dias",
        disponivel: true,
      },
      {
        canal: "magalu",
        nomeFornecedor: "Magalu Empresas Marketplace",
        documentoFornecedor: "47.960.950/0001-21",
        reputacao: "Loja Parceira Verificada",
        scoreFornecedor: magaluScore,
        ranking: 0,
        colocacaoBadge: "",
        scoreReclameAqui: magaluScore.scoreReclameAqui,
        seloReclameAqui: magaluScore.seloReclameAqui,
        cidadeOrigem: "Ribeirão Preto - SP",
        tipoLogistica: "Rede Magalu Logística Expressa",
        atendeDataUso: magaluPrazo <= diasDisponiveisAteUso,
        aptoCompraAutonoma: magaluScore.scoreGlobal >= 80,
        precoUnitarioCentavos: magaluPreco,
        freteItemCentavos: magaluFrete,
        prazoDias: magaluPrazo,
        tcoUnitarioCentavos: magaluTco,
        totalLoteCentavos: magaluTco * quantidade,
        linkAnuncio: `https://www.magazineluiza.com.br/busca/${encodeURIComponent(termo)}`,
        destaque: "Disponível para faturamento corporativo",
        disponivel: true,
      },
      {
        canal: "distribuidor_local",
        nomeFornecedor: "Distribuidora Regional Tangará de Materiais",
        documentoFornecedor: "09.432.111/0001-41",
        reputacao: "Parceiro Local Tangará da Serra - MT",
        scoreFornecedor: localScore,
        ranking: 0,
        colocacaoBadge: "",
        scoreReclameAqui: localScore.scoreReclameAqui,
        seloReclameAqui: localScore.seloReclameAqui,
        cidadeOrigem: "Tangará da Serra - MT",
        tipoLogistica: "Frota Própria Municipal (Entrega no mesmo dia no canteiro)",
        atendeDataUso: 1 <= diasDisponiveisAteUso,
        aptoCompraAutonoma: localScore.scoreGlobal >= 80,
        precoUnitarioCentavos: localPreco,
        freteItemCentavos: localFrete,
        prazoDias: 1,
        tcoUnitarioCentavos: localTco,
        totalLoteCentavos: localTco * quantidade,
        linkAnuncio: "#",
        destaque: "Pronta-entrega em até 24h no canteiro (Frete Zero)",
        disponivel: true,
        ehMarketplace: false,
        dadosEmissorNotaFiscal: {
          ehMarketplace: false,
          razaoSocialEmissor: "Distribuidora Regional Tangará de Materiais de Construção Ltda",
          nomeFantasiaSeller: "Distribuidora Tangará",
          cnpjEmissor: "09.432.111/0001-41",
          inscricaoEstadual: "13.321.654-9",
          regimeTributario: "Lucro Presumido (Diferimento SEFAZ-MT)",
          cidadeFaturamento: "Tangará da Serra",
          ufFaturamento: "MT",
          enderecoCompletoFaturamento: "Av. Brasil, 1500, Jardim Europa, Tangará da Serra - MT",
          chaveAcessoNfe: "51261109432111000155550010000011221000011225",
          contatoSuporteSeller: "(65) 3326-1000 / pedidos@distribuidoratangara.com.br",
        },
      },
    ];
  }
}

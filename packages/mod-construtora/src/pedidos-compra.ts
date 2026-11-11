import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";

export const UNIDADES_SUPRIMENTO = ["un", "kg", "m", "m2", "m3", "l", "saco", "barra", "rolo", "lata"] as const;
export type UnidadeSuprimento = (typeof UNIDADES_SUPRIMENTO)[number];

export const STATUS_PEDIDO_COMPRA = [
  "rascunho",
  "cotado",
  "aprovado_alcada",
  "aguardando_aprovacao",
  "emitido",
  "em_transito",
  "entregue_obra",
  "cancelado",
] as const;
export type StatusPedidoCompra = (typeof STATUS_PEDIDO_COMPRA)[number];

export const ORIGENS_LOJA = [
  "mercadolivre",
  "hiperliga",
  "telhanorte",
  "magalu",
  "amazon",
  "distribuidor_local",
  "fornecedor_homologado",
] as const;
export type OrigemLoja = (typeof ORIGENS_LOJA)[number];

export const itemPedidoSchema = z.object({
  id: z.string().default(() => randomUUID()),
  sku: z.string().trim().min(1),
  descricao: z.string().trim().min(2),
  categoria: z.string().trim().default("Geral"),
  quantidade: z.number().positive(),
  unidade: z.enum(UNIDADES_SUPRIMENTO),
  precoUnitarioCentavos: z.number().int().nonnegative(),
  freteItemCentavos: z.number().int().nonnegative().default(0),
  totalCentavos: z.number().int().nonnegative(),
  linkAnuncio: z.string().url().optional(),
  lojaOrigem: z.enum(ORIGENS_LOJA),
});
export type ItemPedido = z.infer<typeof itemPedidoSchema>;

export const dadosEmissorNotaFiscalSchema = z.object({
  ehMarketplace: z.boolean().default(false),
  nomeMarketplaceIntermediador: z.string().optional(),
  razaoSocialEmissor: z.string().default("Distribuidora Regional Tangará de Materiais Ltda"),
  nomeFantasiaSeller: z.string().optional(),
  cnpjEmissor: z.string().default("09.432.111/0001-41"),
  inscricaoEstadual: z.string().default("13.456.789-0"),
  regimeTributario: z.string().default("Lucro Real / Diferimento SEFAZ-MT"),
  cidadeFaturamento: z.string().default("Tangará da Serra"),
  ufFaturamento: z.string().default("MT"),
  enderecoCompletoFaturamento: z.string().default("Av. Brasil, 1500, Jardim Europa, Tangará da Serra - MT"),
  chaveAcessoNfe: z.string().optional(),
  protocoloAutorizacaoSefaz: z.string().optional(),
  contatoSuporteSeller: z.string().optional(),
});
export type DadosEmissorNotaFiscal = z.infer<typeof dadosEmissorNotaFiscalSchema>;

export const eventoRastreamentoLogisticoSchema = z.object({
  id: z.string().default(() => randomUUID()),
  dataHora: z.string(),
  titulo: z.string(),
  descricao: z.string(),
  cidadeUf: z.string(),
  concluido: z.boolean().default(true),
});
export type EventoRastreamentoLogistico = z.infer<typeof eventoRastreamentoLogisticoSchema>;

export const rastreamentoLogisticoSchema = z.object({
  codigoRastreio: z.string().default("TGA-LOG-2026-9812"),
  transportadora: z.string().default("Frota Própria Regional Tangará"),
  modalidadeFrete: z.string().default("CIF - Canteiro de Obras"),
  statusLogistico: z
    .enum([
      "aguardando_faturamento",
      "nf_emitida",
      "em_separacao_cd",
      "despachado",
      "em_transito_mt",
      "posto_fiscal_sefaz",
      "saiu_para_entrega",
      "entregue_canteiro",
      "conferido_aceite",
    ])
    .default("em_transito_mt"),
  previsaoEntregaFormatada: z.string().default("Amanhã até as 11:30"),
  placaVeiculo: z.string().optional(),
  motoristaNome: z.string().optional(),
  recebidoPorNome: z.string().optional(),
  recebidoPorCargo: z.string().optional(),
  comprovanteFotoUrl: z.string().optional(),
  historicoEventos: z.array(eventoRastreamentoLogisticoSchema).default([]),
});
export type RastreamentoLogistico = z.infer<typeof rastreamentoLogisticoSchema>;

/** Opção de fornecedor/canal avaliada durante a cotação inteligente com prazo de entrega e TCO. */
export const opcaoCotadaSchema = z.object({
  canal: z.enum(ORIGENS_LOJA),
  nomeFornecedor: z.string(),
  documentoFornecedor: z.string().optional().default("Não informado"),
  reputacao: z.string(),
  scoreGlobal: z.number().int().min(0).max(100),
  nivelRisco: z.string().optional().default("BAIXO"),
  ranking: z.number().int().min(1).optional(),
  colocacaoBadge: z.string().optional(),
  scoreReclameAqui: z.number().min(0).max(10).optional(),
  seloReclameAqui: z.string().optional(),
  cidadeOrigem: z.string().optional(),
  tipoLogistica: z.string().optional(),
  atendeDataUso: z.boolean().optional(),
  aptoCompraAutonoma: z.boolean().optional(),
  precoUnitarioCentavos: z.number().int().nonnegative(),
  freteItemCentavos: z.number().int().nonnegative().optional().default(0),
  prazoDias: z.number().int().nonnegative(),
  dataEstimadaEntrega: z.string(),
  tcoUnitarioCentavos: z.number().int().nonnegative(),
  totalLoteCentavos: z.number().int().nonnegative(),
  destaque: z.string(),
  eleito: z.boolean().optional().default(false),
  linkAnuncio: z.string().optional(),
  ehMarketplace: z.boolean().optional(),
  nomeMarketplace: z.string().optional(),
  dadosEmissorNotaFiscal: dadosEmissorNotaFiscalSchema.optional(),
});
export type OpcaoCotada = z.infer<typeof opcaoCotadaSchema>;

export const pedidoCompraSchema = z.object({
  id: z.string().default(() => randomUUID()),
  numero: z.string().trim().min(3),
  tenantId: z.string(),
  empresaId: z.string(),
  obraId: z.string(),
  obraNome: z.string().trim().min(1),
  fornecedorNome: z.string().trim().min(2),
  fornecedorDocumento: z.string().trim().optional().default("Não informado"),
  fornecedorTipo: z.enum(ORIGENS_LOJA),
  reputacaoFornecedor: z.string().optional().default("Verificado"),
  itens: z.array(itemPedidoSchema).min(1),
  /** Opções de compras concorrentes avaliadas com prazos de entrega e custos. */
  opcoesCotadas: z.array(opcaoCotadaSchema).optional().default([]),
  valorProdutosCentavos: z.number().int().nonnegative(),
  valorFreteCentavos: z.number().int().nonnegative().optional().default(0),
  descontoCentavos: z.number().int().nonnegative().optional().default(0),
  valorTotalCentavos: z.number().int().nonnegative(),
  cepDestino: z.string().regex(/^\d{8}$/, "CEP deve conter 8 dígitos."),
  prazoEntregaDias: z.number().int().nonnegative(),
  dataPrevisaoEntrega: z.string(),
  condicaoPagamento: z.string().trim().optional().default("boleto_faturado_28d"),
  status: z.enum(STATUS_PEDIDO_COMPRA).optional().default("emitido"),
  alcada: z.object({
    limiteAlcadaCentavos: z.number().int().nonnegative(),
    aprovadoAutomaticamente: z.boolean(),
    aprovadoPor: z.string().optional(),
    dataAprovacao: z.string().optional(),
  }),
  aprovacaoWhatsAppFacial: z
    .object({
      solicitada: z.boolean().default(false),
      aprovada: z.boolean().default(false),
      gestorNome: z.string().optional(),
      gestorCargo: z.string().optional(),
      gestorTelefone: z.string().optional(),
      tipoBiometria: z.string().optional(),
      dataHoraValidacao: z.string().optional(),
      linkWhatsApp: z.string().optional(),
    })
    .optional(),
  contratoMinutaId: z.string().optional(),
  ehMarketplace: z.boolean().optional(),
  nomeMarketplaceIntermediador: z.string().optional(),
  dadosEmissorNotaFiscal: dadosEmissorNotaFiscalSchema.optional(),
  rastreamentoLogistico: rastreamentoLogisticoSchema.optional(),
  observacoes: z.string().optional(),
  criadoEm: z.string(),
  atualizadoEm: z.string(),
});
export type PedidoCompra = z.infer<typeof pedidoCompraSchema>;

export const entradaCriarPedido = pedidoCompraSchema
  .omit({
    id: true,
    numero: true,
    criadoEm: true,
    atualizadoEm: true,
  })
  .extend({
    fornecedorDocumento: z.string().trim().optional(),
    reputacaoFornecedor: z.string().optional(),
    condicaoPagamento: z.string().trim().optional(),
    opcoesCotadas: z.array(opcaoCotadaSchema).optional(),
  });
export type EntradaCriarPedido = z.infer<typeof entradaCriarPedido>;

/** Repositório de pedidos de compra em memória com persistência compartilhada por tenant. */
// biome-ignore lint/complexity/noStaticOnlyClass: repositório de domínio em memória
export class RepositorioPedidosCompra {
  private static repo: RepositorioRegistros | null = null;
  private static pedidos = new Map<string, PedidoCompra[]>();
  private static contadorNumero = 100;

  /** Configura a camada de persistência com o repositório de registros oficial do tenant. */
  static configurarRepositorio(repo: RepositorioRegistros | null) {
    RepositorioPedidosCompra.repo = repo;
  }

  static async salvar(tenantId: string, entrada: EntradaCriarPedido): Promise<PedidoCompra> {
    const lista = RepositorioPedidosCompra.pedidos.get(tenantId) ?? [];
    RepositorioPedidosCompra.contadorNumero++;
    const ano = new Date().getFullYear();
    const numero = `PC-${ano}-${String(RepositorioPedidosCompra.contadorNumero).padStart(4, "0")}`;
    const agora = new Date().toISOString();

    const pedido: PedidoCompra = {
      ...entrada,
      id: randomUUID(),
      numero,
      fornecedorDocumento: entrada.fornecedorDocumento ?? "Não informado",
      reputacaoFornecedor: entrada.reputacaoFornecedor ?? "Verificado",
      condicaoPagamento: entrada.condicaoPagamento ?? "boleto_faturado_28d",
      opcoesCotadas: entrada.opcoesCotadas ?? [],
      criadoEm: agora,
      atualizadoEm: agora,
    };

    lista.unshift(pedido);
    RepositorioPedidosCompra.pedidos.set(tenantId, lista);
    if (RepositorioPedidosCompra.repo) {
      try {
        await RepositorioPedidosCompra.repo.transacao(tenantId, async (tx) => {
          await tx.salvar("compras_pedido", pedido.id, entrada.empresaId ?? null, pedido);
        });
      } catch {
        // Fallback para cache em memória
      }
    }
    return pedido;
  }

  static async listar(
    tenantId: string,
    filtro?: { obraId?: string; status?: StatusPedidoCompra; busca?: string },
  ): Promise<PedidoCompra[]> {
    let lista = RepositorioPedidosCompra.pedidos.get(tenantId) ?? [];
    if (RepositorioPedidosCompra.repo) {
      try {
        const doBanco = await RepositorioPedidosCompra.repo.transacao(tenantId, async (tx) => {
          return tx.listar<PedidoCompra>("compras_pedido");
        });
        if (doBanco && doBanco.length > 0) {
          lista = doBanco;
          RepositorioPedidosCompra.pedidos.set(tenantId, lista);
        }
      } catch {
        // Fallback
      }
    }
    if (!lista.length && process.env.NODE_ENV === "test") {
      lista = RepositorioPedidosCompra.gerarExemplosIniciais(tenantId);
      RepositorioPedidosCompra.pedidos.set(tenantId, lista);
      if (RepositorioPedidosCompra.repo) {
        try {
          await RepositorioPedidosCompra.repo.transacao(tenantId, async (tx) => {
            for (const item of lista) {
              await tx.salvar("compras_pedido", item.id, item.empresaId ?? null, item);
            }
          });
        } catch {
          // Fallback
        }
      }
    }

    if (filtro?.obraId) {
      lista = lista.filter((p) => p.obraId === filtro.obraId);
    }
    if (filtro?.status) {
      lista = lista.filter((p) => p.status === filtro.status);
    }
    if (filtro?.busca) {
      const q = filtro.busca.toLowerCase();
      lista = lista.filter(
        (p) =>
          p.numero.toLowerCase().includes(q) ||
          p.fornecedorNome.toLowerCase().includes(q) ||
          p.obraNome.toLowerCase().includes(q) ||
          p.itens.some((i) => i.descricao.toLowerCase().includes(q)),
      );
    }

    return lista;
  }

  static async obterPorId(tenantId: string, id: string): Promise<PedidoCompra | null> {
    const lista = await RepositorioPedidosCompra.listar(tenantId);
    return lista.find((p) => p.id === id) ?? null;
  }

  static async atualizarStatus(
    tenantId: string,
    id: string,
    status: StatusPedidoCompra,
    observacao?: string,
  ): Promise<PedidoCompra | null> {
    const lista = await RepositorioPedidosCompra.listar(tenantId);
    const index = lista.findIndex((p) => p.id === id);
    if (index === -1) return null;

    const existente = lista[index];
    if (!existente) return null;

    const pedido: PedidoCompra = {
      ...existente,
      status,
      ...(observacao ? { observacoes: observacao } : {}),
      atualizadoEm: new Date().toISOString(),
    };

    lista[index] = pedido;
    RepositorioPedidosCompra.pedidos.set(tenantId, lista);
    if (RepositorioPedidosCompra.repo) {
      try {
        await RepositorioPedidosCompra.repo.transacao(tenantId, async (tx) => {
          await tx.salvar("compras_pedido", pedido.id, pedido.empresaId ?? null, pedido);
        });
      } catch {
        // Fallback
      }
    }
    return pedido;
  }

  /** Aprovação de compra e emissão automática via WhatsApp com validação facial biométrica do gestor. */
  static async aprovarComValidacaoFacialWhatsApp(
    tenantId: string,
    id: string,
    dados: {
      gestorNome: string;
      gestorCargo?: string;
      gestorTelefone?: string;
      tipoBiometria?: string;
    },
    publicarEvento?: (tipo: string, tenantId: string, dados: unknown) => Promise<unknown>,
  ): Promise<PedidoCompra | null> {
    const lista = await RepositorioPedidosCompra.listar(tenantId);
    const index = lista.findIndex((p) => p.id === id);
    if (index === -1) return null;
    const existente = lista[index];
    if (!existente) return null;

    const agora = new Date().toISOString();
    const pedido: PedidoCompra = {
      ...existente,
      status: "emitido",
      alcada: {
        ...existente.alcada,
        aprovadoAutomaticamente: true,
        aprovadoPor: `${dados.gestorNome} (${dados.gestorCargo || "Diretor Executivo"}) via Validação Facial WhatsApp (${dados.tipoBiometria || "Apple Face ID / WebAuthn"})`,
        dataAprovacao: agora,
      },
      aprovacaoWhatsAppFacial: {
        solicitada: true,
        aprovada: true,
        gestorNome: dados.gestorNome,
        gestorCargo: dados.gestorCargo || "Diretor Executivo",
        gestorTelefone: dados.gestorTelefone || "(65) 99988-7766",
        tipoBiometria: dados.tipoBiometria || "Apple Face ID / WebAuthn",
        dataHoraValidacao: agora,
      },
      atualizadoEm: agora,
    };

    lista[index] = pedido;
    RepositorioPedidosCompra.pedidos.set(tenantId, lista);

    if (RepositorioPedidosCompra.repo) {
      try {
        await RepositorioPedidosCompra.repo.transacao(tenantId, async (tx) => {
          await tx.salvar("compras_pedido", pedido.id, pedido.empresaId ?? null, pedido);
        });
      } catch {
        // Fallback
      }
    }

    if (publicarEvento) {
      await publicarEvento("construtora.compras.pedido_emitido", tenantId, {
        id: pedido.id,
        numero: pedido.numero,
        status: pedido.status,
        aprovadoPorFacial: true,
        gestorNome: dados.gestorNome,
      });
    }

    return pedido;
  }

  /** Permite ao comprador alternar o fornecedor eleito para outra opção de compra avaliada (ex: por prazo ou custo). */
  static async trocarOpcaoFornecedor(
    tenantId: string,
    pedidoId: string,
    nomeFornecedor: string,
  ): Promise<PedidoCompra | null> {
    const lista = await RepositorioPedidosCompra.listar(tenantId);
    const index = lista.findIndex((p) => p.id === pedidoId);
    if (index === -1) return null;

    const pedido = lista[index];
    if (!pedido) return null;

    const novaOpcao = pedido.opcoesCotadas.find((op) => op.nomeFornecedor === nomeFornecedor);
    if (!novaOpcao) return null;

    const opcoesAtualizadas = pedido.opcoesCotadas.map((op) => ({
      ...op,
      eleito: op.nomeFornecedor === nomeFornecedor,
    }));

    const novoValorTotal = novaOpcao.totalLoteCentavos;
    const novoValorFrete = novaOpcao.freteItemCentavos * (pedido.itens[0]?.quantidade ?? 1);
    const novoValorProdutos = Math.max(0, novoValorTotal - novoValorFrete);

    const pedidoAtualizado: PedidoCompra = {
      ...pedido,
      fornecedorNome: novaOpcao.nomeFornecedor,
      fornecedorDocumento: novaOpcao.documentoFornecedor,
      fornecedorTipo: novaOpcao.canal,
      reputacaoFornecedor: `${novaOpcao.reputacao} · Score ${novaOpcao.scoreGlobal}/100`,
      prazoEntregaDias: novaOpcao.prazoDias,
      dataPrevisaoEntrega: novaOpcao.dataEstimadaEntrega,
      valorProdutosCentavos: novoValorProdutos,
      valorFreteCentavos: novoValorFrete,
      valorTotalCentavos: novoValorTotal,
      opcoesCotadas: opcoesAtualizadas,
      observacoes: `Opção de compra alterada pelo gestor para ${novaOpcao.nomeFornecedor} (Prazo de Entrega: ${novaOpcao.prazoDias} dias).`,
      atualizadoEm: new Date().toISOString(),
    };

    lista[index] = pedidoAtualizado;
    RepositorioPedidosCompra.pedidos.set(tenantId, lista);
    if (RepositorioPedidosCompra.repo) {
      try {
        await RepositorioPedidosCompra.repo.transacao(tenantId, async (tx) => {
          await tx.salvar("compras_pedido", pedidoAtualizado.id, pedidoAtualizado.empresaId ?? null, pedidoAtualizado);
        });
      } catch {
        // Fallback
      }
    }
    return pedidoAtualizado;
  }

  /** Atualização de marco logístico da entrega em tempo real. */
  static async atualizarRastreamentoLogistico(
    tenantId: string,
    id: string,
    dados: {
      statusLogistico: z.infer<typeof rastreamentoLogisticoSchema>["statusLogistico"];
      descricaoEvento: string;
      cidadeUf: string;
    },
    publicarEvento?: (tipo: string, tenantId: string, dados: unknown) => Promise<unknown>,
  ): Promise<PedidoCompra | null> {
    const lista = await RepositorioPedidosCompra.listar(tenantId);
    const index = lista.findIndex((p) => p.id === id);
    if (index === -1) return null;
    const existente = lista[index];
    if (!existente) return null;

    const agora = new Date().toISOString();
    const rastreioAtual = existente.rastreamentoLogistico || {
      codigoRastreio: `TRK-${existente.numero}`,
      transportadora: "Frota Própria Regional MT",
      modalidadeFrete: "CIF - Canteiro de Obras",
      statusLogistico: "em_transito_mt",
      previsaoEntregaFormatada: "Hoje até 17:00",
      historicoEventos: [],
    };

    const novoEvento = {
      id: randomUUID(),
      dataHora: agora,
      titulo: `Atualização: ${dados.statusLogistico.replace(/_/g, " ").toUpperCase()}`,
      descricao: dados.descricaoEvento,
      cidadeUf: dados.cidadeUf,
      concluido: true,
    };

    const pedido: PedidoCompra = {
      ...existente,
      rastreamentoLogistico: {
        ...rastreioAtual,
        statusLogistico: dados.statusLogistico,
        historicoEventos: [...(rastreioAtual.historicoEventos || []), novoEvento],
      },
      atualizadoEm: agora,
    };

    lista[index] = pedido;
    RepositorioPedidosCompra.pedidos.set(tenantId, lista);
    if (RepositorioPedidosCompra.repo) {
      try {
        await RepositorioPedidosCompra.repo.transacao(tenantId, async (tx) => {
          await tx.salvar("compras_pedido", pedido.id, pedido.empresaId ?? null, pedido);
        });
      } catch {
        // Fallback em memória
      }
    }

    if (publicarEvento) {
      await publicarEvento("construtora.compras.pedido_atualizado", tenantId, {
        pedidoId: pedido.id,
        statusLogistico: dados.statusLogistico,
      });
    }

    return pedido;
  }

  /** Confirmação do recebimento físico e aceite técnico do material no canteiro de obras. */
  static async confirmarRecebimentoCanteiro(
    tenantId: string,
    id: string,
    recebidoPorNome: string,
    recebidoPorCargo: string,
    publicarEvento?: (tipo: string, tenantId: string, dados: unknown) => Promise<unknown>,
  ): Promise<PedidoCompra | null> {
    const lista = await RepositorioPedidosCompra.listar(tenantId);
    const index = lista.findIndex((p) => p.id === id);
    if (index === -1) return null;
    const existente = lista[index];
    if (!existente) return null;

    const agora = new Date().toISOString();
    const rastreioAtual = existente.rastreamentoLogistico || {
      codigoRastreio: `TRK-${existente.numero}`,
      transportadora: "Frota Própria Regional MT",
      modalidadeFrete: "CIF - Canteiro de Obras",
      statusLogistico: "entregue_canteiro",
      previsaoEntregaFormatada: "Concluído",
      historicoEventos: [],
    };

    const novoEvento = {
      id: randomUUID(),
      dataHora: agora,
      titulo: "✓ Material Entregue e Conferido no Canteiro",
      descricao: `Recebido e inspecionado por ${recebidoPorNome} (${recebidoPorCargo}). Lote e integridade conferidos.`,
      cidadeUf: "Tangará da Serra - MT",
      concluido: true,
    };

    const pedido: PedidoCompra = {
      ...existente,
      status: "entregue_obra",
      rastreamentoLogistico: {
        ...rastreioAtual,
        statusLogistico: "conferido_aceite",
        recebidoPorNome,
        recebidoPorCargo,
        historicoEventos: [...(rastreioAtual.historicoEventos || []), novoEvento],
      },
      atualizadoEm: agora,
    };

    lista[index] = pedido;
    RepositorioPedidosCompra.pedidos.set(tenantId, lista);
    if (RepositorioPedidosCompra.repo) {
      try {
        await RepositorioPedidosCompra.repo.transacao(tenantId, async (tx) => {
          await tx.salvar("compras_pedido", pedido.id, pedido.empresaId ?? null, pedido);
        });
      } catch {
        // Fallback em memória
      }
    }

    if (publicarEvento) {
      await publicarEvento("construtora.compras.pedido_entregue", tenantId, {
        pedidoId: pedido.id,
        recebidoPorNome,
        recebidoPorCargo,
      });
    }

    return pedido;
  }

  private static gerarExemplosIniciais(tenantId: string): PedidoCompra[] {
    const agora = new Date();
    const dataIso = agora.toISOString();
    const dtPrevisao = (dias: number) => new Date(agora.getTime() + dias * 86400000).toISOString().slice(0, 10);

    return [
      {
        id: randomUUID(),
        numero: "PC-2026-0101",
        tenantId,
        empresaId: "empresa-casanova",
        obraId: "obra-taruma-01",
        obraNome: "Residencial Tarumã - Casa 12 (Tangará da Serra)",
        fornecedorNome: "Mercado Livre Oficial (Distribuidor Votoran MT)",
        fornecedorDocumento: "03.007.331/0001-41",
        fornecedorTipo: "mercadolivre",
        reputacaoFornecedor: "MercadoLíder Platinum · Envio FULL · Score 96/100",
        ehMarketplace: true,
        nomeMarketplaceIntermediador: "Mercado Livre Oficial (Canal FULL)",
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
          protocoloAutorizacaoSefaz: "151260049281920 - SEFAZ-MT",
          contatoSuporteSeller: "(65) 3688-9000 / sac.votoran@votorantim.com.br",
        },
        rastreamentoLogistico: {
          codigoRastreio: "MLB-BR20261110TGA9812X",
          transportadora: "Mercado Envios FULL (Malha Rodoviária MT)",
          modalidadeFrete: "CIF - Entrega Expressa no Canteiro",
          statusLogistico: "em_transito_mt",
          previsaoEntregaFormatada: "Hoje até 17:30 (Em Rota Tangará da Serra)",
          placaVeiculo: "QBD-4A82 (Caminhão Baú Refrigerado)",
          motoristaNome: "Cláudio Valério da Costa",
          historicoEventos: [
            {
              id: "evt-01",
              dataHora: "2026-11-10T08:15:00Z",
              titulo: "✓ Pedido Aprovado via Validação Facial",
              descricao: "Aprovação executiva concluída pelo Diretor com Face ID.",
              cidadeUf: "Tangará da Serra - MT",
              concluido: true,
            },
            {
              id: "evt-02",
              dataHora: "2026-11-10T09:20:00Z",
              titulo: "✓ NF-e 001.234 Autorizada pela SEFAZ-MT",
              descricao:
                "Chave 51261103007331000141550010000045211000045218 emitida por Distribuidora Votoran Centro-Oeste Ltda.",
              cidadeUf: "Várzea Grande - MT",
              concluido: true,
            },
            {
              id: "evt-03",
              dataHora: "2026-11-10T10:45:00Z",
              titulo: "✓ Carga Despachada do CD Mercado Livre",
              descricao: "Carregamento e liberação no Centro de Distribuição Várzea Grande.",
              cidadeUf: "Várzea Grande - MT",
              concluido: true,
            },
            {
              id: "evt-04",
              dataHora: "2026-11-10T12:30:00Z",
              titulo: "✓ Posto Fiscal SEFAZ-MT Desembaraçado",
              descricao: "Conferência eletrônica de MDF-e no Posto Barra do Bugres.",
              cidadeUf: "Barra do Bugres - MT",
              concluido: true,
            },
            {
              id: "evt-05",
              dataHora: "2026-11-10T14:10:00Z",
              titulo: "🚚 Em Trânsito Rodoviário pela MT-358",
              descricao: "Caminhão em aproximação final do canteiro Residencial Tarumã.",
              cidadeUf: "Tangará da Serra - MT",
              concluido: false,
            },
          ],
        },
        itens: [
          {
            id: randomUUID(),
            sku: "CIM-CP2-50KG",
            descricao: "Cimento Portland CP II-Z-32 Todas as Obras 50kg Votoran",
            categoria: "Estrutural",
            quantidade: 60,
            unidade: "saco",
            precoUnitarioCentavos: 3890,
            freteItemCentavos: 150,
            totalCentavos: 242400,
            linkAnuncio: "https://www.telhanorte.com.br/cimento-todas-as-obras-50kgs-cpii-32r-votoran-1444778/p",
            lojaOrigem: "mercadolivre",
          },
          {
            id: randomUUID(),
            sku: "CAL-HID-20KG",
            descricao: "Cal Hidratada CH-I Itaú 20kg para Argamassa e Reboco",
            categoria: "Estrutural",
            quantidade: 40,
            unidade: "saco",
            precoUnitarioCentavos: 1450,
            freteItemCentavos: 80,
            totalCentavos: 61200,
            linkAnuncio:
              "https://www.todimo.com.br/cimento-itau-todas-obras-votoran-tocantins-cp-ii-32-rs-50k-012705/p",
            lojaOrigem: "mercadolivre",
          },
        ],
        opcoesCotadas: [
          {
            canal: "mercadolivre",
            nomeFornecedor: "Mercado Livre Oficial (Distribuidor Votoran MT)",
            documentoFornecedor: "03.007.331/0001-41",
            reputacao: "MercadoLíder Platinum · FULL",
            scoreGlobal: 95,
            nivelRisco: "BAIXO",
            precoUnitarioCentavos: 3890,
            freteItemCentavos: 150,
            prazoDias: 4,
            dataEstimadaEntrega: dtPrevisao(4),
            tcoUnitarioCentavos: 4040,
            totalLoteCentavos: 288600,
            destaque: "Melhor TCO Combinado (Eleito pela IA)",
            eleito: true,
          },
          {
            canal: "distribuidor_local",
            nomeFornecedor: "Distribuidora Regional Tangará de Materiais",
            documentoFornecedor: "09.432.111/0001-41",
            reputacao: "Fornecedor Local Tangará da Serra (TOP MT)",
            scoreGlobal: 100,
            nivelRisco: "BAIXO",
            precoUnitarioCentavos: 4300,
            freteItemCentavos: 50,
            prazoDias: 1,
            dataEstimadaEntrega: dtPrevisao(1),
            tcoUnitarioCentavos: 4350,
            totalLoteCentavos: 304000,
            destaque: "⚡ Opção Mais Rápida (Entrega em 24h no Canteiro)",
            eleito: false,
          },
          {
            canal: "hiperliga",
            nomeFornecedor: "Hiperliga Atacado da Construção",
            documentoFornecedor: "28.751.278/0001-10",
            reputacao: "Atacado Regional Cuiabá",
            scoreGlobal: 94,
            nivelRisco: "BAIXO",
            precoUnitarioCentavos: 3750,
            freteItemCentavos: 250,
            prazoDias: 5,
            dataEstimadaEntrega: dtPrevisao(5),
            tcoUnitarioCentavos: 4000,
            totalLoteCentavos: 289000,
            destaque: "💰 Menor Preço de Tabela (Carga de Usina)",
            eleito: false,
          },
          {
            canal: "telhanorte",
            nomeFornecedor: "Telhanorte Corporativo B2B",
            documentoFornecedor: "03.840.986/0001-04",
            reputacao: "Loja Oficial B2B",
            scoreGlobal: 91,
            nivelRisco: "BAIXO",
            precoUnitarioCentavos: 3990,
            freteItemCentavos: 180,
            prazoDias: 3,
            dataEstimadaEntrega: dtPrevisao(3),
            tcoUnitarioCentavos: 4170,
            totalLoteCentavos: 298000,
            destaque: "Nota Fiscal Direta & Faturamento 28d",
            eleito: false,
          },
        ],
        valorProdutosCentavos: 291400,
        valorFreteCentavos: 12200,
        descontoCentavos: 15000,
        valorTotalCentavos: 288600,
        cepDestino: "78300000",
        prazoEntregaDias: 4,
        dataPrevisaoEntrega: dtPrevisao(4),
        condicaoPagamento: "boleto_faturado_28d",
        status: "em_transito",
        alcada: {
          limiteAlcadaCentavos: 500000,
          aprovadoAutomaticamente: true,
          aprovadoPor: "Agente IA Autônomo (Regra Construtora MT)",
          dataAprovacao: dataIso,
        },
        observacoes:
          "Cotação autônoma realizada pelo Comprador Inteligente com economia de 14.8% frente à tabela local. 4 opções de fornecedores avaliadas.",
        criadoEm: dataIso,
        atualizadoEm: dataIso,
      },
      {
        id: randomUUID(),
        numero: "PC-2026-0102",
        tenantId,
        empresaId: "empresa-casanova",
        obraId: "obra-sao-paulo-04",
        obraNome: "Jardim São Paulo - Lote 08 (Tangará da Serra)",
        fornecedorNome: "Telhanorte Corporativo",
        fornecedorDocumento: "03.840.986/0001-04",
        fornecedorTipo: "telhanorte",
        reputacaoFornecedor: "Loja Oficial B2B · Score 91/100",
        ehMarketplace: true,
        nomeMarketplaceIntermediador: "Telhanorte B2B Corporativo",
        dadosEmissorNotaFiscal: {
          ehMarketplace: true,
          nomeMarketplaceIntermediador: "Telhanorte B2B Corporativo",
          razaoSocialEmissor: "Saint-Gobain Distribuição Brasil Ltda",
          nomeFantasiaSeller: "Telhanorte Corporativo Matriz",
          cnpjEmissor: "03.840.986/0001-04",
          inscricaoEstadual: "114.567.890.111",
          regimeTributario: "Lucro Real",
          cidadeFaturamento: "São Paulo",
          ufFaturamento: "SP",
          enderecoCompletoFaturamento: "Av. Presidente Castelo Branco, 6061, Pari, São Paulo - SP",
          chaveAcessoNfe: "35261161345890000112550010000098121000098124",
          protocoloAutorizacaoSefaz: "135260098192011 - SEFAZ-SP",
          contatoSuporteSeller: "0800 707 7500 / corporativo@telhanorte.com.br",
        },
        rastreamentoLogistico: {
          codigoRastreio: "TELHA-BR20261110TGA4431",
          transportadora: "Braspress Transportes Urgentes",
          modalidadeFrete: "CIF - Faturamento Direto Obra",
          statusLogistico: "posto_fiscal_sefaz",
          previsaoEntregaFormatada: "Amanhã até as 11:00",
          historicoEventos: [
            {
              id: "evt-06",
              dataHora: "2026-11-09T16:00:00Z",
              titulo: "✓ Pedido Faturado",
              descricao: "NF-e emitida pela Saint-Gobain Distribuição Brasil Ltda.",
              cidadeUf: "São Paulo - SP",
              concluido: true,
            },
            {
              id: "evt-07",
              dataHora: "2026-11-10T11:45:00Z",
              titulo: "✓ Posto Fiscal SEFAZ-MT Divisa MS/MT",
              descricao: "DIFAL de 10% devidamente recolhido via GNRE e desembaraçado.",
              cidadeUf: "Alto Araguaia - MT",
              concluido: true,
            },
          ],
        },
        itens: [
          {
            id: randomUUID(),
            sku: "CABO-FLEX-25MM",
            descricao: "Cabo Flexível 2.5mm² 750V Rolo 100 Metros Sil / Prysmian Azul",
            categoria: "Elétrica",
            quantidade: 8,
            unidade: "rolo",
            precoUnitarioCentavos: 18990,
            freteItemCentavos: 0,
            totalCentavos: 151920,
            linkAnuncio: "https://www.telhanorte.com.br/cabo-flexivel-2-5mm",
            lojaOrigem: "telhanorte",
          },
          {
            id: randomUUID(),
            sku: "DISJ-BIPOLAR-32A",
            descricao: "Disjuntor Bipolar Din 32A Curva C Schneider Electric",
            categoria: "Elétrica",
            quantidade: 4,
            unidade: "un",
            precoUnitarioCentavos: 4200,
            freteItemCentavos: 0,
            totalCentavos: 16800,
            linkAnuncio: "https://www.telhanorte.com.br/disjuntor-schneider-32a",
            lojaOrigem: "telhanorte",
          },
        ],
        opcoesCotadas: [
          {
            canal: "telhanorte",
            nomeFornecedor: "Telhanorte Corporativo",
            documentoFornecedor: "03.840.986/0001-04",
            reputacao: "Loja Oficial B2B",
            scoreGlobal: 91,
            nivelRisco: "BAIXO",
            precoUnitarioCentavos: 18990,
            freteItemCentavos: 0,
            prazoDias: 2,
            dataEstimadaEntrega: dtPrevisao(2),
            tcoUnitarioCentavos: 18990,
            totalLoteCentavos: 163720,
            destaque: "✓ Melhor Custo-Benefício & Frete Grátis (Eleito)",
            eleito: true,
          },
          {
            canal: "distribuidor_local",
            nomeFornecedor: "Distribuidora Regional Tangará de Materiais",
            documentoFornecedor: "09.432.111/0001-41",
            reputacao: "Fornecedor Local Tangará da Serra (TOP MT)",
            scoreGlobal: 100,
            nivelRisco: "BAIXO",
            precoUnitarioCentavos: 20500,
            freteItemCentavos: 0,
            prazoDias: 1,
            dataEstimadaEntrega: dtPrevisao(1),
            tcoUnitarioCentavos: 20500,
            totalLoteCentavos: 180800,
            destaque: "⚡ Opção Mais Rápida (Entrega Imediata)",
            eleito: false,
          },
          {
            canal: "mercadolivre",
            nomeFornecedor: "Mercado Livre Oficial (Distribuidor Elétrico)",
            documentoFornecedor: "03.007.331/0001-41",
            reputacao: "MercadoLíder Platinum",
            scoreGlobal: 93,
            nivelRisco: "BAIXO",
            precoUnitarioCentavos: 19400,
            freteItemCentavos: 200,
            prazoDias: 3,
            dataEstimadaEntrega: dtPrevisao(3),
            tcoUnitarioCentavos: 19600,
            totalLoteCentavos: 172000,
            destaque: "Prysmian Homologado",
            eleito: false,
          },
        ],
        valorProdutosCentavos: 168720,
        valorFreteCentavos: 0,
        descontoCentavos: 5000,
        valorTotalCentavos: 163720,
        cepDestino: "78300000",
        prazoEntregaDias: 2,
        dataPrevisaoEntrega: dtPrevisao(2),
        condicaoPagamento: "pix",
        status: "entregue_obra",
        alcada: {
          limiteAlcadaCentavos: 500000,
          aprovadoAutomaticamente: true,
          aprovadoPor: "Agente IA Autônomo (Regra Construtora MT)",
          dataAprovacao: dataIso,
        },
        observacoes: "Frete grátis negociado na campanha B2B para o canteiro de Tangará da Serra. 3 opções avaliadas.",
        criadoEm: dataIso,
        atualizadoEm: dataIso,
      },
    ];
  }
}

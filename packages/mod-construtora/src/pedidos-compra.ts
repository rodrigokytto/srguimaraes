import { randomUUID } from "node:crypto";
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

export const pedidoCompraSchema = z.object({
  id: z.string().default(() => randomUUID()),
  numero: z.string().trim().min(3),
  tenantId: z.string(),
  empresaId: z.string(),
  obraId: z.string(),
  obraNome: z.string().trim().min(1),
  fornecedorNome: z.string().trim().min(2),
  fornecedorDocumento: z.string().trim().default("Não informado"),
  fornecedorTipo: z.enum(ORIGENS_LOJA),
  reputacaoFornecedor: z.string().default("Verificado"),
  itens: z.array(itemPedidoSchema).min(1),
  valorProdutosCentavos: z.number().int().nonnegative(),
  valorFreteCentavos: z.number().int().nonnegative().default(0),
  descontoCentavos: z.number().int().nonnegative().default(0),
  valorTotalCentavos: z.number().int().nonnegative(),
  cepDestino: z.string().regex(/^\d{8}$/, "CEP deve conter 8 dígitos."),
  prazoEntregaDias: z.number().int().nonnegative(),
  dataPrevisaoEntrega: z.string(),
  condicaoPagamento: z.string().trim().default("boleto_faturado_28d"),
  status: z.enum(STATUS_PEDIDO_COMPRA).default("emitido"),
  alcada: z.object({
    limiteAlcadaCentavos: z.number().int().nonnegative(),
    aprovadoAutomaticamente: z.boolean(),
    aprovadoPor: z.string().optional(),
    dataAprovacao: z.string().optional(),
  }),
  contratoMinutaId: z.string().optional(),
  observacoes: z.string().optional(),
  criadoEm: z.string(),
  atualizadoEm: z.string(),
});
export type PedidoCompra = z.infer<typeof pedidoCompraSchema>;

export const entradaCriarPedido = pedidoCompraSchema.omit({
  id: true,
  numero: true,
  criadoEm: true,
  atualizadoEm: true,
});
export type EntradaCriarPedido = z.infer<typeof entradaCriarPedido>;

/** Repositório de pedidos de compra em memória com persistência compartilhada por tenant. */
// biome-ignore lint/complexity/noStaticOnlyClass: repositório de domínio em memória
export class RepositorioPedidosCompra {
  private static pedidos = new Map<string, PedidoCompra[]>();
  private static contadorNumero = 100;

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
      criadoEm: agora,
      atualizadoEm: agora,
    };

    lista.unshift(pedido);
    RepositorioPedidosCompra.pedidos.set(tenantId, lista);
    return pedido;
  }

  static async listar(
    tenantId: string,
    filtro?: { obraId?: string; status?: StatusPedidoCompra; busca?: string },
  ): Promise<PedidoCompra[]> {
    let lista = RepositorioPedidosCompra.pedidos.get(tenantId) ?? [];
    if (!lista.length) {
      lista = RepositorioPedidosCompra.gerarExemplosIniciais(tenantId);
      RepositorioPedidosCompra.pedidos.set(tenantId, lista);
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
    const lista = RepositorioPedidosCompra.pedidos.get(tenantId) ?? [];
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
    return pedido;
  }

  private static gerarExemplosIniciais(tenantId: string): PedidoCompra[] {
    const agora = new Date();
    const dataIso = agora.toISOString();
    const previsao1 = new Date(agora.getTime() + 4 * 86400000).toISOString().slice(0, 10);
    const previsao2 = new Date(agora.getTime() + 2 * 86400000).toISOString().slice(0, 10);

    return [
      {
        id: randomUUID(),
        numero: "PC-2026-0101",
        tenantId,
        empresaId: "empresa-casanova",
        obraId: "obra-taruma-01",
        obraNome: "Residencial Tarumã - Casa 12 (Tangará da Serra)",
        fornecedorNome: "Mercado Livre Oficial (Distribuidor Votoran MT)",
        fornecedorDocumento: "01.234.567/0001-89",
        fornecedorTipo: "mercadolivre",
        reputacaoFornecedor: "MercadoLíder Platinum · Envio FULL",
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
            linkAnuncio: "https://produto.mercadolivre.com.br/MLB-cimento-votoran-cp2",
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
            linkAnuncio: "https://produto.mercadolivre.com.br/MLB-cal-itau-20kg",
            lojaOrigem: "mercadolivre",
          },
        ],
        valorProdutosCentavos: 291400,
        valorFreteCentavos: 12200,
        descontoCentavos: 15000,
        valorTotalCentavos: 288600,
        cepDestino: "78300000",
        prazoEntregaDias: 4,
        dataPrevisaoEntrega: previsao1,
        condicaoPagamento: "boleto_faturado_28d",
        status: "em_transito",
        alcada: {
          limiteAlcadaCentavos: 500000,
          aprovadoAutomaticamente: true,
          aprovadoPor: "Agente IA Autônomo (Regra Construtora MT)",
          dataAprovacao: dataIso,
        },
        observacoes:
          "Cotação autônoma realizada pelo Comprador Inteligente com economia de 14.8% frente à tabela local.",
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
        fornecedorDocumento: "61.345.890/0001-12",
        fornecedorTipo: "telhanorte",
        reputacaoFornecedor: "Loja Oficial B2B",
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
        valorProdutosCentavos: 168720,
        valorFreteCentavos: 0,
        descontoCentavos: 5000,
        valorTotalCentavos: 163720,
        cepDestino: "78300000",
        prazoEntregaDias: 2,
        dataPrevisaoEntrega: previsao2,
        condicaoPagamento: "pix",
        status: "entregue_obra",
        alcada: {
          limiteAlcadaCentavos: 500000,
          aprovadoAutomaticamente: true,
          aprovadoPor: "Agente IA Autônomo (Regra Construtora MT)",
          dataAprovacao: dataIso,
        },
        observacoes: "Frete grátis negociado na campanha B2B para o canteiro de Tangará da Serra.",
        criadoEm: dataIso,
        atualizadoEm: dataIso,
      },
    ];
  }
}

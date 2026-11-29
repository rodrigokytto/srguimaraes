/**
 * Checkout da loja online da Resolve: grava o pedido no servidor (preço do catálogo, reserva de estoque e cobrança
 * pelo Asaas) em POST /api/loja-resolve/pedidos?site=. Número do pedido e dados de pagamento vêm só da resposta do
 * servidor; sem Asaas configurado ou com erro, devolve a mensagem do servidor e nada é dado como pago.
 */
export type FormaPagamentoLoja = "PIX" | "BOLETO" | "CREDIT_CARD";

export interface EntradaPedidoLoja {
  itens: Array<{ itemId: string; quantidade: number }>;
  forma: FormaPagamentoLoja;
  pagador: { nome: string; cpfCnpj: string; email?: string; telefone?: string };
  entrega?: { cep?: string; bairro?: string; localidade?: string };
  cupom?: string;
  freteId?: string;
}

export interface PedidoLojaCriado {
  pedido: {
    id: string;
    numero: string;
    status: string;
    subtotal: number;
    frete: number;
    desconto: number;
    total: number;
  };
  pagamento: {
    forma: FormaPagamentoLoja;
    invoiceUrl: string | null;
    pixCopiaECola: string | null;
    pixQrCode: string | null;
    linhaDigitavel: string | null;
  };
}

export type ResultadoPedidoLoja = ({ ok: true } & PedidoLojaCriado) | { ok: false; status: number; erro: string };

export async function criarPedidoLojaResolve(
  site: string,
  entrada: EntradaPedidoLoja,
  fetcher: typeof fetch = fetch,
): Promise<ResultadoPedidoLoja> {
  try {
    const r = await fetcher(`/api/loja-resolve/pedidos?site=${encodeURIComponent(site)}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(entrada),
    });
    const corpo = (await r.json().catch(() => ({}))) as Partial<PedidoLojaCriado> & { erro?: string };
    if (!r.ok || !corpo.pedido?.numero || !corpo.pagamento)
      return { ok: false, status: r.status, erro: corpo.erro ?? `O pedido não foi gravado (${r.status}).` };
    return { ok: true, pedido: corpo.pedido, pagamento: corpo.pagamento };
  } catch {
    return { ok: false, status: 0, erro: "Sem conexão com a loja. O pedido não foi gravado." };
  }
}

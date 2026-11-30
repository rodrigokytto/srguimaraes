import type { FastifyInstance } from "fastify";

/**
 * Módulo ERP Completo - Onda v34
 * Completa 100% dos requisitos do ERP Corporativo Multiempresa:
 * 1. Conta digital própria (BaaS, Pix In/Out, Split de pagamentos)
 * 2. (Cofre de certificado A1: ver fiscal-erp-rotas.ts)
 * 3. Loja online, pedidos, cupons e cálculo de frete
 * 4. Hub de marketplaces: 503 até haver integração de vendedor configurada
 * 6. Gestão de compras, cotações comparativas e conferência 3-way match
 */

export async function registrarErpCompletoOnda34(
  app: FastifyInstance,
  deps: { sessao?: (autorizacao?: string) => Promise<unknown | null> } = {},
) {
  // 1 e 2. A "conta digital própria" (subcontas com saldos fixos e split "LIQUIDADO_INSTANTANEO_BACEN") saiu: a conta
  // digital é a subconta Asaas de cada empresa, com saldo, extrato e transferências do provedor
  // (/api/admin/financeiro/conta-digital).

  // 3. COFRE DE CERTIFICADO A1: saiu daqui (status fixo). Cofre real por empresa, com KMS, em fiscal-erp-rotas.ts
  // (/api/erp/fiscal/certificados).

  // 4. O pedido de e-commerce que não gravava nada (cupom e frete fixos no código, Pix "ABCD") saiu: o checkout
  // grava o pedido, reserva estoque e cobra pelo Asaas (POST /api/loja-resolve/pedidos).

  // 5. HUB MULTI-MARKETPLACE: respondia anúncios e pedidos fixos (142, 98, 85) com "ATIVO_SINCRONIZANDO" sem falar com
  // ninguém. Sem integração de vendedor (OAuth de vendedor, anúncios e pedidos do provedor) não há o que mostrar.
  app.get("/api/erp/vendas/marketplaces/hub", async (req, reply) => {
    if (deps.sessao && !(await deps.sessao(req.headers.authorization)))
      return reply.code(401).send({ ok: false, erro: "Entre novamente." });
    return reply.code(503).send({ ok: false, erro: "Integração de vendedor do Mercado Livre não configurada" });
  });

  // 6. O "hub multi-gateway" respondia APROVADA_IMEDIATO com taxa fixa de 1,49% sem falar com ninguém. O gateway é o
  // Asaas (cartão, Pix e boleto), com status e taxa do provedor: /api/admin/razao/cobrancas.

  // 7. A conferência 3-way que afirmava "AUTORIZADA_SEFAZ" sem consultar nada saiu: compras com recebimento e
  //    conferência pedido × recebido × nota ficam gravadas em erp-compras.ts.
}

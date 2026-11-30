/**
 * Pedidos da loja online gravados: checkout com preço do catálogo, reserva de estoque, frete e cupom do cadastro da
 * loja e pagamento pelo Asaas (gateway único do ERP).
 *
 * - Preço vem do catálogo (nunca do corpo); item precisa estar ativo e publicado na loja.
 * - Estoque: a quantidade fica reservada no pedido enquanto aguarda pagamento; disponível = saldo − reservas.
 *   No pagamento confirmado pelo Asaas o saldo do catálogo é baixado e a reserva sai; no cancelamento, só sai a
 *   reserva.
 * - Frete e cupom usam as regras gravadas (simularFrete/simularCupom); frete sob consulta ou cupom inválido
 *   recusam o pedido com o motivo.
 * - Sem ASAAS_API_KEY o checkout responde 503 e nada é gravado.
 * - O título a receber vai para o razão (chave loja:pedido:<id>) e é baixado pelo webhook do Asaas.
 */
import { randomUUID } from "node:crypto";
import { listarPorVinculo, type RepositorioRegistros } from "@plataforma/db";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import { ErroAsaas } from "./asaas-cliente.ts";
import type { ItemCatalogoErp } from "./erp-catalogo-modelo.ts";
import { TIPO_REGISTRO_CATALOGO } from "./erp-catalogo-servico.ts";
import { type CobrancaErp, pagadorSchema, type ServicoCobrancaErp } from "./erp-cobranca-asaas.ts";
import type { CupomLoja } from "./erp-loja-operacao-modelo.ts";
import { type ServicoErpLojaOperacao, TIPO_REGISTRO_CUPOM_LOJA } from "./erp-loja-operacao-servico.ts";
import { criarRotaFinanceiro, type DepsRazao, ErroRazao, type ServicoRazao } from "./erp-razao.ts";

export interface PedidoLoja {
  id: string;
  numero: string;
  empresaId: string;
  status: "aguardando_pagamento" | "pago" | "cancelado";
  itens: Array<{ itemId: string; sku: string; nome: string; quantidade: number; precoUnitario: number; total: number }>;
  /** Quantidade reservada por item enquanto o pedido aguarda pagamento. */
  reservas: Array<{ itemId: string; quantidade: number }>;
  subtotal: number;
  frete: number;
  freteId: string | null;
  desconto: number;
  cupomId: string | null;
  cupomCodigo: string | null;
  total: number;
  clienteNome: string;
  entrega: { cep: string | null; bairro: string | null; localidade: string | null };
  lancamentoId: string;
  cobrancaId: string | null;
  formaPagamento: "PIX" | "BOLETO" | "CREDIT_CARD";
  criadoEm: string;
  atualizadoEm: string;
  pagoEm: string | null;
}

const TIPO_PEDIDO = "erp_loja_pedido";
/** Baixa de estoque/cupom já aplicada no catálogo para o pedido (idempotência do pagamento). */
const TIPO_BAIXA_PEDIDO = "erp_loja_pedido_baixa";
const centavos = (v: number) => Math.round(v * 100);
const reais = (c: number) => Math.round(c) / 100;

const checkoutSchema = z.object({
  itens: z
    .array(z.object({ itemId: z.string().uuid(), quantidade: z.number().int().positive().max(1000) }))
    .min(1)
    .max(50),
  forma: z.enum(["PIX", "BOLETO", "CREDIT_CARD"]),
  pagador: pagadorSchema,
  freteId: z.string().uuid().optional(),
  entrega: z
    .object({
      cep: z
        .string()
        .transform((v) => v.replace(/\D/g, ""))
        .refine((v) => v.length === 8, "CEP inválido.")
        .optional(),
      bairro: z.string().trim().min(1).max(160).optional(),
      localidade: z.string().trim().min(1).max(160).optional(),
      distanciaKm: z.number().min(0).max(1000).optional(),
    })
    .default({}),
  cupom: z.string().trim().min(1).max(80).optional(),
});

export interface DepsPedidosLoja {
  /** Registros do financeiro (pedidos, razão, cobrança). */
  repositorio: RepositorioRegistros;
  /** Registros do catálogo e da operação da loja (itens, cupons). */
  catalogo: RepositorioRegistros;
  loja: ServicoErpLojaOperacao;
  razao: ServicoRazao;
  cobranca: ServicoCobrancaErp;
  sessao: DepsRazao["sessao"];
  resolverSite: (chave: string) => Promise<{ tenantId: string; empresaId: string } | null>;
  agora?: () => Date;
}

export class ServicoPedidosLoja {
  private d: DepsPedidosLoja;
  private agora: () => Date;
  constructor(d: DepsPedidosLoja) {
    this.d = d;
    this.agora = d.agora ?? (() => new Date());
    d.cobranca.aoPagar("loja", (tenant, empresa, c) => this.aoPagar(tenant, empresa, c));
  }

  async listar(tenant: string, empresa: string) {
    const l = await this.d.repositorio.transacao(tenant, (tx) => tx.listar<PedidoLoja>(TIPO_PEDIDO, empresa));
    return l.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  }

  private async reservado(tenant: string, empresa: string) {
    const r = new Map<string, number>();
    // Só os pedidos que ainda seguram estoque, filtrados no banco (não carrega todo o histórico da empresa).
    const pendentes = await this.d.repositorio.transacao(tenant, (tx) =>
      listarPorVinculo<PedidoLoja>(tx, TIPO_PEDIDO, empresa, {
        vinculo: { campo: "status", valor: "aguardando_pagamento" },
        campoOrdem: "criadoEm",
      }),
    );
    for (const p of pendentes) for (const x of p.reservas) r.set(x.itemId, (r.get(x.itemId) ?? 0) + x.quantidade);
    return r;
  }

  async checkout(tenant: string, empresa: string, corpo: unknown) {
    const b = checkoutSchema.parse(corpo);
    if (!this.d.cobranca.asaasDisponivel())
      throw new ErroRazao("Pagamento online não configurado (ASAAS_API_KEY): o pedido não foi gravado.", 503);

    // 1. Itens e preço do catálogo; estoque disponível = saldo − reservas.
    const catalogo = await this.d.catalogo.transacao(tenant, (tx) =>
      tx.listar<ItemCatalogoErp>(TIPO_REGISTRO_CATALOGO, empresa),
    );
    const reservas = await this.reservado(tenant, empresa);
    const quantidades = new Map<string, number>();
    for (const i of b.itens) quantidades.set(i.itemId, (quantidades.get(i.itemId) ?? 0) + i.quantidade);
    const itens: PedidoLoja["itens"] = [];
    const reservar: PedidoLoja["reservas"] = [];
    let pesoKg = 0;
    for (const [itemId, quantidade] of quantidades) {
      const it = catalogo.find((x) => x.id === itemId && !x.excluidoEm);
      if (it?.status !== "ativo" || !it.publicarLoja) throw new ErroRazao("Item indisponível na loja.", 409);
      if (it.controlarEstoque) {
        const disponivel = it.estoqueAtual - (reservas.get(itemId) ?? 0);
        if (quantidade > disponivel)
          throw new ErroRazao(`Estoque insuficiente para ${it.nome}: ${Math.max(0, disponivel)} disponível.`, 409);
        reservar.push({ itemId, quantidade });
      }
      pesoKg += (it.pesoKg ?? 0) * quantidade;
      itens.push({
        itemId,
        sku: it.sku,
        nome: it.nome,
        quantidade,
        precoUnitario: it.preco,
        total: reais(centavos(it.preco) * quantidade),
      });
    }
    const subtotalC = itens.reduce((s, i) => s + centavos(i.total), 0);

    // 2. Frete do cadastro da loja.
    let freteC = 0;
    if (b.freteId) {
      const f = await this.d.loja.simularFrete(tenant, empresa, {
        freteId: b.freteId,
        modalidade: "entrega_material",
        valorPedidoCentavos: subtotalC,
        ...(b.entrega.cep ? { cep: b.entrega.cep } : {}),
        ...(b.entrega.bairro ? { bairro: b.entrega.bairro } : {}),
        ...(b.entrega.localidade ? { localidade: b.entrega.localidade } : {}),
        ...(b.entrega.distanciaKm !== undefined ? { distanciaKm: b.entrega.distanciaKm } : {}),
        ...(pesoKg > 0 ? { pesoKg } : {}),
      });
      if (!f.disponivel || f.valorFreteCentavos === null)
        throw new ErroRazao(`Frete indisponível: ${f.motivo ?? "sem cotação"}.`, 409);
      freteC = f.valorFreteCentavos;
    }

    // 3. Cupom com as regras gravadas.
    let descontoC = 0;
    let cupomId: string | null = null;
    if (b.cupom) {
      const c = await this.d.loja.simularCupom(tenant, empresa, {
        codigo: b.cupom,
        valorPedidoCentavos: subtotalC,
        freteCentavos: freteC,
        ...(b.entrega.bairro ? { bairro: b.entrega.bairro } : {}),
        categorias: [...new Set(catalogo.filter((x) => quantidades.has(x.id)).map((x) => x.categoria))].filter(Boolean),
      });
      if (!c.valido) throw new ErroRazao(`Cupom recusado: ${c.motivoRecusa ?? "inválido"}.`, 409);
      descontoC = c.valorDescontoCentavos + c.descontoFreteCentavos;
      cupomId = c.cupom?.id ?? null;
    }
    const totalC = subtotalC + freteC - descontoC;
    if (totalC <= 0) throw new ErroRazao("Total do pedido precisa ser maior que zero.", 409);

    // 4. Pedido gravado com a reserva, título no razão e cobrança no Asaas.
    const id = randomUUID();
    const agora = this.agora().toISOString();
    const numero = `PED-${agora.slice(0, 10).replace(/-/g, "")}-${id.slice(0, 8).toUpperCase()}`;
    const lanc = await this.d.razao.lancar(tenant, empresa, {
      chave: `loja:pedido:${id}`,
      tipo: "receita",
      categoria: "Venda de mercadorias",
      descricao: `Loja online ${numero}`,
      valor: reais(totalC),
      vencimento: this.d.razao.hoje(),
      status: "pendente",
      contraparteNome: b.pagador.nome,
      documentoRef: numero,
      origem: "loja",
      origemId: id,
    });
    const pedido: PedidoLoja = {
      id,
      numero,
      empresaId: empresa,
      status: "aguardando_pagamento",
      itens,
      reservas: reservar,
      subtotal: reais(subtotalC),
      frete: reais(freteC),
      freteId: b.freteId ?? null,
      desconto: reais(descontoC),
      cupomId,
      cupomCodigo: b.cupom ?? null,
      total: reais(totalC),
      clienteNome: b.pagador.nome,
      entrega: {
        cep: b.entrega.cep ?? null,
        bairro: b.entrega.bairro ?? null,
        localidade: b.entrega.localidade ?? null,
      },
      lancamentoId: lanc.id,
      cobrancaId: null,
      formaPagamento: b.forma,
      criadoEm: agora,
      atualizadoEm: agora,
      pagoEm: null,
    };
    await this.d.repositorio.transacao(tenant, (tx) => tx.salvar(TIPO_PEDIDO, id, empresa, pedido));
    let cobranca: CobrancaErp;
    try {
      cobranca = await this.d.cobranca.emitirParaLancamento(
        tenant,
        empresa,
        "loja-online",
        lanc.id,
        { forma: b.forma, pagador: b.pagador },
        undefined,
        { origem: "loja", origemId: id },
      );
    } catch (e) {
      await this.cancelar(tenant, empresa, "loja-online", id, "Cobrança não emitida no Asaas.");
      throw e;
    }
    pedido.cobrancaId = cobranca.id;
    await this.d.repositorio.transacao(tenant, (tx) => tx.salvar(TIPO_PEDIDO, id, empresa, pedido));
    return {
      pedido: {
        id,
        numero,
        status: pedido.status,
        subtotal: pedido.subtotal,
        frete: pedido.frete,
        desconto: pedido.desconto,
        total: pedido.total,
      },
      pagamento: {
        forma: cobranca.forma,
        invoiceUrl: cobranca.invoiceUrl,
        pixCopiaECola: cobranca.pixCopiaECola,
        pixQrCode: cobranca.pixQrCode,
        linhaDigitavel: cobranca.linhaDigitavel,
        vencimento: cobranca.vencimento,
      },
    };
  }

  async cancelar(tenant: string, empresa: string, autor: string, id: string, motivo = "Cancelado pela equipe.") {
    const p = await this.d.repositorio.transacao(tenant, (tx) => tx.obter<PedidoLoja>(TIPO_PEDIDO, id, empresa));
    if (!p) throw new ErroRazao("Pedido não encontrado.", 404);
    if (p.status !== "aguardando_pagamento") throw new ErroRazao("Só pedido aguardando pagamento é cancelado.", 409);
    p.status = "cancelado";
    p.reservas = [];
    p.atualizadoEm = this.agora().toISOString();
    await this.d.repositorio.transacao(tenant, (tx) => tx.salvar(TIPO_PEDIDO, id, empresa, p));
    const lanc = await this.d.razao.obter(tenant, empresa, p.lancamentoId).catch(() => null);
    if (lanc?.status === "pendente")
      await this.d.razao.mudarStatus(tenant, empresa, autor, p.lancamentoId, {
        status: "cancelado",
        observacao: motivo,
      });
    return p;
  }

  /** Pagamento confirmado pelo Asaas: baixa o estoque reservado e conta o uso do cupom. */
  private async aoPagar(tenant: string, empresa: string, c: CobrancaErp) {
    if (!c.origemId) return;
    const p = await this.d.repositorio.transacao(tenant, (tx) =>
      tx.obter<PedidoLoja>(TIPO_PEDIDO, c.origemId!, empresa),
    );
    if (!p || p.status === "pago") return;
    const agora = this.agora().toISOString();
    await this.d.catalogo.transacao(tenant, async (tx) => {
      // Marca da baixa por pedido, na mesma transação do catálogo: repetir o aviso (ex.: falha ao gravar o pedido
      // logo abaixo) não baixa estoque nem conta o cupom de novo.
      if (await tx.obter(TIPO_BAIXA_PEDIDO, p.id, empresa)) return;
      await tx.salvar(TIPO_BAIXA_PEDIDO, p.id, empresa, { pedidoId: p.id, numero: p.numero, em: agora });
      for (const r of p.reservas) {
        const it = await tx.obter<ItemCatalogoErp>(TIPO_REGISTRO_CATALOGO, r.itemId, empresa);
        if (!it) continue;
        await tx.salvar(TIPO_REGISTRO_CATALOGO, it.id, empresa, {
          ...it,
          estoqueAtual: it.estoqueAtual - r.quantidade,
          versao: it.versao + 1,
          atualizadoEm: agora,
        });
        await tx.salvar("auditoria", randomUUID(), empresa, {
          empresa,
          empresaId: empresa,
          ator: "loja-online",
          acao: "estoque.baixa_pedido",
          alvo: it.id,
          em: agora,
          pedido: p.numero,
          quantidade: r.quantidade,
        });
      }
      if (p.cupomId) {
        const cupom = await tx.obter<CupomLoja>(TIPO_REGISTRO_CUPOM_LOJA, p.cupomId, empresa);
        if (cupom)
          await tx.salvar(TIPO_REGISTRO_CUPOM_LOJA, cupom.id, empresa, {
            ...cupom,
            usosAtuais: cupom.usosAtuais + 1,
            totalEconomizadoCentavos: cupom.totalEconomizadoCentavos + centavos(p.desconto),
            totalVendasGeradasCentavos: cupom.totalVendasGeradasCentavos + centavos(p.total),
            versao: cupom.versao + 1,
            atualizadoEmIso: agora,
          });
      }
    });
    p.status = "pago";
    p.reservas = [];
    p.pagoEm = c.pagoEm;
    p.atualizadoEm = agora;
    await this.d.repositorio.transacao(tenant, (tx) => tx.salvar(TIPO_PEDIDO, p.id, empresa, p));
  }
}

export function registrarPedidosLoja(app: FastifyInstance, deps: DepsPedidosLoja) {
  const servico = new ServicoPedidosLoja(deps);
  const rota = criarRotaFinanceiro(deps);
  const idDe = (req: FastifyRequest) => String((req.params as { id: string }).id);

  // Checkout público (cliente final): a loja é identificada pelo site, sem sessão da equipe.
  app.post("/api/loja-resolve/pedidos", async (req, reply) => {
    const site = z.object({ site: z.string().trim().min(1).max(250) }).safeParse(req.query);
    if (!site.success) return reply.code(400).send({ erro: "Informe a loja (site)." });
    const s = await deps.resolverSite(site.data.site);
    if (!s) return reply.code(404).send({ erro: "Loja não encontrada." });
    try {
      return reply.code(201).send(await servico.checkout(s.tenantId, s.empresaId, req.body));
    } catch (e) {
      if (e instanceof ErroRazao || e instanceof ErroAsaas) return reply.code(e.status).send({ erro: e.message });
      if (e instanceof z.ZodError) return reply.code(400).send({ erro: e.issues[0]?.message ?? "Dados inválidos." });
      if (e instanceof Error && "status" in e && typeof e.status === "number")
        return reply.code(e.status).send({ erro: e.message });
      throw e;
    }
  });

  app.get(
    "/api/erp/loja/pedidos",
    rota(false, (c) => servico.listar(c.tenant, c.empresa)),
  );
  app.post(
    "/api/erp/loja/pedidos/:id/cancelar",
    rota(true, (c, req) => servico.cancelar(c.tenant, c.empresa, c.autor, idDe(req))),
  );
  return servico;
}

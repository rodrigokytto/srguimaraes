/**
 * Compras do ERP gravadas por empresa: pedido, aprovação, recebimento e conferência 3-way (pedido × recebido × nota).
 *
 * - A nota do fornecedor é informada pela equipe (chave de 44 dígitos com dígito verificador conferido, número,
 *   itens e valores) ou vem do XML que a equipe recebeu. A situação na SEFAZ não é consultada: a resposta diz
 *   "não consultada (MD-e não integrada)" em vez de afirmar autorização.
 * - O recebimento sempre dá entrada no estoque pela quantidade física, com o custo da nota. O título no razão
 *   (contas a pagar) só nasce se a conferência fechar; com divergência, o pagamento fica bloqueado até alguém com
 *   permissão liberar com justificativa.
 * - Pedido recebido não volta a aberto nem é cancelado. Tudo entra na trilha; o recebimento gera
 *   `erp.compra.recebida`.
 */
import { randomUUID } from "node:crypto";
import type { TransacaoRegistros } from "@plataforma/db";
import { validarChaveNfe44, validarCnpj } from "@plataforma/modulo-sdk";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { ServicoEstoqueErp } from "./erp-estoque.ts";
import { EVENTOS_ERP, type ServicoEventosErp } from "./erp-eventos.ts";
import {
  centavos,
  criarRotaErp,
  type DepsBaseErp,
  dataIso,
  ErroOperacaoErp,
  PERMISSOES_OPERACAO,
  proximoNumero,
} from "./erp-operacao-base.ts";
import type { LancamentoAutomatico } from "./erp-razao.ts";
import type { ServicoTrilhaErp } from "./erp-trilha.ts";

/**
 * `notaChave`: índice da chave de NF-e no tenant (id = chave de 44 dígitos, sem empresa no id). Uma nota tem um
 * destinatário só, então a mesma chave não entra em duas empresas do grupo; a conferência é leitura direta.
 */
const T = { pedido: "erp_compra_pedido", notaChave: "erp_compra_nota_chave" };
/** Tolerância de preço unitário entre pedido e nota (0,5%), para arredondamento do fornecedor. */
const TOLERANCIA_PRECO = 0.005;

export interface ItemPedido {
  produtoId: string;
  descricao: string;
  quantidade: number;
  valorUnitarioCentavos: number;
}

export interface NotaRecebida {
  chave: string;
  numero: string;
  serie: string;
  emissao: string;
  cnpjEmitente: string;
  valorTotalCentavos: number;
  itens: Array<{ produtoId: string; quantidade: number; valorUnitarioCentavos: number }>;
  situacaoSefaz: "nao_consultada";
}

export interface Divergencia {
  produtoId: string | null;
  tipo: "quantidade_recebida" | "quantidade_nota" | "preco" | "item_fora_do_pedido" | "emitente" | "total_nota";
  esperado: number | string;
  encontrado: number | string;
}

export interface Recebimento {
  id: string;
  em: string;
  autor: string;
  itens: Array<{ produtoId: string; quantidadeRecebida: number }>;
  nota: NotaRecebida;
  conferencia: { resultado: "conforme" | "divergente"; divergencias: Divergencia[] };
  pagamento: "titulo_lancado" | "bloqueado" | "liberado" | "razao_indisponivel";
  vencimento: string;
  liberacao: { autor: string; em: string; justificativa: string } | null;
}

export interface PedidoCompra {
  id: string;
  numero: number;
  empresaId: string;
  status: "rascunho" | "aprovado" | "recebido" | "cancelado";
  fornecedor: { nome: string; cnpj: string };
  itens: ItemPedido[];
  totalCentavos: number;
  localEstoqueId: string;
  previsaoEntrega: string | null;
  criadoEm: string;
  criadoPor: string;
  aprovadoPor: string | null;
  aprovadoEm: string | null;
  recebimentos: Recebimento[];
}

export interface DepsComprasErp extends DepsBaseErp {
  lancarRazao?: (tenant: string, empresa: string, l: LancamentoAutomatico) => Promise<unknown>;
}

const texto = (max: number) => z.string().trim().max(max);
const soDigitos = (v: string) => v.replace(/\D/g, "");

const pedidoEntrada = z.object({
  fornecedor: z.object({
    nome: texto(160).min(2),
    cnpj: texto(20).refine((v) => validarCnpj(soDigitos(v)), "CNPJ do fornecedor inválido."),
  }),
  itens: z
    .array(
      z.object({
        produtoId: texto(80).min(1),
        descricao: texto(200).min(1),
        quantidade: z.number().positive().max(10_000_000),
        valorUnitarioCentavos: centavos.refine((v) => v > 0, "Preço zerado."),
      }),
    )
    .min(1)
    .max(200),
  localEstoqueId: texto(80).min(1),
  previsaoEntrega: dataIso.optional(),
});

const recebimentoEntrada = z.object({
  itens: z
    .array(z.object({ produtoId: texto(80).min(1), quantidadeRecebida: z.number().min(0).max(10_000_000) }))
    .min(1),
  nota: z.object({
    chave: texto(60),
    emissao: dataIso,
    valorTotalCentavos: centavos,
    itens: z
      .array(
        z.object({
          produtoId: texto(80).min(1),
          quantidade: z.number().positive(),
          valorUnitarioCentavos: centavos,
        }),
      )
      .min(1),
  }),
  vencimento: dataIso,
});

/** Conferência 3-way por item: pedido × recebido (físico) × nota. */
export function conferir3Way(
  pedido: Pick<PedidoCompra, "itens" | "fornecedor">,
  recebidos: Array<{ produtoId: string; quantidadeRecebida: number }>,
  nota: Pick<NotaRecebida, "itens" | "cnpjEmitente" | "valorTotalCentavos">,
): { resultado: "conforme" | "divergente"; divergencias: Divergencia[] } {
  const div: Divergencia[] = [];
  const q = (n: number) => Math.round(n * 1000) / 1000;
  const cnpjPedido = soDigitos(pedido.fornecedor.cnpj);
  if (nota.cnpjEmitente !== cnpjPedido)
    div.push({ produtoId: null, tipo: "emitente", esperado: cnpjPedido, encontrado: nota.cnpjEmitente });
  for (const item of pedido.itens) {
    const rec = q(
      recebidos.filter((r) => r.produtoId === item.produtoId).reduce((s, r) => s + r.quantidadeRecebida, 0),
    );
    const naNota = nota.itens.filter((n) => n.produtoId === item.produtoId);
    const qNota = q(naNota.reduce((s, n) => s + n.quantidade, 0));
    if (rec !== q(item.quantidade))
      div.push({ produtoId: item.produtoId, tipo: "quantidade_recebida", esperado: item.quantidade, encontrado: rec });
    if (qNota !== q(item.quantidade))
      div.push({ produtoId: item.produtoId, tipo: "quantidade_nota", esperado: item.quantidade, encontrado: qNota });
    for (const n of naNota)
      if (
        Math.abs(n.valorUnitarioCentavos - item.valorUnitarioCentavos) >
        item.valorUnitarioCentavos * TOLERANCIA_PRECO
      )
        div.push({
          produtoId: item.produtoId,
          tipo: "preco",
          esperado: item.valorUnitarioCentavos,
          encontrado: n.valorUnitarioCentavos,
        });
  }
  for (const n of nota.itens)
    if (!pedido.itens.some((i) => i.produtoId === n.produtoId))
      div.push({ produtoId: n.produtoId, tipo: "item_fora_do_pedido", esperado: 0, encontrado: n.quantidade });
  const somaItens = nota.itens.reduce((s, n) => s + Math.round(n.quantidade * n.valorUnitarioCentavos), 0);
  if (Math.abs(somaItens - nota.valorTotalCentavos) > 1)
    div.push({ produtoId: null, tipo: "total_nota", esperado: somaItens, encontrado: nota.valorTotalCentavos });
  return { resultado: div.length ? "divergente" : "conforme", divergencias: div };
}

export class ServicoComprasErp {
  private d: DepsComprasErp;
  private agora: () => Date;
  private trilha: ServicoTrilhaErp;
  private eventos: ServicoEventosErp | null;
  private estoque: ServicoEstoqueErp;
  constructor(
    d: DepsComprasErp,
    trilha: ServicoTrilhaErp,
    eventos: ServicoEventosErp | null,
    estoque: ServicoEstoqueErp,
  ) {
    this.d = d;
    this.agora = d.agora ?? (() => new Date());
    this.trilha = trilha;
    this.eventos = eventos;
    this.estoque = estoque;
  }

  async criar(tenant: string, empresa: string, autor: string, corpo: unknown) {
    const d = pedidoEntrada.parse(corpo);
    return this.d.repositorio.transacao(tenant, async (tx) => {
      const numero = await proximoNumero(tx, empresa, "compra_pedido");
      const p: PedidoCompra = {
        id: `pc-${randomUUID()}`,
        numero,
        empresaId: empresa,
        status: "rascunho",
        fornecedor: { nome: d.fornecedor.nome, cnpj: soDigitos(d.fornecedor.cnpj) },
        itens: d.itens,
        totalCentavos: d.itens.reduce((s, i) => s + Math.round(i.quantidade * i.valorUnitarioCentavos), 0),
        localEstoqueId: d.localEstoqueId,
        previsaoEntrega: d.previsaoEntrega ?? null,
        criadoEm: this.agora().toISOString(),
        criadoPor: autor,
        aprovadoPor: null,
        aprovadoEm: null,
        recebimentos: [],
      };
      await tx.salvar(T.pedido, `${empresa}:${p.id}`, empresa, p);
      await this.trilha.registrarNaTransacao(tx, empresa, autor, {
        modulo: "COMPRAS",
        acao: "PEDIDO_CRIADO",
        entidade: "pedido_compra",
        entidadeId: p.id,
        resumo: { numero, totalCentavos: p.totalCentavos, itens: p.itens.length },
      });
      return p;
    });
  }

  private async alterar(
    tenant: string,
    empresa: string,
    id: string,
    fn: (p: PedidoCompra, tx: TransacaoRegistros) => Promise<void>,
  ) {
    return this.d.repositorio.transacao(tenant, async (tx) => {
      const p = await tx.obter<PedidoCompra>(T.pedido, `${empresa}:${id}`, empresa);
      if (!p) throw new ErroOperacaoErp("Pedido de compra não encontrado.", 404);
      await fn(p, tx);
      await tx.salvar(T.pedido, `${empresa}:${id}`, empresa, p);
      return p;
    });
  }

  async aprovar(tenant: string, empresa: string, autor: string, id: string) {
    return this.alterar(tenant, empresa, id, async (p, tx) => {
      if (p.status !== "rascunho") throw new ErroOperacaoErp("Só pedido em rascunho é aprovado.", 409);
      p.status = "aprovado";
      p.aprovadoPor = autor;
      p.aprovadoEm = this.agora().toISOString();
      await this.trilha.registrarNaTransacao(tx, empresa, autor, {
        modulo: "COMPRAS",
        acao: "PEDIDO_APROVADO",
        entidade: "pedido_compra",
        entidadeId: p.id,
        resumo: { numero: p.numero, totalCentavos: p.totalCentavos },
      });
    });
  }

  async cancelar(tenant: string, empresa: string, autor: string, id: string, corpo: unknown) {
    const { motivo } = z.object({ motivo: texto(300).min(3) }).parse(corpo ?? {});
    return this.alterar(tenant, empresa, id, async (p, tx) => {
      if (p.recebimentos.length || p.status === "recebido")
        throw new ErroOperacaoErp("Pedido com recebimento não é cancelado: devolva ao fornecedor.", 409);
      if (p.status === "cancelado") throw new ErroOperacaoErp("Pedido já cancelado.", 409);
      p.status = "cancelado";
      await this.trilha.registrarNaTransacao(tx, empresa, autor, {
        modulo: "COMPRAS",
        acao: "PEDIDO_CANCELADO",
        entidade: "pedido_compra",
        entidadeId: p.id,
        resumo: { numero: p.numero, motivo },
      });
    });
  }

  private async lancarTitulo(tenant: string, empresa: string, p: PedidoCompra, r: Recebimento) {
    if (!this.d.lancarRazao) return false;
    try {
      await this.d.lancarRazao(tenant, empresa, {
        chave: `compra:${p.id}:${r.id}`,
        tipo: "despesa",
        categoria: "Materiais e insumos",
        descricao: `Compra nº ${p.numero} (NF ${r.nota.numero})`,
        valor: r.nota.valorTotalCentavos / 100,
        vencimento: r.vencimento,
        status: "pendente",
        contraparteNome: p.fornecedor.nome,
        documentoRef: `NF-${r.nota.numero}`,
        origem: "compras",
        origemId: p.id,
        competencia: r.nota.emissao,
      });
      return true;
    } catch {
      return false;
    }
  }

  async receber(tenant: string, empresa: string, autor: string, id: string, corpo: unknown) {
    const d = recebimentoEntrada.parse(corpo);
    const chave = validarChaveNfe44(d.nota.chave);
    if (!chave.valida) throw new ErroOperacaoErp(chave.motivo ?? "Chave da nota inválida.");
    if (chave.modelo !== "55") throw new ErroOperacaoErp("A chave informada não é de NF-e modelo 55.");
    const r = await this.d.repositorio.transacao(tenant, async (tx) => {
      const p = await tx.obter<PedidoCompra>(T.pedido, `${empresa}:${id}`, empresa);
      if (!p) throw new ErroOperacaoErp("Pedido de compra não encontrado.", 404);
      if (p.status !== "aprovado")
        throw new ErroOperacaoErp("Só pedido aprovado e ainda não recebido é recebido.", 409);
      // Leitura pelo índice do tenant inteiro; a recusa não revela em qual empresa ou pedido a nota entrou.
      if (await tx.obterRegistro(T.notaChave, chave.chaveLimpa))
        throw new ErroOperacaoErp("Esta nota já foi recebida neste ou em outro pedido do grupo.", 409);
      const nota: NotaRecebida = {
        chave: chave.chaveLimpa,
        numero: String(Number(chave.numeroNota)),
        serie: String(Number(chave.serie)),
        emissao: d.nota.emissao,
        cnpjEmitente: chave.cnpjEmitente ?? "",
        valorTotalCentavos: d.nota.valorTotalCentavos,
        itens: d.nota.itens,
        situacaoSefaz: "nao_consultada",
      };
      const conferencia = conferir3Way(p, d.itens, nota);
      const rec: Recebimento = {
        id: `rec-${randomUUID()}`,
        em: this.agora().toISOString(),
        autor,
        itens: d.itens,
        nota,
        conferencia,
        // Conforme nasce aguardando o razão: só vira "titulo_lancado" depois que o título existe de fato.
        pagamento: conferencia.resultado === "conforme" ? "razao_indisponivel" : "bloqueado",
        vencimento: d.vencimento,
        liberacao: null,
      };
      const eventos: string[] = [];
      for (const it of d.itens) {
        if (it.quantidadeRecebida <= 0) continue;
        const custo =
          d.nota.itens.find((n) => n.produtoId === it.produtoId)?.valorUnitarioCentavos ??
          p.itens.find((i) => i.produtoId === it.produtoId)?.valorUnitarioCentavos;
        if (custo === undefined) throw new ErroOperacaoErp("Item recebido fora do pedido e da nota.", 422);
        const m = await this.estoque.movimentarNaTransacao(tx, empresa, autor, {
          produtoId: it.produtoId,
          localId: p.localEstoqueId,
          tipo: "entrada",
          quantidade: it.quantidadeRecebida,
          custoUnitarioCentavos: custo,
          origem: "compra",
          origemId: p.id,
        });
        if (m.eventoId) eventos.push(m.eventoId);
      }
      p.recebimentos.push(rec);
      p.status = "recebido";
      await tx.salvar(T.pedido, `${empresa}:${p.id}`, empresa, p);
      await tx.salvar(T.notaChave, chave.chaveLimpa, empresa, { pedidoId: p.id, recebimentoId: rec.id, em: rec.em });
      await this.trilha.registrarNaTransacao(tx, empresa, autor, {
        modulo: "COMPRAS",
        acao: conferencia.resultado === "conforme" ? "RECEBIMENTO_CONFORME" : "RECEBIMENTO_DIVERGENTE",
        entidade: "pedido_compra",
        entidadeId: p.id,
        resumo: {
          numero: p.numero,
          notaNumero: nota.numero,
          valorNotaCentavos: nota.valorTotalCentavos,
          divergencias: conferencia.divergencias.length,
        },
      });
      if (this.eventos)
        eventos.push(
          await this.eventos.gravarNaTransacao(tx, empresa, EVENTOS_ERP.compraRecebida, {
            compraId: p.id,
            valorCentavos: nota.valorTotalCentavos,
            status: conferencia.resultado,
          }),
        );
      return { pedido: p, rec, eventos };
    });
    await this.eventos?.encaminhar(tenant, empresa, r.eventos);
    if (r.rec.pagamento === "razao_indisponivel" && (await this.lancarTitulo(tenant, empresa, r.pedido, r.rec)))
      return this.marcarPagamento(tenant, empresa, r.pedido.id, r.rec.id, "titulo_lancado");
    return r.pedido;
  }

  private async marcarPagamento(
    tenant: string,
    empresa: string,
    id: string,
    recId: string,
    estado: Recebimento["pagamento"],
  ) {
    return this.alterar(tenant, empresa, id, async (p) => {
      const rec = p.recebimentos.find((x) => x.id === recId);
      if (rec) rec.pagamento = estado;
    });
  }

  /** Libera o pagamento de um recebimento divergente (ou relança o título se o razão estava fora do ar). */
  async liberar(tenant: string, empresa: string, autor: string, id: string, recId: string, corpo: unknown) {
    const { justificativa } = z.object({ justificativa: texto(500).min(5) }).parse(corpo ?? {});
    const p = await this.alterar(tenant, empresa, id, async (pedido, tx) => {
      const rec = pedido.recebimentos.find((x) => x.id === recId);
      if (!rec) throw new ErroOperacaoErp("Recebimento não encontrado.", 404);
      if (rec.pagamento !== "bloqueado" && rec.pagamento !== "razao_indisponivel")
        throw new ErroOperacaoErp("Este recebimento não está bloqueado.", 409);
      rec.liberacao = { autor, em: this.agora().toISOString(), justificativa };
      await this.trilha.registrarNaTransacao(tx, empresa, autor, {
        modulo: "COMPRAS",
        acao: "PAGAMENTO_LIBERADO",
        entidade: "pedido_compra",
        entidadeId: pedido.id,
        resumo: { recebimentoId: rec.id, divergencias: rec.conferencia.divergencias.length },
      });
    });
    const rec = p.recebimentos.find((x) => x.id === recId) as Recebimento;
    const ok = await this.lancarTitulo(tenant, empresa, p, rec);
    return this.marcarPagamento(tenant, empresa, id, recId, ok ? "liberado" : "razao_indisponivel");
  }

  async listar(tenant: string, empresa: string, status?: string) {
    const l = await this.d.repositorio.transacao(tenant, (tx) => tx.listar<PedidoCompra>(T.pedido, empresa));
    return l.filter((p) => !status || p.status === status).sort((a, b) => b.numero - a.numero);
  }

  async obter(tenant: string, empresa: string, id: string) {
    const p = await this.d.repositorio.transacao(tenant, (tx) =>
      tx.obter<PedidoCompra>(T.pedido, `${empresa}:${id}`, empresa),
    );
    if (!p) throw new ErroOperacaoErp("Pedido de compra não encontrado.", 404);
    return p;
  }
}

export async function registrarComprasErp(
  app: FastifyInstance,
  deps: DepsComprasErp,
  trilha: ServicoTrilhaErp,
  eventos: ServicoEventosErp | null,
  estoque: ServicoEstoqueErp,
) {
  const servico = new ServicoComprasErp(deps, trilha, eventos, estoque);
  const rota = criarRotaErp(deps, PERMISSOES_OPERACAO);
  const P = "/api/admin/erp/compras/pedidos";
  const id = (req: { params: unknown }) => String((req.params as { id: string }).id);
  app.get(
    P,
    rota(false, async (c, req) => ({
      ok: true,
      pedidos: await servico.listar(c.tenant, c.empresa, (req.query as { status?: string }).status),
    })),
  );
  app.post(
    P,
    rota(true, async (c, req, reply) =>
      reply.code(201).send({ ok: true, pedido: await servico.criar(c.tenant, c.empresa, c.autor, req.body) }),
    ),
  );
  app.get(
    `${P}/:id`,
    rota(false, async (c, req) => ({ ok: true, pedido: await servico.obter(c.tenant, c.empresa, id(req)) })),
  );
  app.post(
    `${P}/:id/aprovar`,
    rota(true, async (c, req) => ({ ok: true, pedido: await servico.aprovar(c.tenant, c.empresa, c.autor, id(req)) })),
  );
  app.post(
    `${P}/:id/cancelar`,
    rota(true, async (c, req) => ({
      ok: true,
      pedido: await servico.cancelar(c.tenant, c.empresa, c.autor, id(req), req.body),
    })),
  );
  app.post(
    `${P}/:id/recebimentos`,
    rota(true, async (c, req, reply) =>
      reply
        .code(201)
        .send({ ok: true, pedido: await servico.receber(c.tenant, c.empresa, c.autor, id(req), req.body) }),
    ),
  );
  app.post(
    `${P}/:id/recebimentos/:recebimentoId/liberar`,
    rota(true, async (c, req, reply) => {
      // Liberar pagamento com divergência é decisão financeira: só administração.
      if (!c.permissoes.some((p) => ["*", "financeiro.admin", "acesso.gerenciar"].includes(p)))
        return reply.code(403).send({ ok: false, erro: "Só a administração financeira libera pagamento divergente." });
      return {
        ok: true,
        pedido: await servico.liberar(
          c.tenant,
          c.empresa,
          c.autor,
          id(req),
          String((req.params as { recebimentoId: string }).recebimentoId),
          req.body,
        ),
      };
    }),
  );
  return servico;
}

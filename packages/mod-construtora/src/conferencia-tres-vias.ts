import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";
import { type RecebimentoAlmox, TIPOS_ALMOXARIFADO } from "./almoxarifado-obra.ts";
import {
  type CarimboRfc3161,
  type ConfiguracaoAct,
  ErroCarimboTempo,
  solicitarCarimboRfc3161,
} from "./carimbo-tempo-rfc3161.ts";
import type { PedidoCompra } from "./pedidos-compra.ts";
import { calcularHashSha256Canonico, normalizarTenantUuid } from "./repositorio-helper.ts";

/**
 * Conferência em 3 vias: pedido de compra × recebimento físico (almoxarifado da obra) × nota fiscal
 * informada. Divergências por item com tolerância configurável por empresa (padrão: 0%, exato).
 * A conferência é gravada com o resumo SHA-256 do conteúdo e, se houver ACT configurada (`ACT_URL`),
 * com o carimbo RFC 3161 desse resumo. Sem ACT, o registro diz "ACT não configurada".
 */

export const TIPOS_CONFERENCIA = {
  conferencia: "compras_conferencia_3vias",
  configuracao: "compras_conferencia_config",
} as const;

export class ErroConferencia extends Error {
  readonly status: number;
  constructor(mensagem: string, status = 400) {
    super(mensagem);
    this.name = "ErroConferencia";
    this.status = status;
  }
}

export const toleranciaConferenciaEntrada = z
  .object({
    quantidadePercentual: z.number().min(0).max(50),
    precoPercentual: z.number().min(0).max(50),
  })
  .strict();
export type ToleranciaConferencia = z.infer<typeof toleranciaConferenciaEntrada>;
export const TOLERANCIA_PADRAO: ToleranciaConferencia = { quantidadePercentual: 0, precoPercentual: 0 };

export const conferenciaTresViasEntrada = z
  .object({
    pedidoCompraId: z.string().trim().min(1).max(80),
    recebimentoId: z.string().trim().min(1).max(80),
    notaFiscal: z
      .object({
        numero: z.string().trim().min(1).max(60),
        chaveAcesso: z
          .string()
          .regex(/^\d{44}$/, "Chave de acesso: 44 dígitos.")
          .optional(),
        itens: z
          .array(
            z
              .object({
                materialCodigo: z.string().trim().min(1).max(60),
                quantidade: z.number().nonnegative().max(1e9),
                precoUnitarioCentavos: z.number().int().nonnegative().max(1e13),
              })
              .strict(),
          )
          .min(1)
          .max(200),
      })
      .strict(),
    /** Se ausente, vale a tolerância configurada da empresa. */
    tolerancia: toleranciaConferenciaEntrada.optional(),
  })
  .strict();

export type TipoDivergencia =
  | "item_fora_do_pedido"
  | "recebido_diverge_pedido"
  | "nota_diverge_pedido"
  | "nota_diverge_recebido"
  | "preco_nota_diverge_pedido";

export interface ItemConferido {
  materialCodigo: string;
  descricao: string;
  quantidadePedido: number;
  precoPedidoCentavos: number | null;
  quantidadeRecebida: number;
  quantidadeNota: number;
  precoNotaCentavos: number | null;
  divergencias: { tipo: TipoDivergencia; mensagem: string; diferencaPercentual: number | null }[];
  situacao: "conforme" | "divergente";
}

export type SituacaoCarimbo =
  | { situacao: "nao_configurada"; mensagem: string }
  | ({ situacao: "aplicado" } & CarimboRfc3161)
  | { situacao: "falhou"; mensagem: string };

export interface ConferenciaTresVias {
  id: string;
  pedidoCompraId: string;
  pedidoNumero: string;
  recebimentoId: string;
  recebimentoNumero: number;
  obraId: string;
  notaFiscal: { numero: string; chaveAcesso: string | null };
  tolerancia: ToleranciaConferencia;
  itens: ItemConferido[];
  situacao: "conforme" | "divergente";
  totalDivergencias: number;
  valorPedidoCentavos: number;
  valorNotaCentavos: number;
  hashSha256: string;
  carimbo: SituacaoCarimbo;
  autor: string;
  em: string;
}

const pct = (valor: number, base: number) =>
  base === 0 ? (valor === 0 ? 0 : Number.POSITIVE_INFINITY) : (Math.abs(valor - base) / base) * 100;
const arred = (v: number) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : null);

/** Regra pura: compara as três vias por material. */
export function conferirTresVias(
  pedido: Pick<PedidoCompra, "itens">,
  recebimento: Pick<RecebimentoAlmox, "itens">,
  nota: { itens: { materialCodigo: string; quantidade: number; precoUnitarioCentavos: number }[] },
  tolerancia: ToleranciaConferencia,
): ItemConferido[] {
  const chave = (c: string) => c.trim().toUpperCase();
  const somar = <T>(lista: T[], cod: (t: T) => string, qtd: (t: T) => number) => {
    const m = new Map<string, number>();
    for (const t of lista) m.set(chave(cod(t)), (m.get(chave(cod(t))) ?? 0) + qtd(t));
    return m;
  };
  const ped = somar(
    pedido.itens,
    (i) => i.sku,
    (i) => i.quantidade,
  );
  const precoPed = new Map(pedido.itens.map((i) => [chave(i.sku), i.precoUnitarioCentavos]));
  const descricoes = new Map<string, string>([
    ...recebimento.itens.map((i) => [chave(i.materialCodigo), i.descricao] as const),
    ...pedido.itens.map((i) => [chave(i.sku), i.descricao] as const),
  ]);
  const rec = somar(
    recebimento.itens,
    (i) => i.materialCodigo,
    (i) => i.quantidade,
  );
  const nf = somar(
    nota.itens,
    (i) => i.materialCodigo,
    (i) => i.quantidade,
  );
  const precoNf = new Map(nota.itens.map((i) => [chave(i.materialCodigo), i.precoUnitarioCentavos]));
  const codigos = [...new Set([...ped.keys(), ...rec.keys(), ...nf.keys()])].sort();
  return codigos.map((c) => {
    const qPed = ped.get(c) ?? 0;
    const qRec = rec.get(c) ?? 0;
    const qNf = nf.get(c) ?? 0;
    const pPed = precoPed.get(c) ?? null;
    const pNf = precoNf.get(c) ?? null;
    const divergencias: ItemConferido["divergencias"] = [];
    if (!ped.has(c)) {
      divergencias.push({
        tipo: "item_fora_do_pedido",
        mensagem: `${c}: ${qRec ? `recebido (${qRec})` : ""}${qRec && qNf ? " e " : ""}${qNf ? `faturado (${qNf})` : ""} sem constar no pedido.`,
        diferencaPercentual: null,
      });
    } else {
      const dRec = pct(qRec, qPed);
      if (dRec > tolerancia.quantidadePercentual)
        divergencias.push({
          tipo: "recebido_diverge_pedido",
          mensagem: `${c}: recebido ${qRec}, pedido ${qPed} (${qRec < qPed ? "falta" : "excesso"} de ${Math.abs(qPed - qRec)}).`,
          diferencaPercentual: arred(dRec),
        });
      const dNf = pct(qNf, qPed);
      if (dNf > tolerancia.quantidadePercentual)
        divergencias.push({
          tipo: "nota_diverge_pedido",
          mensagem: `${c}: nota com ${qNf}, pedido ${qPed}.`,
          diferencaPercentual: arred(dNf),
        });
      if (pPed !== null && pNf !== null) {
        const dPreco = pct(pNf, pPed);
        if (dPreco > tolerancia.precoPercentual)
          divergencias.push({
            tipo: "preco_nota_diverge_pedido",
            mensagem: `${c}: preço na nota ${(pNf / 100).toFixed(2)}, no pedido ${(pPed / 100).toFixed(2)}.`,
            diferencaPercentual: arred(dPreco),
          });
      }
    }
    const dNfRec = pct(qNf, qRec);
    if (dNfRec > tolerancia.quantidadePercentual)
      divergencias.push({
        tipo: "nota_diverge_recebido",
        mensagem: `${c}: nota com ${qNf}, recebido ${qRec}.`,
        diferencaPercentual: arred(dNfRec),
      });
    return {
      materialCodigo: c,
      descricao: descricoes.get(c) ?? c,
      quantidadePedido: qPed,
      precoPedidoCentavos: pPed,
      quantidadeRecebida: qRec,
      quantidadeNota: qNf,
      precoNotaCentavos: pNf,
      divergencias,
      situacao: divergencias.length ? "divergente" : "conforme",
    };
  });
}

export class ServicoConferenciaTresVias {
  private readonly repo: RepositorioRegistros;
  private readonly agora: () => Date;
  private readonly act: () => ConfiguracaoAct | null;
  private readonly enviar: typeof fetch;
  constructor(
    repo: RepositorioRegistros,
    opcoes: { agora?: () => Date; act?: () => ConfiguracaoAct | null; enviar?: typeof fetch } = {},
  ) {
    this.repo = repo;
    this.agora = opcoes.agora ?? (() => new Date());
    this.act = opcoes.act ?? (() => null);
    this.enviar = opcoes.enviar ?? fetch;
  }

  async tolerancia(tenant: string, empresa: string): Promise<ToleranciaConferencia> {
    return this.repo.transacao(normalizarTenantUuid(tenant), async (tx) => {
      const c = await tx.obter<ToleranciaConferencia>(TIPOS_CONFERENCIA.configuracao, `${empresa}:tolerancia`, empresa);
      return c ?? TOLERANCIA_PADRAO;
    });
  }

  async definirTolerancia(tenant: string, empresa: string, dados: unknown): Promise<ToleranciaConferencia> {
    const t = toleranciaConferenciaEntrada.parse(dados);
    await this.repo.transacao(normalizarTenantUuid(tenant), (tx) =>
      tx.salvar(TIPOS_CONFERENCIA.configuracao, `${empresa}:tolerancia`, empresa, t),
    );
    return t;
  }

  /** Confere e grava. O carimbo (quando há ACT) é pedido fora da transação e gravado junto. */
  async conferir(
    tenant: string,
    empresa: string,
    autor: string,
    dados: z.input<typeof conferenciaTresViasEntrada>,
  ): Promise<ConferenciaTresVias> {
    const d = conferenciaTresViasEntrada.parse(dados);
    const tolerancia = d.tolerancia ?? (await this.tolerancia(tenant, empresa));
    const base = await this.repo.transacao(normalizarTenantUuid(tenant), async (tx) => {
      const p = await tx.obterRegistro<PedidoCompra>("compras_pedido", d.pedidoCompraId);
      if (!p || p.empresaId !== empresa) throw new ErroConferencia("Pedido de compra não encontrado.", 404);
      const r = await tx.obter<RecebimentoAlmox>(TIPOS_ALMOXARIFADO.recebimento, d.recebimentoId, empresa);
      if (!r) throw new ErroConferencia("Recebimento não encontrado.", 404);
      if (r.pedidoCompraId !== p.valor.id)
        throw new ErroConferencia("O recebimento não está ligado a este pedido de compra.");
      return { pedido: p.valor, recebimento: r };
    });
    const itens = conferirTresVias(base.pedido, base.recebimento, d.notaFiscal, tolerancia);
    const totalDivergencias = itens.reduce((t, i) => t + i.divergencias.length, 0);
    const em = this.agora().toISOString();
    const conteudo = {
      pedidoCompraId: base.pedido.id,
      pedidoNumero: base.pedido.numero,
      recebimentoId: base.recebimento.id,
      recebimentoNumero: base.recebimento.numero,
      obraId: base.recebimento.obraId,
      notaFiscal: { numero: d.notaFiscal.numero, chaveAcesso: d.notaFiscal.chaveAcesso ?? null },
      tolerancia,
      itens,
      situacao: totalDivergencias ? ("divergente" as const) : ("conforme" as const),
      totalDivergencias,
      valorPedidoCentavos: base.pedido.itens.reduce(
        (t, i) => t + Math.round(i.quantidade * i.precoUnitarioCentavos),
        0,
      ),
      valorNotaCentavos: d.notaFiscal.itens.reduce((t, i) => t + Math.round(i.quantidade * i.precoUnitarioCentavos), 0),
      autor,
      em,
    };
    const hashSha256 = calcularHashSha256Canonico(conteudo);
    const config = this.act();
    let carimbo: SituacaoCarimbo;
    if (!config) carimbo = { situacao: "nao_configurada", mensagem: "ACT não configurada (ACT_URL)." };
    else {
      try {
        carimbo = { situacao: "aplicado", ...(await solicitarCarimboRfc3161(hashSha256, config, this.enviar)) };
      } catch (e) {
        carimbo = {
          situacao: "falhou",
          mensagem: e instanceof ErroCarimboTempo ? e.message : "Falha ao obter o carimbo da ACT.",
        };
      }
    }
    const conferencia: ConferenciaTresVias = { id: randomUUID(), ...conteudo, hashSha256, carimbo };
    await this.repo.transacao(normalizarTenantUuid(tenant), (tx) =>
      tx.salvar(TIPOS_CONFERENCIA.conferencia, conferencia.id, empresa, conferencia),
    );
    return conferencia;
  }

  /** Recebimento com o pedido ligado (para a tela pré-preencher a nota com os itens do pedido). */
  async preparar(tenant: string, empresa: string, recebimentoId: string) {
    return this.repo.transacao(normalizarTenantUuid(tenant), async (tx) => {
      const r = await tx.obter<RecebimentoAlmox>(TIPOS_ALMOXARIFADO.recebimento, recebimentoId, empresa);
      if (!r) throw new ErroConferencia("Recebimento não encontrado.", 404);
      const p = r.pedidoCompraId ? await tx.obterRegistro<PedidoCompra>("compras_pedido", r.pedidoCompraId) : null;
      const pedido =
        p && p.empresaId === empresa
          ? {
              id: p.valor.id,
              numero: p.valor.numero,
              itens: p.valor.itens.map((i) => ({
                materialCodigo: i.sku,
                descricao: i.descricao,
                unidade: i.unidade,
                quantidade: i.quantidade,
                precoUnitarioCentavos: i.precoUnitarioCentavos,
              })),
            }
          : null;
      return { recebimento: r, pedido };
    });
  }

  async listar(tenant: string, empresa: string, filtro: { pedidoCompraId?: string } = {}) {
    return this.repo.transacao(normalizarTenantUuid(tenant), async (tx) =>
      (await tx.listar<ConferenciaTresVias>(TIPOS_CONFERENCIA.conferencia, empresa))
        .filter((c) => !filtro.pedidoCompraId || c.pedidoCompraId === filtro.pedidoCompraId)
        .sort((a, b) => b.em.localeCompare(a.em)),
    );
  }
}

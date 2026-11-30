/**
 * Pagamento online da Resolve pelo Asaas (item 4 da auditoria v37).
 *
 * - A equipe gera a cobrança da ordem no provedor (Pix dinâmico e boleto do próprio Asaas), com o valor
 *   combinado (ou a estimativa do catálogo). O CPF/CNPJ do pagador vai só ao provedor: não é gravado aqui.
 * - A baixa chega pelo webhook do Asaas, com token no cabeçalho `asaas-access-token` comparado em tempo
 *   constante; o valor pago é conferido com o cobrado e o recebimento entra no razão do ERP (aoConfirmarPagamento).
 * - Sem `ASAAS_API_KEY`, a rota responde 503; sem `ASAAS_WEBHOOK_TOKEN`, o webhook responde 503.
 *   Nada de BR Code montado localmente.
 *
 * O cliente HTTP é o mesmo da imobiliária (`ClienteAsaasHttp` de imobiliaria-cobranca-asaas.ts), injetado.
 */
import { timingSafeEqual } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { criarProtecao, type DepsProtecao } from "./ia-onda33.ts";
import type { EmissorCobrancaAsaas } from "./imobiliaria-cobranca-asaas.ts";
import { ErroHttp } from "./imobiliaria-operacao-tipos.ts";
import { ErroResolve, type ServicoResolve } from "./resolve-servidor.ts";
import { PERMISSOES_RESOLVE_EQUIPE } from "./resolve-sinapi.ts";

const TIPO_INDICE = "resolve_cobranca_asaas";

export const referenciaCobrancaResolve = (site: string, protocolo: string) => `resolve:${site}:${protocolo}`;
export function lerReferenciaCobrancaResolve(ref: string): { site: string; protocolo: string } | null {
  const m = /^resolve:([a-z0-9-]{2,60}):(RES-\d{4}-\d{6})$/i.exec(ref.trim());
  return m ? { site: m[1] as string, protocolo: (m[2] as string).toUpperCase() } : null;
}

export interface DepsPagamentoResolve extends DepsProtecao {
  repositorio: RepositorioRegistros;
  servico: ServicoResolve;
  /** Provedor de cobrança (Asaas). Sem ele, 503. */
  cobranca?: Pick<EmissorCobrancaAsaas, "emitir">;
  /** Token do webhook do Asaas. Sem ele, o webhook responde 503. */
  tokenWebhookAsaas?: string;
  /** Avisos de transferência (repasse por Pix) que chegam no mesmo webhook. */
  aoAvisoTransferencia?: (aviso: {
    evento: string;
    transferenciaId: string;
    referencia: string | null;
  }) => Promise<void>;
  agora?: () => Date;
}

const pagador = z.object({
  nomePagador: z.string({ message: "Informe o nome de quem paga." }).trim().min(3).max(120),
  cpfCnpjPagador: z
    .string({ message: "Informe o CPF ou CNPJ de quem paga." })
    .transform((v) => v.replace(/\D/g, ""))
    .refine((v) => v.length === 11 || v.length === 14, "Informe o CPF ou CNPJ de quem paga."),
  vencimento: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

export function registrarPagamentoResolve(app: FastifyInstance, deps: DepsPagamentoResolve) {
  const rota = criarProtecao(deps);
  const agora = deps.agora ?? (() => new Date());

  app.post(
    "/api/resolve/equipe/ordens/:protocolo/cobranca-asaas",
    rota(PERMISSOES_RESOLVE_EQUIPE, async (e, req) => {
      if (!deps.cobranca) throw new ErroHttp(503, "Provedor de cobrança não configurado (ASAAS_API_KEY).");
      const protocolo = String((req.params as { protocolo: string }).protocolo).toUpperCase();
      const d = pagador.parse(req.body ?? {});
      const o = await deps.servico.obter(e.tenantId, e.empresaId, protocolo);
      if (!o) throw new ErroHttp(404, "Ordem não encontrada.");
      if (o.pagamento) throw new ErroHttp(409, "Pagamento já confirmado.");
      if (o.status === "cancelada") throw new ErroHttp(409, "Ordem cancelada.");
      // Idempotente: cobrança pendente no provedor é devolvida, não duplicada.
      if (o.cobranca?.provedor === "asaas" && o.cobranca.situacao === "pendente") return { ok: true, ordem: o };
      const valorCentavos = o.valorCombinadoCentavos ?? o.estimativaCentavos;
      if (!valorCentavos || valorCentavos <= 0)
        throw new ErroHttp(409, "Defina o valor combinado no agendamento antes de cobrar.");
      const vencimento = d.vencimento ?? new Date(agora().getTime() + 2 * 86_400_000).toISOString().slice(0, 10);
      let dados: Awaited<ReturnType<EmissorCobrancaAsaas["emitir"]>>;
      try {
        dados = await deps.cobranca.emitir({
          clienteNome: d.nomePagador,
          clienteCpfCnpj: d.cpfCnpjPagador,
          valorCentavos,
          vencimento,
          descricao: `Resolve ${protocolo} · ${o.itens.map((i) => i.nome).join(", ")}`.slice(0, 400),
          referenciaExterna: referenciaCobrancaResolve(e.site, protocolo),
        });
      } catch (err) {
        if ((err as { statusCode?: number }).statusCode === 503)
          throw new ErroHttp(503, "Provedor de cobrança não configurado (ASAAS_API_KEY).");
        throw new ErroHttp(502, "O Asaas não criou a cobrança. Tente de novo em instantes.");
      }
      await deps.repositorio.transacao(e.tenantId, (tx) =>
        tx.salvar(TIPO_INDICE, `asaas:${dados.asaasId}`, e.empresaId, { protocolo, empresaId: e.empresaId }),
      );
      const ordem = await deps.servico.registrarCobrancaProvedor(e.tenantId, e.empresaId, e.usuarioId, protocolo, {
        link: dados.invoiceUrl || dados.bankSlipUrl,
        registradaEm: agora().toISOString(),
        provedor: "asaas",
        asaasId: dados.asaasId,
        pixCopiaECola: dados.pixCopiaECola,
        pixQrCode: dados.pixQrCode,
        valorCentavos,
        vencimento,
        ambiente: dados.ambiente,
        situacao: "pendente",
      });
      return { ok: true, ordem };
    }),
  );

  /** Aviso do Asaas: pagamento da ordem (baixa) ou transferência do repasse. */
  app.post("/api/webhooks/cobranca/asaas/resolve", async (req, reply) => {
    const esperado = deps.tokenWebhookAsaas;
    if (!esperado)
      return reply.code(503).send({ ok: false, erro: "Webhook do Asaas não configurado (ASAAS_WEBHOOK_TOKEN)." });
    const a = Buffer.from(String(req.headers["asaas-access-token"] ?? ""));
    const b = Buffer.from(esperado);
    if (a.length !== b.length || !timingSafeEqual(a, b))
      return reply.code(401).send({ ok: false, erro: "Token do webhook do Asaas inválido." });
    const corpo = z
      .object({
        event: z.string().max(60),
        payment: z
          .object({
            id: z.string().min(1).max(80),
            value: z.number().nonnegative().optional(),
            billingType: z.string().max(30).nullish(),
            externalReference: z.string().max(200).nullish(),
            paymentDate: z.string().max(30).nullish(),
            clientPaymentDate: z.string().max(30).nullish(),
          })
          .optional(),
        transfer: z
          .object({ id: z.string().min(1).max(80), externalReference: z.string().max(200).nullish() })
          .optional(),
      })
      .safeParse(req.body);
    if (!corpo.success) return reply.code(400).send({ ok: false, erro: "Aviso do Asaas em formato inesperado." });
    const { event, payment, transfer } = corpo.data;
    if (transfer) {
      await deps.aoAvisoTransferencia?.({
        evento: event,
        transferenciaId: transfer.id,
        referencia: transfer.externalReference ?? null,
      });
      return { ok: true };
    }
    if (!payment) return { ok: true, ignorado: true };
    const ref = lerReferenciaCobrancaResolve(payment.externalReference ?? "");
    const site = ref ? await deps.site(ref.site) : null;
    // Aviso de outra cobrança (aluguel, sinal): 200 para o Asaas não reenviar.
    if (!ref || !site) return { ok: true, ignorado: true };
    const indice = await deps.repositorio.transacao(site.tenantId, (tx) =>
      tx.obter<{ protocolo: string; empresaId: string }>(TIPO_INDICE, `asaas:${payment.id}`),
    );
    if (!indice || indice.protocolo !== ref.protocolo || indice.empresaId !== site.empresaId)
      return { ok: true, ignorado: true };
    try {
      if (["PAYMENT_DELETED", "PAYMENT_REFUNDED"].includes(event)) {
        await deps.servico.cancelarCobrancaProvedor(site.tenantId, indice.empresaId, indice.protocolo, payment.id);
        return { ok: true, cobranca: "cancelada" };
      }
      if (!["PAYMENT_RECEIVED", "PAYMENT_CONFIRMED"].includes(event)) return { ok: true, ignorado: true };
      const r = await deps.servico.confirmarPagamentoProvedor(site.tenantId, indice.empresaId, indice.protocolo, {
        asaasId: payment.id,
        valorCentavos: Math.round(Number(payment.value ?? 0) * 100),
        data: payment.paymentDate ?? payment.clientPaymentDate ?? agora().toISOString(),
        forma: payment.billingType === "BOLETO" ? "boleto" : payment.billingType === "CREDIT_CARD" ? "cartao" : "pix",
      });
      return r.novo ? { ok: true, pagamento: "confirmado" } : { ok: true, repetido: true };
    } catch (erro) {
      // Aviso autêntico que não fecha (valor menor, cobrança trocada): 200 e a ordem continua pendente.
      if (erro instanceof ErroResolve) return { ok: true, ignorado: true, motivo: erro.message };
      throw erro;
    }
  });
}

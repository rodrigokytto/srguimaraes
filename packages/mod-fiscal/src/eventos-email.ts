import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import { z } from "zod";
import type { EntregaFiscal } from "./saida.ts";

const estados = {
  "email.sent": "aceito",
  "email.delivered": "entregue",
  "email.delivery_delayed": "atrasado",
  "email.bounced": "devolvido",
  "email.complained": "reclamado",
  "email.failed": "falhou",
  "email.suppressed": "falhou",
} as const;
type EstadoEvento = (typeof estados)[keyof typeof estados];
type Evento = { id: string; hash: string; provedorId: string; estado: EstadoEvento; em: string };
type RegistroEvento = Evento & { empresaId: string; transporteId: string; entregaId?: string };
const detalhes: Record<EstadoEvento, string> = {
  aceito: "Mensagem aceita pelo provedor de e-mail.",
  entregue: "Entrega confirmada pelo servidor do destinatário. Isso não confirma leitura.",
  atrasado: "O provedor informou atraso na entrega. Aguarde a atualização antes de reenviar.",
  devolvido: "O servidor do destinatário devolveu a mensagem. Confira o contato antes de reenviar.",
  reclamado: "O destinatário sinalizou a mensagem como indesejada. Confira o contato antes de novo envio.",
  falhou: "O provedor informou falha ou bloqueio na entrega. Confira a configuração e o contato.",
};

/** Somente dados mínimos entram no registro; nunca persistir o corpo recebido. */
export function verificarEventoResend(
  segredo: string,
  corpo: string,
  headers: { id: string; timestamp: string; signature: string },
): Evento | null {
  const h = z
    .object({
      id: z
        .string()
        .min(1)
        .max(200)
        .regex(/^[a-zA-Z0-9_-]+$/),
      timestamp: z.string().regex(/^\d{1,12}$/),
      signature: z.string().max(2000),
    })
    .parse(headers);
  // Esquema HMAC v1 documentado em Standard Webhooks; primitivas nativas do Node.
  if (Math.abs(Math.floor(Date.now() / 1000) - Number(h.timestamp)) > 300) throw new Error("Notificação expirada.");
  if (!/^whsec_[A-Za-z0-9+/]+={0,2}$/.test(segredo)) throw new Error("Segredo inválido.");
  const chave = Buffer.from(segredo.slice(6), "base64");
  if (chave.length < 24 || chave.length > 64) throw new Error("Segredo inválido.");
  const esperado = createHmac("sha256", chave).update(`${h.id}.${h.timestamp}.${corpo}`).digest();
  const valida = h.signature.split(" ").some((s) => {
    if (!/^v1,[A-Za-z0-9+/]{43}=$/.test(s)) return false;
    const assinatura = Buffer.from(s.slice(3), "base64");
    return assinatura.length === esperado.length && timingSafeEqual(assinatura, esperado);
  });
  if (!valida) throw new Error("Assinatura inválida.");
  const payload: unknown = JSON.parse(corpo);
  const tipo = z.object({ type: z.string() }).parse(payload).type;
  if (!Object.hasOwn(estados, tipo)) return null; // Sem monitoramento de abertura ou cliques.
  const p = z
    .object({
      type: z.string(),
      created_at: z.string().datetime({ offset: true }),
      data: z.object({ email_id: z.string().uuid() }),
    })
    .parse(payload);
  const estado = estados[p.type as keyof typeof estados];
  return {
    id: h.id,
    hash: createHash("sha256").update(corpo).digest("hex"),
    provedorId: p.data.email_id,
    estado,
    em: p.created_at,
  };
}

export class EventosEmailFiscal {
  private repo: RepositorioRegistros;
  constructor(repo: RepositorioRegistros) {
    this.repo = repo;
  }
  private chave(empresa: string, conta: string, id: string) {
    return createHash("sha256")
      .update(JSON.stringify([empresa, conta, id]))
      .digest("hex");
  }
  private async aplicar(tx: TransacaoRegistros, evento: RegistroEvento, entregas: EntregaFiscal[]) {
    if (evento.entregaId) return;
    const d = entregas.find(
      (d) =>
        d.empresaId === evento.empresaId &&
        d.transporte === "resend" &&
        d.transporteId === evento.transporteId &&
        d.provedorId === evento.provedorId,
    );
    if (!d) return; // O webhook pode chegar antes da resposta da API de envio.
    const finais = ["entregue", "devolvido", "reclamado", "falhou"];
    const recente = !d.ultimoEvento || Date.parse(evento.em) >= Date.parse(d.ultimoEvento.em);
    const naoRegredir = !finais.includes(d.estado) || finais.includes(evento.estado);
    // Reclamação/devolução não pode voltar para entregue por evento tardio.
    const naoApagarProblema =
      !["reclamado", "devolvido"].includes(d.estado) || ["reclamado", "devolvido"].includes(evento.estado);
    if (recente && naoRegredir && naoApagarProblema) {
      d.estado = evento.estado;
      d.detalhe = detalhes[evento.estado];
      d.ultimoEvento = { id: evento.id, em: evento.em };
      d.atualizadoEm = new Date().toISOString();
      await tx.salvar("entrega", d.id, d.empresaId, d);
    }
    evento.entregaId = d.id;
    await tx.salvar(
      "evento_email",
      this.chave(evento.empresaId, evento.transporteId, evento.id),
      evento.empresaId,
      evento,
    );
  }
  async receber(tenant: string, empresa: string, conta: string, evento: Evento) {
    return this.repo.transacao(tenant, async (tx) => {
      const chave = this.chave(empresa, conta, evento.id);
      const anterior = await tx.obter<RegistroEvento>("evento_email", chave);
      if (anterior && anterior.hash !== evento.hash) throw new Error("Evento conflitante.");
      const registro = anterior ?? { ...evento, empresaId: empresa, transporteId: conta };
      if (!anterior) await tx.salvar("evento_email", chave, empresa, registro);
      await this.aplicar(tx, registro, await tx.listar<EntregaFiscal>("entrega", empresa));
    });
  }
  async reconciliar(tenant: string, empresa: string) {
    await this.repo.transacao(tenant, async (tx) => {
      const eventos = await tx.listar<RegistroEvento>("evento_email", empresa);
      const entregas = await tx.listar<EntregaFiscal>("entrega", empresa);
      const conhecidas = new Set(
        entregas
          .filter((d) => d.transporte === "resend" && d.provedorId)
          .map((d) => JSON.stringify([d.transporteId, d.provedorId])),
      );
      for (const e of eventos
        .filter((e) => !e.entregaId && conhecidas.has(JSON.stringify([e.transporteId, e.provedorId])))
        .sort((a, b) => Date.parse(a.em) - Date.parse(b.em))
        .slice(0, 100))
        await this.aplicar(tx, e, entregas);
    });
  }
}

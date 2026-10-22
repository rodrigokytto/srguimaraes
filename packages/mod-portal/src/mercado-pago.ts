import { z } from "zod";
import type { AdaptadorCobranca } from "./bancos.ts";
import type { CobrancaExterna } from "./tipos-bancarios.ts";

const respostaPagamento = z.object({
  id: z.number().int().positive().safe(),
  live_mode: z.boolean(),
  currency_id: z.literal("BRL"),
  status: z.string(),
  transaction_amount: z.number().positive().max(10_000_000_000),
  transaction_amount_refunded: z.number().min(0),
  date_of_expiration: z.string().datetime({ offset: true }),
  date_approved: z.string().datetime({ offset: true }).nullable(),
  payer: z.object({ id: z.union([z.string().min(1).max(100), z.number().int().positive().safe()]) }),
});
/** Apenas consulta. Não emite, captura, reembolsa ou libera recursos. */
export class MercadoPagoConsulta implements AdaptadorCobranca {
  private token: string;
  private ambiente: "homologacao" | "producao";
  private chamar: typeof fetch;
  constructor(token: string, ambiente: "homologacao" | "producao", chamar: typeof fetch = fetch) {
    this.token = token;
    this.ambiente = ambiente;
    this.chamar = chamar;
  }
  async consultar(id: string): Promise<CobrancaExterna> {
    z.string()
      .regex(/^[1-9][0-9]{0,14}$/)
      .parse(id);
    const r = await this.chamar(`https://api.mercadopago.com/v1/payments/${id}`, {
      headers: { Authorization: `Bearer ${this.token}` },
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) throw new Error(`Provedor indisponível para esta consulta (${r.status}).`);
    const p = respostaPagamento.parse(await r.json());
    if (String(p.id) !== id || p.live_mode !== (this.ambiente === "producao"))
      throw new Error("Identificador ou ambiente divergente no provedor.");
    const valorCentavos = Math.round(p.transaction_amount * 100);
    const estornado = Math.round(p.transaction_amount_refunded * 100);
    if (
      Math.abs(valorCentavos - p.transaction_amount * 100) > 0.000001 ||
      Math.abs(estornado - p.transaction_amount_refunded * 100) > 0.000001
    )
      throw new Error("Precisão monetária exige revisão financeira.");
    if (estornado > 0 && (estornado !== valorCentavos || p.status !== "refunded"))
      throw new Error("Estorno parcial ou divergente exige revisão financeira.");
    let situacao: CobrancaExterna["situacao"];
    if (p.status === "approved" && p.date_approved) situacao = "paga";
    else if (["pending", "in_process", "authorized"].includes(p.status)) situacao = "aberta";
    else if (["cancelled", "rejected"].includes(p.status)) situacao = "cancelada";
    else if (p.status === "refunded" && estornado === valorCentavos) situacao = "estornada";
    else throw new Error("Situação do provedor exige revisão financeira.");
    return {
      id: String(p.id),
      cliente: String(p.payer.id),
      valorCentavos,
      vencimento: p.date_of_expiration.slice(0, 10),
      situacao,
      pagoEm: p.date_approved?.slice(0, 10),
      ambiente: this.ambiente,
    };
  }
}

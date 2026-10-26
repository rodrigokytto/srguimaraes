import { createHash } from "node:crypto";
import { z } from "zod";
import { FalhaTransporteEmail } from "./falha-email.ts";
import type { EntregaFiscal, MensagemFiscal, TransporteEmailFiscal } from "./saida.ts";

const configSchema = z.object({
  token: z.string().min(8),
  remetente: z.string().email().max(254),
  tenantId: z.string().uuid(),
  empresaId: z.string().uuid(),
});
export class EmailResendFiscal implements TransporteEmailFiscal {
  readonly nome = "resend" as const;
  readonly janelaIdempotenciaMs = 23 * 60 * 60_000;
  readonly identidade: string;
  private requisitar: typeof fetch;
  private config: z.infer<typeof configSchema>;
  constructor(config: z.input<typeof configSchema>, requisitar: typeof fetch = fetch) {
    this.config = configSchema.parse(config);
    this.requisitar = requisitar;
    this.identidade = createHash("sha256").update(JSON.stringify(this.config)).digest("hex");
  }
  disponivel(tenant: string, empresa: string) {
    return tenant === this.config.tenantId && empresa === this.config.empresaId;
  }
  async enviar(entrega: EntregaFiscal, mensagem: MensagemFiscal) {
    if (entrega.empresaId !== this.config.empresaId) throw new FalhaTransporteEmail("definitiva");
    const para = z.string().email().max(254).safeParse(entrega.destinatario?.email);
    if (!para.success) throw new FalhaTransporteEmail("definitiva");
    try {
      const r = await this.requisitar("https://api.resend.com/emails", {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(20_000),
        headers: {
          authorization: `Bearer ${this.config.token}`,
          "content-type": "application/json",
          "idempotency-key": `fiscal-${createHash("sha256").update(entrega.id).digest("hex")}`,
        },
        body: JSON.stringify({
          from: this.config.remetente,
          to: [para.data],
          subject: mensagem.assunto.replace(/[\r\n]/g, " "),
          text: mensagem.texto,
          attachments: mensagem.anexos.map((a) => ({ filename: a.nome, content: a.base64, content_type: a.tipo })),
        }),
      });
      if (!r.ok) {
        const status = r.status;
        await r.body?.cancel();
        throw new FalhaTransporteEmail(
          status == null || status === 429 || status >= 500
            ? "temporaria"
            : [400, 401, 403, 404, 422].includes(status)
              ? "definitiva"
              : "incerta",
        );
      }
      const dados = z.object({ id: z.string().uuid() }).safeParse(await r.json());
      const id = z
        .string()
        .uuid()
        .safeParse(dados.success ? dados.data.id : undefined);
      if (!id.success) throw new FalhaTransporteEmail("incerta");
      return { id: id.data };
    } catch (e) {
      if (e instanceof FalhaTransporteEmail) throw e;
      throw new FalhaTransporteEmail("temporaria");
    }
  }
}

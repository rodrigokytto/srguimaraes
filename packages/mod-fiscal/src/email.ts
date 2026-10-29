import { createHash } from "node:crypto";
import { Message, SMTPClient } from "emailjs";
import { z } from "zod";
import { EmailResendFiscal } from "./resend.ts";
import type { EntregaFiscal, MensagemFiscal, TransporteEmailFiscal } from "./saida.ts";

export const smtpFiscalSchema = z.object({
  host: z.string().min(3).max(250),
  port: z.number().int().min(1).max(65535).default(465),
  usuario: z.string().min(1),
  senha: z.string().min(1),
  remetente: z.string().email(),
  tenantId: z.string().uuid(),
  empresaId: z.string().uuid(),
});
/** TLS direto evita fallback para SMTP sem criptografia. Credenciais só no servidor. */
export class EmailSmtpFiscal implements TransporteEmailFiscal {
  private config: z.infer<typeof smtpFiscalSchema>;
  constructor(config: z.input<typeof smtpFiscalSchema>) {
    this.config = smtpFiscalSchema.parse(config);
  }
  disponivel(tenant: string, empresa: string) {
    return tenant === this.config.tenantId && empresa === this.config.empresaId;
  }
  async enviar(entrega: EntregaFiscal, mensagem: MensagemFiscal) {
    if (entrega.empresaId !== this.config.empresaId) throw new Error("Remetente não corresponde à empresa.");
    const para = z.string().email().parse(entrega.destinatario?.email);
    const id = `<${createHash("sha256").update(entrega.id).digest("hex")}@${this.config.remetente.split("@")[1]}>`;
    const cliente = new SMTPClient({
      host: this.config.host,
      port: this.config.port,
      user: this.config.usuario,
      password: this.config.senha,
      ssl: { rejectUnauthorized: true, minVersion: "TLSv1.2" },
      timeout: 20_000,
      logger: () => {},
    });
    try {
      const email = new Message({
        from: this.config.remetente,
        to: para,
        subject: mensagem.assunto.replace(/[\r\n]/g, " "),
        text: mensagem.texto,
        "message-id": id,
        attachment: mensagem.anexos.map((a) => ({ name: a.nome, type: a.tipo, data: a.base64, encoded: true })),
      });
      const validade = email.checkValidity();
      if (!validade.isValid) throw new Error("Mensagem inválida.");
      await cliente.sendAsync(email);
      return { id };
    } finally {
      cliente.smtp.close();
    }
  }
}

export function emailFiscalPorAmbiente(
  ambiente: Record<string, string | undefined>,
): TransporteEmailFiscal | undefined {
  if (ambiente.FISCAL_EMAIL_PROVEDOR === "resend")
    return new EmailResendFiscal({
      token: ambiente.FISCAL_RESEND_TOKEN ?? "",
      remetente: ambiente.FISCAL_EMAIL_REMETENTE ?? "",
      tenantId: ambiente.FISCAL_EMAIL_TENANT_ID ?? "",
      empresaId: ambiente.FISCAL_EMAIL_EMPRESA_ID ?? "",
    });
  if (ambiente.FISCAL_EMAIL_PROVEDOR && ambiente.FISCAL_EMAIL_PROVEDOR !== "smtp")
    throw new Error("Provedor de e-mail fiscal inválido.");
  if (!ambiente.FISCAL_SMTP_HOST) return undefined;
  return new EmailSmtpFiscal({
    host: ambiente.FISCAL_SMTP_HOST,
    port: Number(ambiente.FISCAL_SMTP_PORTA ?? 465),
    usuario: ambiente.FISCAL_SMTP_USUARIO ?? "",
    senha: ambiente.FISCAL_SMTP_SENHA ?? "",
    remetente: ambiente.FISCAL_EMAIL_REMETENTE ?? "",
    tenantId: ambiente.FISCAL_EMAIL_TENANT_ID ?? "",
    empresaId: ambiente.FISCAL_EMAIL_EMPRESA_ID ?? "",
  });
}

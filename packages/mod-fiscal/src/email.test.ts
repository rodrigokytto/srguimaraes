import { type Message, SMTPClient } from "emailjs";
import { describe, expect, it, vi } from "vitest";
import { EmailSmtpFiscal, emailFiscalPorAmbiente } from "./email.ts";
import type { EntregaFiscal } from "./saida.ts";

const T = "00000000-0000-4000-8000-000000000001",
  E = "00000000-0000-4000-8000-000000000011";
describe("Transporte SMTP fiscal", () => {
  it("não cria conexão sem configuração e valida vínculo do remetente", () => {
    expect(emailFiscalPorAmbiente({})).toBeUndefined();
    expect(() => emailFiscalPorAmbiente({ FISCAL_SMTP_HOST: "smtp.example.invalid" })).toThrow();
    const smtp = new EmailSmtpFiscal({
      host: "smtp.example.invalid",
      usuario: "teste",
      senha: "senha-ficticia",
      remetente: "fiscal@example.invalid",
      tenantId: T,
      empresaId: E,
    });
    expect(smtp.disponivel(T, E)).toBe(true);
    expect(smtp.disponivel(T, "00000000-0000-4000-8000-000000000012")).toBe(false);
  });
  it("gera MIME com PDF e XML sem ler caminhos ou URLs de anexos", async () => {
    const enviar = vi.spyOn(SMTPClient.prototype, "sendAsync").mockImplementation(async (mensagem) => mensagem);
    try {
      const smtp = new EmailSmtpFiscal({
        host: "smtp.example.invalid",
        usuario: "teste",
        senha: "senha-ficticia",
        remetente: "fiscal@example.invalid",
        tenantId: T,
        empresaId: E,
      });
      const entrega: EntregaFiscal = {
        id: "entrega-ficticia",
        tipo: "nfse",
        documentoId: "nota-ficticia",
        empresaId: E,
        autor: "teste",
        destinatario: { nome: "Pessoa fictícia", email: "cliente@example.invalid" },
        estado: "enviando",
        criadoEm: "2026-10-26T14:00:00Z",
        atualizadoEm: "2026-10-26T14:00:00Z",
        tentativas: 1,
        proximaEm: 0,
      };
      await smtp.enviar(entrega, {
        assunto: "NFS-e fictícia",
        texto: "Documento de teste",
        anexos: [
          { nome: "nota.pdf", tipo: "application/pdf", base64: Buffer.from("%PDF-ficticio").toString("base64") },
          { nome: "nota.xml", tipo: "application/xml", base64: Buffer.from("<NFSe/>").toString("base64") },
        ],
      });
      const mensagem = enviar.mock.calls[0]![0] as Message;
      const mime = await mensagem.readAsync();
      expect(mime).toContain("application/pdf");
      expect(mime).toContain("application/xml");
      expect(mensagem.attachments.every((a) => !a.path && !a.stream && a.encoded)).toBe(true);
      expect(mime).toContain("JVBERi1maWN0aWNpbw==");
    } finally {
      enviar.mockRestore();
    }
  });
});
